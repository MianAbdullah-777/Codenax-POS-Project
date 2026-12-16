import { NextRequest } from "next/server";
import { query, queryOne, getClient, initDb, toCamelRow, toCamelRows } from "@/lib/db";
import { jsonOk, jsonError, sanitizeString, sanitizeNumber } from "@/lib/api-helpers";
import { requirePermission, isResponse } from "@/lib/auth";

export async function GET(req: NextRequest) {
  await initDb();
  const auth = await requirePermission(req, "sales");
  if (isResponse(auth)) return auth;

  const url = new URL(req.url);
  const search = url.searchParams.get("search")?.trim() || "";
  const status = url.searchParams.get("status")?.trim() || "";

  const conditions: string[] = [];
  const params: unknown[] = [];
  let paramIdx = 1;

  if (search) {
    conditions.push(`(o.invoice_number ILIKE $${paramIdx} OR EXISTS (
      SELECT 1 FROM order_items oi2 WHERE oi2.order_id = o.id AND oi2.name ILIKE $${paramIdx}
    ))`);
    params.push(`%${search}%`);
    paramIdx++;
  }

  if (status) {
    conditions.push(`o.status = $${paramIdx}`);
    params.push(status);
    paramIdx++;
  }

  const where = conditions.length > 0 ? `WHERE ${conditions.join(" AND ")}` : "";

  const orders = await query(
    `SELECT o.*,
            c.name AS customer_name,
            c.email AS customer_email,
            c.phone AS customer_phone,
            s.name AS staff_name
     FROM orders o
     LEFT JOIN customers c ON o.customer_id = c.id
     LEFT JOIN staff s ON o.staff_id = s.id
     ${where}
     ORDER BY o.id DESC`,
    params,
  );

  if (orders.length === 0) return jsonOk({ orders: [] });

  const orderIds = orders.map((o: Record<string, unknown>) => o.id);

  const [items, payments] = await Promise.all([
    query(
      `SELECT oi.*,
              p.sku AS product_sku,
              p.image AS product_image
       FROM order_items oi
       LEFT JOIN products p ON oi.product_id = p.id
       WHERE oi.order_id = ANY($1)
       ORDER BY oi.id`,
      [orderIds],
    ),
    query(
      `SELECT * FROM payments
       WHERE order_id = ANY($1)
       ORDER BY id`,
      [orderIds],
    ),
  ]);

  const itemsByOrder = new Map<number, Record<string, unknown>[]>();
  for (const item of items as Record<string, unknown>[]) {
    const oid = item.orderId as number;
    if (!itemsByOrder.has(oid)) itemsByOrder.set(oid, []);
    itemsByOrder.get(oid)!.push(item);
  }

  const paymentsByOrder = new Map<number, Record<string, unknown>[]>();
  for (const payment of payments as Record<string, unknown>[]) {
    const oid = payment.orderId as number;
    if (!paymentsByOrder.has(oid)) paymentsByOrder.set(oid, []);
    paymentsByOrder.get(oid)!.push(payment);
  }

  const ordersWithDetails = (orders as Record<string, unknown>[]).map((order) => ({
    ...order,
    items: itemsByOrder.get(order.id as number) || [],
    payments: paymentsByOrder.get(order.id as number) || [],
  }));

  return jsonOk({ orders: ordersWithDetails });
}

function round2(n: number): number {
  return Math.round((n + Number.EPSILON) * 100) / 100;
}

