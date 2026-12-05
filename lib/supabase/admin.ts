/**
 * File:        lib/supabase/admin.ts
 * Application: რა ვჭამოთ? (WTI)
 * Author:      Sandro Germanishvili
 * Date:        2026-12-05
 * Version:     v1.0
 * Description: Secret-key client — bypasses RLS. ONLY for code that has already
 *              passed requireAdmin() (lib/admin/auth.ts) or for fixed server writes
 *              (reports/critics routes). Never import from a Client Component.
 */
import "server-only";
import { createClient } from "@supabase/supabase-js";
import { env } from "./env.ts";

export function serviceClient() {
  return createClient(env("SUPABASE_URL"), env("SUPABASE_SECRET_KEY"), {
    auth: { persistSession: false, autoRefreshToken: false },
  });
}
