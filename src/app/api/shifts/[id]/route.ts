import { NextRequest } from "next/server";
import { queryOne, query, initDb } from "@/lib/db";
import { jsonOk, jsonError, sanitizeString, sanitizeNumber } from "@/lib/api-helpers";
import { requirePermission, isResponse } from "@/lib/auth";

type Ctx = { params: Promise<{ id: string }> };

export async function GET(req: NextRequest, ctx: Ctx) {
  await initDb();
  const auth = await requirePermission(req, "shifts");
  if (isResponse(auth)) return auth;
  const { id } = await ctx.params;

  const shift = await queryOne<Record<string, unknown>>(
    `SELECT sh.*, s.email AS staff_email, s.role AS staff_role
     FROM shifts sh INNER JOIN staff s ON sh.staff_id = s.id
     WHERE sh.id = $1`,
    [Number(id)],
  );
  if (!shift) return jsonError("Shift not found", 404);

  const salesData = await queryOne<Record<string, number>>(
    `SELECT
       COALESCE(SUM(total), 0) AS total_sales,
       COUNT(*)::int AS total_orders,
       COALESCE(SUM(CASE WHEN payment_method = 'cash' THEN total ELSE 0 END), 0) AS cash_sales,
       COALESCE(SUM(CASE WHEN payment_method = 'card' THEN total ELSE 0 END), 0) AS card_sales
     FROM orders
     WHERE date_time >= $1 AND ($2::timestamptz IS NULL OR date_time <= $2)
       AND status != 'cancelled'`,
    [shift.startTime, shift.endTime],
  );

  return jsonOk({
    ...shift,
    shiftSales: salesData,
  });
}

export async function PATCH(req: NextRequest, ctx: Ctx) {
  await initDb();
  const auth = await requirePermission(req, "shifts");
  if (isResponse(auth)) return auth;
  const { id } = await ctx.params;

  const existing = await queryOne<Record<string, unknown>>("SELECT * FROM shifts WHERE id = $1", [Number(id)]);
  if (!existing) return jsonError("Shift not found", 404);
  if (existing.status === "completed") return jsonError("Shift is already completed", 409);

  let body: Record<string, unknown>;
  try {
    body = await req.json();
  } catch {
    return jsonError("Invalid JSON body");
  }

  const closingCash = sanitizeNumber(body.closingCash);
  const notes = sanitizeString(body.notes);

  const salesData = await queryOne<Record<string, number>>(
    `SELECT
       COALESCE(SUM(total), 0) AS total_sales,
       COUNT(*)::int AS total_orders,
       COALESCE(SUM(CASE WHEN payment_method = 'cash' THEN total ELSE 0 END), 0) AS cash_sales
     FROM orders
     WHERE date_time >= $1 AND status != 'cancelled'`,
    [existing.startTime],
  );

  const sd = salesData as Record<string, number> | null;
  const totalSales = sd?.totalSales ?? 0;
  const totalOrders = sd?.totalOrders ?? 0;
  const cashSales = sd?.cashSales ?? 0;
  const expectedCash = Number(existing.openingCash) + cashSales;
  const cashDifference = closingCash - expectedCash;

  const shift = await queryOne(
    `UPDATE shifts SET end_time=NOW(), closing_cash=$1, expected_cash=$2, cash_difference=$3,
     total_sales=$4, total_orders=$5, notes=$6, status='completed'
     WHERE id=$7 RETURNING *`,
    [closingCash, expectedCash, cashDifference, totalSales, totalOrders, notes, Number(id)],
  );
  return jsonOk(shift);
}
