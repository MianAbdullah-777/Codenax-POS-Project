import { NextRequest } from "next/server";
import { queryOne, initDb } from "@/lib/db";
import { jsonError } from "@/lib/api-helpers";
import { getSupabaseServer } from "@/lib/supabase/server";
import type { PermissionKey } from "@/types";

export interface AuthStaff {
  id: number;
  name: string;
  email: string;
  role: string;
  roleId: number | null;
  authId: string;
  status: string;
  permissions: Record<string, boolean> | null;
}

function isSupabaseConfigured(): boolean {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !key) return false;
  if (url.includes("YOUR_PROJECT_REF") || key === "your-anon-key-here") return false;
  return true;
}

export async function getAuthStaff(req: NextRequest): Promise<AuthStaff | null> {
  if (!isSupabaseConfigured()) return null;

  const authHeader = req.headers.get("authorization");
  if (!authHeader?.startsWith("Bearer ")) return null;

  const token = authHeader.slice(7);
  const supabase = getSupabaseServer();
  const { data: { user }, error } = await supabase.auth.getUser(token);
  if (error || !user) return null;

  await initDb();
  const staff = await queryOne<AuthStaff>(
    `SELECT s.id, s.name, s.email, s.role, s.role_id, s.auth_id, s.status,
            r.permissions
     FROM staff s
     LEFT JOIN roles r ON s.role_id = r.id
     WHERE s.auth_id = $1`,
    [user.id],
  );

  return staff ?? null;
}

export function staffHasPermission(staff: AuthStaff, perm: PermissionKey): boolean {
  if (staff.permissions) {
    return !!staff.permissions[perm];
  }
  return staff.role === "admin";
}

export async function requireAuth(req: NextRequest): Promise<AuthStaff | Response> {
  if (!isSupabaseConfigured()) {
    return null as unknown as AuthStaff;
  }

  const staff = await getAuthStaff(req);
  if (!staff) {
    return jsonError("Authentication required", 401);
  }
  if (staff.status !== "active") {
    return jsonError("Account is inactive", 403);
  }
  return staff;
}

export async function requirePermission(
  req: NextRequest,
  perm: PermissionKey,
): Promise<AuthStaff | Response> {
  const result = await requireAuth(req);
  if (result instanceof Response) return result;
  if (result === null) return null as unknown as AuthStaff;

  if (!staffHasPermission(result, perm)) {
    return jsonError(`Permission denied: ${perm}`, 403);
  }
  return result;
}

export function isResponse(value: unknown): value is Response {
  return value instanceof Response;
}
