-- Student Wow Deals: Self-Contained & Idempotent Admin + Roles Cloud Setup
-- Supports 3 roles: admin, business, student (all main join forms default to student).
-- Safe to run multiple times in Supabase Dashboard → SQL Editor.

create table if not exists public.deals (
  id text primary key,
  slug text unique not null,
  brand text not null,
  brand_initials text not null,
  brand_bg text not null default 'bg-[#741FA2]',
  brand_text text not null default 'text-white',
  logo_url text,
  cover_url text,
  location text,
  title text not null,
  subtitle text not null,
  discount_badge text not null,
  discount_value integer not null default 0,
  cashback_bonus text,
  category text not null,
  type text not null,
  code text,
  url text not null,
  featured_code boolean not null default false,
  featured_local boolean not null default false,
  trending boolean not null default false,
  verified_count integer not null default 0,
  expires_in_days integer not null default 30,
  requires_verification boolean not null default false,
  terms jsonb not null default '[]'::jsonb,
  highlights jsonb not null default '[]'::jsonb,
  created_at timestamptz not null default now()
);

create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  first_name text,
  last_name text,
  email text not null,
  country text default 'Australia',
  role text not null default 'student' check (role in ('admin', 'business', 'student')),
  is_admin boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table public.profiles
  add column if not exists is_admin boolean not null default false;

alter table public.profiles
  add column if not exists role text not null default 'student';

do $$
begin
  if not exists (
    select 1 from pg_constraint where conname = 'profiles_role_check'
  ) then
    alter table public.profiles
      add constraint profiles_role_check check (role in ('admin', 'business', 'student'));
  end if;
end $$;

update public.profiles set role = 'admin' where is_admin = true and role <> 'admin';

alter table public.deals enable row level security;
alter table public.profiles enable row level security;

create or replace function public.is_admin_user()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1 from public.profiles
    where id = auth.uid() and (is_admin = true or role = 'admin')
  );
$$;

-- Automatically create a Student profile row whenever a new user signs up
create or replace function public.handle_new_auth_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.profiles (id, first_name, last_name, email, country, role, is_admin)
  values (
    new.id,
    nullif(trim(coalesce(new.raw_user_meta_data->>'first_name', '')), ''),
    nullif(trim(coalesce(new.raw_user_meta_data->>'last_name', '')), ''),
    coalesce(new.email, ''),
    coalesce(nullif(trim(coalesce(new.raw_user_meta_data->>'country', '')), ''), 'Australia'),
    'student',
    false
  )
  on conflict (id) do update set
    email = excluded.email,
    first_name = coalesce(excluded.first_name, public.profiles.first_name),
    last_name = coalesce(excluded.last_name, public.profiles.last_name);
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_auth_user();

-- Prevent non-admin users from self-escalating their own role or is_admin flag
create or replace function public.protect_profile_role()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if (new.role is distinct from old.role or new.is_admin is distinct from old.is_admin)
     and auth.uid() is not null
     and not public.is_admin_user() then
    new.role := old.role;
    new.is_admin := old.is_admin;
  end if;
  new.is_admin := (new.role = 'admin');
  return new;
end;
$$;

drop trigger if exists protect_profile_role_trigger on public.profiles;
create trigger protect_profile_role_trigger
  before update on public.profiles
  for each row execute function public.protect_profile_role();

drop policy if exists "Public read deals" on public.deals;
create policy "Public read deals" on public.deals for select using (true);

drop policy if exists "Users read own profile" on public.profiles;
create policy "Users read own profile" on public.profiles for select using (auth.uid() = id);

drop policy if exists "Admins read all profiles" on public.profiles;
create policy "Admins read all profiles" on public.profiles for select using (public.is_admin_user());

drop policy if exists "Users insert own profile" on public.profiles;
create policy "Users insert own profile" on public.profiles for insert with check (auth.uid() = id);

drop policy if exists "Users update own profile" on public.profiles;
create policy "Users update own profile" on public.profiles for update using (auth.uid() = id);

drop policy if exists "Admins update all profiles" on public.profiles;
create policy "Admins update all profiles" on public.profiles
  for update using (public.is_admin_user()) with check (public.is_admin_user());

drop policy if exists "Admins insert deals" on public.deals;
create policy "Admins insert deals" on public.deals
  for insert with check (public.is_admin_user());

drop policy if exists "Admins update deals" on public.deals;
create policy "Admins update deals" on public.deals
  for update using (public.is_admin_user()) with check (public.is_admin_user());

drop policy if exists "Admins delete deals" on public.deals;
create policy "Admins delete deals" on public.deals
  for delete using (public.is_admin_user());

-- Backfill all existing auth.users into public.profiles (replace with your admin email):
insert into public.profiles (id, first_name, last_name, email, country, role, is_admin)
select
  u.id,
  nullif(trim(coalesce(u.raw_user_meta_data->>'first_name', '')), ''),
  nullif(trim(coalesce(u.raw_user_meta_data->>'last_name', '')), ''),
  coalesce(u.email, ''),
  coalesce(nullif(trim(coalesce(u.raw_user_meta_data->>'country', '')), ''), 'Australia'),
  case when lower(coalesce(u.email, '')) = lower('info@danielproctor.com') then 'admin' else 'student' end,
  lower(coalesce(u.email, '')) = lower('info@danielproctor.com')
from auth.users u
on conflict (id) do update set
  email = excluded.email,
  role = case when lower(excluded.email) = lower('info@danielproctor.com') then 'admin' else public.profiles.role end,
  is_admin = case when lower(excluded.email) = lower('info@danielproctor.com') then true else (public.profiles.role = 'admin') end;
