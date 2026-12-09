/**
 * File:        lib/account/export.ts
 * Application: რა ვჭამოთ? (WTI)
 * Author:      Sandro Germanishvili
 * Date:        2026-12-09
 * Version:     v1.0 — v12a
 * Description: "Download my data": everything we hold about one account, as one JSON document.
 *              Used by the user (own session, RLS) and by admin on request (secret key). The
 *              critic sign-up is matched by e-mail and always read with the secret key (that
 *              table has no browser policy).
 */
import "server-only";
import type { SupabaseClient } from "@supabase/supabase-js";
import { serviceClient } from "../supabase/admin.ts";

export async function exportAccount(db: SupabaseClient, userId: string, email: string) {
  const [profile, consents, favorites, events, persona, critic] = await Promise.all([
    db.from("profiles").select("display_name, role, blocked_at, created_at").eq("user_id", userId).maybeSingle(),
    db.from("user_consents").select("purpose, granted, updated_at").eq("user_id", userId),
    db.from("favorites").select("kind, ref, created_at").eq("user_id", userId).order("created_at"),
    db.from("dish_events").select("dish_slug, kind, at").eq("user_id", userId).order("at"),
    db.from("persona_results").select("persona, answers, updated_at").eq("user_id", userId).maybeSingle(),
    serviceClient().from("critic_signups").select("name, email, district, loves, created_at, consent_at").eq("email", email).maybeSingle(),
  ]);
  const failed = [profile, consents, favorites, events, persona, critic].find((r) => r.error);
  if (failed) throw new Error(`export read failed: ${failed.error?.code}`);
  return {
    exported_at: new Date().toISOString(),
    service: "რა ვჭამოთ? (wti-three.vercel.app)",
    account: { email, ...profile.data },
    consents: consents.data, favorites: favorites.data, dish_history: events.data, persona: persona.data, critic_signup: critic.data,
  };
}
