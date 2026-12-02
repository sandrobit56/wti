/**
 * File:        lib/security.test.ts
 * Application: რა ვჭამოთ? (WTI)
 * Author:      Sandro Germanishvili
 * Date:        2026-11-18
 * Version:     v1.0
 * Description: Tests for lib/security.ts (location coarsening, origin check, rate limit).
 */
import { test } from "node:test";
import assert from "node:assert/strict";
import { BodyError, coarse, isSameOrigin, rateLimiter, readJson, safeHttpUrl } from "./security.ts";

test("coarse: GPS is snapped to ~110 m and bad input fails fast", () => {
  assert.deepEqual(coarse({ lat: 41.7151234, lng: 44.7529876 }), { lat: 41.715, lng: 44.753 });
  assert.throws(() => coarse({ lat: Number.NaN, lng: 44 }));
});

test("isSameOrigin: our page yes, another site no", () => {
  const req = (h: Record<string, string>) => new Request("https://wti-three.vercel.app/api/google-places?q=x", { headers: h });
  assert.equal(isSameOrigin(req({ "sec-fetch-site": "same-origin" })), true);
  assert.equal(isSameOrigin(req({ "sec-fetch-site": "cross-site" })), false);
  assert.equal(isSameOrigin(req({ origin: "https://evil.example" })), false);
  assert.equal(isSameOrigin(req({ origin: "https://wti-three.vercel.app" })), true);
});

test("rateLimiter: blocks after N per minute, recovers after the window", () => {
  const tooMany = rateLimiter(3);
  const t0 = 1_000_000;
  assert.deepEqual([1, 2, 3, 4].map((i) => tooMany("ip", t0 + i)), [false, false, false, true]);
  assert.equal(tooMany("ip", t0 + 61_000), false);
  assert.equal(tooMany("other", t0), false);
});

test("isSameOrigin strict: a request with no origin headers is refused", () => {
  const bare = new Request("https://wti.example/api/critics", { method: "POST" });
  assert.equal(isSameOrigin(bare), true);                    // lenient (GET from old browsers)
  assert.equal(isSameOrigin(bare, { strict: true }), false);  // state-changing: must prove origin
  const ours = new Request("https://wti.example/api/critics", { method: "POST", headers: { origin: "https://wti.example" } });
  assert.equal(isSameOrigin(ours, { strict: true }), true);
  const junk = new Request("https://wti.example/api/critics", { method: "POST", headers: { origin: "not a url" } });
  assert.equal(isSameOrigin(junk, { strict: true }), false);
});

test("rateLimiter: a spray of new keys cannot reset a live counter", () => {
  const tooMany = rateLimiter(1);
  const t = 1_000_000;
  tooMany("victim", t); assert.equal(tooMany("victim", t + 1), true);
  for (let i = 0; i < 6000; i++) tooMany(`spray-${i}`, t + 2);
  assert.equal(tooMany("victim", t + 3), true);   // was: map cleared → limit forgotten
});

test("safeHttpUrl: only absolute http(s)", () => {
  assert.equal(safeHttpUrl("https://example.ge/menu"), "https://example.ge/menu");
  assert.equal(safeHttpUrl("javascript:alert(1)"), null);
  assert.equal(safeHttpUrl("data:text/html,x"), null);
  assert.equal(safeHttpUrl("/relative"), null);
  assert.equal(safeHttpUrl(""), null);
});

test("readJson: caps the body size and rejects bad JSON", async () => {
  const mk = (body: string) => new Request("https://wti.example/api", { method: "POST", body });
  assert.deepEqual(await readJson(mk('{"a":1}'), 100), { a: 1 });
  await assert.rejects(readJson(mk("x".repeat(200)), 100), BodyError);
  await assert.rejects(readJson(mk("{nope"), 100), BodyError);
});

import { venueSite } from "./places.ts";
test("venueSite: bare domains get https, unsafe schemes are dropped", () => {
  assert.equal(venueSite("www.dwc.ge"), "https://www.dwc.ge/");
  assert.equal(venueSite("instagram.com/thebar_meidan"), "https://instagram.com/thebar_meidan");
  assert.equal(venueSite("http://instagram.com/x"), "http://instagram.com/x");
  assert.equal(venueSite("javascript:alert(1)"), null);
  assert.equal(venueSite(null), null);
});
