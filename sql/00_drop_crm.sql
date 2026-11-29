-- =====================================================================
-- 00  DROP THE OLD StudioBalance CRM  (run FIRST, in Supabase SQL editor)
-- Old data is irrelevant, so this removes everything CRM-related.
-- =====================================================================

-- old CRM tables (found in the old code: leads, lead_fields, audit_log, orgs, memberships, invites)
drop table if exists public.audit_log     cascade;
drop table if exists public.lead_fields   cascade;
drop table if exists public.leads         cascade;
drop table if exists public.invites       cascade;
drop table if exists public.memberships   cascade;
drop table if exists public.orgs          cascade;

-- every function in the public schema (is_member, join_by_invite, setup_needed, old triggers ...)
do $$
declare r record;
begin
  for r in
    select p.oid::regprocedure as f
    from pg_proc p join pg_namespace n on n.oid = p.pronamespace
    where n.nspname = 'public'
  loop
    execute 'drop function if exists ' || r.f || ' cascade';
  end loop;
end $$;

-- OPTIONAL "nuclear" clean-up: only if this Supabase project is dedicated to this building.
-- Uncomment to drop ALL remaining tables in public.
-- do $$ declare t record; begin
--   for t in select tablename from pg_tables where schemaname='public' loop
--     execute 'drop table if exists public.'||quote_ident(t.tablename)||' cascade';
--   end loop; end $$;
