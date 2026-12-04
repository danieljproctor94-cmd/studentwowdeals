-- Student Wow Deals: Idempotent Admin RLS Setup
-- Run in Supabase Dashboard → SQL Editor to enable live Cloud Admin deal editing from /admin.

alter table public.profiles
  add column if not exists is_admin boolean not null default false;

create or replace function public.is_admin_user()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1 from public.profiles
    where id = auth.uid() and is_admin = true
  );
$$;

-- Allow authenticated admins to insert, update, and delete deals
drop policy if exists "Admins insert deals" on public.deals;
create policy "Admins insert deals" on public.deals
  for insert with check (public.is_admin_user());

drop policy if exists "Admins update deals" on public.deals;
create policy "Admins update deals" on public.deals
  for update using (public.is_admin_user()) with check (public.is_admin_user());

drop policy if exists "Admins delete deals" on public.deals;
create policy "Admins delete deals" on public.deals
  for delete using (public.is_admin_user());

-- Promote your admin account by email (replace with your Supabase Auth email):
-- insert into public.profiles (id, email, is_admin)
-- select id, email, true
-- from auth.users
-- where lower(email) = lower('admin@studentwowdeals.com')
-- on conflict (id) do update set is_admin = true, email = excluded.email;
