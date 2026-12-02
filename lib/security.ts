/**
 * File:        lib/security.ts
 * Application: რა ვჭამოთ? (WTI)
 * Author:      Sandro Germanishvili
 * Date:        2026-11-18
 * Version:     v1.1 — review fixes: state-changing requests must prove their origin (no header = no);
 *              the rate limiter evicts expired entries instead of clearing everyone (an IP spray
 *              used to reset every limit); safeHttpUrl() for links that come from data;
 *              readJson() with a byte cap.
 * Description: Small, testable security helpers shared by client and API routes.
 *   coarse()      — GPS → ~110 m grid before it is stored, put in a URL or sent to
 *                   Google. Enough for "places within 1 km", useless for finding a
 *                   home address. Applied once, at the source (geolocation callback).
 *   isSameOrigin()— API routes that spend money (Google) only answer our own pages.
 *   rateLimiter() — per-IP sliding window, in memory per server instance. A guard
 *                   against one noisy client, NOT the spending cap (Google quota is).
 *   clientIp()    — first hop of x-forwarded-for. Vercel overwrites this header at its edge
 *                   (anti-spoofing), so on Vercel it is the real client.
 *   safeHttpUrl() — only http(s) URLs from datasets reach an href.
 *   readJson()    — request body with a size cap.
 */

export type LatLng = { lat: number; lng: number };

/** 3 decimals ≈ 110 m (latitude), ≈ 85 m (longitude at Tbilisi). */
export const COARSE_DECIMALS = 3;

export function coarse(p: LatLng): LatLng {
  if (!Number.isFinite(p.lat) || !Number.isFinite(p.lng)) throw new Error("coarse: bad coordinates");
  const f = 10 ** COARSE_DECIMALS;
  return { lat: Math.round(p.lat * f) / f, lng: Math.round(p.lng * f) / f };
}

/**
 * True when the request comes from our own page. Browsers send `Sec-Fetch-Site`
 * on every fetch; older ones send `Origin` on cross-site requests. A script on
 * another site therefore cannot use our paid endpoint. (A server-side script can
 * forge headers — the per-IP limit and Google's daily quota cover that.)
 */
export function isSameOrigin(request: Request, opts: { strict?: boolean } = {}): boolean {
  const site = request.headers.get("sec-fetch-site");
  if (site) return site === "same-origin";
  const origin = request.headers.get("origin");
  // GETs from old browsers carry no Origin. A state-changing request (strict) must name its origin:
  // a script calling the endpoint directly sends neither header, and gets "no".
  if (!origin) return !opts.strict;
  try { return new URL(origin).host === new URL(request.url).host; } catch { return false; }
}

export function clientIp(request: Request): string {
  return request.headers.get("x-forwarded-for")?.split(",")[0].trim() || "unknown";
}

const WINDOW_MS = 60_000, MAX_KEYS = 5000;

export function rateLimiter(perMinute: number) {
  const hits = new Map<string, number[]>();
  return function tooMany(key: string, now = Date.now()): boolean {
    if (hits.size >= MAX_KEYS) {
      // bounded memory: drop only windows that have expired; never wipe live counters
      for (const [k, ts] of hits) if (now - ts[ts.length - 1] >= WINDOW_MS) hits.delete(k);
      if (hits.size >= MAX_KEYS) return true;   // still full of live keys: fail closed for newcomers
    }
    const recent = (hits.get(key) ?? []).filter((t) => now - t < WINDOW_MS);
    recent.push(now);
    hits.set(key, recent);
    return recent.length > perMinute;
  };
}

/** The URL if it is absolute http(s), otherwise null — data can carry javascript: or data: links. */
export function safeHttpUrl(raw: string | null | undefined): string | null {
  if (!raw) return null;
  try {
    const u = new URL(raw);
    return u.protocol === "https:" || u.protocol === "http:" ? u.href : null;
  } catch { return null; }
}

export class BodyError extends Error {}

/** JSON body, at most `maxBytes` (counted on the bytes actually read, not on Content-Length alone). */
export async function readJson(request: Request, maxBytes: number): Promise<unknown> {
  const declared = Number(request.headers.get("content-length") ?? 0);
  if (declared > maxBytes) throw new BodyError("too large");
  const text = await request.text();
  if (new TextEncoder().encode(text).length > maxBytes) throw new BodyError("too large");
  try { return JSON.parse(text); } catch { throw new BodyError("bad json"); }
}
