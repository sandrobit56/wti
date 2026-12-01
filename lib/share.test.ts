import { test } from "node:test";
import assert from "node:assert/strict";
import { shareText } from "./share.ts";

test("shareText names the dish and, when chosen, the place", () => {
  assert.equal(shareText("ხინკალი", null), "დღეს ვჭამთ: ხინკალი — რა ვჭამოთ?");
  assert.equal(shareText("ხინკალი", "Café Leila"), "დღეს ვჭამთ: ხინკალი, Café Leila-ში — რა ვჭამოთ?");
});
