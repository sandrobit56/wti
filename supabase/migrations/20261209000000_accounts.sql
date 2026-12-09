-- File:        supabase/migrations/20261209000000_accounts.sql
-- Application: რა ვჭამოთ? (WTI)
-- Author:      Sandro Germanishvili
-- Date:        2026-12-09
-- Version:     v1.0 — v12a: user accounts (e-mail + password, Supabase Auth)
-- Description: Profiles (role, block), consent, favourites, dish history, persona result.
--   Principles (claude/architecture-v12.md):
--   * the gate is the database: RLS lets a signed-in user touch only their own rows;
--   * role and block can't be changed by the user (column-level grants: only display_name is updatable);
--   * history and persona are written only with 'personalization' consent (checked in the policy);
--   * every user-owned row cascades away with the account (one-click deletion);
--   * admin lists users only through admin_list_users(), callable by the server's secret key alone.

-- ─────────────────────────── profiles ───────────────────────────
create type public.user_role as enum ('user', 'critic', 'partner');

create table public.profiles (
  user_id      uuid primary key references auth.users (id) on delete cascade,
  display_name text check (char_length(display_name) between 1 and 40),
  role         public.user_role not null default 'user',
  blocked_at   timestamptz,                       -- set by admin; the auth ban is applied alongside
  created_at   timestamptz not null default now()
);
alter table public.profiles enable row level security;
create policy "own profile: read"   on public.profiles for select to authenticated using (auth.uid() = user_id);
create policy "own profile: update" on public.profiles for update to authenticated using (auth.uid() = user_id) with check (auth.uid() = user_id);

-- a profile row appears with the account (also for accounts that existed before this migration, below)
create function public.handle_new_user() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  insert into public.profiles (user_id) values (new.id) on conflict do nothing;
  return new;
end $$;
create trigger on_auth_user_created after insert on auth.users
  for each row execute function public.handle_new_user();
insert into public.profiles (user_id) select id from auth.users on conflict do nothing;

-- ─────────────────────────── consent ───────────────────────────
create type public.consent_purpose as enum ('personalization');
create table public.user_consents (
  user_id    uuid not null references auth.users (id) on delete cascade,
  purpose    public.consent_purpose not null,
  granted    boolean not null,
  updated_at timestamptz not null default now(),
  primary key (user_id, purpose)
);
alter table public.user_consents enable row level security;
create policy "own consents: read"   on public.user_consents for select to authenticated using (auth.uid() = user_id);
create policy "own consents: insert" on public.user_consents for insert to authenticated with check (auth.uid() = user_id);
create policy "own consents: update" on public.user_consents for update to authenticated using (auth.uid() = user_id) with check (auth.uid() = user_id);

create function public.has_consent(p public.consent_purpose) returns boolean
language sql stable security definer set search_path = '' as $$
  select coalesce((select granted from public.user_consents where user_id = auth.uid() and purpose = p), false)
$$;

-- a blocked account keeps reading/deleting its data (export + delete must still work) but writes nothing new
create function public.is_active_user() returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.profiles where user_id = auth.uid() and blocked_at is null)
$$;

-- ─────────────────────────── favourites (explicit action: no extra consent) ───────────────────────────
create type public.favorite_kind as enum ('dish', 'venue');
create table public.favorites (
  user_id    uuid not null references auth.users (id) on delete cascade,
  kind       public.favorite_kind not null,
  ref        text not null check (ref ~ '^[a-z0-9-]{1,60}$'),   -- dish slug or venue uuid
  created_at timestamptz not null default now(),
  primary key (user_id, kind, ref)
);
alter table public.favorites enable row level security;
create policy "own favorites: read"   on public.favorites for select to authenticated using (auth.uid() = user_id);
create policy "own favorites: insert" on public.favorites for insert to authenticated with check (auth.uid() = user_id and public.is_active_user());
create policy "own favorites: delete" on public.favorites for delete to authenticated using (auth.uid() = user_id);

