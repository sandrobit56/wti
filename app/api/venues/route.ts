/**
 * File:        app/api/venues/route.ts
 * Application: რა ვჭამოთ? (WTI)
 * Author:      Sandro Germanishvili
 * Date:        2026-12-03
 * Version:     v1.2 — reads corrected venues (lib/venue-data.ts); was v1.1 — optional &limit=1…30 for the map (default 6)
 * Description: GET /api/venues?dish=khinkali&lat=41.71&lng=44.75&r=2
 *              Returns nearby venues that probably serve the dish. The full
 *              dataset stays on the server (thousands of rows), the client gets ≤6.
 *              Bad input → 400 (fail fast, no guessing).
 */
import { DISHES } from "@/lib/catalog.ts";
import { clientIp, rateLimiter } from "@/lib/security.ts";
import { matchVenues, RADII_KM } from "@/lib/places.ts";
import { VENUE_FILE } from "@/lib/venue-data.ts";

const file = VENUE_FILE;

const tooMany = rateLimiter(60); // per IP per minute — data is public, this only stops floods

export async function GET(request: Request) {
  if (tooMany(clientIp(request))) return Response.json({ error: "rate" }, { status: 429 });
  const q = new URL(request.url).searchParams;
  const dish = DISHES.find((d) => d.slug === q.get("dish"));
  const lat = Number(q.get("lat"));
  const lng = Number(q.get("lng"));
  const r = Number(q.get("r"));

  if (!dish) return Response.json({ error: "unknown dish" }, { status: 400 });
  if (!Number.isFinite(lat) || !Number.isFinite(lng) || Math.abs(lat) > 90 || Math.abs(lng) > 180) {
    return Response.json({ error: "bad lat/lng" }, { status: 400 });
  }
  if (!(RADII_KM as readonly number[]).includes(r)) {
    return Response.json({ error: `r must be one of ${RADII_KM.join(", ")}` }, { status: 400 });
  }

  const rawLimit = q.get("limit");
  const limit = rawLimit === null ? 6 : Number(rawLimit);
  if (!Number.isInteger(limit) || limit < 1 || limit > 30) {
    return Response.json({ error: "limit must be an integer 1–30" }, { status: 400 });
  }

  return Response.json({
    datasetReady: file.venues.length > 0,
    generatedAt: file.generatedAt,
    venues: matchVenues(file.venues, dish, { lat, lng }, r, limit),
  });
}
