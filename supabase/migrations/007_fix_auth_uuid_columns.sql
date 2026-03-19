-- Migration 007: Clean old seed data, fix RLS policies for Supabase Auth.
-- Run this in Supabase Dashboard → SQL Editor.

-- -------------------------------------------------------
-- 1. Clear all old seed/test data so we start fresh
--    (bookings, services, time_slots, salons with fake data)
-- -------------------------------------------------------

truncate public.bookings cascade;
truncate public.notifications cascade;
truncate public.time_slots cascade;
truncate public.services cascade;
truncate public.salons cascade;

-- -------------------------------------------------------
-- 2. notifications.user_id: change to uuid if still text
-- -------------------------------------------------------

do $$
begin
  if exists (
    select 1 from information_schema.columns
    where table_schema = 'public'
      and table_name = 'notifications'
      and column_name = 'user_id'
      and data_type = 'text'
  ) then
    alter table public.notifications
      alter column user_id type uuid using user_id::uuid;
  end if;
end $$;

-- -------------------------------------------------------
-- 3. Fix RLS on profiles
-- -------------------------------------------------------

drop policy if exists "Allow insert for new user (trigger)" on public.profiles;
drop policy if exists "Users can read own profile" on public.profiles;
drop policy if exists "Users can update own profile" on public.profiles;
drop policy if exists "Service role can insert profile" on public.profiles;
drop policy if exists "Allow all for anon" on public.profiles;

create policy "Users can read own profile"
  on public.profiles for select
  using (auth.uid() = id);

create policy "Users can update own profile"
  on public.profiles for update
  using (auth.uid() = id)
  with check (auth.uid() = id);

create policy "Service role can insert profile"
  on public.profiles for insert
  with check (true);

-- -------------------------------------------------------
-- 4. Fix RLS on salons
-- -------------------------------------------------------

drop policy if exists "Allow all for anon" on public.salons;
drop policy if exists "Anyone authenticated can read salons" on public.salons;
drop policy if exists "Owner can update their salon" on public.salons;
drop policy if exists "Owner can insert salon" on public.salons;

create policy "Anyone authenticated can read salons"
  on public.salons for select
  using (auth.role() = 'authenticated');

create policy "Owner can update their salon"
  on public.salons for update
  using (owner_id = auth.uid()::text);

create policy "Owner can insert salon"
  on public.salons for insert
  with check (true);

-- -------------------------------------------------------
-- 5. Fix RLS on services
-- -------------------------------------------------------

drop policy if exists "Allow all for anon" on public.services;
drop policy if exists "Authenticated users can read services" on public.services;
drop policy if exists "Authenticated users can insert services" on public.services;
drop policy if exists "Authenticated users can update services" on public.services;
drop policy if exists "Authenticated users can delete services" on public.services;

create policy "Authenticated users can read services"
  on public.services for select using (auth.role() = 'authenticated');

create policy "Authenticated users can insert services"
  on public.services for insert with check (auth.role() = 'authenticated');

create policy "Authenticated users can update services"
  on public.services for update using (auth.role() = 'authenticated');

create policy "Authenticated users can delete services"
  on public.services for delete using (auth.role() = 'authenticated');

-- -------------------------------------------------------
-- 6. Fix RLS on bookings
-- -------------------------------------------------------

drop policy if exists "Allow all for anon" on public.bookings;
drop policy if exists "Authenticated users can read bookings" on public.bookings;
drop policy if exists "Authenticated users can insert bookings" on public.bookings;
drop policy if exists "Authenticated users can update bookings" on public.bookings;

create policy "Authenticated users can read bookings"
  on public.bookings for select using (auth.role() = 'authenticated');

create policy "Authenticated users can insert bookings"
  on public.bookings for insert with check (auth.role() = 'authenticated');

create policy "Authenticated users can update bookings"
  on public.bookings for update using (auth.role() = 'authenticated');

-- -------------------------------------------------------
-- 7. Fix RLS on time_slots
-- -------------------------------------------------------

drop policy if exists "Allow all for anon" on public.time_slots;
drop policy if exists "Authenticated users can read time_slots" on public.time_slots;
drop policy if exists "Authenticated users can insert time_slots" on public.time_slots;
drop policy if exists "Authenticated users can update time_slots" on public.time_slots;

create policy "Authenticated users can read time_slots"
  on public.time_slots for select using (auth.role() = 'authenticated');

create policy "Authenticated users can insert time_slots"
  on public.time_slots for insert with check (auth.role() = 'authenticated');

create policy "Authenticated users can update time_slots"
  on public.time_slots for update using (auth.role() = 'authenticated');

-- -------------------------------------------------------
-- 8. Fix RLS on notifications
-- -------------------------------------------------------

drop policy if exists "Allow all for anon" on public.notifications;
drop policy if exists "Users can read own notifications" on public.notifications;
drop policy if exists "Authenticated users can insert notifications" on public.notifications;
drop policy if exists "Users can update own notifications" on public.notifications;

create policy "Users can read own notifications"
  on public.notifications for select using (user_id = auth.uid());

create policy "Authenticated users can insert notifications"
  on public.notifications for insert with check (auth.role() = 'authenticated');

create policy "Users can update own notifications"
  on public.notifications for update using (user_id = auth.uid());

-- -------------------------------------------------------
-- 9. Fix RLS on campaigns
-- -------------------------------------------------------

drop policy if exists "Allow all for anon" on public.campaigns;
drop policy if exists "Authenticated users can read campaigns" on public.campaigns;
drop policy if exists "Authenticated users can insert campaigns" on public.campaigns;

create policy "Authenticated users can read campaigns"
  on public.campaigns for select using (auth.role() = 'authenticated');

create policy "Authenticated users can insert campaigns"
  on public.campaigns for insert with check (auth.role() = 'authenticated');

-- -------------------------------------------------------
-- 10. Reload PostgREST schema cache
-- -------------------------------------------------------

notify pgrst, 'reload schema';