-- ─────────────────────────── dish history (needs consent) ───────────────────────────
-- pick = the wheel landed on it, skip = "not today", never = "არ მიყვარს"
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
create policy "own history: read"   on public.dish_events for select to authenticated using (auth.uid() = user_id);
create policy "own history: delete" on public.dish_events for delete to authenticated using (auth.uid() = user_id);
create policy "own history: insert with consent" on public.dish_events for insert to authenticated
  with check (auth.uid() = user_id and public.has_consent('personalization') and public.is_active_user());

-- ─────────────────────────── persona result (needs consent) ───────────────────────────
create table public.persona_results (
  user_id    uuid primary key references auth.users (id) on delete cascade,
  persona    text not null check (persona ~ '^[a-z0-9-]{1,40}$'),
  answers    text[] not null check (cardinality(answers) between 1 and 20),
  updated_at timestamptz not null default now()
);
alter table public.persona_results enable row level security;
create policy "own persona: read"   on public.persona_results for select to authenticated using (auth.uid() = user_id);
create policy "own persona: insert" on public.persona_results for insert to authenticated
  with check (auth.uid() = user_id and public.has_consent('personalization') and public.is_active_user());
create policy "own persona: update" on public.persona_results for update to authenticated using (auth.uid() = user_id)
  with check (auth.uid() = user_id and public.has_consent('personalization') and public.is_active_user());
create policy "own persona: delete" on public.persona_results for delete to authenticated using (auth.uid() = user_id);

-- ─────────────────────────── grants: least privilege ───────────────────────────
revoke all on public.profiles, public.user_consents, public.favorites, public.dish_events, public.persona_results from anon, authenticated;
grant select on public.profiles to authenticated;
grant update (display_name) on public.profiles to authenticated;           -- never role / blocked_at
grant select, insert, update on public.user_consents to authenticated;
grant select, insert, delete on public.favorites to authenticated;
grant select, insert, delete on public.dish_events to authenticated;
grant select, insert, update, delete on public.persona_results to authenticated;
revoke all on function public.has_consent(public.consent_purpose), public.is_active_user() from public, anon;
grant execute on function public.has_consent(public.consent_purpose), public.is_active_user() to authenticated;

-- ─────────────────────────── admin: list + search users (server secret key only) ───────────────────────────
create function public.admin_list_users(q text, lim integer, off integer)
returns table (id uuid, email text, created_at timestamptz, last_sign_in_at timestamptz, display_name text,
               role public.user_role, blocked_at timestamptz, favorites bigint, events bigint, has_persona boolean, total bigint)
language sql stable security definer set search_path = '' as $$
  select u.id, u.email::text, u.created_at, u.last_sign_in_at, p.display_name, p.role, p.blocked_at,
         (select count(*) from public.favorites f where f.user_id = u.id),
         (select count(*) from public.dish_events e where e.user_id = u.id),
         exists (select 1 from public.persona_results r where r.user_id = u.id),
         count(*) over ()
    from auth.users u
    join public.profiles p on p.user_id = u.id
   where q is null or q = '' or u.email ilike '%' || replace(replace(q, '%', ''), '_', '') || '%' or p.display_name ilike '%' || replace(replace(q, '%', ''), '_', '') || '%'
   order by u.created_at desc
   limit least(greatest(lim, 1), 100) offset greatest(off, 0)
$$;
revoke all on function public.admin_list_users(text, integer, integer) from public, anon, authenticated;
grant execute on function public.admin_list_users(text, integer, integer) to service_role;

-- the trigger function is not an API: nobody calls it over /rpc (Supabase advisor 0028/0029).
-- has_consent / is_active_user stay executable by `authenticated` on purpose: the RLS policies call
-- them as the signed-in user, and each only reveals that user's own state.
revoke all on function public.handle_new_user() from public, anon, authenticated;
