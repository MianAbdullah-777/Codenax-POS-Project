import { NextRequest } from "next/server";
import { query, queryOne, initDb } from "@/lib/db";
import { jsonOk, jsonError, sanitizeString, sanitizePositiveInt } from "@/lib/api-helpers";
import { requirePermission, isResponse } from "@/lib/auth";

export async function GET(req: NextRequest) {
  await initDb();
  const auth = await requirePermission(req, "tables");
  if (isResponse(auth)) return auth;
  const tables = await query(
    `SELECT rt.*,
            o.invoice_number AS order_invoice,
            o.total AS order_total,
            o.status AS order_status
     FROM restaurant_tables rt
     LEFT JOIN orders o ON rt.order_id = o.id
     ORDER BY rt.number`,
  );
  return jsonOk({ tables });
}

export async function POST(req: NextRequest) {
  await initDb();
  const auth = await requirePermission(req, "manageTables");
  if (isResponse(auth)) return auth;

  let body: Record<string, unknown>;
  try {
    body = await req.json();
  } catch {
    return jsonError("Invalid JSON body");
  }

  const number = sanitizePositiveInt(body.number);
  if (!number) return jsonError("Table number is required and must be a positive integer");

  const seats = body.seats !== undefined ? sanitizePositiveInt(body.seats) : 4;
  if (!seats) return jsonError("Seats must be a positive integer");

  const existing = await queryOne(
    "SELECT id FROM restaurant_tables WHERE number = $1",
    [number],
  );
  if (existing) return jsonError(`Table number ${number} already exists`, 409);

  const table = await queryOne(
    "INSERT INTO restaurant_tables (number, seats) VALUES ($1, $2) RETURNING *",
    [number, seats],
  );
  return jsonOk(table, 201);
}
