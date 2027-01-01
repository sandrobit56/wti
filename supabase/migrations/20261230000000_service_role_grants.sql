-- File:        supabase/migrations/20261230000000_service_role_grants.sql
-- Application: რა ვჭამოთ? (WTI)
-- Author:      Sandro Jarmelishvili
-- Date:        2026-12-30
-- Version:     v1.0 — explicit table grants for the server's secret key
-- Description: New Supabase projects no longer give service_role read/write on new
--              tables by default, so the server (and the prebuild corrections pull)
--              was refused there. The live project already has these rights: running
--              this there changes nothing. anon/authenticated are not touched.

grant select, insert, update, delete on
  public.critic_signups, public.data_reports, public.app_admins, public.admin_audit, public.venue_corrections,
  public.profiles, public.user_consents, public.favorites, public.dish_events, public.persona_results
to service_role;
