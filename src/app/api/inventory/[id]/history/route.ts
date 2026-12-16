import { NextRequest } from "next/server";
import { query, queryOne, initDb } from "@/lib/db";
import { jsonOk, jsonError } from "@/lib/api-helpers";
import { requirePermission, isResponse } from "@/lib/auth";

type Ctx = { params: Promise<{ id: string }> };

export async function GET(req: NextRequest, ctx: Ctx) {
  await initDb();
  const auth = await requirePermission(req, "inventory");
  if (isResponse(auth)) return auth;
  const { id } = await ctx.params;
  const numId = Number(id);

  const product = await queryOne(
    `SELECT p.id, p.name, p.sku, p.stock, p.min_stock, p.category,
            c.icon AS category_icon
     FROM products p
     LEFT JOIN categories c ON p.category_id = c.id
     WHERE p.id = $1`,
    [numId],
  );
  if (!product) return jsonError("Product not found", 404);

  const transactions = await query(
    `SELECT st.*,
            o.invoice_number,
            o.date_time AS order_date
     FROM stock_transactions st
     LEFT JOIN orders o ON st.order_id = o.id
     WHERE st.product_id = $1
     ORDER BY st.created_at DESC
     LIMIT 100`,
    [numId],
  );

  const stats = await queryOne(
    `SELECT
       SUM(CASE WHEN type = 'sale' THEN quantity ELSE 0 END)::int AS total_sold,
       SUM(CASE WHEN type = 'restock' THEN quantity ELSE 0 END)::int AS total_restocked,
       SUM(CASE WHEN type = 'adjustment' THEN quantity ELSE 0 END)::int AS total_adjusted,
       SUM(CASE WHEN type = 'return' THEN quantity ELSE 0 END)::int AS total_returned,
       COUNT(*)::int AS transaction_count
     FROM stock_transactions
     WHERE product_id = $1`,
    [numId],
  );

  return jsonOk({ product, transactions, stats });
}
