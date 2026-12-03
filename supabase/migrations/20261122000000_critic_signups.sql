-- File:        supabase/migrations/20261122000000_critic_signups.sql
-- Application: რა ვჭამოთ? (WTI)
-- Author:      Sandro Germanishvili
-- Date:        2026-12-03
-- Version:     v1.0 — table behind /api/critics (was created by hand before; now in the repo)
-- Description: "გახდი კრიტიკოსი" sign-ups. Written only by the server route with the
--              secret key. RLS on, NO policies. One row per e-mail: a duplicate
--              insert returns 409, which the route answers like a new sign-up.
--              Limits mirror lib/critics.ts (name 60, email 254, loves 140).

create table if not exists public.critic_signups (
  id          bigint generated always as identity primary key,
  created_at  timestamptz not null default now(),
  name        text not null check (char_length(name) between 1 and 60),
  email       text not null check (char_length(email) <= 254 and email = lower(email)),
  district    text,
  loves       text check (char_length(loves) <= 140),
  consent_at  timestamptz not null,
  constraint critic_signups_email_key unique (email)
);

alter table public.critic_signups enable row level security;
revoke all on public.critic_signups from anon, authenticated;
