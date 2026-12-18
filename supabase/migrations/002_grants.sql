-- 002_grants.sql – permessi per la Data API di Supabase.
-- I progetti Supabase recenti non concedono più in automatico i privilegi sulle tabelle create da SQL.
-- service_role (backend): tutto. authenticated (datore loggato): solo lettura, filtrata dalla RLS.
-- anon: niente. energy_readings: solo service_role.

grant usage on schema public to anon, authenticated, service_role;

grant all on all tables in schema public to service_role;
grant all on all sequences in schema public to service_role;

grant select on companies, tests, positions, attempts to authenticated;
