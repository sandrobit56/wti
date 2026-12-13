/**
 * File:        lib/guess.ts
 * Application: რა ვჭამოთ? (WTI)
 * Author:      Sandro Germanishvili
 * Date:        2026-12-13
 * Version:     v1.0
 * Description: "დღის კერძი" — the daily dish riddle that replaces the Supra Flyer game.
 *   One dish a day, the same for everyone (Tbilisi day, UTC+4, no DST). Its photo starts as a
 *   coarse mosaic; each wrong guess sharpens it and shows how close the guess was on four
 *   facts (cuisine, category, price, heat). Six tries. The result is shared as a grid of
 *   squares — no spoilers, so friends can still play.
 *   Pure functions only: the component owns storage and rendering. Every result is
 *   deterministic, so the tests can pin it.
 */
import { DISHES, priceBand, type Dish } from "./catalog.ts";
import { typePhoto } from "./photos.ts";

export const MAX_TRIES = 6;
const DAY_MS = 24 * 60 * 60 * 1000;
const TBILISI_OFFSET_MS = 4 * 60 * 60 * 1000;
/** Riddle #1. Days before it are not riddles. */
export const FIRST_DAY = Date.UTC(2026, 11, 13) / DAY_MS;

/** Only dishes with a real photo can be riddles; sorted so the order never depends on the catalogue's order. */
export const GUESS_POOL: readonly Dish[] = DISHES.filter((d) => typePhoto(d.slug)).sort((a, b) => a.slug.localeCompare(b.slug));

/** The riddle number for a moment in time: 1 on 2026-12-13 in Tbilisi. */
export function riddleNumber(now: Date): number {
  const day = Math.floor((now.getTime() + TBILISI_OFFSET_MS) / DAY_MS);
  return day - FIRST_DAY + 1;
}

/** Milliseconds until the next riddle (Tbilisi midnight). */
export function msUntilNext(now: Date): number {
  const t = now.getTime() + TBILISI_OFFSET_MS;
  return DAY_MS - (t % DAY_MS);
}

/** mulberry32: small seeded PRNG, enough for a fixed shuffle. */
function prng(seed: number) {
  return () => {
    seed |= 0; seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/**
 * The dish for riddle n. The pool is shuffled once per full cycle with a fixed seed, so no dish
 * repeats until every dish has had its day, and the order is not alphabetical.
 */
export function dishFor(n: number): Dish {
  if (!Number.isInteger(n) || n < 1) throw new Error(`dishFor: riddle number must be ≥ 1, got ${n}`);
  const len = GUESS_POOL.length;
  const cycle = Math.floor((n - 1) / len);
  const order = GUESS_POOL.map((_, i) => i);
  const rnd = prng(0x5ad0 + cycle);
  for (let i = len - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [order[i], order[j]] = [order[j], order[i]]; }
  return GUESS_POOL[order[(n - 1) % len]];
}

export type Dir = "up" | "down" | "eq";
export type Clue = {
  slug: string;
  correct: boolean;
  cuisine: boolean;
  category: boolean;
  /** The answer is pricier ("up") / cheaper ("down") / same band. */
  price: Dir;
  /** The answer is hotter / milder / same. */
  spicy: Dir;
};

const dir = (answer: number, guess: number): Dir => (answer > guess ? "up" : answer < guess ? "down" : "eq");

/** How close a guess is. Throws on an unknown slug: the input only offers catalogue dishes. */
export function compare(guessSlug: string, answer: Dish): Clue {
  const g = DISHES.find((d) => d.slug === guessSlug);
  if (!g) throw new Error(`compare: unknown dish ${guessSlug}`);
  return {
    slug: g.slug,
    correct: g.slug === answer.slug,
    cuisine: g.cuisine === answer.cuisine,
    category: g.category === answer.category,
    price: dir(priceBand(answer), priceBand(g)),
    spicy: dir(answer.spicy, g.spicy),
  };
}

/** Mosaic tile size in percent of the photo width, by wrong guesses so far. 0 = sharp. */
const TILES = [12, 9, 6.5, 4.5, 3, 2];
export function tileFor(wrong: number, solved: boolean): number {
  if (solved || wrong >= MAX_TRIES) return 0;
  return TILES[Math.min(wrong, TILES.length - 1)];
}

export type Status = "playing" | "won" | "lost";
export function statusOf(clues: Clue[]): Status {
  if (clues.some((c) => c.correct)) return "won";
  return clues.length >= MAX_TRIES ? "lost" : "playing";
}

/** The spoiler-free share text: one row of squares per guess. */
export function shareGrid(n: number, clues: Clue[]): string {
  const st = statusOf(clues);
  const sq = (ok: boolean) => (ok ? "🟩" : "🟥");
  const arrow = (d: Dir) => (d === "eq" ? "🟩" : d === "up" ? "⬆️" : "⬇️");
  const rows = clues.map((c) => (c.correct ? "🟩🟩🟩🟩 🍽️" : `${sq(c.cuisine)}${sq(c.category)}${arrow(c.price)}${arrow(c.spicy)}`));
  const score = st === "won" ? `${clues.length}/${MAX_TRIES}` : `X/${MAX_TRIES}`;
  return [`რა ვჭამოთ? · დღის კერძი #${n} ${score}`, ...rows].join("\n");
}

export type Stats = { played: number; won: number; streak: number; best: number; last: number | null };
export const EMPTY_STATS: Stats = { played: 0, won: 0, streak: 0, best: 0, last: null };

/** Record a finished riddle once. A streak survives only consecutive won days. */
export function recordResult(s: Stats, n: number, won: boolean): Stats {
  if (s.last !== null && n <= s.last) return s;   // already counted (reload, second tab)
  const streak = won ? (s.last === n - 1 ? s.streak + 1 : 1) : 0;
  return { played: s.played + 1, won: s.won + (won ? 1 : 0), streak, best: Math.max(s.best, streak), last: n };
}

/** Saved progress for one day. Anything that does not fit today's riddle is dropped. */
export type Saved = { n: number; guesses: string[] };
export function restore(raw: unknown, n: number): string[] {
  if (!raw || typeof raw !== "object") return [];
  const r = raw as Partial<Saved>;
  if (r.n !== n || !Array.isArray(r.guesses)) return [];
  const known = new Set(DISHES.map((d) => d.slug));
  return r.guesses.filter((g): g is string => typeof g === "string" && known.has(g)).slice(0, MAX_TRIES);
}
