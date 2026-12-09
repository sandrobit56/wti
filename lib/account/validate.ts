/**
 * File:        lib/account/validate.ts
 * Application: რა ვჭამოთ? (WTI)
 * Author:      Sandro Germanishvili
 * Date:        2026-12-09
 * Version:     v1.0 — v12a user accounts
 * Description: Pure validators for everything a signed-in user can send. Server Actions are
 *              public POST endpoints, so every argument is checked here before it reaches the
 *              database — the RLS policies are the second wall, not the first.
 *              Dish slugs and venue ids are checked against our own catalog, persona answers
 *              are re-scored on the server (the client never tells us which persona it is).
 */
import { DISHES } from "../catalog.ts";
import { scoreQuiz, type PersonaId } from "../quiz.ts";
import { VENUE_FILE } from "../venue-data.ts";

export type Result<T> = { ok: true; value: T } | { ok: false; message: string };
const str = (v: FormDataEntryValue | null) => (typeof v === "string" ? v.trim() : "");

const DISH_SLUGS = new Set(DISHES.map((d) => d.slug));
const VENUE_IDS = new Set(VENUE_FILE.venues.map((v) => v.id));

export const FAVORITE_KINDS = ["dish", "venue"] as const;
export type FavoriteKind = (typeof FAVORITE_KINDS)[number];
export const EVENT_KINDS = ["pick", "skip", "never"] as const;
export type EventKind = (typeof EVENT_KINDS)[number];
export type DishEvent = { slug: string; kind: EventKind; at: number };
/** One sync call carries at most this many events (the local history keeps 30). */
export const EVENTS_MAX = 40;
/** Events older than this are not accepted from a device (stale local storage, clock tricks). */
export const EVENT_MAX_AGE_MS = 90 * 24 * 60 * 60 * 1000;

/** Same rule as the admin password: 12–72 characters (bcrypt reads at most 72 bytes). */
export function checkPassword(p: unknown): Result<string> {
  if (typeof p !== "string" || !p) return { ok: false, message: "ჩაწერე პაროლი" };
  if (p.length < 12) return { ok: false, message: "პაროლი მინიმუმ 12 სიმბოლოა" };
  if (new TextEncoder().encode(p).length > 72) return { ok: false, message: "პაროლი ძალიან გრძელია" };
  return { ok: true, value: p };
}

export function checkEmail(e: unknown): Result<string> {
  const v = typeof e === "string" ? e.trim().toLowerCase() : "";
  return v.length <= 254 && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v) ? { ok: true, value: v } : { ok: false, message: "ჩაწერე სწორი ელფოსტა" };
}

/** 1–40 visible characters, no control characters; empty means "no name". */
export function checkDisplayName(n: unknown): Result<string | null> {
  const v = typeof n === "string" ? n.trim().replace(/\s+/g, " ") : "";
  if (!v) return { ok: true, value: null };
  if (/[\u0000-\u001f\u007f]/.test(v)) return { ok: false, message: "სახელში უცნაური სიმბოლოა" };
  if ([...v].length > 40) return { ok: false, message: "სახელი 40 სიმბოლომდე" };
  return { ok: true, value: v };
}

export type SignUp = { email: string; password: string; name: string | null; personalization: boolean };

/** Sign-up form: e-mail, password typed twice, optional name, the history opt-in, the terms box. */
export function parseSignUp(f: FormData): Result<SignUp> {
  if (str(f.get("website"))) return { ok: false, message: "ვერ შევქმენით" };   // honeypot: people never see this field
  const email = checkEmail(f.get("email"));
  if (!email.ok) return email;
  const password = checkPassword(f.get("password"));
  if (!password.ok) return password;
  if (f.get("password") !== f.get("confirm")) return { ok: false, message: "პაროლები არ ემთხვევა" };
  const name = checkDisplayName(f.get("name"));
  if (!name.ok) return name;
  if (f.get("terms") !== "on") return { ok: false, message: "საჭიროა კონფიდენციალურობის წესებზე თანხმობა" };
  return { ok: true, value: { email: email.value, password: password.value, name: name.value, personalization: f.get("personalization") === "on" } };
}

export function checkFavorite(kind: unknown, ref: unknown): Result<{ kind: FavoriteKind; ref: string }> {
  if (kind === "dish" && typeof ref === "string" && DISH_SLUGS.has(ref)) return { ok: true, value: { kind, ref } };
  if (kind === "venue" && typeof ref === "string" && VENUE_IDS.has(ref)) return { ok: true, value: { kind, ref } };
  return { ok: false, message: "უცნობი კერძი ან ადგილი" };
}

/** A batch from the device: known dishes, known kinds, sane times. Anything else rejects the whole batch. */
export function checkEvents(list: unknown, now = Date.now()): Result<DishEvent[]> {
  if (!Array.isArray(list) || list.length === 0 || list.length > EVENTS_MAX) return { ok: false, message: "არასწორი ისტორია" };
  const out: DishEvent[] = [];
  for (const e of list) {
    if (!e || typeof e !== "object") return { ok: false, message: "არასწორი ისტორია" };
    const { slug, kind, at } = e as Record<string, unknown>;
    if (typeof slug !== "string" || !DISH_SLUGS.has(slug)) return { ok: false, message: "უცნობი კერძი" };
    if (typeof kind !== "string" || !(EVENT_KINDS as readonly string[]).includes(kind)) return { ok: false, message: "არასწორი ისტორია" };
    if (typeof at !== "number" || !Number.isFinite(at) || at > now + 60_000 || at < now - EVENT_MAX_AGE_MS) return { ok: false, message: "არასწორი დრო" };
    out.push({ slug, kind: kind as EventKind, at });
  }
  return { ok: true, value: out };
}

/** The quiz answers are re-scored here; a bad set throws inside scoreQuiz and is rejected. */
export function checkPersona(answers: unknown): Result<{ persona: PersonaId; answers: string[] }> {
  if (!Array.isArray(answers) || !answers.every((a) => typeof a === "string" && a.length <= 40)) return { ok: false, message: "არასწორი პასუხები" };
  try {
    return { ok: true, value: { persona: scoreQuiz(answers).persona, answers } };
  } catch {
    return { ok: false, message: "არასწორი პასუხები" };
  }
}

/** Account deletion: the user types the word, so a stray click can't delete anything. */
export const DELETE_WORD = "წაშლა";
export const confirmsDelete = (f: FormData) => str(f.get("confirm")) === DELETE_WORD;
