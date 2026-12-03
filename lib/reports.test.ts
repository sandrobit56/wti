/**
 * File:        lib/reports.test.ts
 * Application: რა ვჭამოთ? (WTI)
 * Author:      Sandro Germanishvili
 * Date:        2026-12-03
 * Version:     v1.0
 * Description: Only allow-listed reports pass the validator.
 */
import { test } from "node:test";
import assert from "node:assert/strict";
import { checkReport } from "./reports.ts";

const V = "bf049e0e-da5c-4961-91c1-2b1d13d5eaa7";

test("valid dish-level and venue-level reports pass, note is trimmed", () => {
  assert.deepEqual(checkReport({ dish: "lobiani", claim: "diet", note: "  ქონზეა  " }),
    { ok: true, value: { dish_slug: "lobiani", venue_id: null, claim: "diet", note: "ქონზეა" } });
  const r = checkReport({ dish: "hot-dog", venue: V, claim: "venue_wrong" });
  assert.ok(r.ok && r.value.venue_id === V && r.value.note === null);
});

test("unknown dish, claim or venue shape is rejected", () => {
  assert.equal(checkReport({ dish: "nope", claim: "diet" }).ok, false);
  assert.equal(checkReport({ dish: "lobiani", claim: "toString" }).ok, false);   // no prototype keys
  assert.equal(checkReport({ dish: "lobiani", claim: "price", venue: "x'; drop" }).ok, false);
});

test("'other' needs a note; notes are capped", () => {
  assert.equal(checkReport({ dish: "lobiani", claim: "other" }).ok, false);
  assert.equal(checkReport({ dish: "lobiani", claim: "price", note: "ა".repeat(501) }).ok, false);
});
