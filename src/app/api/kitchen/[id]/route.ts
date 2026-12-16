import { NextRequest } from "next/server";
import { query, queryOne, initDb } from "@/lib/db";
import { jsonOk, jsonError, sanitizeString } from "@/lib/api-helpers";
import { requirePermission, isResponse } from "@/lib/auth";

type Ctx = { params: Promise<{ id: string }> };

export async function PATCH(req: NextRequest, ctx: Ctx) {
  await initDb();
  const auth = await requirePermission(req, "kitchen");
  if (isResponse(auth)) return auth;
  const { id } = await ctx.params;

  const existing = await queryOne("SELECT * FROM kitchen_orders WHERE id = $1", [Number(id)]);
  if (!existing) return jsonError("Kitchen order not found", 404);

  let body: Record<string, unknown>;
  try {
    body = await req.json();
  } catch {
    return jsonError("Invalid JSON body");
  }

  const status = sanitizeString(body.status);
  if (!status) return jsonError("Status is required");

  const validStatuses = ["new", "preparing", "ready", "completed"];
  if (!validStatuses.includes(status)) return jsonError("Invalid status");

  const transitions: Record<string, string[]> = {
    new: ["preparing"],
    preparing: ["ready"],
    ready: ["completed"],
    completed: [],
  };
  const currentStatus = (existing as Record<string, unknown>).status as string;
  const allowed = transitions[currentStatus] || [];
  if (!allowed.includes(status)) {
    return jsonError(
      `Invalid transition: cannot move from '${currentStatus}' to '${status}'. Allowed: ${allowed.join(", ") || "none"}`,
    );
  }

  const order = await queryOne(
    "UPDATE kitchen_orders SET status=$1, updated_at=NOW() WHERE id=$2 RETURNING *",
    [status, Number(id)],
  );
  const items = await query(
    `SELECT koi.*,
            p.sku AS product_sku,
            p.image AS product_image
     FROM kitchen_order_items koi
     LEFT JOIN products p ON koi.product_id = p.id
     WHERE koi.kitchen_order_id = $1`,
    [Number(id)],
  );
  return jsonOk({ ...order, items });
}
