import { NextRequest } from "next/server";
import { query, queryOne, initDb } from "@/lib/db";
import { jsonOk, jsonError, sanitizeString } from "@/lib/api-helpers";
import { getSupabaseServer } from "@/lib/supabase/server";
import { requirePermission, isResponse, staffHasPermission } from "@/lib/auth";
import bcrypt from "bcryptjs";

type Ctx = { params: Promise<{ id: string }> };

export async function GET(req: NextRequest, ctx: Ctx) {
  await initDb();
  const auth = await requirePermission(req, "staff");
  if (isResponse(auth)) return auth;
  const { id } = await ctx.params;
  const member = await queryOne(
    `SELECT s.id, s.name, s.email, s.role, s.phone, s.status, s.created_at,
            s.role_id, s.auth_id,
            r.name AS role_name, r.description AS role_description, r.permissions
     FROM staff s
     LEFT JOIN roles r ON s.role_id = r.id
     WHERE s.id = $1`,
    [Number(id)],
  );
  if (!member) return jsonError("Staff member not found", 404);
  return jsonOk(member);
}

export async function PUT(req: NextRequest, ctx: Ctx) {
  await initDb();
  const auth = await requirePermission(req, "manageStaff");
  if (isResponse(auth)) return auth;

  const { id } = await ctx.params;
  const targetId = Number(id);

  const existing = await queryOne<Record<string, unknown>>("SELECT * FROM staff WHERE id = $1", [targetId]);
  if (!existing) return jsonError("Staff member not found", 404);

  let body: Record<string, unknown>;
  try {
    body = await req.json();
  } catch {
    return jsonError("Invalid JSON body");
  }

  const name = body.name !== undefined ? sanitizeString(body.name) : existing.name;
  const email = body.email !== undefined ? sanitizeString(body.email) : existing.email;
  const role = body.role !== undefined ? sanitizeString(body.role) : existing.role;
  const phone = body.phone !== undefined ? sanitizeString(body.phone) : existing.phone;
  const status = body.status !== undefined ? sanitizeString(body.status) : existing.status;

  // Self-escalation prevention
  if (body.role !== undefined && auth) {
    const isSelf = auth.id === targetId;
    if (isSelf && role !== existing.role) {
      return jsonError("You cannot change your own role", 403);
    }
    if (role === "admin" && auth.role !== "admin") {
      return jsonError("Only admins can assign the admin role", 403);
    }
  }

  // Prevent non-admins from deactivating admins
  if (body.status !== undefined && status === "inactive" && existing.role === "admin" && auth && auth.role !== "admin") {
    return jsonError("Only admins can deactivate admin accounts", 403);
  }

  if (body.email !== undefined) {
    const dup = await queryOne("SELECT id FROM staff WHERE email = $1 AND id != $2", [email, targetId]);
    if (dup) return jsonError("Email already exists", 409);
  }

  let roleId = existing.roleId;
  if (body.role !== undefined) {
    const roleRow = await queryOne<{ id: number }>(
      "SELECT id FROM roles WHERE name = $1",
      [role],
    );
    roleId = roleRow?.id ?? existing.roleId;
  }

  if (body.password && typeof body.password === "string") {
    if (existing.authId) {
      try {
        const supabase = getSupabaseServer();
        await supabase.auth.admin.updateUserById(existing.authId as string, {
          password: body.password,
        });
      } catch {
        // Supabase Auth not configured — hash locally
        const hash = await bcrypt.hash(body.password as string, 10);
        await queryOne("UPDATE staff SET password_hash = $1 WHERE id = $2", [hash, targetId]);
      }
    } else {
      const hash = await bcrypt.hash(body.password as string, 10);
      await queryOne("UPDATE staff SET password_hash = $1 WHERE id = $2", [hash, targetId]);
    }
  }

  if (body.email !== undefined && existing.authId) {
    try {
      const supabase = getSupabaseServer();
      await supabase.auth.admin.updateUserById(existing.authId as string, {
        email: email as string,
      });
    } catch {
      // Supabase Auth not configured
    }
  }

  const member = await queryOne(
    `UPDATE staff SET name=$1, email=$2, role=$3, role_id=$4, phone=$5, status=$6
     WHERE id=$7
     RETURNING id, name, email, role, role_id, phone, status, auth_id, created_at`,
    [name, email, role, roleId, phone, status, Number(id)],
  );
  return jsonOk(member);
}

export async function DELETE(req: NextRequest, ctx: Ctx) {
  await initDb();
  const auth = await requirePermission(req, "manageStaff");
  if (isResponse(auth)) return auth;

  const { id } = await ctx.params;

  if (Number(id) === 1) return jsonError("Cannot delete the default admin", 403);

  // Prevent deleting yourself
  if (auth && auth.id === Number(id)) {
    return jsonError("You cannot delete your own account", 403);
  }

  const existing = await queryOne<Record<string, unknown>>("SELECT id, auth_id FROM staff WHERE id = $1", [Number(id)]);
  if (!existing) return jsonError("Staff member not found", 404);

  if (existing.authId) {
    try {
      const supabase = getSupabaseServer();
      await supabase.auth.admin.deleteUser(existing.authId as string);
    } catch {
      // Supabase Auth not configured
    }
  }

  await query("DELETE FROM staff WHERE id = $1", [Number(id)]);
  return jsonOk({ success: true });
}
