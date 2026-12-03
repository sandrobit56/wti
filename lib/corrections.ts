/**
 * File:        lib/corrections.ts
 * Application: რა ვჭამოთ? (WTI)
 * Author:      Sandro Germanishvili
 * Date:        2026-12-03
 * Version:     v1.0 — editorial corrections log for Overture venue data
 * Description: Overture Maps is crowd/partner-sourced and has real errors (a
 *              Vietnamese construction firm tagged "hot_dog_restaurant"; a Georgian
 *              chain tagged "chinese_restaurant"). We never edit data/venues.json by
 *              hand — a re-import would silently undo it. Instead every fix lives
 *              here with WHY, WHEN and WHO, and is applied when the data loads.
 *              Fail fast: a correction whose id no longer exists throws, so a new
 *              import forces someone to re-check the log instead of drifting.
 */
import type { Venue } from "./places.ts";

export type Correction =
  | { id: string; action: "exclude"; reason: string; checked: string; by: string }
  | { id: string; action: "recategorize"; cats: string[]; reason: string; checked: string; by: string };

export const CORRECTIONS: Correction[] = [
  { id: "bf049e0e-da5c-4961-91c1-2b1d13d5eaa7", action: "exclude",
    reason: "KiTo Home — Vietnamese architecture/construction company, not a food venue (tagged hot_dog_restaurant)",
    checked: "2026-12-03", by: "audit" },
  { id: "3bf729d8-b6da-4ddb-b078-82f425db4412", action: "recategorize", cats: ["food_and_drink", "georgian_restaurant"],
    reason: "სამიკიტნო მაჭახელა — Georgian chain, tagged chinese/east_asian (other branches are georgian_restaurant)",
    checked: "2026-12-03", by: "audit" },
];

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
