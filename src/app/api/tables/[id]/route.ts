import { NextRequest } from "next/server";
import { query, queryOne, initDb } from "@/lib/db";
import { jsonOk, jsonError, sanitizeString, sanitizePositiveInt } from "@/lib/api-helpers";
import { requirePermission, isResponse } from "@/lib/auth";

type Ctx = { params: Promise<{ id: string }> };

export async function GET(req: NextRequest, ctx: Ctx) {
  await initDb();
  const auth = await requirePermission(req, "tables");
  if (isResponse(auth)) return auth;
  const { id } = await ctx.params;

  const table = await queryOne(
    `SELECT rt.*,
            o.invoice_number AS order_invoice,
            o.total AS order_total,
            o.status AS order_status
     FROM restaurant_tables rt
     LEFT JOIN orders o ON rt.order_id = o.id
     WHERE rt.id = $1`,
    [Number(id)],
  );
  if (!table) return jsonError("Table not found", 404);
  return jsonOk(table);
}

export async function PATCH(req: NextRequest, ctx: Ctx) {
  await initDb();
  const auth = await requirePermission(req, "tables");
  if (isResponse(auth)) return auth;
  const { id } = await ctx.params;

  const existing = await queryOne<Record<string, unknown>>(
    "SELECT * FROM restaurant_tables WHERE id = $1",
    [Number(id)],
  );
  if (!existing) return jsonError("Table not found", 404);

  let body: Record<string, unknown>;
  try {
    body = await req.json();
  } catch {
    return jsonError("Invalid JSON body");
  }

  const status = body.status !== undefined ? sanitizeString(body.status) : existing.status;
  const orderId = body.orderId !== undefined
    ? (body.orderId != null ? sanitizePositiveInt(body.orderId) : null)
    : existing.orderId;

  const table = await queryOne(
    "UPDATE restaurant_tables SET status=$1, order_id=$2 WHERE id=$3 RETURNING *",
    [status, orderId, Number(id)],
  );
  return jsonOk(table);
}

export async function PUT(req: NextRequest, ctx: Ctx) {
  await initDb();
  const auth = await requirePermission(req, "manageTables");
  if (isResponse(auth)) return auth;
  const { id } = await ctx.params;

  const existing = await queryOne<Record<string, unknown>>(
    "SELECT * FROM restaurant_tables WHERE id = $1",
    [Number(id)],
  );
  if (!existing) return jsonError("Table not found", 404);

  let body: Record<string, unknown>;
  try {
    body = await req.json();
  } catch {
    return jsonError("Invalid JSON body");
  }

  const number = body.number !== undefined ? sanitizePositiveInt(body.number) : existing.number;
  const seats = body.seats !== undefined ? sanitizePositiveInt(body.seats) : existing.seats;
  if (!number) return jsonError("Table number must be a positive integer");
  if (!seats) return jsonError("Seats must be a positive integer");

  if (number !== existing.number) {
    const dup = await queryOne(
      "SELECT id FROM restaurant_tables WHERE number = $1 AND id != $2",
      [number, Number(id)],
    );
    if (dup) return jsonError(`Table number ${number} already exists`, 409);
  }

  const table = await queryOne(
    "UPDATE restaurant_tables SET number=$1, seats=$2 WHERE id=$3 RETURNING *",
    [number, seats, Number(id)],
  );
  return jsonOk(table);
}

export async function DELETE(req: NextRequest, ctx: Ctx) {
  await initDb();
  const auth = await requirePermission(req, "manageTables");
  if (isResponse(auth)) return auth;
  const { id } = await ctx.params;

  const existing = await queryOne<Record<string, unknown>>(
    "SELECT * FROM restaurant_tables WHERE id = $1",
    [Number(id)],
  );
  if (!existing) return jsonError("Table not found", 404);

  if (existing.status !== "available") {
    return jsonError("Cannot delete a table that is not available. Release the table first.", 409);
  }

  const hasOrders = await queryOne(
    "SELECT id FROM kitchen_orders WHERE table_id = $1 AND status != 'completed' LIMIT 1",
    [Number(id)],
  );
  if (hasOrders) {
    return jsonError("Cannot delete a table with active kitchen orders", 409);
  }

  await queryOne(
    "DELETE FROM restaurant_tables WHERE id = $1 RETURNING id",
    [Number(id)],
  );
  return jsonOk({ success: true });
}
