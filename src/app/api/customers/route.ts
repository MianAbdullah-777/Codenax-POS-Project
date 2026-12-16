import { NextRequest } from "next/server";
import { query, queryOne, initDb } from "@/lib/db";
import { jsonOk, jsonError, sanitizeString } from "@/lib/api-helpers";
import { requirePermission, isResponse } from "@/lib/auth";

export async function GET(req: NextRequest) {
  await initDb();
  const auth = await requirePermission(req, "customers");
  if (isResponse(auth)) return auth;
  const customers = await query(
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
     ORDER BY c.id DESC`,
  );
  return jsonOk({ customers });
}

export async function POST(req: NextRequest) {
  await initDb();
  const auth = await requirePermission(req, "customers");
  if (isResponse(auth)) return auth;

  let body: Record<string, unknown>;
  try {
    body = await req.json();
  } catch {
    return jsonError("Invalid JSON body");
  }

  const name = sanitizeString(body.name);
  if (!name) return jsonError("Customer name is required");

  const email = sanitizeString(body.email) || "";
  const phone = sanitizeString(body.phone) || "";

  if (email) {
    const existing = await queryOne("SELECT id FROM customers WHERE email = $1", [email]);
    if (existing) return jsonError("Email already exists", 409);
  }

  const customer = await queryOne(
    `INSERT INTO customers (name, email, phone)
     VALUES ($1, $2, $3) RETURNING *`,
    [name, email, phone],
  );
  return jsonOk(customer, 201);
}
