import { NextRequest } from "next/server";
import { queryOne, initDb } from "@/lib/db";
import { jsonOk, jsonError } from "@/lib/api-helpers";
import { getSupabaseServer } from "@/lib/supabase/server";

export async function GET(req: NextRequest) {
  await initDb();

  const authHeader = req.headers.get("authorization");
  if (!authHeader?.startsWith("Bearer ")) {
    return jsonError("Missing or invalid authorization header", 401);
  }

  const token = authHeader.slice(7);
  const supabase = getSupabaseServer();

  const { data: { user }, error } = await supabase.auth.getUser(token);
  if (error || !user) return jsonError("Invalid or expired token", 401);

  const staff = await queryOne(
    `SELECT s.id, s.name, s.email, s.role, s.phone, s.status, s.auth_id,
            s.role_id, r.name AS role_name, r.description AS role_description,
            r.permissions
     FROM staff s
     LEFT JOIN roles r ON s.role_id = r.id
     WHERE s.auth_id = $1`,
    [user.id],
  );

  if (!staff) return jsonError("No staff profile linked to this account", 403);

  return jsonOk(staff);
}
