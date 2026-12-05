/**
 * File:        app/admin/actions.ts
 * Application: რა ვჭამოთ? (WTI)
 * Author:      Sandro Germanishvili
 * Date:        2026-12-05
 * Version:     v1.0 — Admin v1 Server Actions
 * Description: Every action: requireAdmin() first (Server Actions are public POST
 *              endpoints — the layout does not protect them), then validate, then
 *              write with the secret key, then audit. Errors come back as a Georgian
 *              message for useActionState; DB error codes are never shown raw.
 */
"use server";

import { redirect } from "next/navigation";
import { headers } from "next/headers";
import { refresh } from "next/cache";
import { audit, requireAdmin } from "@/lib/admin/auth.ts";
import { parseCorrection, parseEmail, parseId, parseReportUpdate, parseVenueId } from "@/lib/admin/validate.ts";
import { authClient } from "@/lib/supabase/server.ts";
import { serviceClient } from "@/lib/supabase/admin.ts";
import { env } from "@/lib/supabase/env.ts";
import { VENUE_FILE } from "@/lib/venue-data.ts";

export type ActionState = { ok: boolean; message: string } | null;
const fail = (message: string): ActionState => ({ ok: false, message });
const done = (message: string): ActionState => { refresh(); return { ok: true, message }; };
const VENUE_IDS = new Set(VENUE_FILE.venues.map((v) => v.id));

/* ── login / logout ─────────────────────────────────────────────────────── */

export async function sendLoginLink(_: ActionState, f: FormData): Promise<ActionState> {
  const email = parseEmail(f);
  if (!email.ok) return fail(email.message);
  const origin = (await headers()).get("origin");
  if (!origin) return fail("ვერ გაიგზავნა");
  const supabase = await authClient();
  // shouldCreateUser:false — the link goes only to existing users; access is still decided by app_admins.
  const { error } = await supabase.auth.signInWithOtp({ email: email.value, options: { shouldCreateUser: false, emailRedirectTo: `${origin}/admin/auth/callback` } });
  if (error && error.status === 429) return fail("ბევრი მცდელობაა — სცადე რამდენიმე წუთში");
  // Same answer whether or not the address exists: no account enumeration.
  return { ok: true, message: "თუ ეს ელფოსტა ადმინისაა, შესვლის ბმული გამოგზავნილია. გახსენი იმავე ბრაუზერში." };
}

export async function signOut() {
  const supabase = await authClient();
  await supabase.auth.signOut();
  redirect("/admin/login");
}

/* ── reports ────────────────────────────────────────────────────────────── */

export async function updateReport(_: ActionState, f: FormData): Promise<ActionState> {
  const admin = await requireAdmin();
  const p = parseReportUpdate(f);
  if (!p.ok) return fail(p.message);
  const db = serviceClient();
  const { data: before } = await db.from("data_reports").select("status,resolution").eq("id", p.value.id).maybeSingle();
  if (!before) return fail("რეპორტი ვერ მოიძებნა");
  const closed = p.value.status === "fixed" || p.value.status === "rejected";
  const { error } = await db.from("data_reports")
    .update({ status: p.value.status, resolution: p.value.resolution, resolved_at: closed ? new Date().toISOString() : null })
    .eq("id", p.value.id);
  if (error) return fail("ვერ შეინახა");
  await audit(admin, "report.update", `data_reports:${p.value.id}`, { before, after: { status: p.value.status, resolution: p.value.resolution } });
  return done("შენახულია");
}

/* ── critics ────────────────────────────────────────────────────────────── */

export async function deleteCritic(_: ActionState, f: FormData): Promise<ActionState> {
  const admin = await requireAdmin();
  const id = parseId(f);
  if (!id.ok) return fail(id.message);
  const db = serviceClient();
  const { data, error } = await db.from("critic_signups").delete().eq("id", id.value).select("id,created_at");
  if (error) return fail("ვერ წაიშალა");
  if (!data?.length) return fail("ჩანაწერი ვერ მოიძებნა");
  // personal data is NOT copied into the audit log — only that a row was deleted
  await audit(admin, "critic.delete", `critic_signups:${id.value}`, { created_at: data[0].created_at });
  return done("წაიშალა");
}

/* ── venue corrections ──────────────────────────────────────────────────── */

export async function saveCorrection(_: ActionState, f: FormData): Promise<ActionState> {
  const admin = await requireAdmin();
  const p = parseCorrection(f, (id) => VENUE_IDS.has(id));
  if (!p.ok) return fail(p.message);
  const db = serviceClient();
  const { data: before } = await db.from("venue_corrections").select("action,cats,reason").eq("venue_id", p.value.venue_id).maybeSingle();
  const today = new Date().toISOString().slice(0, 10);
  const { error } = await db.from("venue_corrections").upsert({
    ...p.value, checked: today, checked_by: admin.email.slice(0, 60) || "admin", updated_at: new Date().toISOString(),
  });
  if (error) return fail("ვერ შეინახა");
  await audit(admin, before ? "correction.update" : "correction.create", `venue:${p.value.venue_id}`, { before, after: p.value });
  return done("შენახულია — საიტზე აისახება „გამოქვეყნების“ შემდეგ");
}

export async function deleteCorrection(_: ActionState, f: FormData): Promise<ActionState> {
  const admin = await requireAdmin();
  const id = parseVenueId(f);
  if (!id.ok) return fail(id.message);
  const db = serviceClient();
  const { data, error } = await db.from("venue_corrections").delete().eq("venue_id", id.value).select("action,cats,reason");
  if (error) return fail("ვერ წაიშალა");
  if (!data?.length) return fail("ჩანაწერი ვერ მოიძებნა");
  await audit(admin, "correction.delete", `venue:${id.value}`, { before: data[0] });
  return done("წაიშალა — საიტზე აისახება „გამოქვეყნების“ შემდეგ");
}

/** Rebuild the site so the build pulls venue_corrections (scripts/pull-corrections.mjs). */
export async function publishCorrections(): Promise<ActionState> {
  const admin = await requireAdmin();
  const res = await fetch(env("VERCEL_DEPLOY_HOOK_URL"), { method: "POST" });
  if (!res.ok) return fail("გამოქვეყნება ვერ დაიწყო");
  await audit(admin, "corrections.publish", "vercel", {});
  return done("გამოქვეყნება დაიწყო — ~1 წუთში საიტზე იქნება");
}
