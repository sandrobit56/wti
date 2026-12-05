/**
 * File:        lib/supabase/env.ts
 * Application: რა ვჭამოთ? (WTI)
 * Author:      Sandro Germanishvili
 * Date:        2026-12-05
 * Version:     v1.0
 * Description: Server-only env reads for Supabase. Fail fast: a missing variable
 *              throws with its name instead of producing a half-working client.
 *              None of these are NEXT_PUBLIC_ — the browser never talks to Supabase.
 */
import "server-only";

export function env(name: "SUPABASE_URL" | "SUPABASE_PUBLISHABLE_KEY" | "SUPABASE_SECRET_KEY" | "VERCEL_DEPLOY_HOOK_URL"): string {
  const v = process.env[name];
  if (!v) throw new Error(`Missing env ${name}`);
  return v;
}
