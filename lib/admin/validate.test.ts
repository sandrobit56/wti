/**
 * File:        lib/admin/validate.test.ts
 * Application: რა ვჭამოთ? (WTI)
 * Author:      Sandro Germanishvili
 * Date:        2026-12-05
 * Version:     v1.0
 * Description: Admin form validators accept only well-formed input.
 */
import { test } from "node:test";
import assert from "node:assert/strict";
import { parseCorrection, parseEmail, parseNewPassword, parseReportUpdate, parseRole, parseUserId, parseUserSearch } from "./validate.ts";

const fd = (o: Record<string, string>) => { const f = new FormData(); for (const [k, v] of Object.entries(o)) f.set(k, v); return f; };
const V = "bf049e0e-da5c-4961-91c1-2b1d13d5eaa7";

test("report update: closing needs a resolution", () => {
  assert.equal(parseReportUpdate(fd({ id: "3", status: "fixed" })).ok, false);
  assert.deepEqual(parseReportUpdate(fd({ id: "3", status: "fixed", resolution: " corrections.ts " })),
    { ok: true, value: { id: 3, status: "fixed", resolution: "corrections.ts" } });
  assert.equal(parseReportUpdate(fd({ id: "3", status: "deleted" })).ok, false);
  assert.equal(parseReportUpdate(fd({ id: "-1", status: "new" })).ok, false);
});

test("correction: venue must exist; recategorize needs clean categories", () => {
  const known = (id: string) => id === V;
  assert.equal(parseCorrection(fd({ venue_id: "bf049e0e-0000-0000-0000-000000000000", action: "exclude", reason: "not food" }), known).ok, false);
  assert.deepEqual(parseCorrection(fd({ venue_id: V.toUpperCase(), action: "exclude", reason: "not food" }), known),
    { ok: true, value: { venue_id: V, action: "exclude", cats: null, reason: "not food" } });
  assert.equal(parseCorrection(fd({ venue_id: V, action: "recategorize", reason: "wrong cat", cats: "Georgian Restaurant" }), known).ok, false);
  const r = parseCorrection(fd({ venue_id: V, action: "recategorize", reason: "wrong cat", cats: "food_and_drink, georgian_restaurant" }), known);
  assert.ok(r.ok && r.value.cats?.length === 2);
});

test("email shape", () => {
  assert.equal(parseEmail(fd({ email: "Sandro@Example.com " })).ok, true);
  assert.equal(parseEmail(fd({ email: "nope" })).ok, false);
});

test("new password: 12+ chars, typed twice", () => {
  assert.equal(parseNewPassword(fd({ password: "short", confirm: "short" })).ok, false);
  assert.equal(parseNewPassword(fd({ password: "long-enough-pass", confirm: "long-enough-pasS" })).ok, false);
  assert.equal(parseNewPassword(fd({ password: "long-enough-pass", confirm: "long-enough-pass" })).ok, true);
});

test("users: id is a uuid, role is one of three, search is bounded", () => {
  const f = (o: Record<string, string>) => { const x = new FormData(); for (const [k, v] of Object.entries(o)) x.set(k, v); return x; };
  assert.equal(parseUserId(f({ user_id: "0b7c7c8e-1f2a-4b3c-9d4e-5f6a7b8c9d0e" })).ok, true);
  assert.equal(parseUserId(f({ user_id: "1; drop table" })).ok, false);
  assert.equal(parseRole(f({ role: "critic" })).ok, true);
  assert.equal(parseRole(f({ role: "admin" })).ok, false);   // admin is app_admins, never a profile role
  assert.deepEqual(parseUserSearch({ q: "  nino ", p: "2" }), { q: "nino", page: 2 });
  assert.deepEqual(parseUserSearch({ p: "-1" }), { q: "", page: 0 });
  assert.equal(parseUserSearch({ q: "x".repeat(200) }).q.length, 80);
});
