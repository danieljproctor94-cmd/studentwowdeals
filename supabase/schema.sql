-- Student Wow Deals — Supabase Cloud Schema & Row Level Security
-- Safe to run multiple times (idempotent).

-- 1. Deals (Online Student Codes & Local Deals)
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

-- 2. Local Listings (Map: Deals, Events, Student Accommodation Rent)
create table if not exists public.local_listings (
  id text primary key,
  listing_type text not null check (listing_type in ('deals', 'events', 'rent')),
  title text not null,
  brand text not null,
  category text not null,
  location text not null,
  country text not null default 'Australia',
  phone text,
  badge text not null default 'Student Deal',
  excerpt text not null,
  cover_url text not null default '/images/why-wow-deals.jpg',
  logo_url text,
  lat double precision not null default -26.7166,
  lng double precision not null default 153.0638,
  url text not null default '/discounts',
  status text not null default 'published',
  created_at timestamptz not null default now()
);

-- 3. Blog Articles
create table if not exists public.blog_articles (
  id text primary key,
  slug text unique not null,
  title text not null,
  category text not null,
  category_label text not null,
  date text not null,
  read_time text not null,
  image text not null,
  excerpt text not null,
  featured boolean not null default false,
  content jsonb not null default '[]'::jsonb,
  created_at timestamptz not null default now()
);

-- 4. Brands A-Z Directory
create table if not exists public.brands_directory (
  id text primary key,
  letter char(1) not null,
  name text not null,
  discount text not null,
  deal_slug text not null,
  created_at timestamptz not null default now()
);

-- 5. Countries
create table if not exists public.countries (
  code text primary key,
  name text not null,
  deals_count text not null,
  flag text not null,
  image text,
  description text not null,
  sort_order integer not null default 0
);

-- 6. Student Member Profiles (linked to Supabase Auth)
create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  first_name text,
  last_name text,
  email text not null,
  country text default 'Australia',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- 7. Saved Deals (per-user cloud watchlist)
