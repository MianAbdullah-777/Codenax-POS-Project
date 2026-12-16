import { NextRequest } from "next/server";
import { query, queryOne, getClient, initDb, toCamelRow, toCamelRows } from "@/lib/db";
import { jsonOk, jsonError, sanitizeString, sanitizeNumber } from "@/lib/api-helpers";
import { requirePermission, isResponse } from "@/lib/auth";

export async function GET(
  req: NextRequest,
  ctx: { params: Promise<{ id: string }> },
) {
  await initDb();
  const auth = await requirePermission(req, "sales");
  if (isResponse(auth)) return auth;
  const { id } = await ctx.params;

  const order = await findOrder(id);
  if (!order) return jsonError("Order not found", 404);

  const orderId = (order as Record<string, unknown>).id as number;
  const [items, payments] = await Promise.all([
    query(
      `SELECT oi.*,
              p.sku AS product_sku,
              p.image AS product_image
       FROM order_items oi
       LEFT JOIN products p ON oi.product_id = p.id
       WHERE oi.order_id = $1
       ORDER BY oi.id`,
      [orderId],
    ),
    query(
      `SELECT * FROM payments WHERE order_id = $1 ORDER BY id`,
      [orderId],
    ),
  ]);

  return jsonOk({
    ...(order as Record<string, unknown>),
    items,
    payments,
  });
}

export async function PATCH(
  req: NextRequest,
  ctx: { params: Promise<{ id: string }> },
) {
  await initDb();
  const auth = await requirePermission(req, "sales");
  if (isResponse(auth)) return auth;
  const { id } = await ctx.params;
  const orderId = parseInt(id, 10);
  if (Number.isNaN(orderId)) return jsonError("Invalid order ID", 400);

  let body: Record<string, unknown>;
  try {
    body = await req.json();
  } catch {
    return jsonError("Invalid JSON body");
  }

  const action = sanitizeString(body.action);
  if (action !== "cancel") {
    return jsonError("Unsupported action. Use 'cancel'.", 400);
  }

  const cancelledBy = body.cancelledBy != null ? sanitizeNumber(body.cancelledBy) : null;
  const reason = sanitizeString(body.reason);

  const client = await getClient();
  try {
    await client.query("BEGIN");

    const { rows: [order] } = await client.query(
      "SELECT * FROM orders WHERE id = $1 FOR UPDATE",
      [orderId],
    );

    if (!order) {
      await client.query("ROLLBACK");
      return jsonError("Order not found", 404);
    }

    if (order.status === "cancelled") {
      await client.query("ROLLBACK");
      return jsonError("Order is already cancelled", 409);
    }

    if (order.status !== "completed") {
      await client.query("ROLLBACK");
      return jsonError(`Cannot cancel order with status "${order.status}"`, 400);
    }

    // Update order status
    await client.query(
      `UPDATE orders
       SET status = 'cancelled',
           cancelled_at = NOW(),
           cancelled_by = $1,
           notes = CASE WHEN $2 = '' THEN notes ELSE notes || E'\nCancelled: ' || $2 END
       WHERE id = $3`,
      [cancelledBy, reason, orderId],
    );

    // Update payment status to refunded
    await client.query(
      "UPDATE payments SET status = 'refunded' WHERE order_id = $1 AND status = 'completed'",
      [orderId],
    );

    // Restore stock for each order item
    const { rows: items } = await client.query(
      "SELECT product_id, quantity FROM order_items WHERE order_id = $1",
      [orderId],
    );

    for (const item of items) {
      const { rows: [product] } = await client.query(
        "SELECT stock FROM products WHERE id = $1 FOR UPDATE",
        [item.product_id],
      );

      if (product) {
        const previousStock: number = product.stock;
        const newStock = previousStock + item.quantity;
        await client.query(
          "UPDATE products SET stock = $1 WHERE id = $2",
          [newStock, item.product_id],
        );

        await client.query(
          `INSERT INTO stock_transactions (product_id, order_id, type, quantity, previous_stock, new_stock, notes)
           VALUES ($1, $2, 'return', $3, $4, $5, $6)`,
          [item.product_id, orderId, item.quantity, previousStock, newStock,
           `Cancelled order ${order.invoice_number}${reason ? ": " + reason : ""}`],
        );
      }
    }

    await client.query("COMMIT");

    // Return updated order
    const updated = await queryOne(
      `SELECT o.*,
              c.name AS customer_name,
              s.name AS staff_name,
              cs.name AS cancelled_by_name
       FROM orders o
       LEFT JOIN customers c ON o.customer_id = c.id
       LEFT JOIN staff s ON o.staff_id = s.id
       LEFT JOIN staff cs ON o.cancelled_by = cs.id
       WHERE o.id = $1`,
      [orderId],
    );

    const [updatedItems, updatedPayments] = await Promise.all([
      query("SELECT * FROM order_items WHERE order_id = $1 ORDER BY id", [orderId]),
      query("SELECT * FROM payments WHERE order_id = $1 ORDER BY id", [orderId]),
    ]);

    return jsonOk({
      ...(updated as Record<string, unknown>),
      items: updatedItems,
      payments: updatedPayments,
    });
  } catch (e) {
    await client.query("ROLLBACK");
    throw e;
  } finally {
    client.release();
  }
}

async function findOrder(idOrInvoice: string) {
  const orderId = parseInt(idOrInvoice, 10);
  if (!Number.isNaN(orderId)) {
    return queryOne(
      `SELECT o.*,
              c.name AS customer_name,
              c.email AS customer_email,
              c.phone AS customer_phone,
              s.name AS staff_name
       FROM orders o
       LEFT JOIN customers c ON o.customer_id = c.id
       LEFT JOIN staff s ON o.staff_id = s.id
       WHERE o.id = $1`,
      [orderId],
    );
  }
  return queryOne(
    `SELECT o.*,
            c.name AS customer_name,
            c.email AS customer_email,
            c.phone AS customer_phone,
            s.name AS staff_name
     FROM orders o
     LEFT JOIN customers c ON o.customer_id = c.id
     LEFT JOIN staff s ON o.staff_id = s.id
     WHERE o.invoice_number = $1`,
    [idOrInvoice],
  );
}
