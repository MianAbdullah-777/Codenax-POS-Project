import { NextRequest } from "next/server";
import { queryOne, initDb } from "@/lib/db";
import { jsonOk, jsonError, sanitizeString } from "@/lib/api-helpers";
import { getSupabaseServer } from "@/lib/supabase/server";

export async function POST(req: NextRequest) {
  await initDb();

  let body: Record<string, unknown>;
  try {
    body = await req.json();
  } catch {
    return jsonError("Invalid JSON body");
  }

  const email = sanitizeString(body.email);
  const password = sanitizeString(body.password);
  if (!email || !password) return jsonError("Email and password are required");

  const supabase = getSupabaseServer();

  const { data, error } = await supabase.auth.signInWithPassword({
    email,
    password,
  });

  if (error) return jsonError("Invalid email or password", 401);

  const staff = await queryOne(
    `SELECT s.id, s.name, s.email, s.role, s.phone, s.status, s.auth_id,
            s.role_id, r.name AS role_name, r.permissions
     FROM staff s
     LEFT JOIN roles r ON s.role_id = r.id
     WHERE s.auth_id = $1`,
    [data.user.id],
  );

  if (!staff) return jsonError("No staff profile linked to this account", 403);

  const staffRecord = staff as Record<string, unknown>;
  if (staffRecord.status === "inactive") return jsonError("Account is inactive", 403);

  return jsonOk({
    user: staff,
    session: {
      accessToken: data.session.access_token,
      refreshToken: data.session.refresh_token,
      expiresAt: data.session.expires_at,
    },
  });
}
