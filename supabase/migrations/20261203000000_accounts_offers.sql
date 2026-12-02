-- File:        supabase/migrations/20261203000000_accounts_offers.sql
-- Application: რა ვჭამოთ? (WTI)
-- Author:      Sandro Germanishvili
-- Date:        2026-12-03
-- Version:     v1.0 — NOT APPLIED. Review, then run in Supabase (SQL editor or `supabase db push`).
-- Description: Accounts, consent, partner offers, promo codes and aggregate stats.
--   Principles (see claude/architecture-v12.md):
--   * every user-owned row cascades away with the account (one-click deletion);
--   * personal history is written only with an explicit 'personalization' consent;
--   * offers are targeted by context (district, dish) — never by health/diet answers;
--   * ad statistics are aggregates per offer per day — no per-user tracking;
--   * promo codes are stored hashed and redeemed only through one locked server function;
--   * browser access only where a policy says so (RLS on every table).

-- ─────────────────────────── accounts ───────────────────────────
create table public.profiles (
  user_id      uuid primary key references auth.users (id) on delete cascade,
  display_name text check (char_length(display_name) <= 40),
  created_at   timestamptz not null default now()
);
alter table public.profiles enable row level security;
create policy "own profile: read"   on public.profiles for select using (auth.uid() = user_id);
create policy "own profile: update" on public.profiles for update using (auth.uid() = user_id) with check (auth.uid() = user_id);

-- a profile row appears with the account
create function public.handle_new_user() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  insert into public.profiles (user_id) values (new.id);
  return new;
end $$;
create trigger on_auth_user_created after insert on auth.users
  for each row execute function public.handle_new_user();

-- ─────────────────────────── consent ───────────────────────────
create type public.consent_purpose as enum ('personalization', 'offers_email');
create table public.user_consents (
  user_id    uuid not null references auth.users (id) on delete cascade,
  purpose    public.consent_purpose not null,
  granted    boolean not null,
  updated_at timestamptz not null default now(),
  primary key (user_id, purpose)
);
alter table public.user_consents enable row level security;
create policy "own consents: read"   on public.user_consents for select using (auth.uid() = user_id);
create policy "own consents: insert" on public.user_consents for insert with check (auth.uid() = user_id);
create policy "own consents: update" on public.user_consents for update using (auth.uid() = user_id) with check (auth.uid() = user_id);

create function public.has_consent(p public.consent_purpose) returns boolean
language sql stable security definer set search_path = '' as $$
  select coalesce((select granted from public.user_consents where user_id = auth.uid() and purpose = p), false)
$$;

-- ─────────────────────────── personal history (v11 sync) ───────────────────────────
create type public.dish_event_kind as enum ('pick', 'skip', 'never');
create table public.dish_events (
  id        bigint generated always as identity primary key,
  user_id   uuid not null references auth.users (id) on delete cascade,
  dish_slug text not null check (dish_slug ~ '^[a-z0-9-]{1,40}$'),
  kind      public.dish_event_kind not null,
  at        timestamptz not null default now()
);
create index dish_events_user_at on public.dish_events (user_id, at desc);
alter table public.dish_events enable row level security;
create policy "own history: read"   on public.dish_events for select using (auth.uid() = user_id);
create policy "own history: delete" on public.dish_events for delete using (auth.uid() = user_id);
create policy "own history: insert with consent" on public.dish_events for insert
  with check (auth.uid() = user_id and public.has_consent('personalization'));

-- ─────────────────────────── partners & offers ───────────────────────────
create type public.partner_kind as enum ('venue', 'platform', 'brand');
create table public.partners (
  id         uuid primary key default gen_random_uuid(),
  name       text not null check (char_length(name) <= 80),
  kind       public.partner_kind not null,
  website    text check (website ~ '^https://'),
  created_at timestamptz not null default now()
);

create type public.offer_kind   as enum ('sponsored_venue', 'discount', 'promo_code');
create type public.offer_status as enum ('draft', 'live', 'paused', 'ended');
create table public.offers (
  id            uuid primary key default gen_random_uuid(),
  partner_id    uuid not null references public.partners (id) on delete cascade,
  kind          public.offer_kind not null,
  status        public.offer_status not null default 'draft',
  title         text not null check (char_length(title) <= 80),
  terms         text check (char_length(terms) <= 400),           -- shown to the user, always
  venue_ref     text,                                              -- our venue id (data/venues.json)
  dish_slugs    text[] not null default '{}',                      -- context targeting only
  districts     text[] not null default '{}',                      -- empty = whole city
  discount_pct  smallint check (discount_pct between 1 and 90),
  starts_at     timestamptz not null,
  ends_at       timestamptz not null,
  created_at    timestamptz not null default now(),
  check (ends_at > starts_at)
);
create index offers_live on public.offers (status, starts_at, ends_at);

