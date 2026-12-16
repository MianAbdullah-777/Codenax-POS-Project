import { NextRequest } from "next/server";
import { query, initDb } from "@/lib/db";
import { jsonOk } from "@/lib/api-helpers";
import { requireAuth, isResponse } from "@/lib/auth";

export async function GET(req: NextRequest) {
  await initDb();
  const auth = await requireAuth(req);
  if (isResponse(auth)) return auth;

  const roles = await query("SELECT * FROM roles ORDER BY id");
  return jsonOk({ roles });
}
