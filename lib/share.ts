/**
 * File:        lib/share.ts
 * Application: რა ვჭამოთ? (WTI)
 * Author:      Sandro Germanishvili
 * Date:        2026-12-01
 * Version:     v1.0
 * Description: Hand-off to other apps without accounts or tokens:
 *              - icsEvent(): an RFC 5545 calendar file (Google/Apple/Outlook all open it)
 *              - nextMealTime(): a sensible default slot for that event
 *              - shareText(): the line we pass to the system share sheet / clipboard
 */
const esc = (s: string) => s.replace(/\\/g, "\\\\").replace(/;/g, "\;").replace(/,/g, "\\,").replace(/\r?\n/g, "\\n");
const stamp = (d: Date) => d.toISOString().replace(/[-:]/g, "").replace(/\.\d{3}/, "");

export type IcsInput = { title: string; location: string; start: Date; minutes: number; uid: string; url?: string };

export function icsEvent(e: IcsInput): string {
  if (Number.isNaN(e.start.getTime())) throw new Error("icsEvent: invalid start date");
  if (!(e.minutes > 0)) throw new Error("icsEvent: minutes must be > 0");
  const end = new Date(e.start.getTime() + e.minutes * 60_000);
  return [
    "BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//WTI//ra-vchamot//KA", "CALSCALE:GREGORIAN", "METHOD:PUBLISH",
    "BEGIN:VEVENT",
    `UID:${e.uid}@wti`, `DTSTAMP:${stamp(new Date())}`, `DTSTART:${stamp(e.start)}`, `DTEND:${stamp(end)}`,
    `SUMMARY:${esc(e.title)}`, ...(e.location ? [`LOCATION:${esc(e.location)}`] : []), ...(e.url ? [`URL:${e.url}`] : []),
    "END:VEVENT", "END:VCALENDAR", "",
  ].join("\r\n");
}

/** Lunch at 14:00 before 13:00, dinner at 20:00 before 19:00, else tomorrow's lunch. Local time. */
export function nextMealTime(now: Date): Date {
  const at = (dayOffset: number, h: number) => new Date(now.getFullYear(), now.getMonth(), now.getDate() + dayOffset, h, 0, 0);
  const h = now.getHours() + now.getMinutes() / 60;
  return h < 13 ? at(0, 14) : h < 19 ? at(0, 20) : at(1, 14);
}

export function shareText(dish: string, venue: string | null): string {
  return venue ? `დღეს ვჭამთ: ${dish}, ${venue}-ში — რა ვჭამოთ?` : `დღეს ვჭამთ: ${dish} — რა ვჭამოთ?`;
}
