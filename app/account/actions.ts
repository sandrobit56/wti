/**
 * File:        app/account/actions.ts
 * Application: რა ვჭამოთ? (WTI)
 * Author:      Sandro Germanishvili
 * Date:        2026-12-09
 * Version:     v1.0 — v12a user accounts (e-mail + password)
 * Description: Every Server Action is a public POST endpoint, so each one: (1) rate-limits,
 *              (2) reads the session with currentUser(), (3) validates with lib/account/validate,
 *              (4) writes through the user's own client so RLS applies. The secret key is used
 *              only to create the auth user (no confirmation e-mail: the built-in mailer sends ~2
 *              per hour) and to delete it. Errors come back as Georgian sentences, never DB codes.
 */
"use server";

import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { refresh } from "next/cache";
import { checkDisplayName, checkEvents, checkFavorite, checkPassword, checkPersona, confirmsDelete, parseSignUp, type FavoriteKind } from "@/lib/account/validate.ts";
import { currentUser, type User } from "@/lib/account/session.ts";
import { rateLimiter } from "@/lib/security.ts";
import { authClient } from "@/lib/supabase/server.ts";
import { serviceClient } from "@/lib/supabase/admin.ts";

export type FormState = { ok: boolean; message: string } | null;
const fail = (message: string): FormState => ({ ok: false, message });

const ipOf = async () => (await headers()).get("x-forwarded-for")?.split(",")[0].trim() || "unknown";
const authLimit = rateLimiter(5);    // sign-in / sign-up per IP per minute (Supabase has its own limits on top)
const writeLimit = rateLimiter(60);  // favourites / history / persona per user per minute

/* ── sign-up / sign-in / sign-out ─────────────────────────────────────────── */

export async function signUp(_: FormState, f: FormData): Promise<FormState> {
  if (authLimit(`up:${await ipOf()}`)) return fail("ბევრი მცდელობაა — სცადე ერთ წუთში");
  const p = parseSignUp(f);
  if (!p.ok) return fail(p.message);
  const admin = serviceClient();
  const { data, error } = await admin.auth.admin.createUser({ email: p.value.email, password: p.value.password, email_confirm: true });
  if (error) {
    // Sign-up has to say this one thing (otherwise people can't tell why it failed); sign-in never does.
    if (error.code === "email_exists" || error.status === 422) return fail("ამ ელფოსტით ანგარიში უკვე არსებობს — შედი");
    if (error.code === "weak_password") return fail("პაროლი ძალიან მარტივია — აირჩიე სხვა");
    console.error("signUp: createUser failed", error.status, error.code);
    return fail("ანგარიში ვერ შეიქმნა — სცადე თავიდან");
  }
  const id = data.user.id;
  // the profile row comes from the on_auth_user_created trigger; fill in what the form gave us
  const writes = [
    p.value.name ? admin.from("profiles").update({ display_name: p.value.name }).eq("user_id", id) : null,
    admin.from("user_consents").insert({ user_id: id, purpose: "personalization", granted: p.value.personalization }),
  ];
  for (const w of writes) if (w) { const { error: e } = await w; if (e) console.error("signUp: profile write failed", e.code); }
  const supabase = await authClient();
  const { error: signInError } = await supabase.auth.signInWithPassword({ email: p.value.email, password: p.value.password });
  if (signInError) return fail("ანგარიში შეიქმნა, მაგრამ შესვლა ვერ მოხერხდა — სცადე შესვლა");
  redirect("/account?welcome=1");
}

export async function signIn(_: FormState, f: FormData): Promise<FormState> {
  if (authLimit(`in:${await ipOf()}`)) return fail("ბევრი მცდელობაა — სცადე ერთ წუთში");
  const email = f.get("email"), password = f.get("password");
  if (typeof email !== "string" || typeof password !== "string" || !email.trim() || !password) return fail("ჩაწერე ელფოსტა და პაროლი");
  const supabase = await authClient();
  const { error } = await supabase.auth.signInWithPassword({ email: email.trim().toLowerCase(), password });
  if (error) {
    if (error.code === "user_banned") return fail("ეს ანგარიში დაბლოკილია. თუ შეცდომაა, მოგვწერე.");
    if (error.status === 429) return fail("ბევრი მცდელობაა — სცადე რამდენიმე წუთში");
    return fail("ელფოსტა ან პაროლი არასწორია");   // one message: don't reveal whether the e-mail exists
  }
  redirect("/account");
}

