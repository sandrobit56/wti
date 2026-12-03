/**
 * File:        lib/corrections.test.ts
 * Application: რა ვჭამოთ? (WTI)
 * Author:      Sandro Germanishvili
 * Date:        2026-12-03
 * Version:     v1.0
 * Description: The corrections log excludes / recategorizes, and fails fast on stale ids.
 */
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { applyCorrections, CORRECTIONS, type Correction } from "./corrections.ts";
import type { Venue } from "./places.ts";

const v = (id: string, cats: string[]): Venue =>
  ({ id, name: id, lat: 41.7, lng: 44.8, address: null, cats, website: null, source: "meta", license: "CDLA-Permissive-2.0" });
const log: Correction[] = [
  { id: "a", action: "exclude", reason: "not food", checked: "2026-12-03", by: "t" },
  { id: "b", action: "recategorize", cats: ["georgian_restaurant"], reason: "wrong cat", checked: "2026-12-03", by: "t" },
];

test("excludes and recategorizes; untouched venues pass through", () => {
  const out = applyCorrections([v("a", ["hot_dog"]), v("b", ["chinese_restaurant"]), v("c", ["cafe"])], log);
  assert.deepEqual(out.map((x) => [x.id, x.cats]), [["b", ["georgian_restaurant"]], ["c", ["cafe"]]]);
});

test("fails fast when a logged id is gone from the data", () => {
  assert.throws(() => applyCorrections([v("a", [])], log), /re-check/);
});

test("every logged correction matches the real data file", () => {
  const file = JSON.parse(readFileSync(new URL("../data/venues.json", import.meta.url), "utf8"));
  assert.doesNotThrow(() => applyCorrections(file.venues, CORRECTIONS));
});
