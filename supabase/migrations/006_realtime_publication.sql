-- Turn on live updates (Supabase Realtime) for clips and saved notes.
--
-- The app subscribes to changes on these tables so a clip added on one device
-- appears on the others. Supabase only sends changes for tables in the
-- `supabase_realtime` publication; without this, subscriptions fail with
-- "Unable to subscribe to changes with given parameters".
--
-- Safe to run more than once.
do $$
begin
  if not exists (select 1 from pg_publication where pubname = 'supabase_realtime') then
    create publication supabase_realtime;
  end if;

  if not exists (
    select 1 from pg_publication_tables
    where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = 'clips'
  ) then
    alter publication supabase_realtime add table public.clips;
  end if;

  if not exists (
    select 1 from pg_publication_tables
    where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = 'saved_notes'
  ) then
    alter publication supabase_realtime add table public.saved_notes;
  end if;
end $$;
