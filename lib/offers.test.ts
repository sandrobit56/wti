import { test } from "node:test";
import assert from "node:assert/strict";
import { mergePlacements, type Placement } from "./offers.ts";

type V = { id: string; veg: boolean };
const v = (id: string, veg = true): V => ({ id, veg });
const ad = (item: V, offerId = "o1"): Placement<V> => ({ item, sponsor: { offerId, partner: "p" } });
const key = (x: V) => x.id, any = () => true;

test("no offers: the organic list is returned unchanged, nothing marked", () => {
  const r = mergePlacements([v("a"), v("b"), v("c")], [], key, any);
  assert.deepEqual(r.map((x) => x.item.id), ["a", "b", "c"]);
  assert.ok(r.every((x) => x.sponsor === null));
});

test("insert: second row, marked, nothing organic removed", () => {
  const r = mergePlacements([v("a"), v("b"), v("c")], [ad(v("s"))], key, any);
  assert.deepEqual(r.map((x) => x.item.id), ["a", "s", "b", "c"]);
  assert.equal(r[1].sponsor?.offerId, "o1");
  assert.equal(r.filter((x) => x.sponsor).length, 1);
});

test("never first, never in a list too short to carry one (1 per 3)", () => {
  assert.deepEqual(mergePlacements([v("a")], [ad(v("s"))], key, any).map((x) => x.item.id), ["a"]);
  assert.deepEqual(mergePlacements([], [ad(v("s"))], key, any), []);
  const two = mergePlacements([v("a"), v("b")], [ad(v("s"))], key, any);
  assert.deepEqual(two.map((x) => x.item.id), ["a", "s", "b"]);   // 3 rows shown, 1 sponsored
});

test("at most one per list, even with several offers", () => {
  const r = mergePlacements([v("a"), v("b"), v("c"), v("d"), v("e")], [ad(v("s1"), "o1"), ad(v("s2"), "o2")], key, any);
  assert.equal(r.filter((x) => x.sponsor).length, 1);
});

test("ads obey the user's filters: a failing offer is skipped for the next one", () => {
  const r = mergePlacements([v("a"), v("b"), v("c")], [ad(v("steak", false), "o1"), ad(v("salad"), "o2")], key, (x) => x.veg);
  assert.deepEqual(r.map((x) => x.item.id), ["a", "salad", "b", "c"]);
  const none = mergePlacements([v("a"), v("b"), v("c")], [ad(v("steak", false))], key, (x) => x.veg);
  assert.ok(none.every((x) => x.sponsor === null));
});

test("no duplicates: an offer already listed is marked in place; first place stays organic", () => {
  const mid = mergePlacements([v("a"), v("b"), v("c")], [ad(v("c"))], key, any);
  assert.deepEqual(mid.map((x) => [x.item.id, Boolean(x.sponsor)]), [["a", false], ["b", false], ["c", true]]);
  const top = mergePlacements([v("a"), v("b"), v("c")], [ad(v("a"))], key, any);
  assert.ok(top.every((x) => x.sponsor === null));
});
