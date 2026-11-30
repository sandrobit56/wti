import { test } from "node:test";
import assert from "node:assert/strict";
import { icsEvent, nextMealTime, shareText } from "./share.ts";

test("icsEvent builds a valid one-event calendar in UTC with escaped text", () => {
  const ics = icsEvent({ title: "ხინკალი, Café Leila", location: "ი. ჭავჭავაძის 1; ვაკე", start: new Date("2026-12-01T16:00:00Z"), minutes: 90, uid: "wti-1" });
  assert.match(ics, /^BEGIN:VCALENDAR\r\n/);
  assert.match(ics, /\r\nDTSTART:20261201T160000Z\r\n/);
  assert.match(ics, /\r\nDTEND:20261201T173000Z\r\n/);
  assert.match(ics, /SUMMARY:ხინკალი\\, Café Leila/);
  assert.match(ics, /LOCATION:ი. ჭავჭავაძის 1\; ვაკე/);
  assert.match(ics, /END:VCALENDAR\r\n$/);
  assert.throws(() => icsEvent({ title: "x", location: "", start: new Date("x"), minutes: 60, uid: "u" }), /start/);
});

test("nextMealTime: today 20:00 in the evening slot, otherwise the next sensible meal", () => {
  assert.equal(nextMealTime(new Date(2026, 11, 1, 10, 0)).getHours(), 14);
  assert.equal(nextMealTime(new Date(2026, 11, 1, 16, 30)).getHours(), 20);
  const late = nextMealTime(new Date(2026, 11, 1, 21, 30));
  assert.equal(late.getDate(), 2); assert.equal(late.getHours(), 14);
});

test("shareText names the dish and, when chosen, the place", () => {
  assert.equal(shareText("ხინკალი", null), "დღეს ვჭამთ: ხინკალი — რა ვჭამოთ?");
  assert.equal(shareText("ხინკალი", "Café Leila"), "დღეს ვჭამთ: ხინკალი, Café Leila-ში — რა ვჭამოთ?");
});
