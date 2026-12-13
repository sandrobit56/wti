/**
 * File:        lib/guess.test.ts
 * Application: რა ვჭამოთ? (WTI)
 * Author:      Sandro Germanishvili
 * Date:        2026-12-13
 * Version:     v1.0
 * Description: Tests for the daily dish riddle: day boundaries, no repeats within a cycle,
 *   clues, mosaic steps, share text and streaks.
 */
import { test } from "node:test";
import assert from "node:assert/strict";
import { DISHES } from "./catalog.ts";
import { typePhoto } from "./photos.ts";
import { EMPTY_STATS, GUESS_POOL, MAX_TRIES, compare, dishFor, msUntilNext, recordResult, restore, riddleNumber, shareGrid, statusOf, tileFor } from "./guess.ts";

test("riddle #1 starts at Tbilisi midnight, 2026-12-13", () => {
  assert.equal(riddleNumber(new Date("2026-12-12T19:59:59Z")), 0);   // 23:59:59 in Tbilisi
  assert.equal(riddleNumber(new Date("2026-12-12T20:00:00Z")), 1);   // 00:00 in Tbilisi
  assert.equal(riddleNumber(new Date("2026-12-14T19:59:59Z")), 2);
  assert.equal(msUntilNext(new Date("2026-12-13T19:59:00Z")), 60_000);
});

test("every riddle has a photo, and no dish repeats within a cycle", () => {
  const seen = new Set<string>();
  for (let n = 1; n <= GUESS_POOL.length; n++) {
    const d = dishFor(n);
    assert.ok(typePhoto(d.slug), d.slug);
    assert.ok(!seen.has(d.slug), `repeat ${d.slug} at #${n}`);
    seen.add(d.slug);
  }
  assert.equal(seen.size, GUESS_POOL.length);
  assert.notEqual(dishFor(1).slug, GUESS_POOL[0].slug, "order must not be alphabetical");
});

test("dishFor is stable and rejects non-riddles", () => {
  assert.equal(dishFor(7).slug, dishFor(7).slug);
  assert.throws(() => dishFor(0));
  assert.throws(() => dishFor(1.5));
});

test("compare: the right answer is correct on every fact", () => {
  const a = dishFor(3);
  const c = compare(a.slug, a);
  assert.deepEqual(c, { slug: a.slug, correct: true, cuisine: true, category: true, price: "eq", spicy: "eq" });
});

test("compare: directions point from the guess to the answer", () => {
  const cheap = DISHES.find((d) => d.priceGel[1] <= 12)!;
  const dear = DISHES.find((d) => d.priceGel[0] >= 40)!;
  assert.equal(compare(cheap.slug, dear).price, "up");
  assert.equal(compare(dear.slug, cheap).price, "down");
  assert.throws(() => compare("no-such-dish", dear));
});

test("mosaic sharpens with every wrong guess and is sharp at the end", () => {
  const steps = [0, 1, 2, 3, 4, 5].map((w) => tileFor(w, false));
  for (let i = 1; i < steps.length; i++) assert.ok(steps[i] < steps[i - 1]);
  assert.equal(tileFor(2, true), 0);
  assert.equal(tileFor(MAX_TRIES, false), 0);
});

test("status and share grid", () => {
  const a = dishFor(1);
  const wrong = GUESS_POOL.find((d) => d.slug !== a.slug)!;
  const won = [compare(wrong.slug, a), compare(a.slug, a)];
  assert.equal(statusOf(won), "won");
  const text = shareGrid(1, won);
  assert.match(text, /#1 2\/6/);
  assert.ok(!text.includes(a.name), "share text must not spoil the answer");
  const lost = Array.from({ length: MAX_TRIES }, () => compare(wrong.slug, a));
  assert.equal(statusOf(lost), "lost");
  assert.match(shareGrid(1, lost), /X\/6/);
  assert.equal(statusOf(lost.slice(0, 2)), "playing");
});

test("streaks: consecutive wins grow, a gap or a loss resets, a day counts once", () => {
  let s = recordResult(EMPTY_STATS, 1, true);
  s = recordResult(s, 2, true);
  assert.equal(s.streak, 2);
  assert.equal(recordResult(s, 2, true), s);          // reload of the same day
  s = recordResult(s, 4, true);                        // skipped day 3
  assert.equal(s.streak, 1);
  s = recordResult(s, 5, false);
  assert.deepEqual([s.played, s.won, s.streak, s.best], [4, 3, 0, 2]);
});

test("restore keeps only today's known dishes", () => {
  assert.deepEqual(restore({ n: 3, guesses: ["khinkali", "nope", 4] }, 3), ["khinkali"]);
  assert.deepEqual(restore({ n: 2, guesses: ["khinkali"] }, 3), []);
  assert.deepEqual(restore(null, 3), []);
});
