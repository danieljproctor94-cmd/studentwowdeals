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

-- ============================================================
-- Lead Pipeline CRM (auto-populated from Contact & Business forms)
-- ============================================================
create table if not exists public.partner_enquiries (
  id uuid primary key default gen_random_uuid(),
  brand_name text not null,
  email text not null,
  offer_details text not null,
  created_at timestamptz not null default now()
);

create table if not exists public.contact_messages (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references auth.users(id) on delete set null,
  email text not null,
  subject text not null,
  message text not null,
  created_at timestamptz not null default now()
);

create table if not exists public.leads (
  id text primary key,
  company_name text not null,
  contact_name text,
  email text,
  phone text,
  website text,
  source text not null default 'manual' check (source in ('business_enquiry', 'contact_form', 'local_listing', 'manual')),
  source_record_id text unique,
  stage text not null default 'new' check (stage in ('new', 'contacted', 'meeting_scheduled', 'proposal', 'won', 'lost')),
  value integer not null default 0,
  currency text not null default 'AUD',
  last_contacted_at timestamptz,
  next_meeting_at timestamptz,
  next_meeting_title text,
  notes text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_leads_stage on public.leads(stage);
create index if not exists idx_leads_next_meeting on public.leads(next_meeting_at);

alter table public.partner_enquiries enable row level security;
alter table public.contact_messages enable row level security;
alter table public.leads enable row level security;

drop policy if exists "Anyone can submit partner enquiry" on public.partner_enquiries;
create policy "Anyone can submit partner enquiry" on public.partner_enquiries for insert with check (true);

drop policy if exists "Admins read partner enquiries" on public.partner_enquiries;
create policy "Admins read partner enquiries" on public.partner_enquiries
  for select using (public.is_admin_user());

drop policy if exists "Anyone can submit contact message" on public.contact_messages;
create policy "Anyone can submit contact message" on public.contact_messages for insert with check (true);

drop policy if exists "Admins read contact messages" on public.contact_messages;
create policy "Admins read contact messages" on public.contact_messages
  for select using (public.is_admin_user());

drop policy if exists "Admins read leads" on public.leads;
create policy "Admins read leads" on public.leads
  for select using (public.is_admin_user());

drop policy if exists "Admins insert leads" on public.leads;
create policy "Admins insert leads" on public.leads
  for insert with check (public.is_admin_user());

drop policy if exists "Admins update leads" on public.leads;
create policy "Admins update leads" on public.leads
  for update using (public.is_admin_user()) with check (public.is_admin_user());

drop policy if exists "Admins delete leads" on public.leads;
create policy "Admins delete leads" on public.leads
  for delete using (public.is_admin_user());

-- Auto-create a lead whenever a Business Enquiry is submitted
create or replace function public.handle_new_partner_enquiry_lead()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.leads (
    id, company_name, email, source, source_record_id, stage, value, currency, notes, created_at, updated_at
  )
  values (
    'partner-' || new.id::text,
    coalesce(nullif(trim(new.brand_name), ''), 'Business Enquiry'),
    new.email,
    'business_enquiry',
    'partner_enquiry:' || new.id::text,
    'new',
    0,
    'AUD',
    new.offer_details,
    coalesce(new.created_at, now()),
    coalesce(new.created_at, now())
  )
  on conflict (source_record_id) do nothing;
  return new;
end;
$$;

drop trigger if exists on_partner_enquiry_insert_lead on public.partner_enquiries;
create trigger on_partner_enquiry_insert_lead
  after insert on public.partner_enquiries
  for each row execute function public.handle_new_partner_enquiry_lead();

-- Auto-create a lead whenever a Contact Form Message is submitted
create or replace function public.handle_new_contact_message_lead()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.leads (
    id, company_name, contact_name, email, source, source_record_id, stage, value, currency, notes, created_at, updated_at
  )
  values (
    'contact-' || new.id::text,
    coalesce(nullif(trim(new.subject), ''), 'Contact Form Enquiry'),
    split_part(coalesce(new.email, ''), '@', 1),
    new.email,
    'contact_form',
    'contact_message:' || new.id::text,
    'new',
    0,
    'AUD',
    'Subject: ' || coalesce(new.subject, '') || E'\n\n' || coalesce(new.message, ''),
    coalesce(new.created_at, now()),
    coalesce(new.created_at, now())
  )
  on conflict (source_record_id) do nothing;
  return new;
end;
$$;

drop trigger if exists on_contact_message_insert_lead on public.contact_messages;
create trigger on_contact_message_insert_lead
  after insert on public.contact_messages
  for each row execute function public.handle_new_contact_message_lead();

-- Backfill any existing partner_enquiries & contact_messages into public.leads
insert into public.leads (
  id, company_name, email, source, source_record_id, stage, value, currency, notes, created_at, updated_at
)
select
  'partner-' || pe.id::text,
  coalesce(nullif(trim(pe.brand_name), ''), 'Business Enquiry'),
  pe.email,
  'business_enquiry',
  'partner_enquiry:' || pe.id::text,
  'new',
  0,
  'AUD',
  pe.offer_details,
  pe.created_at,
  pe.created_at
from public.partner_enquiries pe
on conflict (source_record_id) do nothing;

insert into public.leads (
  id, company_name, contact_name, email, source, source_record_id, stage, value, currency, notes, created_at, updated_at
)
select
  'contact-' || cm.id::text,
  coalesce(nullif(trim(cm.subject), ''), 'Contact Form Enquiry'),
  split_part(coalesce(cm.email, ''), '@', 1),
  cm.email,
  'contact_form',
  'contact_message:' || cm.id::text,
  'new',
  0,
  'AUD',
  'Subject: ' || coalesce(cm.subject, '') || E'\n\n' || coalesce(cm.message, ''),
  cm.created_at,
  cm.created_at
from public.contact_messages cm
on conflict (source_record_id) do nothing;

-- Privacy-safe recent joiners feed for the /join-now popup (first name + last initial + country only)
create or replace function public.get_recent_join_activity(limit_count integer default 10)
returns table (
  display_name text,
  country text,
  joined_at timestamptz
)
language sql
stable
security definer
set search_path = public
as $$
  select
    case
      when nullif(trim(coalesce(last_name, '')), '') is not null
        then initcap(trim(first_name)) || ' ' || upper(left(trim(last_name), 1)) || '.'
      else initcap(trim(first_name))
    end as display_name,
    coalesce(nullif(trim(country), ''), 'Australia') as country,
    created_at as joined_at
  from public.profiles
  where nullif(trim(coalesce(first_name, '')), '') is not null
  order by created_at desc
  limit greatest(1, least(coalesce(limit_count, 10), 25));
$$;

grant execute on function public.get_recent_join_activity(integer) to anon, authenticated;

-- ============================================================
-- Deal Analytics (Impressions, Clicks, Code Copies & Saves)
-- ============================================================
create table if not exists public.deal_analytics (
  deal_key text primary key,
  deal_slug text not null,
  deal_kind text not null default 'online',
  impressions bigint not null default 0,
  clicks bigint not null default 0,
  code_copies bigint not null default 0,
  saves bigint not null default 0,
  daily_stats jsonb not null default '{}'::jsonb,
  last_event_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table public.deal_analytics enable row level security;

drop policy if exists "Admins read deal analytics" on public.deal_analytics;
create policy "Admins read deal analytics" on public.deal_analytics
  for select using (public.is_admin_user());

create or replace function public.track_deal_event(
  target_deal_key text,
  target_slug text,
  target_kind text,
  event_type text
)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  day_key text := to_char(now() at time zone 'UTC', 'YYYY-MM-DD');
  imp_inc integer := case when event_type = 'impression' then 1 else 0 end;
  clk_inc integer := case when event_type = 'click' then 1 else 0 end;
  cpy_inc integer := case when event_type = 'code_copy' then 1 else 0 end;
  sav_inc integer := case when event_type = 'save' then 1 else 0 end;
  existing_daily jsonb;
  prev_day jsonb;
  next_day jsonb;
begin
  if event_type not in ('impression', 'click', 'code_copy', 'save') then
    return;
  end if;

  select daily_stats into existing_daily
  from public.deal_analytics
  where deal_key = target_deal_key;

  prev_day := coalesce(existing_daily -> day_key, '{"impressions":0,"clicks":0}'::jsonb);
  next_day := jsonb_build_object(
    'impressions', coalesce((prev_day->>'impressions')::integer, 0) + imp_inc,
    'clicks', coalesce((prev_day->>'clicks')::integer, 0) + clk_inc
  );

  insert into public.deal_analytics (
    deal_key, deal_slug, deal_kind, impressions, clicks, code_copies, saves, daily_stats, last_event_at, updated_at
  )
  values (
    target_deal_key,
    target_slug,
    target_kind,
    imp_inc,
    clk_inc,
    cpy_inc,
    sav_inc,
    jsonb_build_object(day_key, next_day),
    now(),
    now()
  )
  on conflict (deal_key) do update set
    impressions = public.deal_analytics.impressions + imp_inc,
    clicks = public.deal_analytics.clicks + clk_inc,
    code_copies = public.deal_analytics.code_copies + cpy_inc,
    saves = public.deal_analytics.saves + sav_inc,
    daily_stats = coalesce(public.deal_analytics.daily_stats, '{}'::jsonb) || jsonb_build_object(day_key, next_day),
    last_event_at = now(),
    updated_at = now();
end;
$$;

grant execute on function public.track_deal_event(text, text, text, text) to anon, authenticated;