export async function signOut() {
  const supabase = await authClient();
  await supabase.auth.signOut();
  redirect("/");
}

/* ── account page forms ───────────────────────────────────────────────────── */

async function activeUser(): Promise<User | string> {
  const u = await currentUser();
  if (!u) return "შედი ანგარიშზე";
  if (u.blocked) return "ანგარიში დაბლოკილია — ცვლილება ვერ შეინახება";
  return u;
}

export async function updateName(_: FormState, f: FormData): Promise<FormState> {
  const u = await activeUser();
  if (typeof u === "string") return fail(u);
  const n = checkDisplayName(f.get("name"));
  if (!n.ok) return fail(n.message);
  const { error } = await (await authClient()).from("profiles").update({ display_name: n.value }).eq("user_id", u.id);
  if (error) return fail("ვერ შეინახა");
  refresh();
  return { ok: true, message: "შენახულია" };
}

/** Turning personalization off also deletes the history and persona it allowed (withdrawn = gone). */
export async function setPersonalization(_: FormState, f: FormData): Promise<FormState> {
  const u = await activeUser();
  if (typeof u === "string") return fail(u);
  const granted = f.get("granted") === "on";
  const db = await authClient();
  const { error } = await db.from("user_consents").upsert({ user_id: u.id, purpose: "personalization", granted, updated_at: new Date().toISOString() });
  if (error) return fail("ვერ შეინახა");
  if (!granted) {
    const [a, b] = await Promise.all([db.from("dish_events").delete().eq("user_id", u.id), db.from("persona_results").delete().eq("user_id", u.id)]);
    if (a.error || b.error) return fail("თანხმობა გაუქმდა, მაგრამ ისტორია ბოლომდე ვერ წაიშალა — სცადე თავიდან");
  }
  refresh();
  return { ok: true, message: granted ? "ისტორია შეინახება" : "ისტორია აღარ შეინახება და წაიშალა" };
}

export async function clearHistory(prev: FormState): Promise<FormState> {
  void prev;   // useActionState passes the previous state; this action has no fields
  const u = await currentUser();
  if (!u) return fail("შედი ანგარიშზე");
  const { error } = await (await authClient()).from("dish_events").delete().eq("user_id", u.id);
  if (error) return fail("ვერ წაიშალა");
  refresh();
  return { ok: true, message: "ისტორია წაიშალა" };
}

export async function changeMyPassword(_: FormState, f: FormData): Promise<FormState> {
  const u = await currentUser();
  if (!u) return fail("შედი ანგარიშზე");
  const p = checkPassword(f.get("password"));
  if (!p.ok) return fail(p.message);
  if (f.get("password") !== f.get("confirm")) return fail("პაროლები არ ემთხვევა");
  const { error } = await (await authClient()).auth.updateUser({ password: p.value });
  if (error) return fail(error.code === "same_password" ? "ახალი პაროლი ძველს ემთხვევა" : "ვერ შეიცვალა — სცადე თავიდან");
  return { ok: true, message: "პაროლი შეიცვალა" };
}

/**
 * Deletes the auth user; every user-owned row cascades with it. The critic sign-up is a separate
 * table keyed by e-mail, so it goes too — "delete my account" means everything we hold about you.
 * The password is asked again so an unattended open tab can't do this.
 */
