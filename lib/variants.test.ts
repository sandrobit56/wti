/**
 * File:        lib/variants.test.ts
 * Application: რა ვჭამოთ? (WTI)
 * Author:      Sandro Germanishvili
 * Date:        2026-12-03
 * Version:     v1.0 — diet claims are derived, sourced, and never overstated
 * Description: Locks the diet rules: a dish TYPE claims vegan/vegetarian only when
 *              every version does. Cases below were verified against sources
 *              (georgia.travel, Wikipedia, georgianrecipes.net) on 2026-12-03:
 *              რაჭული ლობიანი/ლობიო use ham or pork fat; lobiani dough often uses
 *              matsoni, egg or butter; açaí bowls are often topped with honey.
 */
import { test } from "node:test";
import assert from "node:assert/strict";
import { DISHES } from "./catalog.ts";
import { dietOf, variantsOf } from "./variants.ts";

test("type diet is derived from variants — never claims more than its versions", () => {
  for (const d of DISHES) {
    const vs = variantsOf(d.slug), diet = dietOf(d.slug);
    if (diet.vegan === "all") assert.ok(vs.every((v) => v.vegan), d.slug);
    if (diet.vegetarian === "all") assert.ok(vs.every((v) => v.vegetarian), d.slug);
    if (diet.vegan === "none") assert.ok(vs.every((v) => !v.vegan), d.slug);
  }
});

test("sourced corrections: lobiani and lobio are not 'vegan' dish types", () => {
  assert.notEqual(dietOf("lobiani").vegan, "all");   // რაჭული = ham; dough = matsoni/butter
  assert.notEqual(dietOf("lobiani").vegetarian, "all"); // რაჭული ლობიანი has ham
  assert.notEqual(dietOf("lobio").vegan, "all");     // რაჭული ლობიო = pork fat/ham
  assert.equal(variantsOf("lobiani").find((v) => v.slug === "lobiani/classic")?.vegan, false);
});

test("mixed menus are 'some', not 'all' (pizza, pasta, curry, brunch)", () => {
  for (const s of ["pizza", "pasta", "curry", "brunch", "risotto", "salad-bowl", "hummus"])
    assert.equal(dietOf(s).vegetarian, "some", s);
});

test("açaí bowl is not claimed vegan (honey/granola)", () => {
  assert.equal(variantsOf("smoothie-bowl").find((v) => v.slug === "smoothie-bowl/acai")?.vegan, false);
});
