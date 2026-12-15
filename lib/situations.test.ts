/**
 * File:        lib/situations.test.ts
 * Application: რა ვჭამოთ? (WTI)
 * Author:      Sandro Germanishvili
 * Date:        2026-12-15
 * Version:     v1.1 — follows the three v12 chips. v1.0
 * Description: Situation chips: every chip leaves a full wheel, the active chip is detected only
 *   while the filters are exactly what it set, and the spin logic's anyTime switch.
 */
import { test } from "node:test";
import assert from "node:assert/strict";
import { DISHES } from "./catalog.ts";
import { DEFAULT_FILTERS, NO_PREFS, WHEEL_SIZE, countMatching, mealTimeAt, weightOf, type SpinContext } from "./spin.ts";
import { SITUATIONS, activeSituation, applySituation } from "./situations.ts";

const ctx = (over: Partial<SpinContext> = {}): SpinContext => ({
  filters: DEFAULT_FILTERS, now: new Date("2026-12-13T20:00:00"), excluded: [], random: false, available: null, prefs: NO_PREFS, mood: null, history: [], ...over,
});

test("every situation still fills a whole wheel", () => {
  for (const s of SITUATIONS) {
    const n = countMatching(DISHES, ctx({ filters: applySituation(s).filters }));
    assert.ok(n >= WHEEL_SIZE, `${s.id}: only ${n} dishes`);
  }
});

test("situation ids and labels are unique", () => {
  assert.equal(new Set(SITUATIONS.map((s) => s.id)).size, SITUATIONS.length);
  assert.equal(new Set(SITUATIONS.map((s) => s.label)).size, SITUATIONS.length);
});

test("the chip is lit exactly while its filters are untouched", () => {
  for (const s of SITUATIONS) {
    const a = applySituation(s);
    assert.equal(activeSituation(a.filters, a.mood), s.id);
  }
  const light = applySituation(SITUATIONS.find((s) => s.id === "light")!);
  assert.equal(activeSituation({ ...light.filters, diet: ["vegan"] }, light.mood), null);
  assert.equal(activeSituation(DEFAULT_FILTERS, null), null);
});

test("order of chosen groups does not matter", () => {
  const quick = applySituation(SITUATIONS.find((s) => s.id === "quick")!);
  assert.equal(activeSituation({ ...quick.filters, tastes: [...quick.filters.tastes].reverse() }, quick.mood), "quick");
});

test("anyTime switches the time-of-day weighting off", () => {
  const breakfastOnly = DISHES.find((d) => !d.meals.includes(mealTimeAt(new Date("2026-12-13T20:00:00"))))!;
  assert.ok(breakfastOnly, "need a dish that does not fit the evening");
  const timed = weightOf(breakfastOnly, ctx());
  const free = weightOf(breakfastOnly, ctx({ anyTime: true }));
  assert.ok(free > timed, `${free} should beat ${timed}`);
});
