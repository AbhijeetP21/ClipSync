-- Turn on live updates (Supabase Realtime) for saved pages.
--
-- Migration 006 did this for clips and saved_notes. With saved_pages in the
-- publication too, a page created, renamed or deleted on one device shows up
-- on the others without a refresh.
--
-- Safe to run more than once.
do $$
begin
  if not exists (
    select 1 from pg_publication_tables
    where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = 'saved_pages'
  ) then
    alter publication supabase_realtime add table public.saved_pages;
  end if;
end $$;
