/**
 * File:        lib/share.ts
 * Application: რა ვჭამოთ? (WTI)
 * Author:      Sandro Germanishvili
 * Date:        2026-12-01
 * Version:     v1.1 — calendar (.ics) removed by product decision; only the share line remains
 * Description: The line we pass to the system share sheet / clipboard.
 */
export function shareText(dish: string, venue: string | null): string {
  return venue ? `დღეს ვჭამთ: ${dish}, ${venue}-ში — რა ვჭამოთ?` : `დღეს ვჭამთ: ${dish} — რა ვჭამოთ?`;
}
