import { NextRequest } from "next/server";
import { query, queryOne, initDb } from "@/lib/db";
import { jsonOk, jsonError, sanitizeString, sanitizeNumber, sanitizePositiveInt } from "@/lib/api-helpers";
import { requireAuth, requirePermission, isResponse } from "@/lib/auth";

export async function GET(req: NextRequest) {
  await initDb();
  const auth = await requireAuth(req);
  if (isResponse(auth)) return auth;
  const products = await query(
    `SELECT p.*,
            c.id AS category_id,
            c.icon AS category_icon,
            c.status AS category_status
     FROM products p
     LEFT JOIN categories c ON p.category_id = c.id
     ORDER BY p.id`,
  );
  return jsonOk({ products });
}

export async function POST(req: NextRequest) {
  await initDb();
  const auth = await requirePermission(req, "manageProducts");
  if (isResponse(auth)) return auth;

  let body: Record<string, unknown>;
  try {
    body = await req.json();
  } catch {
    return jsonError("Invalid JSON body");
  }

  const name = sanitizeString(body.name);
  if (!name) return jsonError("Product name is required");

  const price = sanitizeNumber(body.price);
  if (price <= 0) return jsonError("Price must be positive");

  const category = sanitizeString(body.category) || "Uncategorized";
  const stock = sanitizePositiveInt(body.stock, 0);
  const image = sanitizeString(body.image);
  const purchasePrice = sanitizeNumber(body.purchasePrice);
  const minStock = sanitizePositiveInt(body.minStock, 5);
  const description = sanitizeString(body.description);
  const status = sanitizeString(body.status) || "active";

  const maxRow = await queryOne<{ maxId: number | null }>("SELECT MAX(id) AS max_id FROM products");
  const nextId = ((maxRow?.maxId) || 0) + 1;
  const sku = sanitizeString(body.sku) || `SKU-${String(nextId).padStart(4, "0")}`;

  const existing = await queryOne("SELECT id FROM products WHERE sku = $1", [sku]);
  if (existing) return jsonError("SKU already exists", 409);

  const catRow = await queryOne<{ id: number }>(
    "SELECT id FROM categories WHERE name = $1",
    [category],
  );
  const categoryId = catRow?.id ?? null;

  const product = await queryOne(
    `INSERT INTO products (name, price, category, category_id, stock, image, sku, purchase_price, min_stock, description, status)
     VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11)
     RETURNING *`,
    [name, price, category, categoryId, stock, image, sku, purchasePrice, minStock, description, status],
  );
  return jsonOk(product, 201);
}
