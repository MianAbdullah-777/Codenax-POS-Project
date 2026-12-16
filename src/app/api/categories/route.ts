import { NextRequest } from "next/server";
import { query, queryOne, initDb } from "@/lib/db";
import { jsonOk, jsonError, sanitizeString } from "@/lib/api-helpers";
import { requireAuth, requirePermission, isResponse } from "@/lib/auth";

export async function GET(req: NextRequest) {
  await initDb();
  const auth = await requireAuth(req);
  if (isResponse(auth)) return auth;
  const categories = await query("SELECT * FROM categories ORDER BY id");
  return jsonOk({ categories });
}

export async function POST(req: NextRequest) {
  await initDb();
  const auth = await requirePermission(req, "manageCategories");
  if (isResponse(auth)) return auth;

  let body: Record<string, unknown>;
  try {
    body = await req.json();
  } catch {
    return jsonError("Invalid JSON body");
  }

  const name = sanitizeString(body.name);
  if (!name) return jsonError("Category name is required");

  const icon = sanitizeString(body.icon) || "📦";
  const description = sanitizeString(body.description);
  const image = sanitizeString(body.image);
  const status = sanitizeString(body.status) || "active";

  const existing = await queryOne("SELECT id FROM categories WHERE name = $1", [name]);
  if (existing) return jsonError("Category already exists", 409);

  const category = await queryOne(
    `INSERT INTO categories (name, icon, description, image, status)
     VALUES ($1, $2, $3, $4, $5) RETURNING *`,
    [name, icon, description, image, status],
  );
  return jsonOk(category, 201);
}
