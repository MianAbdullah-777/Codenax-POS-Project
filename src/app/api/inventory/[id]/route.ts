import { NextRequest } from "next/server";
import { queryOne, getClient, initDb, toCamelRow } from "@/lib/db";
import { jsonOk, jsonError, sanitizePositiveInt } from "@/lib/api-helpers";
import { requirePermission, isResponse } from "@/lib/auth";

type Ctx = { params: Promise<{ id: string }> };

export async function PATCH(req: NextRequest, ctx: Ctx) {
  await initDb();
  const auth = await requirePermission(req, "inventory");
  if (isResponse(auth)) return auth;
  const { id } = await ctx.params;
  const numId = Number(id);

  const existing = await queryOne<Record<string, unknown>>("SELECT * FROM products WHERE id = $1", [numId]);
  if (!existing) return jsonError("Product not found", 404);

  let body: Record<string, unknown>;
  try {
    body = await req.json();
  } catch {
    return jsonError("Invalid JSON body");
  }

  const client = await getClient();
  try {
    await client.query("BEGIN");

    const { rows: [locked] } = await client.query("SELECT stock FROM products WHERE id = $1 FOR UPDATE", [numId]);
    const previousStock: number = locked.stock;
    let newStock = previousStock;

    if (body.stock !== undefined) {
      newStock = sanitizePositiveInt(body.stock);
    }

    if (body.adjustment !== undefined) {
      const adjustment = Number(body.adjustment);
      if (!Number.isFinite(adjustment)) {
        await client.query("ROLLBACK");
        return jsonError("Invalid adjustment value");
      }
      newStock = Math.max(0, previousStock + adjustment);
    }

    await client.query("UPDATE products SET stock = $1 WHERE id = $2", [newStock, numId]);

    const txType = body.adjustment !== undefined
      ? (Number(body.adjustment) > 0 ? "restock" : "adjustment")
      : "adjustment";

    await client.query(
      `INSERT INTO stock_transactions (product_id, type, quantity, previous_stock, new_stock, notes)
       VALUES ($1, $2, $3, $4, $5, $6)`,
      [numId, txType, Math.abs(newStock - previousStock), previousStock, newStock, "Manual inventory update"],
    );

    await client.query("COMMIT");

    const { rows: [product] } = await client.query("SELECT * FROM products WHERE id = $1", [numId]);
    return jsonOk(toCamelRow(product));
  } catch (e) {
    await client.query("ROLLBACK");
    throw e;
  } finally {
    client.release();
  }
}
