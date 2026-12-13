/**
 * File:        lib/situations.ts
 * Application: რა ვჭამოთ? (WTI)
 * Author:      Sandro Germanishvili
 * Date:        2026-12-13
 * Version:     v1.0
 * Description: Situation chips — "ნაბახუსევი", "პაემანი", "ხელფასამდე" … One tap sets several
 *   filters (and the mood) at once, in the words people actually use. A situation is only a
 *   preset: it writes ordinary Filters + Mood, so the spin logic does not know situations exist,
 *   and the full filter panel still shows (and can tweak) exactly what the chip chose.
 *   Tapping the active chip again clears it back to the defaults.
 */
import { DEFAULT_FILTERS, type Filters, type Mood } from "./spin.ts";

export type SituationId = "hangover" | "date" | "payday" | "starving" | "light" | "quick";

export type Situation = {
  id: SituationId;
  label: string;
  /** Only the filter groups this situation changes; everything else stays at the default. */
  filters: Partial<Filters>;
  mood: Mood | null;
};

export const SITUATIONS: readonly Situation[] = [
  { id: "hangover", label: "ნაბახუსევი", filters: { categories: ["წვნიანი", "ცომეული", "სტრიტფუდი"] }, mood: "hungry" },
  { id: "date", label: "პაემანი", filters: { cuisines: ["იტალიური", "აზიური", "ევროპული"] }, mood: null },
  { id: "payday", label: "ხელფასამდე", filters: { priceMax: 1 }, mood: null },
  { id: "starving", label: "ძალიან მშიერი", filters: {}, mood: "hungry" },
  { id: "light", label: "მსუბუქად", filters: { tastes: ["light"] }, mood: "light" },
  { id: "quick", label: "სწრაფად", filters: { tastes: ["fast"] }, mood: null },
];

/** What a situation sets: the defaults with its own groups on top. */
export function applySituation(s: Situation): { filters: Filters; mood: Mood | null } {
  return { filters: { ...DEFAULT_FILTERS, ...s.filters }, mood: s.mood };
}

const same = (a: Filters, b: Filters) =>
  a.priceMax === b.priceMax &&
  (["tastes", "diet", "cuisines", "categories", "meals"] as const).every(
    (k) => a[k].length === b[k].length && [...a[k]].sort().join() === [...b[k]].sort().join(),
  );

/**
 * The chip that is "on" right now — only while the filters still equal exactly what it set.
 * Tweak anything in the panel and no chip is lit any more: the chip never claims more than it did.
 */
export function activeSituation(f: Filters, mood: Mood | null): SituationId | null {
  const hit = SITUATIONS.find((s) => { const a = applySituation(s); return a.mood === mood && same(a.filters, f); });
  return hit ? hit.id : null;
}
