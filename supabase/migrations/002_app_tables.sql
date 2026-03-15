-- Run in Supabase Dashboard → SQL Editor (after 001_users.sql).
-- All app data tables for direct client access.

-- Profiles (app user profiles; id is app-level e.g. client-1, owner-1)
create table if not exists public.profiles (
  id text primary key,
  name text not null,
  email text not null,
  role text not null check (role in ('client', 'owner', 'stylist')),
  roles text[] not null default '{}',
  salon_id text,
  loyalty_points int not null default 0,
  skills text[],
  rating numeric(3,2),
  created_at timestamptz not null default now()
);

-- Salons
create table if not exists public.salons (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  owner_id text not null,
  address text not null,
  phone text not null
);

-- Services
create table if not exists public.services (
  id uuid primary key default gen_random_uuid(),
  salon_id uuid not null references public.salons(id) on delete cascade,
  name text not null,
  duration_minutes int not null,
  price numeric(10,2) not null,
  description text not null default '',
  rating numeric(3,2) not null default 0,
  category text not null default '',
  icon text not null default ''
);

-- Bookings
create table if not exists public.bookings (
  id uuid primary key default gen_random_uuid(),
  client_id text not null,
  client_name text not null,
  salon_id uuid not null,
  service_id uuid not null,
  service_name text not null,
  stylist_name text not null,
  date date not null,
  time text not null,
  duration int not null,
  price numeric(10,2) not null,
  status text not null check (status in ('pending', 'confirmed', 'completed', 'cancelled')),
  rating int,
  created_at timestamptz not null default now()
);

-- Time slots
create table if not exists public.time_slots (
  id uuid primary key default gen_random_uuid(),
  salon_id uuid not null,
  date date not null,
  time text not null,
  is_available boolean not null default true,
  unique(salon_id, date, time)
);

-- Notifications
create table if not exists public.notifications (
  id uuid primary key default gen_random_uuid(),
  user_id text not null,
  title text not null,
  message text not null,
  read boolean not null default false,
  created_at timestamptz not null default now()
);

-- Campaigns
create table if not exists public.campaigns (
  id uuid primary key default gen_random_uuid(),
  salon_id uuid not null,
  title text not null,
  message text not null,
  target_type text not null check (target_type in ('all', 'selected', 'inactive')),
  selected_user_ids text[] not null default '{}',
  status text not null check (status in ('scheduled', 'sent')),
  created_by text not null,
  created_at timestamptz not null default now()
);

-- Allow anonymous read/write for now (RLS can be tightened later)
alter table public.profiles enable row level security;
alter table public.salons enable row level security;
alter table public.services enable row level security;
alter table public.bookings enable row level security;
alter table public.time_slots enable row level security;
alter table public.notifications enable row level security;
alter table public.campaigns enable row level security;

create policy "Allow all for anon" on public.profiles for all using (true) with check (true);
create policy "Allow all for anon" on public.salons for all using (true) with check (true);
create policy "Allow all for anon" on public.services for all using (true) with check (true);
create policy "Allow all for anon" on public.bookings for all using (true) with check (true);
create policy "Allow all for anon" on public.time_slots for all using (true) with check (true);
create policy "Allow all for anon" on public.notifications for all using (true) with check (true);
create policy "Allow all for anon" on public.campaigns for all using (true) with check (true);
