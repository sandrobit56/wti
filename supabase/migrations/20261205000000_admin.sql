-- File:        supabase/migrations/20261205000000_admin.sql
-- Application: რა ვჭამოთ? (WTI)
-- Author:      Sandro Germanishvili
-- Date:        2026-12-05
-- Version:     v1.0 — Admin v1: admins, audit log, venue corrections
-- Description: All three tables: RLS on, NO policies, anon/authenticated revoked.
--              Only the server (secret key) reads/writes them, and only after
--              lib/admin/auth.ts requireAdmin() has checked the signed-in user.
--   app_admins        — who may open /admin (a Supabase Auth user id).
--   admin_audit       — every admin change: who, what, on which row, before/after.
--   venue_corrections — replaces the hard-coded list in lib/corrections.ts.
--                       The build pulls it (scripts/pull-corrections.mjs) and fails
--                       fast on an id that is not in our venue data.

create table if not exists public.app_admins (
  user_id    uuid primary key references auth.users (id) on delete cascade,
  created_at timestamptz not null default now()
);

create table if not exists public.admin_audit (
  id         bigint generated always as identity primary key,
  at         timestamptz not null default now(),
  actor      uuid not null references auth.users (id),
  action     text not null check (char_length(action) <= 60),
  target     text check (char_length(target) <= 120),
  detail     jsonb not null default '{}'::jsonb
);
create index if not exists admin_audit_at_idx on public.admin_audit (at desc);

create table if not exists public.venue_corrections (
  venue_id   uuid primary key,
  action     text not null check (action in ('exclude', 'recategorize')),
  cats       text[] check ((action = 'recategorize') = (cats is not null and cardinality(cats) between 1 and 8)),
  reason     text not null check (char_length(reason) between 5 and 300),
  checked    date not null default current_date,
  checked_by text not null check (char_length(checked_by) <= 60),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table public.app_admins        enable row level security;
alter table public.admin_audit       enable row level security;
alter table public.venue_corrections enable row level security;
revoke all on public.app_admins, public.admin_audit, public.venue_corrections from anon, authenticated;

-- the two corrections that lived in lib/corrections.ts (2026-12-03 audit)
insert into public.venue_corrections (venue_id, action, cats, reason, checked, checked_by) values
  ('bf049e0e-da5c-4961-91c1-2b1d13d5eaa7', 'exclude', null,
   'KiTo Home — Vietnamese architecture/construction company, not a food venue (tagged hot_dog_restaurant)', '2026-12-03', 'audit'),
  ('3bf729d8-b6da-4ddb-b078-82f425db4412', 'recategorize', array['food_and_drink','georgian_restaurant'],
   'სამიკიტნო მაჭახელა — Georgian chain, tagged chinese/east_asian (other branches are georgian_restaurant)', '2026-12-03', 'audit')
on conflict (venue_id) do nothing;