export async function deleteAccount(_: FormState, f: FormData): Promise<FormState> {
  if (authLimit(`del:${await ipOf()}`)) return fail("ბევრი მცდელობაა — სცადე ერთ წუთში");
  const u = await currentUser();
  if (!u) return fail("შედი ანგარიშზე");
  if (!confirmsDelete(f)) return fail("ჩაწერე სიტყვა „წაშლა“");
  const password = f.get("password");
  if (typeof password !== "string" || !password) return fail("ჩაწერე პაროლი");
  const supabase = await authClient();
  const { error: pwError } = await supabase.auth.signInWithPassword({ email: u.email, password });
  if (pwError) return fail("პაროლი არასწორია");
  const admin = serviceClient();
  const { error: cError } = await admin.from("critic_signups").delete().eq("email", u.email);
  if (cError) return fail("ვერ წაიშალა — სცადე თავიდან");
  const { error } = await admin.auth.admin.deleteUser(u.id);
  if (error) { console.error("deleteAccount failed", error.status, error.code); return fail("ვერ წაიშალა — სცადე თავიდან"); }
  await supabase.auth.signOut();
  redirect("/?account=deleted");
}

/* ── called from the app (client components) ──────────────────────────────── */

export type AccountState = {
  user: { name: string | null; email: string; role: User["role"]; blocked: boolean };
  personalization: boolean;
  favorites: { kind: FavoriteKind; ref: string }[];
  persona: string[] | null;   // quiz answers, re-scored on the device like local ones
} | null;

export async function getAccountState(): Promise<AccountState> {
  const u = await currentUser();
  if (!u) return null;
  const db = await authClient();
  const [c, fav, per] = await Promise.all([
    db.from("user_consents").select("granted").eq("user_id", u.id).eq("purpose", "personalization").maybeSingle(),
    db.from("favorites").select("kind, ref").eq("user_id", u.id).order("created_at", { ascending: false }).limit(500),
    db.from("persona_results").select("answers").eq("user_id", u.id).maybeSingle(),
  ]);
  if (c.error || fav.error || per.error) throw new Error("account state read failed");
  return { user: { name: u.name, email: u.email, role: u.role, blocked: u.blocked }, personalization: c.data?.granted ?? false, favorites: fav.data ?? [], persona: per.data?.answers ?? null };
}

export async function toggleFavorite(kind: unknown, ref: unknown): Promise<{ ok: boolean; on?: boolean; message?: string }> {
  const u = await activeUser();
  if (typeof u === "string") return { ok: false, message: u };
  if (writeLimit(u.id)) return { ok: false, message: "ცოტა ნელა 🙂" };
  const fv = checkFavorite(kind, ref);
  if (!fv.ok) return { ok: false, message: fv.message };
  const db = await authClient();
  const { data: gone, error } = await db.from("favorites").delete().eq("user_id", u.id).eq("kind", fv.value.kind).eq("ref", fv.value.ref).select("ref");
  if (error) return { ok: false, message: "ვერ შეინახა" };
  if (gone && gone.length > 0) return { ok: true, on: false };
  const { error: insError } = await db.from("favorites").insert({ user_id: u.id, ...fv.value });
  if (insError) return { ok: false, message: "ვერ შეინახა" };
  return { ok: true, on: true };
}

/** History from the device. Without consent the RLS policy refuses the insert; we answer "not saved". */
export async function recordDishEvents(list: unknown): Promise<{ ok: boolean }> {
  const u = await activeUser();
  if (typeof u === "string" || writeLimit(u.id)) return { ok: false };
  const ev = checkEvents(list);
  if (!ev.ok) return { ok: false };
  const rows = ev.value.map((e) => ({ user_id: u.id, dish_slug: e.slug, kind: e.kind, at: new Date(e.at).toISOString() }));
  const { error } = await (await authClient()).from("dish_events").insert(rows);
  return { ok: !error };
}

export async function savePersona(answers: unknown): Promise<{ ok: boolean }> {
  const u = await activeUser();
  if (typeof u === "string" || writeLimit(u.id)) return { ok: false };
  const p = checkPersona(answers);
  if (!p.ok) return { ok: false };
  const { error } = await (await authClient()).from("persona_results")
    .upsert({ user_id: u.id, persona: p.value.persona, answers: p.value.answers, updated_at: new Date().toISOString() });
  return { ok: !error };
}
