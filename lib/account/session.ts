/**
 * File:        lib/account/session.ts
 * Application: რა ვჭამოთ? (WTI)
 * Author:      Sandro Germanishvili
 * Date:        2026-12-09
 * Version:     v1.0 — v12a user accounts
 * Description: Who is signed in. currentUser() is the one place that reads the session for
 *              ordinary users: getUser() asks Supabase (a forged cookie fails there), then the
 *              profile row says role and block. Reads of the user's own data go through the
 *              user's own client (authClient) so the RLS policies apply; the secret key is
 *              used only for what RLS deliberately forbids (deleting the auth user itself).
 */
import "server-only";
import { redirect } from "next/navigation";
import { authClient } from "../supabase/server.ts";

export type Role = "user" | "critic" | "partner";
export type User = { id: string; email: string; name: string | null; role: Role; blocked: boolean; createdAt: string };

export async function currentUser(): Promise<User | null> {
  const supabase = await authClient();
  const { data, error } = await supabase.auth.getUser();
  if (error || !data.user) return null;
  const { data: p, error: dbError } = await supabase.from("profiles").select("display_name, role, blocked_at, created_at").eq("user_id", data.user.id).maybeSingle();
  if (dbError) throw new Error(`profile read failed: ${dbError.code}`);
  if (!p) throw new Error("profile missing for a signed-in user (trigger on_auth_user_created)");
  return { id: data.user.id, email: data.user.email ?? "", name: p.display_name, role: p.role, blocked: p.blocked_at !== null, createdAt: p.created_at };
}

/** Pages under /account: no session → the sign-in page. */
export async function requireUser(): Promise<User> {
  const u = await currentUser();
  if (!u) redirect("/account/login");
  return u;
}
