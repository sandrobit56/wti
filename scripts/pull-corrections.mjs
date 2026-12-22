/**
 * File:        scripts/pull-corrections.mjs
 * Application: რა ვჭამოთ? (WTI)
 * Author:      Sandro Germanishvili
 * Date:        2026-12-22
 * Version:     v1.1 — only a PRODUCTION build requires the pull. Preview builds (branches) have no
 *              Supabase env, so they failed every time; they now use the committed snapshot.
 *              v1.0
 * Description: Prebuild step. Supabase `venue_corrections` (edited in /admin) is the
 *              source of truth; this writes it to data/venue-corrections.json, which
 *              lib/corrections.ts applies and the tests validate before deploy.
 *              On a Vercel PRODUCTION build the pull is REQUIRED: missing env or a failed
 *              request fails the build (the previous deploy stays live). Previews and local
 *              builds without env use the committed snapshot.
 */
import { writeFileSync } from "node:fs";

const url = process.env.SUPABASE_URL, key = process.env.SUPABASE_SECRET_KEY;
const production = process.env.VERCEL_ENV === "production";   // previews must not need the secret

if (!url || !key) {
  if (production) { console.error("pull-corrections: SUPABASE_URL / SUPABASE_SECRET_KEY missing on the production build"); process.exit(1); }
  console.log("pull-corrections: no Supabase env — using committed snapshot");
  process.exit(0);
}

const headers = { apikey: key };
if (key.startsWith("eyJ")) headers.Authorization = `Bearer ${key}`;
const res = await fetch(`${url}/rest/v1/venue_corrections?select=venue_id,action,cats,reason,checked,checked_by&order=venue_id`, { headers });
if (!res.ok) { console.error("pull-corrections: HTTP", res.status); process.exit(1); }
const corrections = await res.json();
const file = { source: "supabase public.venue_corrections — snapshot for local dev/tests; the Vercel build always pulls fresh (scripts/pull-corrections.mjs)", pulledAt: new Date().toISOString().slice(0, 10), corrections };
writeFileSync(new URL("../data/venue-corrections.json", import.meta.url), JSON.stringify(file, null, 2) + "\n");
console.log(`pull-corrections: ${corrections.length} corrections`);
