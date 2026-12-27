/**
 * File:        lib/en.test.ts
 * Application: რა ვჭამოთ? (WTI)
 * Author:      Sandro Germanishvili
 * Date:        2026-12-27
 * Version:     v1.0
 * Description: The English site can't silently show Georgian: every t("…") in the components and
 *              every data text they show needs an entry, and no component may hold bare Georgian.
 */
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync, readdirSync } from "node:fs";
import { EN } from "./en.ts";
import { EN_VARIANTS } from "./en-variants.ts";
import { DISHES } from "./catalog.ts";
import { VARIANTS } from "./variants.ts";
import { PERSONAS } from "./personas.ts";
import { QUESTIONS } from "./quiz.ts";
import { SITUATIONS } from "./situations.ts";
import { NEIGHBORHOODS } from "./places.ts";
import { CLAIMS, checkReport } from "./reports.ts";
import { checkSignup } from "./critics.ts";

const GEO = /[ა-ჿᲐ-Ჿ]/;
const SKIP = new Set(["FilterPanel.tsx", "Words.tsx", "Lang.tsx"]);   // two unused on the public pages; t() itself
const files = [...readdirSync("components").filter((f) => f.endsWith(".tsx") && !SKIP.has(f)), "account/FavButton.tsx"];
const code = (f: string) => readFileSync(`components/${f}`, "utf8").replace(/\/\*[\s\S]*?\*\//g, "").replace(/(?<!:)\/\/.*$/gm, "");

test("every t(\"…\") in the components has English", () => {
  let n = 0;
  for (const f of files) for (const m of code(f).matchAll(/\bt\("([^"]+)"/g)) { n++; assert.ok(EN[m[1]], `${f}: ${m[1]}`); }
  assert.ok(n > 100, `only ${n} texts found: did the pattern break?`);
});

test("Georgian outside t() is a dictionary key or on purpose", () => {
  const onPurpose = new Set(["აბგდ", "ქარ", "ქართული ვერსია"]);   // quiz letters, the language switch
  for (const f of files) {
    const rest = code(f).replace(/\bt\("[^"]+"/g, "");
    for (const m of rest.matchAll(/"([^"\n]*)"/g)) if (GEO.test(m[1]) && !onPurpose.has(m[1])) assert.ok(EN[m[1]], `${f}: ${m[1]}`);
    assert.doesNotMatch(rest.replace(/"[^"\n]*"/g, ""), GEO, `${f}: Georgian that never reaches t()`);
  }
});

test("dishes, cuisines, personas, quiz, filters and places have English", () => {
  const texts = [
    ...DISHES.flatMap((d) => [d.name, d.cuisine]),
    ...Object.values(PERSONAS).flatMap((p) => [p.name, p.line]),
    ...QUESTIONS.flatMap((q) => [q.text, ...q.answers.map((a) => a.label)]).filter((s) => GEO.test(s)),
    ...SITUATIONS.map((s) => s.label), ...NEIGHBORHOODS.map((n) => n.name), ...Object.values(CLAIMS),
  ];
  for (const s of texts) assert.ok(EN[s], s);
});

test("every dish version has an English name and description, and none is left over", () => {
  const ours = new Set(VARIANTS.map((v) => v.slug));
  for (const v of VARIANTS) { const e = EN_VARIANTS[v.type]?.[v.slug.slice(v.type.length + 1)]; assert.ok(e?.[0] && e[1], v.slug); }
  for (const [type, list] of Object.entries(EN_VARIANTS)) for (const k of Object.keys(list)) assert.ok(ours.has(`${type}/${k}`), `${type}/${k}`);
});

test("form errors have English", () => {
  const ok = { name: "a", email: "a@b.ge", district: "", loves: "", consent: true };
  const long = "x".repeat(600);
  const checks = [
    ...[{ name: "" }, { name: long }, { email: "x" }, { district: "x" }, { loves: long }, { consent: false }].map((o) => checkSignup({ ...ok, ...o })),
    ...[{ dish: "x" }, { venue: "x" }, { claim: "x" }, { note: long }, { claim: "other" }].map((o) => checkReport({ dish: "khinkali", claim: "price", ...o })),
  ];
  for (const c of checks) { assert.equal(c.ok, false); if (!c.ok) assert.ok(EN[c.message], c.message); }
});

test("no English entry contains Georgian, and {values} match", () => {
  const vars = (s: string) => [...s.matchAll(/\{\w+\}/g)].map((m) => m[0]).sort().join();
  for (const [ka, en] of Object.entries(EN)) { assert.doesNotMatch(en, GEO, ka); assert.equal(vars(en), vars(ka), ka); }
  assert.doesNotMatch(JSON.stringify(EN_VARIANTS), GEO);
});
