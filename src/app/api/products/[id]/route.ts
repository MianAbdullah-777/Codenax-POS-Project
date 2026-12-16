import { NextRequest } from "next/server";
import { query, queryOne, initDb } from "@/lib/db";
import { jsonOk, jsonError, sanitizeString, sanitizeNumber, sanitizePositiveInt } from "@/lib/api-helpers";
import { requireAuth, requirePermission, isResponse } from "@/lib/auth";

type Ctx = { params: Promise<{ id: string }> };

export async function GET(req: NextRequest, ctx: Ctx) {
  await initDb();
  const auth = await requireAuth(req);
  if (isResponse(auth)) return auth;
  const { id } = await ctx.params;
  const product = await queryOne(
    `SELECT p.*,
            c.id AS category_id,
            c.icon AS category_icon,
            c.name AS category_name,
            c.status AS category_status
     FROM products p
     LEFT JOIN categories c ON p.category_id = c.id
     WHERE p.id = $1`,
    [Number(id)],
  );
  if (!product) return jsonError("Product not found", 404);
  return jsonOk(product);
}

export async function PUT(req: NextRequest, ctx: Ctx) {
  await initDb();
  const auth = await requirePermission(req, "manageProducts");
  if (isResponse(auth)) return auth;
  const { id } = await ctx.params;

  const existing = await queryOne<Record<string, unknown>>("SELECT * FROM products WHERE id = $1", [Number(id)]);
  if (!existing) return jsonError("Product not found", 404);

  let body: Record<string, unknown>;
  try {
    body = await req.json();
  } catch {
    return jsonError("Invalid JSON body");
  }

  const name = body.name !== undefined ? sanitizeString(body.name) : existing.name;
  const price = body.price !== undefined ? sanitizeNumber(body.price) : existing.price;
  const category = body.category !== undefined ? sanitizeString(body.category) : existing.category;
  const stock = body.stock !== undefined ? sanitizePositiveInt(body.stock) : existing.stock;
  const image = body.image !== undefined ? sanitizeString(body.image) : existing.image;
  const sku = body.sku !== undefined ? sanitizeString(body.sku) : existing.sku;
  const purchasePrice = body.purchasePrice !== undefined ? sanitizeNumber(body.purchasePrice) : existing.purchasePrice;
  const minStock = body.minStock !== undefined ? sanitizePositiveInt(body.minStock) : existing.minStock;
  const description = body.description !== undefined ? sanitizeString(body.description) : existing.description;
  const status = body.status !== undefined ? sanitizeString(body.status) : existing.status;

  let categoryId = existing.categoryId;
  if (body.category !== undefined) {
    const catRow = await queryOne<{ id: number }>(
      "SELECT id FROM categories WHERE name = $1",
      [category],
    );
    categoryId = catRow?.id ?? null;
  }

  const product = await queryOne(
    `UPDATE products SET name=$1, price=$2, category=$3, category_id=$4, stock=$5, image=$6, sku=$7,
     purchase_price=$8, min_stock=$9, description=$10, status=$11, updated_at=NOW()
     WHERE id=$12 RETURNING *`,
    [name, price, category, categoryId, stock, image, sku, purchasePrice, minStock, description, status, Number(id)],
  );
  return jsonOk(product);
}

export async function DELETE(req: NextRequest, ctx: Ctx) {
  await initDb();
  const auth = await requirePermission(req, "manageProducts");
  if (isResponse(auth)) return auth;
  const { id } = await ctx.params;

  const existing = await queryOne("SELECT id FROM products WHERE id = $1", [Number(id)]);
  if (!existing) return jsonError("Product not found", 404);

  await query("DELETE FROM products WHERE id = $1", [Number(id)]);
  return jsonOk({ success: true });
}
