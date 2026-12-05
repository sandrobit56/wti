/**
 * File:        lib/corrections.ts
 * Application: რა ვჭამოთ? (WTI)
 * Author:      Sandro Germanishvili
 * Date:        2026-12-05
 * Version:     v2.0 — corrections come from Supabase venue_corrections (edited in /admin),
 *              pulled at build into data/venue-corrections.json; was v1.0 — hard-coded list
 * Description: Overture Maps is crowd/partner-sourced and has real errors (a
 *              Vietnamese construction firm tagged "hot_dog_restaurant"; a Georgian
 *              chain tagged "chinese_restaurant"). We never edit data/venues.json by
 *              hand — a re-import would silently undo it. Instead every fix lives
 *              in the log with WHY, WHEN and WHO, and is applied when the data loads.
 *              Fail fast: a correction whose id no longer exists throws, so a new
 *              import forces someone to re-check the log instead of drifting.
 */
import type { Venue } from "./places.ts";
import file from "../data/venue-corrections.json" with { type: "json" };

export type Correction =
  | { id: string; action: "exclude"; reason: string; checked: string; by: string }
  | { id: string; action: "recategorize"; cats: string[]; reason: string; checked: string; by: string };

/** A row of Supabase `venue_corrections`, as scripts/pull-corrections.mjs writes it. */
export type CorrectionRow = { venue_id: string; action: string; cats: string[] | null; reason: string; checked: string; checked_by: string };

export function fromRows(rows: CorrectionRow[]): Correction[] {
  return rows.map((r) => {
    if (r.action === "exclude") return { id: r.venue_id, action: "exclude", reason: r.reason, checked: r.checked, by: r.checked_by };
    if (r.action === "recategorize" && r.cats?.length) return { id: r.venue_id, action: "recategorize", cats: r.cats, reason: r.reason, checked: r.checked, by: r.checked_by };
    throw new Error(`corrections: bad row ${r.venue_id}`);
  });
}

export const CORRECTIONS: Correction[] = fromRows((file as { corrections: CorrectionRow[] }).corrections);

export function applyCorrections(venues: Venue[], log: Correction[] = CORRECTIONS): Venue[] {
  const byId = new Map(log.map((c) => [c.id, c]));
  if (byId.size !== log.length) throw new Error("corrections: duplicate id in log");
  const seen = new Set<string>();
  const out: Venue[] = [];
  for (const v of venues) {
    const c = byId.get(v.id);
    if (!c) { out.push(v); continue; }
    seen.add(v.id);
    if (c.action === "recategorize") out.push({ ...v, cats: c.cats });
  }
  const stale = log.filter((c) => !seen.has(c.id)).map((c) => c.id);
  if (stale.length) throw new Error(`corrections: ids not in venue data (re-check after import): ${stale.join(", ")}`);
  return out;
}
