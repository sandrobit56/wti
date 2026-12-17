/**
 * File:        lib/cutouts.test.ts
 * Application: რა ვჭამოთ? (WTI)
 * Author:      Sandro Germanishvili
 * Date:        2026-12-17
 * Version:     v1.0
 * Description: Every real cut-out exists on disk and carries its credit; dishes without one
 *              fall back to their sticker.
 */
import { test } from "node:test";
import assert from "node:assert/strict";
import { existsSync } from "node:fs";
import { DISHES } from "./catalog.ts";
import { dishImage } from "./cutouts.ts";

test("each real cut-out is on disk and credited", () => {
  for (const d of DISHES) {
    const img = dishImage(d.slug);
    assert.ok(existsSync(`public${img.src}`), `${d.slug}: ${img.src} missing`);
    if (img.real) assert.ok(img.author && img.license && img.source.startsWith("https://"), `${d.slug}: credit incomplete`);
  }
});

test("most dishes already show real food", () => {
  const real = DISHES.filter((d) => dishImage(d.slug).real).length;
  assert.ok(real >= 55, `only ${real} real photos`);
});
