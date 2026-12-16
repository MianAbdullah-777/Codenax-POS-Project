import { NextRequest } from "next/server";
import { query, queryOne, initDb } from "@/lib/db";
import { jsonOk, jsonError, sanitizeString, sanitizeNumber, sanitizePositiveInt } from "@/lib/api-helpers";
import { requirePermission, isResponse } from "@/lib/auth";

export async function GET(req: NextRequest) {
  await initDb();
  const auth = await requirePermission(req, "shifts");
  if (isResponse(auth)) return auth;
  const shifts = await query(
    `SELECT sh.*,
            s.email AS staff_email,
            s.role AS staff_role
     FROM shifts sh
     INNER JOIN staff s ON sh.staff_id = s.id
     ORDER BY sh.id DESC`,
  );
  return jsonOk({ shifts });
}

export async function POST(req: NextRequest) {
  await initDb();
  const auth = await requirePermission(req, "shifts");
  if (isResponse(auth)) return auth;

  let body: Record<string, unknown>;
  try {
    body = await req.json();
  } catch {
    return jsonError("Invalid JSON body");
  }

  const staffId = sanitizePositiveInt(body.staffId);
  if (!staffId) return jsonError("Staff ID is required");

  const staffName = sanitizeString(body.staffName);
  if (!staffName) return jsonError("Staff name is required");

  const openingCash = sanitizeNumber(body.openingCash);

  const activeShift = await queryOne("SELECT id FROM shifts WHERE status = 'active'");
  if (activeShift) return jsonError("There is already an active shift", 409);

  const shift = await queryOne(
    `INSERT INTO shifts (staff_id, staff_name, opening_cash, status)
     VALUES ($1, $2, $3, 'active')
     RETURNING *`,
    [staffId, staffName, openingCash],
  );
  return jsonOk(shift, 201);
}
