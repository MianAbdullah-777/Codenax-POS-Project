import { NextRequest } from "next/server";
import { query, initDb } from "@/lib/db";
import { jsonOk } from "@/lib/api-helpers";
import { requirePermission, isResponse } from "@/lib/auth";

export async function GET(req: NextRequest) {
  await initDb();
  const auth = await requirePermission(req, "inventory");
  if (isResponse(auth)) return auth;
  const products = await query(
    `SELECT p.id, p.name, p.category, p.stock, p.min_stock, p.sku, p.price, p.status,
            p.category_id,
            c.icon AS category_icon,
            COALESCE(tx.last_restock, p.created_at) AS last_restock,
            COALESCE(tx.total_sold, 0)::int AS total_sold
     FROM products p
     LEFT JOIN categories c ON p.category_id = c.id
     LEFT JOIN (
       SELECT product_id,
              MAX(CASE WHEN type = 'restock' THEN created_at END) AS last_restock,
              SUM(CASE WHEN type = 'sale' THEN quantity ELSE 0 END)::int AS total_sold
       FROM stock_transactions
       GROUP BY product_id
     ) tx ON p.id = tx.product_id
     ORDER BY p.id`,
  );
  return jsonOk({ products });
}
