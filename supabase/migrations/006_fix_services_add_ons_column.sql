-- Fix: ensure services has add_ons (not add_one) and image_urls for schema cache.
-- Run this if you see "Could not find the add_one column" or add_ons/image_urls missing.

-- If a column was created as add_one (typo), rename to add_ons
do $$
begin
  if exists (
    select 1 from information_schema.columns
    where table_schema = 'public' and table_name = 'services' and column_name = 'add_one'
  ) then
    alter table public.services rename column add_one to add_ons;
  end if;
end $$;

-- Ensure add_ons and image_urls exist (same as 004)
alter table public.services
  add column if not exists add_ons jsonb not null default '[]',
  add column if not exists image_urls text[] not null default '{}';

-- Reload PostgREST schema cache so new/renamed columns are recognized
notify pgrst, 'reload schema';
