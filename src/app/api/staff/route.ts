import { NextRequest } from "next/server";
import { query, queryOne, initDb } from "@/lib/db";
import { jsonOk, jsonError, sanitizeString } from "@/lib/api-helpers";
import { getSupabaseServer } from "@/lib/supabase/server";
import { requirePermission, isResponse } from "@/lib/auth";
import bcrypt from "bcryptjs";

export async function GET(req: NextRequest) {
  await initDb();
  const auth = await requirePermission(req, "staff");
  if (isResponse(auth)) return auth;

  const staff = await query(
    `SELECT s.id, s.name, s.email, s.role, s.phone, s.status, s.created_at,
            s.role_id, s.auth_id,
            r.name AS role_name, r.description AS role_description, r.permissions
     FROM staff s
     LEFT JOIN roles r ON s.role_id = r.id
     ORDER BY s.id`,
  );
  return jsonOk({ staff });
}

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
  if (!name) return jsonError("Staff name is required");

  const email = sanitizeString(body.email);
  if (!email) return jsonError("Email is required");

  const role = sanitizeString(body.role) || "cashier";
  const phone = sanitizeString(body.phone);
  const status = sanitizeString(body.status) || "active";

  const existing = await queryOne("SELECT id FROM staff WHERE email = $1", [email]);
  if (existing) return jsonError("Email already exists", 409);

  const roleRow = await queryOne<{ id: number }>(
    "SELECT id FROM roles WHERE name = $1",
    [role],
  );

  let authId: string | null = null;
  let passwordHash = "";
  if (body.password && typeof body.password === "string") {
    try {
      const supabase = getSupabaseServer();
      const { data: authData, error: authError } = await supabase.auth.admin.createUser({
        email,
        password: body.password,
        email_confirm: true,
        user_metadata: { name, role },
      });
      if (!authError && authData.user) {
        authId = authData.user.id;
      }
    } catch {
      // Supabase Auth not configured — hash locally with bcrypt
    }
    if (!authId) {
      passwordHash = await bcrypt.hash(body.password as string, 10);
    }
  }

  const member = await queryOne(
    `INSERT INTO staff (name, email, role, role_id, phone, status, auth_id, password_hash)
     VALUES ($1, $2, $3, $4, $5, $6, $7, $8)
     RETURNING id, name, email, role, role_id, phone, status, auth_id, created_at`,
    [name, email, role, roleRow?.id ?? null, phone, status, authId, passwordHash],
  );
  return jsonOk(member, 201);
}
