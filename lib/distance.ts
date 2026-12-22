/**
 * File:        lib/distance.ts
 * Application: რა ვჭამოთ? (WTI)
 * Author:      Sandro Germanishvili
 * Date:        2026-12-22
 * Version:     v1.0 — the one distance rule (was duplicated in Paths: row and km() disagreed at 999.6 m).
 * Description: How a distance is written: metres under a kilometre, otherwise km with one decimal.
 *   It rounds first and then picks the unit, so 999.6 m becomes "1.0 კმ" — never "1000 მ".
 */

export type DistParts = { value: string; unit: "მ" | "კმ" };

/** Number and unit separately (section 2's index sets them in two sizes). */
export function distParts(km: number): DistParts {
  if (!Number.isFinite(km) || km < 0) throw new Error(`distParts: bad distance ${km}`);
  const m = Math.round(km * 1000);
  return m < 1000 ? { value: String(m), unit: "მ" } : { value: km.toFixed(1), unit: "კმ" };
}

/** One string, e.g. "420 მ" or "1.5 კმ". */
export const formatKm = (km: number) => { const p = distParts(km); return `${p.value} ${p.unit}`; };
