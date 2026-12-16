import { NextRequest } from "next/server";
import { queryOne, initDb } from "@/lib/db";
import { jsonOk, jsonError, sanitizeString } from "@/lib/api-helpers";
import { getSupabaseServer } from "@/lib/supabase/server";
import { requirePermission, isResponse } from "@/lib/auth";

export async function POST(req: NextRequest) {
  await initDb();
  const auth = await requirePermission(req, "manageStaff");
  if (isResponse(auth)) return auth;

  let body: Record<string, unknown>;
  try {
    body = await req.json();
  } catch {
    return jsonError("Invalid JSON body");
  }

  const name = sanitizeString(body.name);
  if (!name) return jsonError("Name is required");

  const email = sanitizeString(body.email);
  if (!email) return jsonError("Email is required");

  const password = sanitizeString(body.password);
  if (!password || password.length < 6) return jsonError("Password must be at least 6 characters");

  const role = sanitizeString(body.role) || "cashier";
  const phone = sanitizeString(body.phone);

  const existing = await queryOne("SELECT id FROM staff WHERE email = $1", [email]);
  if (existing) return jsonError("Email already exists", 409);

  const supabase = getSupabaseServer();

  const { data: authData, error: authError } = await supabase.auth.admin.createUser({
    email,
    password,
    email_confirm: true,
    user_metadata: { name, role },
  });

  if (authError) return jsonError(authError.message, 400);

  const roleRow = await queryOne<{ id: number }>(
    "SELECT id FROM roles WHERE name = $1",
    [role],
  );

  const member = await queryOne(
    `INSERT INTO staff (name, email, role, role_id, phone, status, auth_id, password_hash)
     VALUES ($1, $2, $3, $4, $5, 'active', $6, '')
     RETURNING id, name, email, role, role_id, phone, status, auth_id, created_at`,
    [name, email, role, roleRow?.id ?? null, phone, authData.user.id],
  );

  return jsonOk(member, 201);
}
