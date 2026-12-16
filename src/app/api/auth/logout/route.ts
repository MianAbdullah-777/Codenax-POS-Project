import { NextRequest } from "next/server";
import { jsonOk, jsonError } from "@/lib/api-helpers";
import { getSupabaseServer } from "@/lib/supabase/server";

export async function POST(req: NextRequest) {
  const authHeader = req.headers.get("authorization");
  if (!authHeader?.startsWith("Bearer ")) {
    return jsonOk({ success: true });
  }

  try {
    const supabase = getSupabaseServer();
    const token = authHeader.slice(7);
    const { data: { user } } = await supabase.auth.getUser(token);
    if (user) {
      await supabase.auth.admin.signOut(token);
    }
  } catch {
    // Supabase not configured or token already invalid
  }

  return jsonOk({ success: true });
}
