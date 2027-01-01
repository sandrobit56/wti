/**
 * File:        lib/table.ts
 * Application: რა ვჭამოთ? (WTI)
 * Author:      Sandro Jarmelishvili
 * Date:        2026-12-27
 * Version:     2026-12-27: seat names can come from the English site. v1.1 — "each" mode helpers (turn order, aligned picks, variety); v1.0
 * Description: The group table (left panel of the wheel): who sits at it, their names, and
 *              "ვინ იხდის?" — a decelerating roulette over the people that lands on one payer.
 *              Pure functions; the panel component only renders their results.
 */
export const TABLE_MAX = 5;
/** What an unnamed seat is called; /en passes its own words. */
export type SeatWords = { you: string; guest: string };
const KA: SeatWords = { you: "შენ", guest: "სტუმარი" };

/** Adds the next guest, named with the lowest free number (2…5). Fails fast when the table is full. */
export function addGuest(names: string[], w: SeatWords = KA): string[] {
  if (names.length >= TABLE_MAX) throw new Error("addGuest: table is full");
  const guestName = (n: number) => `${w.guest} ${n}`;
  for (let n = 2; n <= TABLE_MAX; n++) if (!names.includes(guestName(n))) return [...names, guestName(n)];
  return [...names, guestName(names.length + 1)];
}

/** Removes a guest. Seat 0 is you — that's a bug, not a user action. */
export function removeGuest(names: string[], i: number): string[] {
  if (i === 0) throw new Error("removeGuest: you can't leave your own table");
  return names.filter((_, k) => k !== i);
}

/** Renames seat i; an empty name falls back to its default so nobody becomes invisible. */
export function renameGuest(names: string[], i: number, raw: string, w: SeatWords = KA): string[] {
  const v = raw.trim().slice(0, 20);
  return names.map((n, k) => (k === i ? v || (k === 0 ? w.you : `${w.guest} ${k + 1}`) : n));
}

export type Step = { index: number; delay: number };

/** The highlight's path for "ვინ იხდის?": ~2 laps that slow down, ending on the payer. */
export function payerSteps(count: number, rng: () => number): Step[] {
  if (count < 2) throw new Error("payerSteps: needs at least two people");
  const payer = Math.floor(rng() * count);
  const total = count * 2 + payer + 1;          // two full laps, then on to the payer
  return Array.from({ length: total }, (_, k) => ({ index: k % count, delay: Math.round(60 + 340 * (k / (total - 1)) ** 2.2) }));
}

/* ── v1.1 · "each" mode: everyone gets their own spin, in order ── */
export type TableMode = "each" | "shared";

/** Whose turn it is: the first person without a dish, or -1 when everyone has one. */
export function nextTurn(picks: readonly (string | null)[]): number {
  return picks.findIndex((p) => p === null);
}

/** Keep picks aligned with names after an add (append) or a remove (drop that seat). */
export function alignPicks(picks: readonly (string | null)[], count: number, removed: number | null = null): (string | null)[] {
  const base = removed === null ? [...picks] : picks.filter((_, i) => i !== removed);
  if (base.length > count) return base.slice(0, count);
  return [...base, ...Array<null>(count - base.length).fill(null)];
}

/** Dishes the current person should not get: what the others already have (variety at one table). */
export function takenByOthers(picks: readonly (string | null)[], seat: number): string[] {
  return picks.filter((p, i): p is string => p !== null && i !== seat);
}
