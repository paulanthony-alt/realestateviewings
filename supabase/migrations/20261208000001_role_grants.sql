-- Explicit table privileges for Supabase's API roles.
--
-- Newer Supabase projects do not grant table privileges to anon /
-- authenticated / service_role by default, so they are stated here. This
-- matches the security model in docs/ARCHITECTURE.md:
--   service_role  – full access (server code only; bypasses RLS)
--   authenticated – read only, filtered by the RLS policies in the initial
--                   migration; no direct writes
--   anon          – nothing

grant usage on schema public to authenticated, service_role;

grant select, insert, update, delete on all tables in schema public to service_role;
grant usage, select on all sequences in schema public to service_role;
grant execute on all functions in schema public to service_role;

grant select on all tables in schema public to authenticated;
grant execute on function public.is_admin() to authenticated;

revoke all on all tables in schema public from anon;
revoke insert, update, delete, truncate on all tables in schema public from authenticated;

-- Keep the same rules for tables added by later migrations.
alter default privileges in schema public grant select, insert, update, delete on tables to service_role;
alter default privileges in schema public grant usage, select on sequences to service_role;
alter default privileges in schema public grant select on tables to authenticated;
alter default privileges in schema public revoke all on tables from anon;