-- money stays server-side: budgets are a separate table with no browser policy
create table public.offer_budgets (
  offer_id     uuid primary key references public.offers (id) on delete cascade,
  budget_gel   numeric(10, 2) not null check (budget_gel >= 0),
  cpm_gel      numeric(8, 2),
  cpc_gel      numeric(8, 2)
);

alter table public.partners      enable row level security;
alter table public.offers        enable row level security;
alter table public.offer_budgets enable row level security;
-- anyone may read what is live right now (that is what the UI shows, labelled "რეკლამა")
create policy "live offers are public" on public.offers for select
  using (status = 'live' and now() between starts_at and ends_at);
create policy "partners of live offers are public" on public.partners for select
  using (exists (select 1 from public.offers o where o.partner_id = partners.id and o.status = 'live' and now() between o.starts_at and o.ends_at));
-- offer_budgets: no policy = no browser access; the server uses the secret key

-- ─────────────────────────── promo codes ───────────────────────────
create extension if not exists pgcrypto with schema extensions;

create table public.promo_codes (
  id               uuid primary key default gen_random_uuid(),
  offer_id         uuid not null references public.offers (id) on delete cascade,
  code_hash        text not null unique,                 -- sha256(upper(trim(code))), hex
  max_redemptions  integer check (max_redemptions > 0),  -- null = unlimited
  per_user_limit   smallint not null default 1 check (per_user_limit > 0),
  redeemed_count   integer not null default 0,
  expires_at       timestamptz
);
create table public.promo_redemptions (
  id            bigint generated always as identity primary key,
  promo_code_id uuid not null references public.promo_codes (id) on delete cascade,
  user_id       uuid not null references auth.users (id) on delete cascade,
  redeemed_at   timestamptz not null default now()
);
create index promo_redemptions_user on public.promo_redemptions (promo_code_id, user_id);
alter table public.promo_codes       enable row level security;   -- no policy: codes are never listable
alter table public.promo_redemptions enable row level security;
create policy "own redemptions: read" on public.promo_redemptions for select using (auth.uid() = user_id);

-- The only way to redeem: signed-in user, live offer, within limits — checked under a row lock
-- so two simultaneous requests cannot both take the last redemption.
create function public.redeem_promo(p_code text) returns table (offer_id uuid, title text, terms text, discount_pct smallint)
language plpgsql security definer set search_path = '' as $$
declare
  v_uid  uuid := auth.uid();
  v_code public.promo_codes%rowtype;
  v_used integer;
begin
  if v_uid is null then raise exception 'sign in required' using errcode = '28000'; end if;
  if p_code is null or char_length(p_code) not between 3 and 40 then raise exception 'invalid code' using errcode = '22023'; end if;

  select * into v_code from public.promo_codes
   where code_hash = encode(extensions.digest(upper(trim(p_code)), 'sha256'), 'hex')
   for update;
  if not found then raise exception 'invalid code' using errcode = '22023'; end if;   -- same error as "expired": no probing

  if v_code.expires_at is not null and v_code.expires_at < now()
     or v_code.max_redemptions is not null and v_code.redeemed_count >= v_code.max_redemptions
     or not exists (select 1 from public.offers o where o.id = v_code.offer_id and o.status = 'live' and now() between o.starts_at and o.ends_at)
  then raise exception 'invalid code' using errcode = '22023'; end if;

  select count(*) into v_used from public.promo_redemptions r where r.promo_code_id = v_code.id and r.user_id = v_uid;
  if v_used >= v_code.per_user_limit then raise exception 'already used' using errcode = '23505'; end if;

  insert into public.promo_redemptions (promo_code_id, user_id) values (v_code.id, v_uid);
  update public.promo_codes set redeemed_count = redeemed_count + 1 where id = v_code.id;

  return query select o.id, o.title, o.terms, o.discount_pct from public.offers o where o.id = v_code.offer_id;
end $$;
revoke all on function public.redeem_promo(text) from public, anon;
grant execute on function public.redeem_promo(text) to authenticated;

-- ─────────────────────────── aggregate stats (no per-user tracking) ───────────────────────────
create table public.offer_stats (
  offer_id    uuid not null references public.offers (id) on delete cascade,
  day         date not null,
  surface     text not null check (surface in ('paths', 'result', 'wheel_result')),
  impressions integer not null default 0,
  clicks      integer not null default 0,
  primary key (offer_id, day, surface)
);
alter table public.offer_stats enable row level security;   -- no policy: written by the server only
