-- Supabase Auth + profiles: email/password (hashed by Supabase), profile with role & extra fields.
-- Run after 002_app_tables.sql. If you already have public.profiles from 002, drop it first or run this on a fresh DB.

-- Drop old profiles if it used text id (from 002)
drop table if exists public.profiles cascade;

-- Profiles linked to auth.users (password is stored hashed in auth.users by Supabase)
create table public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  name text not null,
  email text not null,
  role text not null check (role in ('client', 'owner', 'stylist')),
  roles text[] not null default '{}',
  user_type text check (user_type in ('client', 'owner', 'stylist')),  -- alias for role, for clarity
  phone text,
  avatar_url text,
  salon_id uuid,
  loyalty_points int not null default 0,
  skills text[],
  rating numeric(3,2),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- Auto-create profile on sign up (from auth metadata)
create or replace function public.handle_new_user()
returns trigger as $$
begin
  insert into public.profiles (id, name, email, role, roles, user_type, updated_at)
  values (
    new.id,
    coalesce(new.raw_user_meta_data->>'full_name', new.raw_user_meta_data->>'name', split_part(new.email, '@', 1)),
    new.email,
    coalesce(new.raw_user_meta_data->>'role', 'client'),
    case
      when jsonb_typeof(new.raw_user_meta_data->'roles') = 'array'
      then array(select jsonb_array_elements_text(new.raw_user_meta_data->'roles'))
      else array[coalesce(new.raw_user_meta_data->>'role', 'client')]
    end,
    coalesce(new.raw_user_meta_data->>'role', 'client'),
    now()
  );
  return new;
end;
$$ language plpgsql security definer;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- RLS
alter table public.profiles enable row level security;

create policy "Users can read own profile"
  on public.profiles for select
  using (auth.uid() = id);

create policy "Users can update own profile"
  on public.profiles for update
  using (auth.uid() = id)
  with check (auth.uid() = id);

create policy "Allow insert for new user (trigger)"
  on public.profiles for insert
  with check (auth.uid() = id);

-- Optional: allow anon to read during sign-up flow (e.g. if you create profile from client before trigger)
-- create policy "Allow anon read for session" on public.profiles for select using (true);
