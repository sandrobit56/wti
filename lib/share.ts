/**
 * File:        lib/share.ts
 * Application: რა ვჭამოთ? (WTI)
 * Author:      Sandro Germanishvili
 * Date:        2026-12-27
 * Version:     2026-12-27: English share text. v1.1 — calendar (.ics) removed by product decision; only the share line remains
 * Description: The line we pass to the system share sheet / clipboard.
 */
export function shareText(dish: string, venue: string | null, lang: "ka" | "en" = "ka"): string {
  if (lang === "en") return venue ? `Eating today: ${dish} at ${venue}. What to eat?` : `Eating today: ${dish}. What to eat?`;
  return venue ? `დღეს ვჭამთ: ${dish}, ${venue}-ში — რა ვჭამოთ?` : `დღეს ვჭამთ: ${dish} — რა ვჭამოთ?`;
}
