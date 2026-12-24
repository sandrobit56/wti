# Architecture decision: accounts, platform integrations, ads and promo codes

Author: Sandro Germanishvili · Date: 2026-12-03 · Status: accepted (foundation v10.13, features v11–v12)

## 1. Stack — stay on TypeScript + Postgres
No rewrite. Accounts, partner adapters, ad rules and promo codes are a data-and-rules problem:
- **TypeScript end to end** (Next.js 16 on Vercel): one language for UI, API and shared rules (`lib/offers.ts` runs on the
  server and is tested with the same code the UI uses).
- **Postgres (Supabase) with Row Level Security**: who sees what is enforced by the database.
- **Postgres functions for money-critical steps** (`redeem_promo`): one locked transaction.
- **Ports & adapters** for outside platforms: one interface, one swappable file per platform.

Revisit only if a partner forces an SDK or heavy ML ranking arrives — then add a small separate service, don't rewrite.
When accounts grow: **Zod** schemas at every API boundary.

## 2. Accounts — Supabase Auth
- The anonymous app keeps working. Local history merges into the account only after consent.
- Schema: `profiles`, `user_consents(purpose)`, `dish_events`; everything cascades on deletion. History inserts require
  `has_consent('personalization')` in the RLS policy itself. (Details: `accounts.md`.)

## 3. Wolt / Glovo / Bolt
Their public APIs are **merchant/POS APIs**; no consumer API, no "log in with Wolt", no affiliate API (verified 2026-12-03).
- **Now:** `lib/integrations/delivery.ts` — one `DeliveryProvider` interface, one adapter per platform, deep links with
  referral parameters (`utm_source=ravchamot`). No user data in links.
- **After a partnership:** the adapter gains capabilities (`menuSearch`, `ordering`) via their API from our server.
- Never scrape their sites or apps.

## 4. Ads and sponsored rows — rules in code (`lib/offers.ts` → `mergePlacements()`)
1. Always labelled **„რეკლამა“** (Georgia's Law on Advertising).
2. Never position 1.
3. At most 1 in every 3 rows, never two in a row.
4. Must pass the user's own filters.
5. Never removes an organic result; never shown twice.
6. **The random pick is never sponsored** — it is the product's honesty.

Targeting by context only (district, dish, time); never by health, diet, quiz answers or per-user profiling.
Stats per offer per day, no user ids; budgets in a table the browser can't read.

## 5. Discounts and promo codes
- Partner discounts (shown with terms) and our codes (redeemed in-app).
- Codes stored as sha256; redemption only via `redeem_promo()` under a row lock (signed-in, live, expiry, caps).
  "Invalid", "expired" and "used up" give the same error. Rate-limited like the critics route.

## 6. Open decisions
1. Merchant of record for discounts — recommendation: the venue (we only display), for a long time.
2. Sponsored pricing — recommendation: flat monthly per venue before CPC.
