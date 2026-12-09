/**
 * File:        app/admin/actions.ts
 * Application: რა ვჭამოთ? (WTI)
 * Author:      Sandro Germanishvili
 * Date:        2026-12-05
 * Version:     v1.2 — users (v12a): role, block/unblock, delete — never on an admin account;
 *              v1.1 — password sign-in (no e-mail → no Supabase e-mail rate limit) + change password;
 *              was v1.0 — magic link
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
import { parseCorrection, parseEmail, parseId, parseNewPassword, parseReportUpdate, parseRole, parseUserId, parseVenueId } from "@/lib/admin/validate.ts";
import { rateLimiter } from "@/lib/security.ts";
import { authClient } from "@/lib/supabase/server.ts";
import { serviceClient } from "@/lib/supabase/admin.ts";
import { env } from "@/lib/supabase/env.ts";
import { VENUE_FILE } from "@/lib/venue-data.ts";

export type ActionState = { ok: boolean; message: string } | null;
const fail = (message: string): ActionState => ({ ok: false, message });
const done = (message: string): ActionState => { refresh(); return { ok: true, message }; };
const VENUE_IDS = new Set(VENUE_FILE.venues.map((v) => v.id));

/* ── sign-in / sign-out / password ───────────────────────────────────────── */

const loginLimit = rateLimiter(5);   // per IP per minute, on top of Supabase's own limits

export async function signInWithPassword(_: ActionState, f: FormData): Promise<ActionState> {
  const ip = (await headers()).get("x-forwarded-for")?.split(",")[0].trim() || "unknown";
  if (loginLimit(ip)) return fail("ბევრი მცდელობაა — სცადე ერთ წუთში");
  const email = parseEmail(f);
  const password = f.get("password");
  if (!email.ok || typeof password !== "string" || !password) return fail("ჩაწერე ელფოსტა და პაროლი");
  const supabase = await authClient();
  const { error } = await supabase.auth.signInWithPassword({ email: email.value, password });
  // one message for every failure: don't reveal whether the e-mail exists
  if (error) return fail(error.status === 429 ? "ბევრი მცდელობაა — სცადე რამდენიმე წუთში" : "ელფოსტა ან პაროლი არასწორია");
  redirect("/admin");   // requireAdmin() on /admin decides whether this user is an admin
}

export async function changePassword(_: ActionState, f: FormData): Promise<ActionState> {
  const admin = await requireAdmin();
  const p = parseNewPassword(f);
  if (!p.ok) return fail(p.message);
  const supabase = await authClient();
  const { error } = await supabase.auth.updateUser({ password: p.value });
  if (error) return fail(error.code === "same_password" ? "ახალი პაროლი ძველს ემთხვევა" : "ვერ შეიცვალა — სცადე თავიდან");
  await audit(admin, "account.password", `user:${admin.id}`, {});   // never the password itself
  return { ok: true, message: "პაროლი შეიცვალა" };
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

/* ── users (v12a) ─────────────────────────────────────────────────────────── */

/** Admin accounts are managed in Supabase directly: this page never blocks, demotes or deletes one. */
async function targetUser(f: FormData): Promise<{ id: string; email: string } | string> {
  const id = parseUserId(f);
  if (!id.ok) return id.message;
  const db = serviceClient();
  const [{ data: adm, error: aErr }, { data: u, error: uErr }] = await Promise.all([
    db.from("app_admins").select("user_id").eq("user_id", id.value).maybeSingle(),
    db.auth.admin.getUserById(id.value),
  ]);
  if (aErr || uErr || !u?.user) return "მომხმარებელი ვერ მოიძებნა";
  if (adm) return "ადმინის ანგარიშს აქედან ვერ შეცვლი";
  return { id: id.value, email: u.user.email ?? "" };
}

export async function setUserRole(_: ActionState, f: FormData): Promise<ActionState> {
  const admin = await requireAdmin();
  const t = await targetUser(f);
  if (typeof t === "string") return fail(t);
  const role = parseRole(f);
  if (!role.ok) return fail(role.message);
  const db = serviceClient();
  const { data: before } = await db.from("profiles").select("role").eq("user_id", t.id).maybeSingle();
  const { error } = await db.from("profiles").update({ role: role.value }).eq("user_id", t.id);
  if (error) return fail("ვერ შეინახა");
  await audit(admin, "user.role", `user:${t.id}`, { before: before?.role ?? null, after: role.value });
  return done("როლი შეიცვალა");
}

/**
 * Block = Supabase ban (no sign-in, no token refresh) + profiles.blocked_at (RLS refuses new writes,
 * even with an access token issued before the ban — those live up to an hour).
 */
export async function setUserBlocked(_: ActionState, f: FormData): Promise<ActionState> {
  const admin = await requireAdmin();
  const t = await targetUser(f);
  if (typeof t === "string") return fail(t);
  const block = f.get("block") === "1";
  const db = serviceClient();
  const { error: banError } = await db.auth.admin.updateUserById(t.id, { ban_duration: block ? "876000h" : "none" });
  if (banError) return fail("ვერ შეიცვალა");
  const { error } = await db.from("profiles").update({ blocked_at: block ? new Date().toISOString() : null }).eq("user_id", t.id);
  if (error) return fail("ბანი დაედო, მაგრამ პროფილი ვერ განახლდა — სცადე თავიდან");
  await audit(admin, block ? "user.block" : "user.unblock", `user:${t.id}`, {});
  return done(block ? "დაიბლოკა" : "განიბლოკა");
}

/** Erasure on request: the auth user cascades to every owned row; the critic sign-up (by e-mail) goes too. */
export async function deleteUserAccount(_: ActionState, f: FormData): Promise<ActionState> {
  const admin = await requireAdmin();
  const t = await targetUser(f);
  if (typeof t === "string") return fail(t);
  const db = serviceClient();
  const { error: cError } = await db.from("critic_signups").delete().eq("email", t.email);
  if (cError) return fail("ვერ წაიშალა");
  const { error } = await db.auth.admin.deleteUser(t.id);
  if (error) return fail("ვერ წაიშალა");
  await audit(admin, "user.delete", `user:${t.id}`, {});   // no e-mail in the log: the person asked to be forgotten
  redirect("/admin/users?deleted=1");
}
