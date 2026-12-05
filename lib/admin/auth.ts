/**
 * File:        lib/admin/auth.ts
 * Application: რა ვჭამოთ? (WTI)
 * Author:      Sandro Germanishvili
 * Date:        2026-12-05
 * Version:     v1.0 — Data Access Layer for /admin
 * Description: requireAdmin() is the ONLY gate. Call it at the top of every admin
 *              page body and every admin Server Action (Next docs: Proxy and layouts
 *              are not a security boundary). getUser() asks Supabase Auth itself, so a
 *              revoked session stops working at once; then the user must be listed in
 *              app_admins. Anything else → /admin/login.
 */
import "server-only";
import { redirect } from "next/navigation";
import { authClient } from "../supabase/server.ts";
import { serviceClient } from "../supabase/admin.ts";

export type Admin = { id: string; email: string };

export async function requireAdmin(): Promise<Admin> {
  const supabase = await authClient();
  const { data, error } = await supabase.auth.getUser();
  if (error || !data.user) redirect("/admin/login");
  const { data: row, error: dbError } = await serviceClient().from("app_admins").select("user_id").eq("user_id", data.user.id).maybeSingle();
  if (dbError) throw new Error(`admin check failed: ${dbError.code}`);
  if (!row) redirect("/admin/login?denied=1");
  return { id: data.user.id, email: data.user.email ?? "" };
}

/** Record an admin change. Throws if the log can't be written — no silent unaudited edits. */
export async function audit(actor: Admin, action: string, target: string, detail: Record<string, unknown> = {}) {
  const { error } = await serviceClient().from("admin_audit").insert({ actor: actor.id, action, target, detail });
  if (error) throw new Error(`audit failed: ${error.code}`);
}
