/**
 * File:        lib/distance.test.ts
 * Application: რა ვჭამოთ? (WTI)
 * Author:      Sandro Germanishvili
 * Date:        2026-12-22
 * Version:     v1.0
 * Description: distParts writes metres under a kilometre, km above, and never "1000 მ".
 */
import { test } from "node:test";
import assert from "node:assert/strict";
import { distParts, formatKm } from "./distance.ts";

test("metres under a kilometre", () => {
  assert.deepEqual(distParts(0.138), { value: "138", unit: "მ" });
  assert.deepEqual(distParts(0), { value: "0", unit: "მ" });
});

test("rounds before choosing the unit: 999.6 m is 1.0 km", () => {
  assert.deepEqual(distParts(0.9996), { value: "1.0", unit: "კმ" });
  assert.equal(formatKm(0.9994), "999 მ");
});

test("kilometres with one decimal", () => {
  assert.equal(formatKm(1.54), "1.5 კმ");
});

test("fails fast on nonsense", () => {
  assert.throws(() => distParts(-1));
  assert.throws(() => distParts(Number.NaN));
});