create table if not exists public.saved_deals (
  user_id uuid not null references auth.users(id) on delete cascade,
  deal_id text not null references public.deals(id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (user_id, deal_id)
);

-- 8. Partner / Advertise Enquiries
create table if not exists public.partner_enquiries (
  id uuid primary key default gen_random_uuid(),
  brand_name text not null,
  email text not null,
  offer_details text not null,
  created_at timestamptz not null default now()
);

-- 9. Contact Messages
create table if not exists public.contact_messages (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references auth.users(id) on delete set null,
  email text not null,
  subject text not null,
  message text not null,
  created_at timestamptz not null default now()
);

-- 10. Newsletter Subscribers
create table if not exists public.newsletter_subscribers (
  id uuid primary key default gen_random_uuid(),
  email text unique not null,
  created_at timestamptz not null default now()
);

-- Helpful Indexes for fast queries
create index if not exists idx_deals_category on public.deals(category);
create index if not exists idx_deals_featured_code on public.deals(featured_code) where featured_code = true;
create index if not exists idx_deals_featured_local on public.deals(featured_local) where featured_local = true;
create index if not exists idx_local_listings_type on public.local_listings(listing_type);
create index if not exists idx_blog_articles_category on public.blog_articles(category);
create index if not exists idx_brands_directory_letter on public.brands_directory(letter);

-- Safe RPC for incrementing verified_count without exposing blanket UPDATE on deals
create or replace function public.increment_deal_verified(target_deal_id text)
returns integer
language plpgsql
security definer
set search_path = public
as $$
declare
  new_count integer;
begin
  update public.deals
  set verified_count = verified_count + 1
  where id = target_deal_id
  returning verified_count into new_count;
  return coalesce(new_count, 0);
end;
$$;

grant execute on function public.increment_deal_verified(text) to anon, authenticated;

-- Enable Row Level Security on every table
alter table public.deals enable row level security;
alter table public.local_listings enable row level security;
alter table public.blog_articles enable row level security;
alter table public.brands_directory enable row level security;
alter table public.countries enable row level security;
alter table public.profiles enable row level security;
alter table public.saved_deals enable row level security;
alter table public.partner_enquiries enable row level security;
alter table public.contact_messages enable row level security;
alter table public.newsletter_subscribers enable row level security;

-- Public Read Policies (Catalog tables)
drop policy if exists "Public read deals" on public.deals;
create policy "Public read deals" on public.deals for select using (true);

drop policy if exists "Public read published local_listings" on public.local_listings;
create policy "Public read published local_listings" on public.local_listings for select using (status = 'published');

drop policy if exists "Public submit local_listings" on public.local_listings;
create policy "Public submit local_listings" on public.local_listings for insert with check (true);

drop policy if exists "Public read blog_articles" on public.blog_articles;
create policy "Public read blog_articles" on public.blog_articles for select using (true);

drop policy if exists "Public read brands_directory" on public.brands_directory;
create policy "Public read brands_directory" on public.brands_directory for select using (true);

drop policy if exists "Public read countries" on public.countries;
create policy "Public read countries" on public.countries for select using (true);

-- User-Scoped Policies (Profiles & Saved Deals)
drop policy if exists "Users read own profile" on public.profiles;
create policy "Users read own profile" on public.profiles for select using (auth.uid() = id);

drop policy if exists "Users insert own profile" on public.profiles;
create policy "Users insert own profile" on public.profiles for insert with check (auth.uid() = id);

drop policy if exists "Users update own profile" on public.profiles;
create policy "Users update own profile" on public.profiles for update using (auth.uid() = id);

drop policy if exists "Users read own saved_deals" on public.saved_deals;
create policy "Users read own saved_deals" on public.saved_deals for select using (auth.uid() = user_id);

drop policy if exists "Users insert own saved_deals" on public.saved_deals;
create policy "Users insert own saved_deals" on public.saved_deals for insert with check (auth.uid() = user_id);

drop policy if exists "Users delete own saved_deals" on public.saved_deals;
create policy "Users delete own saved_deals" on public.saved_deals for delete using (auth.uid() = user_id);

-- Public Insert-Only Form Submission Policies (no public SELECT so emails stay private)
drop policy if exists "Anyone can submit partner enquiry" on public.partner_enquiries;
create policy "Anyone can submit partner enquiry" on public.partner_enquiries for insert with check (true);

drop policy if exists "Anyone can submit contact message" on public.contact_messages;
create policy "Anyone can submit contact message" on public.contact_messages for insert with check (true);

drop policy if exists "Anyone can subscribe newsletter" on public.newsletter_subscribers;
create policy "Anyone can subscribe newsletter" on public.newsletter_subscribers for insert with check (true);

-- Admin Role & Write Policies (for /admin Deals & Users Dashboard)
alter table public.profiles
  add column if not exists is_admin boolean not null default false;

alter table public.profiles
  add column if not exists role text not null default 'student';

alter table public.profiles
  add column if not exists student_email text;

alter table public.profiles
  add column if not exists student_verified_at timestamptz;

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

drop policy if exists "Admins read all profiles" on public.profiles;
create policy "Admins read all profiles" on public.profiles
  for select using (public.is_admin_user());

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

-- 11. Lead Pipeline CRM (auto-populated from partner_enquiries & contact_messages)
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

alter table public.leads enable row level security;

drop policy if exists "Admins read partner enquiries" on public.partner_enquiries;
create policy "Admins read partner enquiries" on public.partner_enquiries
  for select using (public.is_admin_user());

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

-- Privacy-safe recent joiners feed (exposes first name + last initial + country only, never emails)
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

-- 12. Deal Analytics (Impressions, Clicks, Code Copies & Saves per deal page)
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

-- 13. Student WOW ID, Business Deal Assignments, Pending Edit Requests & In-Store QR Redemptions
alter table public.profiles
  add column if not exists wow_id text;

create unique index if not exists idx_profiles_wow_id
  on public.profiles(wow_id)
  where wow_id is not null;

create or replace function public.is_business_or_admin_user()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1 from public.profiles
    where id = auth.uid() and (is_admin = true or role in ('admin', 'business'))
  );
$$;

-- Maps partner business accounts to the in-store deals they manage
create table if not exists public.business_deal_assignments (
  id uuid primary key default gen_random_uuid(),
  business_user_id uuid not null references auth.users(id) on delete cascade,
  business_email text,
  business_name text,
  deal_slug text not null,
  deal_kind text not null default 'local',
  deal_brand text not null,
  deal_title text not null,
  assigned_by uuid references auth.users(id) on delete set null,
  created_at timestamptz not null default now(),
  unique (business_user_id, deal_slug)
);

