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
