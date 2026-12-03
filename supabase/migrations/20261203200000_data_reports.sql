-- File:        supabase/migrations/20261203200000_data_reports.sql
-- Application: რა ვჭამოთ? (WTI)
-- Author:      Sandro Germanishvili
-- Date:        2026-12-03
-- Version:     v1.0 — "რამე არასწორია?" data reports
-- Description: User reports about wrong data (diet, price, venue …). Written only by
--              the server route /api/report with the secret key. RLS on and NO
--              policies: browsers (anon/authenticated) can neither read nor write.
--              Constraints mirror lib/reports.ts so bad rows fail in the DB too.
--              Independent of 20261203000000_accounts_offers.sql (not applied yet).

create table if not exists public.data_reports (
  id          bigint generated always as identity primary key,
  created_at  timestamptz not null default now(),
  dish_slug   text not null check (dish_slug ~ '^[a-z0-9-]{2,40}$'),
  venue_id    uuid,
  claim       text not null check (claim in ('diet','price','spicy','name','venue_wrong','venue_closed','other')),
  note        text check (char_length(note) <= 500),
  status      text not null default 'new' check (status in ('new','reviewing','fixed','rejected')),
  resolution  text,                    -- what we did, e.g. "lib/corrections.ts 2026-12-04"
  resolved_at timestamptz
);

alter table public.data_reports enable row level security;
-- no policies on purpose: only the service/secret key (server) can touch this table
revoke all on public.data_reports from anon, authenticated;

create index if not exists data_reports_open_idx on public.data_reports (status, created_at desc);
create index if not exists data_reports_dish_idx on public.data_reports (dish_slug);
