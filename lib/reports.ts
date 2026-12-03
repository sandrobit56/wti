/**
 * File:        lib/reports.ts
 * Application: რა ვჭამოთ? (WTI)
 * Author:      Sandro Germanishvili
 * Date:        2026-12-03
 * Version:     v1.0 — "რამე არასწორია?" data reports
 * Description: Shared (client + server) shape and validator for a data report.
 *              A report is DATA, not a letter: which dish, which venue, which claim
 *              is wrong, plus a short note. Only allow-listed values reach the DB —
 *              unknown dish/claim is rejected (fail fast, no junk rows).
 *              No e-mail or name is collected: nothing personal to protect.
 */
import { DISHES } from "./catalog.ts";

const SLUGS = new Set(DISHES.map((d) => d.slug));

export const CLAIMS = {
  diet: "ვეგანური / ვეგეტარიანული არასწორია",
  price: "ფასი არ ემთხვევა",
  spicy: "სიცხარე არასწორია",
  name: "სახელი ან აღწერა არასწორია",
  venue_wrong: "ამ ადგილას ეს კერძი არ აქვთ",
  venue_closed: "ადგილი დაკეტილია / სხვაგანაა",
  other: "სხვა",
} as const;
export type Claim = keyof typeof CLAIMS;
export const VENUE_CLAIMS: readonly Claim[] = ["venue_wrong", "venue_closed", "other"];

export const NOTE_MAX = 500;
const GERS = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/; // Overture id shape

export type ReportIn = { dish?: unknown; venue?: unknown; claim?: unknown; note?: unknown };
export type CleanReport = { dish_slug: string; venue_id: string | null; claim: Claim; note: string | null };
export type ReportCheck = { ok: true; value: CleanReport } | { ok: false; message: string };

export function checkReport(raw: ReportIn): ReportCheck {
  const dish = typeof raw.dish === "string" ? raw.dish : "";
  if (!SLUGS.has(dish)) return { ok: false, message: "უცნობი კერძი" };
  const venue = raw.venue == null || raw.venue === "" ? null : raw.venue;
  if (venue !== null && (typeof venue !== "string" || !GERS.test(venue))) return { ok: false, message: "უცნობი ადგილი" };
  const claim = raw.claim;
  if (typeof claim !== "string" || !Object.hasOwn(CLAIMS, claim)) return { ok: false, message: "აირჩიე, რა არის არასწორი" };
  const note = typeof raw.note === "string" ? raw.note.replace(/\s+/g, " ").trim() : "";
  if (note.length > NOTE_MAX) return { ok: false, message: `შენიშვნა ${NOTE_MAX} სიმბოლომდე` };
  if (claim === "other" && !note) return { ok: false, message: "მოკლედ დაწერე, რა არის არასწორი" };
  return { ok: true, value: { dish_slug: dish, venue_id: venue as string | null, claim: claim as Claim, note: note || null } };
}
