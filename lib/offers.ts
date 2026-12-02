/**
 * File:        lib/offers.ts
 * Application: რა ვჭამოთ? (WTI)
 * Author:      Sandro Germanishvili
 * Date:        2026-12-03
 * Version:     v1.0
 * Description: Where paid placements may appear in a list, and how. One pure function so the
 *              rules are testable and the same everywhere (venue lists today, dish/discount
 *              lists later). The rules are product promises, not settings:
 *                1. a sponsored item is always marked (the UI must render `sponsor`) —
 *                   Georgia's Law on Advertising requires advertising to be identifiable;
 *                2. never the first position: the top answer stays the honest one;
 *                3. at most one sponsored item per three shown, and never two in a row;
 *                4. it must pass the same filters as everything else (a vegetarian never gets
 *                   a steak ad);
 *                5. it never pushes an organic result out of the list, and never appears twice;
 *                6. the wheel is never sponsored: spin() stays organic — this module is only
 *                   for "where / what to order" lists.
 *              Targeting uses only context (district, dish), never health or diet answers.
 */

export type Sponsor = { offerId: string; partner: string };
export type Placement<T> = { item: T; sponsor: Sponsor };
export type Ranked<T> = { item: T; sponsor: Sponsor | null };

export const PLACEMENT_SLOT = 1;        // 0-based: the second row
export const ITEMS_PER_SPONSORED = 3;   // at most 1 sponsored per 3 rows shown

/**
 * Merge eligible placements into an organic list.
 * @param organic   ranked organic results (already filtered and ordered)
 * @param placements candidates for this context, best first (budget/targeting decided upstream)
 * @param keyOf     identity of an item (venue id, dish slug)
 * @param passes    the user's current filters — a placement that fails them is dropped
 */
export function mergePlacements<T>(
  organic: readonly T[],
  placements: readonly Placement<T>[],
  keyOf: (t: T) => string,
  passes: (t: T) => boolean,
): Ranked<T>[] {
  const out: Ranked<T>[] = organic.map((item) => ({ item, sponsor: null }));
  const allowed = Math.floor((organic.length + 1) / ITEMS_PER_SPONSORED);   // with the insert counted
  if (allowed === 0 || organic.length < PLACEMENT_SLOT) return out;
  const pick = placements.find((p) => passes(p.item));
  if (!pick) return out;
  const key = keyOf(pick.item);
  const at = out.findIndex((r) => keyOf(r.item) === key);
  // already among the organic results: mark it where it is rather than duplicating it,
  // unless it is first (rule 2) — then it simply stays organic
  if (at >= 0) { if (at > 0) out[at] = { item: out[at].item, sponsor: pick.sponsor }; return out; }
  out.splice(PLACEMENT_SLOT, 0, { item: pick.item, sponsor: pick.sponsor });   // insert: nothing organic is removed
  return out;
}