export async function POST(req: NextRequest) {
  await initDb();
  const auth = await requirePermission(req, "pos");
  if (isResponse(auth)) return auth;

  let body: Record<string, unknown>;
  try {
    body = await req.json();
  } catch {
    return jsonError("Invalid JSON body");
  }

  const invoiceNumber = sanitizeString(body.invoiceNumber);
  if (!invoiceNumber) return jsonError("Invoice number is required");

  const items = body.items as Array<{
    productId: number; name: string; price: number; quantity: number; category?: string;
  }> | undefined;
  if (!items || !Array.isArray(items) || items.length === 0) {
    return jsonError("Order must have at least one item");
  }

  for (const item of items) {
    if (!item.productId || !Number.isFinite(item.quantity) || item.quantity < 1) {
      return jsonError(`Invalid item: productId=${item.productId}, quantity=${item.quantity}`);
    }
  }

  const paymentMethod = sanitizeString(body.paymentMethod);
  if (!paymentMethod || (paymentMethod !== "cash" && paymentMethod !== "card")) {
    return jsonError("Payment method must be 'cash' or 'card'");
  }

  const tableNumber = body.tableNumber != null ? sanitizeNumber(body.tableNumber) : null;
  const staffId = body.staffId != null ? sanitizeNumber(body.staffId) : null;
  const currency = sanitizeString(body.currency) || "USD";
  const notes = sanitizeString(body.notes);

  const client = await getClient();
  try {
    await client.query("BEGIN");

    // Load settings for server-side tax/discount calculation
    const { rows: [settings] } = await client.query(
      "SELECT tax_rate, discount_rate FROM settings WHERE id = 1",
    );
    const taxRate = settings ? round2(Number(settings.tax_rate) / 100) : 0.05;
    const discountRate = settings ? round2(Number(settings.discount_rate) / 100) : 0.04;

    // Validate products, prices, and stock — use DB prices, not frontend prices
    const verifiedItems: Array<{
      productId: number; name: string; dbPrice: number;
      quantity: number; category: string; previousStock: number;
    }> = [];

    for (const item of items) {
      const { rows: [product] } = await client.query(
        "SELECT id, name, price, stock, category FROM products WHERE id = $1 FOR UPDATE",
        [item.productId],
      );

      if (!product) {
        await client.query("ROLLBACK");
        return jsonError(`Product not found: ID ${item.productId}`, 400);
      }

      const dbPrice = Number(product.price);
      const stock: number = product.stock;

      if (stock < item.quantity) {
        await client.query("ROLLBACK");
        return jsonError(
          `Insufficient stock for "${product.name}": available ${stock}, requested ${item.quantity}`,
          409,
        );
      }

      verifiedItems.push({
        productId: product.id,
        name: product.name,
        dbPrice,
        quantity: item.quantity,
        category: product.category || item.category || "",
        previousStock: stock,
      });
    }

    // Server-side billing calculation using DB prices
    const subtotal = round2(
      verifiedItems.reduce((sum, it) => sum + round2(it.dbPrice * it.quantity), 0),
    );
    const discount = round2(subtotal * discountRate);
    const taxableAmount = round2(subtotal - discount);
    const tax = round2(taxableAmount * taxRate);
    const total = Math.max(0, round2(taxableAmount + tax));

    // Validate cash payment
    const cashReceived = body.cashReceived != null ? sanitizeNumber(body.cashReceived) : null;
    let changeDue: number | null = null;
    if (paymentMethod === "cash") {
      if (cashReceived === null || cashReceived < total) {
        await client.query("ROLLBACK");
        return jsonError(
          `Insufficient cash: received ${cashReceived ?? 0}, total is ${total}`,
          400,
        );
      }
      changeDue = round2(cashReceived - total);
    }

    // Insert order with server-calculated totals
    const { rows: [orderRow] } = await client.query(
      `INSERT INTO orders (invoice_number, subtotal, discount, discount_rate, tax, tax_rate, total, payment_method, cash_received, change_due, table_number, staff_id, currency, notes)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14)
       RETURNING *`,
      [invoiceNumber, subtotal, discount, discountRate, tax, taxRate, total, paymentMethod, cashReceived, changeDue, tableNumber, staffId, currency, notes],
    );

    const orderId = orderRow.id;

    // Insert items and update stock
    for (const vi of verifiedItems) {
      const lineTotal = round2(vi.dbPrice * vi.quantity);
      await client.query(
        `INSERT INTO order_items (order_id, product_id, name, price, quantity, category, line_total)
         VALUES ($1, $2, $3, $4, $5, $6, $7)`,
        [orderId, vi.productId, vi.name, vi.dbPrice, vi.quantity, vi.category, lineTotal],
      );

      const newStock = vi.previousStock - vi.quantity;
      await client.query("UPDATE products SET stock = $1 WHERE id = $2", [newStock, vi.productId]);

      await client.query(
        `INSERT INTO stock_transactions (product_id, order_id, type, quantity, previous_stock, new_stock, notes)
         VALUES ($1, $2, 'sale', $3, $4, $5, $6)`,
        [vi.productId, orderId, vi.quantity, vi.previousStock, newStock, `Order ${invoiceNumber}`],
      );
    }

    // Insert payment record
    await client.query(
      `INSERT INTO payments (order_id, method, amount, cash_received, change_due, status, payment_date)
       VALUES ($1, $2, $3, $4, $5, 'completed', NOW())`,
      [orderId, paymentMethod, total, cashReceived, changeDue],
    );

    await client.query("COMMIT");

    const order = toCamelRow(orderRow);
    const { rows: itemRows } = await client.query("SELECT * FROM order_items WHERE order_id = $1", [orderId]);
    const { rows: paymentRows } = await client.query("SELECT * FROM payments WHERE order_id = $1", [orderId]);
    return jsonOk({ ...order, items: toCamelRows(itemRows), payments: toCamelRows(paymentRows) }, 201);
  } catch (e: unknown) {
    await client.query("ROLLBACK");
    const pgErr = e as { code?: string; constraint?: string };
    if (pgErr.code === "23505" && pgErr.constraint?.includes("invoice_number")) {
      const existing = await queryOne("SELECT * FROM orders WHERE invoice_number = $1", [invoiceNumber]);
      if (existing) {
        const existingItems = await query("SELECT * FROM order_items WHERE order_id = $1", [(existing as Record<string, unknown>).id]);
        const existingPayments = await query("SELECT * FROM payments WHERE order_id = $1", [(existing as Record<string, unknown>).id]);
        return jsonOk({ ...existing, items: existingItems, payments: existingPayments }, 200);
      }
    }
    throw e;
  } finally {
    client.release();
  }
}
