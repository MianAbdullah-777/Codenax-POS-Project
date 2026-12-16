import { NextRequest } from "next/server";
import { query, queryOne, initDb } from "@/lib/db";
import { jsonOk, jsonError, sanitizeString } from "@/lib/api-helpers";
import { requireAuth, requirePermission, isResponse } from "@/lib/auth";

type Ctx = { params: Promise<{ id: string }> };

export async function GET(req: NextRequest, ctx: Ctx) {
  await initDb();
  const auth = await requireAuth(req);
  if (isResponse(auth)) return auth;
  const { id } = await ctx.params;
  const category = await queryOne("SELECT * FROM categories WHERE id = $1", [Number(id)]);
  if (!category) return jsonError("Category not found", 404);
  return jsonOk(category);
}

export async function PUT(req: NextRequest, ctx: Ctx) {
  await initDb();
  const auth = await requirePermission(req, "manageCategories");
  if (isResponse(auth)) return auth;
  const { id } = await ctx.params;

  const existing = await queryOne<Record<string, unknown>>("SELECT * FROM categories WHERE id = $1", [Number(id)]);
  if (!existing) return jsonError("Category not found", 404);

  let body: Record<string, unknown>;
  try {
    body = await req.json();
  } catch {
    return jsonError("Invalid JSON body");
  }

  const name = body.name !== undefined ? sanitizeString(body.name) : existing.name;
  const icon = body.icon !== undefined ? sanitizeString(body.icon) : existing.icon;
  const description = body.description !== undefined ? sanitizeString(body.description) : existing.description;
  const image = body.image !== undefined ? sanitizeString(body.image) : existing.image;
  const status = body.status !== undefined ? sanitizeString(body.status) : existing.status;

  if (body.name !== undefined) {
    const dup = await queryOne("SELECT id FROM categories WHERE name = $1 AND id != $2", [name, Number(id)]);
    if (dup) return jsonError("Category name already exists", 409);
  }

  const category = await queryOne(
    `UPDATE categories SET name=$1, icon=$2, description=$3, image=$4, status=$5
     WHERE id=$6 RETURNING *`,
    [name, icon, description, image, status, Number(id)],
  );

  if (body.name !== undefined && name !== existing.name) {
    await query(
      "UPDATE products SET category = $1 WHERE category_id = $2",
      [name, Number(id)],
    );
    await query(
      "UPDATE products SET category = $1 WHERE category = $2 AND category_id IS NULL",
      [name, existing.name],
    );
  }

  return jsonOk(category);
}

export async function DELETE(req: NextRequest, ctx: Ctx) {
  await initDb();
  const auth = await requirePermission(req, "manageCategories");
  if (isResponse(auth)) return auth;
  const { id } = await ctx.params;

  const existing = await queryOne<Record<string, unknown>>("SELECT * FROM categories WHERE id = $1", [Number(id)]);
  if (!existing) return jsonError("Category not found", 404);

  const usedBy = await queryOne<{ count: number }>(
    "SELECT COUNT(*)::int AS count FROM products WHERE category_id = $1 OR (category_id IS NULL AND category = $2)",
    [Number(id), existing.name],
  );
  if (usedBy && usedBy.count > 0) return jsonError("Cannot delete category that has products", 409);

  await query("DELETE FROM categories WHERE id = $1", [Number(id)]);
  return jsonOk({ success: true });
}
