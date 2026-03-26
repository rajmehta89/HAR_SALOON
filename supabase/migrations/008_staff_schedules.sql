-- Staff schedules: working hours, breaks, and off days per stylist per salon.
-- Run in Supabase Dashboard → SQL Editor after 007_fix_auth_uuid_columns.sql

create table if not exists public.staff_schedules (
  id          uuid primary key default gen_random_uuid(),
  salon_id    uuid not null references public.salons(id) on delete cascade,
  stylist_name text not null,                        -- matches bookings.stylist_name
  day_of_week  int  not null check (day_of_week between 0 and 6), -- 0=Sun … 6=Sat
  is_off       boolean not null default false,       -- full day off
  start_time   text,                                 -- e.g. '09:00'  (null when is_off)
  end_time     text,                                 -- e.g. '18:00'
  break_start  text,                                 -- e.g. '13:00'  (null = no break)
  break_end    text,                                 -- e.g. '14:00'
  created_at   timestamptz not null default now(),
  updated_at   timestamptz not null default now(),
  unique (salon_id, stylist_name, day_of_week)
);

alter table public.staff_schedules enable row level security;
create policy "Allow all for anon" on public.staff_schedules for all using (true) with check (true);
