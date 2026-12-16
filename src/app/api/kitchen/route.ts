import { NextRequest } from "next/server";
import { query, queryOne, getClient, initDb, toCamelRow, toCamelRows } from "@/lib/db";
import { jsonOk, jsonError, sanitizeString, sanitizeNumber, sanitizePositiveInt } from "@/lib/api-helpers";
import { requirePermission, isResponse } from "@/lib/auth";

export async function GET(req: NextRequest) {
  await initDb();
  const auth = await requirePermission(req, "kitchen");
  if (isResponse(auth)) return auth;

  const orders = await query(
    `SELECT ko.*,
            rt.seats AS table_seats,
            rt.status AS table_status
     FROM kitchen_orders ko
     LEFT JOIN restaurant_tables rt ON ko.table_id = rt.id
     ORDER BY ko.id DESC`,
  );

  if (orders.length === 0) return jsonOk({ orders: [] });

  const koIds = orders.map((o: Record<string, unknown>) => o.id);
  const items = await query(
    `SELECT koi.*,
            p.sku AS product_sku,
            p.image AS product_image,
            p.category AS product_category
     FROM kitchen_order_items koi
     LEFT JOIN products p ON koi.product_id = p.id
     WHERE koi.kitchen_order_id = ANY($1)
     ORDER BY koi.id`,
    [koIds],
  );

  const itemsByKo = new Map<number, Record<string, unknown>[]>();
  for (const item of items as Record<string, unknown>[]) {
    const koId = item.kitchenOrderId as number;
    if (!itemsByKo.has(koId)) itemsByKo.set(koId, []);
    itemsByKo.get(koId)!.push(item);
  }

  const ordersWithItems = (orders as Record<string, unknown>[]).map((order) => ({
    ...order,
    items: itemsByKo.get(order.id as number) || [],
  }));

  return jsonOk({ orders: ordersWithItems });
}

export async function POST(req: NextRequest) {
  await initDb();
  const auth = await requirePermission(req, "kitchen");
  if (isResponse(auth)) return auth;

  let body: Record<string, unknown>;
  try {
    body = await req.json();
  } catch {
    return jsonError("Invalid JSON body");
  }

  const orderNumber = sanitizeString(body.orderNumber);
  if (!orderNumber) return jsonError("Order number is required");

  const tableId = sanitizePositiveInt(body.tableId);
  const tableNumber = sanitizePositiveInt(body.tableNumber);
  const specialInstructions = sanitizeString(body.specialInstructions);
  const total = sanitizeNumber(body.total);
  const invoiceNumber = sanitizeString(body.invoiceNumber);
  const orderId = body.orderId != null ? sanitizePositiveInt(body.orderId) : null;

  const items = body.items as Array<{
    productId: number; name: string; quantity: number; price: number;
  }> | undefined;
  if (!items || !Array.isArray(items) || items.length === 0) {
    return jsonError("Kitchen order must have at least one item");
  }

  const client = await getClient();
  try {
    await client.query("BEGIN");

    const { rows: [koRow] } = await client.query(
      `INSERT INTO kitchen_orders (order_number, table_id, table_number, special_instructions, total, invoice_number, status, order_id)
       VALUES ($1, $2, $3, $4, $5, $6, 'new', $7)
       RETURNING *`,
      [orderNumber, tableId, tableNumber, specialInstructions, total, invoiceNumber, orderId],
    );

    const koId = koRow.id;
    for (const item of items) {
      await client.query(
        `INSERT INTO kitchen_order_items (kitchen_order_id, product_id, name, quantity, price)
         VALUES ($1, $2, $3, $4, $5)`,
        [koId, item.productId, item.name, item.quantity, item.price],
      );
    }

    await client.query("COMMIT");

    const { rows: itemRows } = await client.query(
      "SELECT * FROM kitchen_order_items WHERE kitchen_order_id = $1",
      [koId],
    );
    return jsonOk({ ...toCamelRow(koRow), items: toCamelRows(itemRows) }, 201);
  } catch (e) {
    await client.query("ROLLBACK");
    throw e;
  } finally {
    client.release();
  }
}
