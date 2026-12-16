import { NextRequest } from "next/server";
import { query, queryOne, initDb } from "@/lib/db";
import { jsonOk, jsonError, sanitizeString } from "@/lib/api-helpers";
import { requirePermission, isResponse } from "@/lib/auth";

type Ctx = { params: Promise<{ id: string }> };

export async function GET(req: NextRequest, ctx: Ctx) {
  await initDb();
  const auth = await requirePermission(req, "customers");
  if (isResponse(auth)) return auth;
  const { id } = await ctx.params;
  const numId = Number(id);

  const customer = await queryOne(
    `SELECT c.*,
            COALESCE(stats.order_count, 0)::int AS order_count,
            COALESCE(stats.lifetime_spent, 0) AS lifetime_spent,
            stats.last_order_date
     FROM customers c
     LEFT JOIN (
       SELECT customer_id,
              COUNT(*)::int AS order_count,
              SUM(total) AS lifetime_spent,
              MAX(date_time) AS last_order_date
       FROM orders
       GROUP BY customer_id
     ) stats ON c.id = stats.customer_id
     WHERE c.id = $1`,
    [numId],
  );
  if (!customer) return jsonError("Customer not found", 404);

  const recentOrders = await query(
    `SELECT o.id, o.invoice_number, o.total, o.payment_method, o.status, o.date_time,
            COUNT(oi.id)::int AS item_count
     FROM orders o
     LEFT JOIN order_items oi ON o.id = oi.order_id
     WHERE o.customer_id = $1
     GROUP BY o.id
     ORDER BY o.date_time DESC
     LIMIT 20`,
    [numId],
  );

  return jsonOk({ ...customer, recentOrders });
}

export async function PUT(req: NextRequest, ctx: Ctx) {
  await initDb();
  const auth = await requirePermission(req, "customers");
  if (isResponse(auth)) return auth;
  const { id } = await ctx.params;

  const existing = await queryOne<Record<string, unknown>>("SELECT * FROM customers WHERE id = $1", [Number(id)]);
  if (!existing) return jsonError("Customer not found", 404);

  let body: Record<string, unknown>;
  try {
    body = await req.json();
  } catch {
    return jsonError("Invalid JSON body");
  }

  const name = body.name !== undefined ? sanitizeString(body.name) : existing.name;
  const email = body.email !== undefined ? (sanitizeString(body.email) || "") : existing.email;
  const phone = body.phone !== undefined ? (sanitizeString(body.phone) || "") : existing.phone;

  if (body.email !== undefined && email) {
    const dup = await queryOne("SELECT id FROM customers WHERE email = $1 AND id != $2", [email, Number(id)]);
    if (dup) return jsonError("Email already exists", 409);
  }

  const customer = await queryOne(
    "UPDATE customers SET name=$1, email=$2, phone=$3 WHERE id=$4 RETURNING *",
    [name, email, phone, Number(id)],
  );
  return jsonOk(customer);
}

export async function DELETE(req: NextRequest, ctx: Ctx) {
  await initDb();
  const auth = await requirePermission(req, "customers");
  if (isResponse(auth)) return auth;
  const { id } = await ctx.params;

  const existing = await queryOne("SELECT id FROM customers WHERE id = $1", [Number(id)]);
  if (!existing) return jsonError("Customer not found", 404);

  await query("DELETE FROM customers WHERE id = $1", [Number(id)]);
  return jsonOk({ success: true });
}