create index if not exists idx_bda_business_user on public.business_deal_assignments(business_user_id);
create index if not exists idx_bda_deal_slug on public.business_deal_assignments(deal_slug);

alter table public.business_deal_assignments enable row level security;

drop policy if exists "Admins manage business deal assignments" on public.business_deal_assignments;
create policy "Admins manage business deal assignments" on public.business_deal_assignments
  for all using (public.is_admin_user()) with check (public.is_admin_user());

drop policy if exists "Businesses read own deal assignments" on public.business_deal_assignments;
create policy "Businesses read own deal assignments" on public.business_deal_assignments
  for select using (auth.uid() = business_user_id);

-- Allow businesses to view deal_analytics for their assigned deals
drop policy if exists "Businesses read assigned deal analytics" on public.deal_analytics;
create policy "Businesses read assigned deal analytics" on public.deal_analytics
  for select using (
    exists (
      select 1 from public.business_deal_assignments bda
      where bda.business_user_id = auth.uid()
        and lower(bda.deal_slug) = lower(public.deal_analytics.deal_slug)
    )
  );

-- Pending business deal edit requests (alerts Admin for review before going live)
create table if not exists public.business_deal_edit_requests (
  id uuid primary key default gen_random_uuid(),
  business_user_id uuid not null references auth.users(id) on delete cascade,
  business_email text not null,
  business_name text not null,
  deal_slug text not null,
  deal_kind text not null default 'local',
  request_type text not null default 'edit' check (request_type in ('edit', 'new_deal')),
  current_snapshot jsonb not null default '{}'::jsonb,
  proposed_changes jsonb not null default '{}'::jsonb,
  change_summary text not null default '',
  status text not null default 'pending' check (status in ('pending', 'approved', 'rejected')),
  admin_note text,
  reviewed_by uuid references auth.users(id) on delete set null,
  reviewed_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_bder_status on public.business_deal_edit_requests(status);
create index if not exists idx_bder_business_user on public.business_deal_edit_requests(business_user_id);

alter table public.business_deal_edit_requests enable row level security;

drop policy if exists "Admins manage all edit requests" on public.business_deal_edit_requests;
create policy "Admins manage all edit requests" on public.business_deal_edit_requests
  for all using (public.is_admin_user()) with check (public.is_admin_user());

drop policy if exists "Businesses read own edit requests" on public.business_deal_edit_requests;
create policy "Businesses read own edit requests" on public.business_deal_edit_requests
  for select using (auth.uid() = business_user_id);

drop policy if exists "Businesses submit edit requests" on public.business_deal_edit_requests;
create policy "Businesses submit edit requests" on public.business_deal_edit_requests
  for insert with check (auth.uid() = business_user_id and status = 'pending');

-- In-store WOW ID QR redemptions log
create table if not exists public.instore_redemptions (
  id uuid primary key default gen_random_uuid(),
  wow_id text not null,
  student_user_id uuid references auth.users(id) on delete set null,
  student_name text not null,
  student_institution text,
  business_user_id uuid not null references auth.users(id) on delete cascade,
  business_name text not null,
  deal_slug text not null,
  deal_title text not null,
  discount_badge text not null default 'Student Deal',
  method text not null default 'qr' check (method in ('qr', 'manual', 'nfc')),
  notes text,
  redeemed_at timestamptz not null default now()
);

create index if not exists idx_redemptions_business on public.instore_redemptions(business_user_id, redeemed_at desc);
create index if not exists idx_redemptions_deal_slug on public.instore_redemptions(deal_slug, redeemed_at desc);
create index if not exists idx_redemptions_student on public.instore_redemptions(student_user_id, redeemed_at desc);
create index if not exists idx_redemptions_wow_id on public.instore_redemptions(wow_id);

alter table public.instore_redemptions enable row level security;

drop policy if exists "Admins read all redemptions" on public.instore_redemptions;
create policy "Admins read all redemptions" on public.instore_redemptions
  for select using (public.is_admin_user());

drop policy if exists "Businesses read own redemptions" on public.instore_redemptions;
create policy "Businesses read own redemptions" on public.instore_redemptions
  for select using (auth.uid() = business_user_id);

drop policy if exists "Businesses insert own redemptions" on public.instore_redemptions;
create policy "Businesses insert own redemptions" on public.instore_redemptions
  for insert with check (auth.uid() = business_user_id and public.is_business_or_admin_user());

drop policy if exists "Students read own redemptions" on public.instore_redemptions;
create policy "Students read own redemptions" on public.instore_redemptions
  for select using (auth.uid() = student_user_id);

-- Secure RPC: business scans a student's WOW ID QR code to verify status & record redemption
create or replace function public.redeem_instore_deal_by_wow_id(
  target_wow_id text,
  target_deal_slug text,
  target_deal_title text,
  target_discount_badge text,
  target_business_name text,
  target_method text default 'qr',
  target_notes text default null,
  fallback_student_name text default null,
  fallback_institution text default null
)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  caller_id uuid := auth.uid();
  clean_wow_id text := upper(trim(coalesce(target_wow_id, '')));
  clean_method text := case when target_method in ('qr', 'manual', 'nfc') then target_method else 'qr' end;
  student_rec record;
  resolved_name text;
  resolved_inst text;
  inserted_id uuid;
  inserted_at timestamptz;
begin
  if caller_id is null or not public.is_business_or_admin_user() then
    return jsonb_build_object('ok', false, 'error', 'Only authorised business or admin accounts can scan and redeem WOW IDs.');
  end if;

  if clean_wow_id = '' then
    return jsonb_build_object('ok', false, 'error', 'Invalid or empty WOW ID.');
  end if;

  select
    p.id,
    p.first_name,
    p.last_name,
    p.student_email,
    p.student_verified_at,
    p.role,
    p.is_admin
  into student_rec
  from public.profiles p
  where upper(p.wow_id) = clean_wow_id
  limit 1;

  if student_rec.id is not null then
    if student_rec.student_verified_at is null and student_rec.role <> 'admin' and coalesce(student_rec.is_admin, false) = false then
      return jsonb_build_object('ok', false, 'error', 'This student account is not yet verified. Ask the student to complete 2-step education email verification first.');
    end if;

    resolved_name := trim(coalesce(student_rec.first_name, '') || ' ' || coalesce(student_rec.last_name, ''));
    if resolved_name = '' then
      resolved_name := coalesce(nullif(trim(fallback_student_name), ''), 'Verified Student');
    end if;
    resolved_inst := coalesce(
      nullif(trim(fallback_institution), ''),
      nullif(split_part(coalesce(student_rec.student_email, ''), '@', 2), ''),
      'Verified Student'
    );
  else
    -- If student has a valid signed SWD1 QR payload before cloud profile sync, allow fallback only when QR name was provided
    if nullif(trim(fallback_student_name), '') is null then
      return jsonb_build_object('ok', false, 'error', 'No verified student found for WOW ID ' || clean_wow_id || '.');
    end if;
    resolved_name := trim(fallback_student_name);
    resolved_inst := coalesce(nullif(trim(fallback_institution), ''), 'Verified Student');
  end if;

  insert into public.instore_redemptions (
    wow_id,
    student_user_id,
    student_name,
    student_institution,
    business_user_id,
    business_name,
    deal_slug,
    deal_title,
    discount_badge,
    method,
    notes
  )
  values (
    clean_wow_id,
    student_rec.id,
    resolved_name,
    resolved_inst,
    caller_id,
    coalesce(nullif(trim(target_business_name), ''), 'Partner Business'),
    lower(trim(target_deal_slug)),
    coalesce(nullif(trim(target_deal_title), ''), target_deal_slug),
    coalesce(nullif(trim(target_discount_badge), ''), 'Student Deal'),
    clean_method,
    nullif(trim(coalesce(target_notes, '')), '')
  )
  returning id, redeemed_at into inserted_id, inserted_at;

  -- Increment verified_count on deals table if matching slug exists
  update public.deals
  set verified_count = verified_count + 1
  where lower(slug) = lower(trim(target_deal_slug));

  return jsonb_build_object(
    'ok', true,
    'id', inserted_id,
    'wowId', clean_wow_id,
    'studentUserId', student_rec.id,
    'studentName', resolved_name,
    'studentInstitution', resolved_inst,
    'redeemedAt', inserted_at,
    'cloudVerified', (student_rec.id is not null)
  );
end;
$$;

grant execute on function public.redeem_instore_deal_by_wow_id(text, text, text, text, text, text, text, text, text) to authenticated;
