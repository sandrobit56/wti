/**
 * File:        lib/admin/validate.ts
 * Application: რა ვჭამოთ? (WTI)
 * Author:      Sandro Germanishvili
 * Date:        2026-12-05
 * Version:     v1.2 — user management (parseUserId, parseRole, parseUserSearch); v1.1 — parseNewPassword
 * Description: Pure validators for admin form input (FormData → typed values).
 *              Kept apart from the Server Actions so they are unit-tested. Each
 *              returns {ok:false, message} in Georgian — the admin sees why.
 */
export const REPORT_STATUSES = ["new", "reviewing", "fixed", "rejected"] as const;
export type ReportStatus = (typeof REPORT_STATUSES)[number];
export const isReportStatus = (s: unknown): s is ReportStatus => typeof s === "string" && (REPORT_STATUSES as readonly string[]).includes(s);

type Result<T> = { ok: true; value: T } | { ok: false; message: string };
const str = (v: FormDataEntryValue | null) => (typeof v === "string" ? v.trim() : "");
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/;
const CAT = /^[a-z0-9_]{2,60}$/;

export function parseReportUpdate(f: FormData): Result<{ id: number; status: ReportStatus; resolution: string | null }> {
  const id = Number(str(f.get("id")));
  if (!Number.isSafeInteger(id) || id < 1) return { ok: false, message: "არასწორი id" };
  const status = str(f.get("status"));
  if (!isReportStatus(status)) return { ok: false, message: "არასწორი სტატუსი" };
  const resolution = str(f.get("resolution"));
  if (resolution.length > 300) return { ok: false, message: "გადაწყვეტა 300 სიმბოლომდე" };
  if ((status === "fixed" || status === "rejected") && !resolution) return { ok: false, message: "დაწერე, რა გააკეთე (ან რატომ უარყავი)" };
  return { ok: true, value: { id, status, resolution: resolution || null } };
}

export function parseCorrection(f: FormData, knownVenue: (id: string) => boolean): Result<{ venue_id: string; action: "exclude" | "recategorize"; cats: string[] | null; reason: string }> {
  const venue_id = str(f.get("venue_id")).toLowerCase();
  if (!UUID.test(venue_id) || !knownVenue(venue_id)) return { ok: false, message: "ასეთი ადგილი ჩვენს მონაცემებში არ არის" };
  const action = str(f.get("action"));
  if (action !== "exclude" && action !== "recategorize") return { ok: false, message: "აირჩიე მოქმედება" };
  const reason = str(f.get("reason"));
  if (reason.length < 5 || reason.length > 300) return { ok: false, message: "მიზეზი 5–300 სიმბოლო" };
  if (action === "exclude") return { ok: true, value: { venue_id, action, cats: null, reason } };
  const cats = str(f.get("cats")).split(/[\s,]+/).filter(Boolean);
  if (cats.length < 1 || cats.length > 8 || !cats.every((c) => CAT.test(c))) return { ok: false, message: "კატეგორიები: 1–8, მაგ. georgian_restaurant" };
  return { ok: true, value: { venue_id, action, cats, reason } };
}

export function parseId(f: FormData): Result<number> {
  const id = Number(str(f.get("id")));
  return Number.isSafeInteger(id) && id > 0 ? { ok: true, value: id } : { ok: false, message: "არასწორი id" };
}

export function parseVenueId(f: FormData): Result<string> {
  const id = str(f.get("venue_id")).toLowerCase();
  return UUID.test(id) ? { ok: true, value: id } : { ok: false, message: "არასწორი id" };
}

/** New admin password: 12–72 chars (bcrypt uses at most 72 bytes), typed twice. */
export function parseNewPassword(f: FormData): Result<string> {
  const a = f.get("password"), b = f.get("confirm");
  if (typeof a !== "string" || typeof b !== "string") return { ok: false, message: "ჩაწერე პაროლი ორჯერ" };
  if (a !== b) return { ok: false, message: "პაროლები არ ემთხვევა" };
  if (a.length < 12) return { ok: false, message: "მინიმუმ 12 სიმბოლო" };
  if (new TextEncoder().encode(a).length > 72) return { ok: false, message: "ძალიან გრძელია (72 ბაიტამდე)" };
  return { ok: true, value: a };
}

/** A login e-mail: shape only — whether it's an admin is decided by Supabase + app_admins. */
export function parseEmail(f: FormData): Result<string> {
  const e = str(f.get("email")).toLowerCase();
  return e.length <= 254 && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(e) ? { ok: true, value: e } : { ok: false, message: "ჩაწერე სწორი ელფოსტა" };
}

/* ── users (v12a) ── */
export const USER_ROLES = ["user", "critic", "partner"] as const;
export type UserRole = (typeof USER_ROLES)[number];

/** Supabase auth user id (uuid v4 from GoTrue). */
export function parseUserId(f: FormData): Result<string> {
  const id = str(f.get("user_id")).toLowerCase();
  return UUID.test(id) ? { ok: true, value: id } : { ok: false, message: "არასწორი მომხმარებელი" };
}

export function parseRole(f: FormData): Result<UserRole> {
  const r = str(f.get("role"));
  return (USER_ROLES as readonly string[]).includes(r) ? { ok: true, value: r as UserRole } : { ok: false, message: "უცნობი როლი" };
}

/** List page query: search text (≤80 chars) and a 0-based page. */
export function parseUserSearch(sp: { q?: string | string[]; p?: string | string[] }): { q: string; page: number } {
  const one = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v) ?? "";
  const page = Number.parseInt(one(sp.p), 10);
  return { q: one(sp.q).trim().slice(0, 80), page: Number.isFinite(page) && page > 0 && page < 10_000 ? page : 0 };
}
