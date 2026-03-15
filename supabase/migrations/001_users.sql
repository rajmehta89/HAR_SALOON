-- Run this in Supabase Dashboard → SQL Editor to create the users table.

create table if not exists public.users (
  id uuid primary key default gen_random_uuid(),
  username text not null unique,
  password text not null
);

-- Optional: enable RLS and add policies if you use Supabase Auth later.
-- alter table public.users enable row level security;
-- create policy "Service role full access" on public.users for all using (true);
