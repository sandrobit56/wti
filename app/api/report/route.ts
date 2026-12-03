/**
 * File:        app/api/report/route.ts
 * Application: რა ვჭამოთ? (WTI)
 * Author:      Sandro Germanishvili
 * Date:        2026-12-03
 * Version:     v1.0 — "რამე არასწორია?" reports → Supabase `data_reports`
 * Description: Same guards as /api/critics: strict same-origin, 5 req/min per IP,
 *              2 KB body cap, honeypot. Validated by lib/reports.ts (allow-list);
 *              a venue id must exist in our corrected venue data. Writes with the
 *              server-only secret key (SUPABASE_URL, SUPABASE_SECRET_KEY); the table
 *              has RLS on and no policies. Logs status codes only, never bodies.
 */
import { checkReport } from "@/lib/reports.ts";
import { BodyError, clientIp, isSameOrigin, rateLimiter, readJson } from "@/lib/security.ts";
import { VENUE_FILE } from "@/lib/venue-data.ts";

const MAX_BODY = 2048;
const tooMany = rateLimiter(5);
const VENUE_IDS = new Set(VENUE_FILE.venues.map((v) => v.id));

export async function POST(request: Request) {
  if (!isSameOrigin(request, { strict: true })) return Response.json({ error: "origin" }, { status: 403 });
  if (tooMany(clientIp(request))) return Response.json({ error: "rate" }, { status: 429 });

  const url = process.env.SUPABASE_URL, key = process.env.SUPABASE_SECRET_KEY;
  if (!url || !key) return Response.json({ error: "not-configured" }, { status: 503 });

  let body: Record<string, unknown>;
  try {
    const raw = await readJson(request, MAX_BODY);
    if (typeof raw !== "object" || raw === null || Array.isArray(raw)) return Response.json({ error: "bad json" }, { status: 400 });
    body = raw as Record<string, unknown>;
  } catch (e) {
    if (e instanceof BodyError) return Response.json({ error: e.message }, { status: e.message === "too large" ? 413 : 400 });
    throw e;
  }
  if (typeof body.website === "string" && body.website !== "") return Response.json({ ok: true }); // honeypot

  const check = checkReport(body);
  if (!check.ok) return Response.json({ error: check.message }, { status: 400 });
  if (check.value.venue_id && !VENUE_IDS.has(check.value.venue_id)) return Response.json({ error: "უცნობი ადგილი" }, { status: 400 });

  const headers: Record<string, string> = { apikey: key, "Content-Type": "application/json", Prefer: "return=minimal" };
  if (key.startsWith("eyJ")) headers.Authorization = `Bearer ${key}`; // legacy service_role JWT
  const res = await fetch(`${url}/rest/v1/data_reports`, { method: "POST", headers, body: JSON.stringify(check.value) });
  if (!res.ok) {
    console.error("report insert failed", res.status);
    return Response.json({ error: "save failed" }, { status: 502 });
  }
  return Response.json({ ok: true });
}
