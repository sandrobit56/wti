/**
 * File:        lib/account/validate.test.ts
 * Application: რა ვჭამოთ? (WTI)
 * Author:      Sandro Germanishvili
 * Date:        2026-12-09
 * Version:     v1.0
 * Description: The account validators reject everything outside the catalog, the quiz and sane limits.
 */
import test from "node:test";
import assert from "node:assert/strict";
import { DISHES } from "../catalog.ts";
import { QUESTIONS } from "../quiz.ts";
import { VENUE_FILE } from "../venue-data.ts";
import { checkDisplayName, checkEvents, checkFavorite, checkPassword, checkPersona, confirmsDelete, EVENTS_MAX, parseSignUp } from "./validate.ts";

const form = (o: Record<string, string>) => { const f = new FormData(); for (const [k, v] of Object.entries(o)) f.set(k, v); return f; };
const good = { email: " Nino@Example.com ", password: "dzalian-grdzeli-1", confirm: "dzalian-grdzeli-1", name: "ნინო", terms: "on" };

test("sign-up: normalises the e-mail and needs the terms box", () => {
  const r = parseSignUp(form(good));
  assert.ok(r.ok && r.value.email === "nino@example.com" && r.value.name === "ნინო" && r.value.personalization === false);
  assert.equal(parseSignUp(form({ ...good, terms: "" })).ok, false);
  assert.equal(parseSignUp(form({ ...good, confirm: "other-password-1" })).ok, false);
  assert.equal(parseSignUp(form({ ...good, website: "bot" })).ok, false);
  const p = parseSignUp(form({ ...good, personalization: "on" }));
  assert.ok(p.ok && p.value.personalization);
});

test("password: 12–72 bytes", () => {
  assert.equal(checkPassword("short").ok, false);
  assert.equal(checkPassword("ა".repeat(25)).ok, false);   // 25 Georgian letters = 75 bytes
  assert.equal(checkPassword("twelve-chars").ok, true);
});

test("display name: trimmed, ≤40, no control characters, empty = none", () => {
  assert.deepEqual(checkDisplayName("  ნინო   ბ "), { ok: true, value: "ნინო ბ" });
  assert.deepEqual(checkDisplayName(""), { ok: true, value: null });
  assert.equal(checkDisplayName("a".repeat(41)).ok, false);
  assert.equal(checkDisplayName("a\u0007b").ok, false);
});

test("favourites: only our own dishes and venues", () => {
  assert.equal(checkFavorite("dish", DISHES[0].slug).ok, true);
  assert.equal(checkFavorite("venue", VENUE_FILE.venues[0].id).ok, true);
  assert.equal(checkFavorite("dish", "not-a-dish").ok, false);
  assert.equal(checkFavorite("user", DISHES[0].slug).ok, false);
});

test("history batch: known dishes, kinds and times, bounded size", () => {
  const now = Date.now(), slug = DISHES[0].slug;
  assert.equal(checkEvents([{ slug, kind: "pick", at: now - 1000 }], now).ok, true);
  assert.equal(checkEvents([], now).ok, false);
  assert.equal(checkEvents(Array.from({ length: EVENTS_MAX + 1 }, () => ({ slug, kind: "pick", at: now })), now).ok, false);
  assert.equal(checkEvents([{ slug, kind: "eat", at: now }], now).ok, false);
  assert.equal(checkEvents([{ slug, kind: "pick", at: now + 3_600_000 }], now).ok, false);
  assert.equal(checkEvents([{ slug: "x", kind: "pick", at: now }], now).ok, false);
});

test("persona: re-scored on the server, partial quiz rejected", () => {
  const answers = QUESTIONS.map((q) => q.answers[0].id);
  const r = checkPersona(answers);
  assert.ok(r.ok && typeof r.value.persona === "string");
  assert.equal(checkPersona(answers.slice(1)).ok, false);
  assert.equal(checkPersona(["nope"]).ok, false);
});

test("deletion needs the typed word", () => {
  assert.equal(confirmsDelete(form({ confirm: "წაშლა" })), true);
  assert.equal(confirmsDelete(form({ confirm: "delete" })), false);
});
