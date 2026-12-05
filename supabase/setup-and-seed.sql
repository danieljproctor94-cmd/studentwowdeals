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

-- === SEED DATA ===

insert into public.deals (id, slug, brand, brand_initials, brand_bg, brand_text, logo_url, cover_url, location, title, subtitle, discount_badge, discount_value, cashback_bonus, category, type, code, url, featured_code, featured_local, trending, verified_count, expires_in_days, requires_verification, terms, highlights) values ('aliexpress-code', 'aliexpress-student-discount-code', 'AliExpress', 'AE', 'bg-red-600', 'text-white', '/images/logo-aliexpress.jpg', NULL, NULL, '40% Off AliExpress Student Discount Code', 'Save big on campus tech accessories, dorm decor, fashion, and everyday essentials.', '40% Off', 40, NULL, 'entertainment', 'code', 'WOW40', 'https://s.click.aliexpress.com/e/_EwubGCo', true, false, true, 5410, 14, false, '["Valid for verified students shopping online via Student Wow Deals.","Minimum spend may apply on select promotional categories."]'::jsonb, '["Up to 40% off electronics, dorm gear, and accessories","Global shipping available to Australia, UK, US & Europe","Stackable with seasonal flash vouchers"]'::jsonb) on conflict (id) do update set title = excluded.title, subtitle = excluded.subtitle, logo_url = excluded.logo_url, cover_url = excluded.cover_url, discount_badge = excluded.discount_badge, code = excluded.code, url = excluded.url;
insert into public.deals (id, slug, brand, brand_initials, brand_bg, brand_text, logo_url, cover_url, location, title, subtitle, discount_badge, discount_value, cashback_bonus, category, type, code, url, featured_code, featured_local, trending, verified_count, expires_in_days, requires_verification, terms, highlights) values ('zalando-code', 'zalando', 'Zalando', 'ZL', 'bg-orange-500', 'text-white', '/images/logo-zalando.jpg', NULL, NULL, '20% Off Zalando Student Discount Code', 'Refresh your wardrobe with 20% off top footwear, streetwear, and seasonal drops.', '20% Off', 20, NULL, 'fashion', 'code', 'WOW20', 'https://zalando.com', true, false, true, 3890, 10, true, '["Applicable on full-price items from participating fashion brands.","Free delivery and returns on eligible student orders."]'::jsonb, '["20% off sneakers, coats, and everyday basics","Hundreds of global fashion labels included","Instant digital code reveal for members"]'::jsonb) on conflict (id) do update set title = excluded.title, subtitle = excluded.subtitle, logo_url = excluded.logo_url, cover_url = excluded.cover_url, discount_badge = excluded.discount_badge, code = excluded.code, url = excluded.url;
insert into public.deals (id, slug, brand, brand_initials, brand_bg, brand_text, logo_url, cover_url, location, title, subtitle, discount_badge, discount_value, cashback_bonus, category, type, code, url, featured_code, featured_local, trending, verified_count, expires_in_days, requires_verification, terms, highlights) values ('canva-code', 'canva-student-discount-code', 'Canva', 'CV', 'bg-sky-500', 'text-white', '/images/logo-canva.png', NULL, NULL, '20% Off Canva Student Discount', 'Design presentations, resumes, posters, and group projects effortlessly with Canva Pro.', '20% Off', 20, NULL, 'entertainment', 'code', 'CANVA20WOW', 'https://partner.canva.com/RydBaR', true, false, true, 6180, 30, false, '["Available to students in high school, university, and online courses.","Includes premium templates, Brand Kit, and Magic Studio features."]'::jsonb, '["Millions of presentation templates and graphics","One-click background remover & Magic Resize","Collaborate live with classmates"]'::jsonb) on conflict (id) do update set title = excluded.title, subtitle = excluded.subtitle, logo_url = excluded.logo_url, cover_url = excluded.cover_url, discount_badge = excluded.discount_badge, code = excluded.code, url = excluded.url;
insert into public.deals (id, slug, brand, brand_initials, brand_bg, brand_text, logo_url, cover_url, location, title, subtitle, discount_badge, discount_value, cashback_bonus, category, type, code, url, featured_code, featured_local, trending, verified_count, expires_in_days, requires_verification, terms, highlights) values ('hm-code', 'hm-student-discount-code', 'H&M', 'HM', 'bg-red-700', 'text-white', '/images/logo-hm.jpg', NULL, NULL, '15% Off H&M Student Discount Code', 'Save 15% online and in-store on campus essentials, denim, and accessories.', '15% Off', 15, NULL, 'fashion', 'code', 'WOW20', 'https://go.skimresources.com?id=130705X1592864&xs=1&url=http%3A%2F%2Fsa.hm.com%2F', true, false, false, 4120, 18, true, '["Valid online and at participating H&M retail stores with student verification.","Excludes designer collaborations and gift cards."]'::jsonb, '["15% off full-price clothing and shoes","Combine with H&M Member free delivery thresholds","Valid across menswear, womenswear, and Divided"]'::jsonb) on conflict (id) do update set title = excluded.title, subtitle = excluded.subtitle, logo_url = excluded.logo_url, cover_url = excluded.cover_url, discount_badge = excluded.discount_badge, code = excluded.code, url = excluded.url;
insert into public.deals (id, slug, brand, brand_initials, brand_bg, brand_text, logo_url, cover_url, location, title, subtitle, discount_badge, discount_value, cashback_bonus, category, type, code, url, featured_code, featured_local, trending, verified_count, expires_in_days, requires_verification, terms, highlights) values ('ubereats-code', 'uber-eats', 'Uber Eats', 'UE', 'bg-emerald-700', 'text-white', '/images/logo-ubereats.jpg', NULL, NULL, '15% Off Uber Eats Student Discount Code', 'Late-night study fuel, local restaurants, and grocery delivery for less.', '15% Off', 15, NULL, 'food-drink', 'code', 'eats-6a8u9x', 'https://www.ubereats.com/', true, false, true, 7240, 7, false, '["Valid on participating restaurant and grocery orders over $20.","Maximum discount cap applies per order."]'::jsonb, '["Instant savings on campus food delivery","Works on favourite local restaurants and takeaways","Pair with Uber One Student for $0 delivery fees"]'::jsonb) on conflict (id) do update set title = excluded.title, subtitle = excluded.subtitle, logo_url = excluded.logo_url, cover_url = excluded.cover_url, discount_badge = excluded.discount_badge, code = excluded.code, url = excluded.url;
insert into public.deals (id, slug, brand, brand_initials, brand_bg, brand_text, logo_url, cover_url, location, title, subtitle, discount_badge, discount_value, cashback_bonus, category, type, code, url, featured_code, featured_local, trending, verified_count, expires_in_days, requires_verification, terms, highlights) values ('asos-code', 'asos-student-discount-code', 'ASOS', 'AS', 'bg-neutral-900', 'text-white', '/images/logo-asos.jpg', NULL, NULL, '15% Off ASOS Student Discount Code', 'Shop 850+ global streetwear, sneaker, and activewear brands with instant student savings.', '15% Off', 15, NULL, 'fashion', 'code', 'MEPLEASE', 'https://click.linksynergy.com/deeplink?id=TV7frq*FCQY&mid=37863&murl=http%3A%2F%2Fwww.asos.com%2Fau%2F', true, false, true, 6890, 12, true, '["Valid on full-price items up to maximum order cap.","Available to verified Student Wow Deals members worldwide."]'::jsonb, '["15% off Nike, adidas, New Balance, and ASOS Design","Fast express delivery options available","Code refreshes regularly for students"]'::jsonb) on conflict (id) do update set title = excluded.title, subtitle = excluded.subtitle, logo_url = excluded.logo_url, cover_url = excluded.cover_url, discount_badge = excluded.discount_badge, code = excluded.code, url = excluded.url;
insert into public.deals (id, slug, brand, brand_initials, brand_bg, brand_text, logo_url, cover_url, location, title, subtitle, discount_badge, discount_value, cashback_bonus, category, type, code, url, featured_code, featured_local, trending, verified_count, expires_in_days, requires_verification, terms, highlights) values ('australia-zoo', 'australia-zoo', 'Australia Zoo', 'AZ', 'bg-emerald-800', 'text-white', '/images/local-auszoo-logo.jpg', '/images/local-auszoo-cover.jpg', 'Beerwah, Sunshine Coast QLD', '10% Off Student Discount', 'Entry Tickets In Person', '10% Off', 10, NULL, 'entertainment', 'local', NULL, 'https://www.australiazoo.com.au/', false, true, true, 3150, 45, false, '["Present your valid student ID at Australia Zoo admission gates.","Applies to standard full-price student entry tickets in person."]'::jsonb, '["10% off general admission entry tickets in person","Located on the Sunshine Coast, Queensland","Includes Wildlife Warriors show in the Crocoseum"]'::jsonb) on conflict (id) do update set title = excluded.title, subtitle = excluded.subtitle, logo_url = excluded.logo_url, cover_url = excluded.cover_url, discount_badge = excluded.discount_badge, code = excluded.code, url = excluded.url;
insert into public.deals (id, slug, brand, brand_initials, brand_bg, brand_text, logo_url, cover_url, location, title, subtitle, discount_badge, discount_value, cashback_bonus, category, type, code, url, featured_code, featured_local, trending, verified_count, expires_in_days, requires_verification, terms, highlights) values ('decathlon-student', 'decathlon-student-discount', 'Decathlon', 'DC', 'bg-blue-600', 'text-white', '/images/local-decathlon-logo.jpg', '/images/local-decathlon-cover.jpg', 'Online & In-Store Australia', '15% Off Student Discount', 'Online at Decathlon', '15% Off', 15, NULL, 'health-fitness', 'local', 'Decathlon15', 'https://r.brandreward.com/?key=02b1be0d48924c327124732726097157&url=https%3A%2F%2Fwww.decathlon.co.uk%2F', false, true, false, 2740, 21, false, '["Valid online at Decathlon across 70+ sports and outdoor categories.","Excludes clearance bikes and gift cards."]'::jsonb, '["15% off camping, hiking, running, and gym equipment","Free Click & Collect at participating stores","2-year warranty on Decathlon gear"]'::jsonb) on conflict (id) do update set title = excluded.title, subtitle = excluded.subtitle, logo_url = excluded.logo_url, cover_url = excluded.cover_url, discount_badge = excluded.discount_badge, code = excluded.code, url = excluded.url;
insert into public.deals (id, slug, brand, brand_initials, brand_bg, brand_text, logo_url, cover_url, location, title, subtitle, discount_badge, discount_value, cashback_bonus, category, type, code, url, featured_code, featured_local, trending, verified_count, expires_in_days, requires_verification, terms, highlights) values ('event-cinemas-cinebuzz', 'event-cinemas-student-discount', 'Event Cinemas', 'EC', 'bg-red-600', 'text-white', '/images/local-cinebuzz-logo.jpg', '/images/local-cinebuzz-cover.jpg', 'Australia Wide', '$11* Ticket Student Discount', 'Online at CineBuzz', '$11* Ticket', 45, NULL, 'entertainment', 'local', 'EDU2019', 'https://www.eventcinemas.com.au/Promotions/CheapMovieTickets', false, true, true, 5920, 30, false, '["Valid for CineBuzz Student members on standard sessions (online booking fee may apply).","Valid student ID required at cinema box office."]'::jsonb, '["Discounted student movie tickets from $11*","Earn CineBuzz points toward free movie tickets","Available at Event Cinemas & BCC locations"]'::jsonb) on conflict (id) do update set title = excluded.title, subtitle = excluded.subtitle, logo_url = excluded.logo_url, cover_url = excluded.cover_url, discount_badge = excluded.discount_badge, code = excluded.code, url = excluded.url;
insert into public.deals (id, slug, brand, brand_initials, brand_bg, brand_text, logo_url, cover_url, location, title, subtitle, discount_badge, discount_value, cashback_bonus, category, type, code, url, featured_code, featured_local, trending, verified_count, expires_in_days, requires_verification, terms, highlights) values ('asus-student', 'asus-student-discount', 'ASUS', 'AU', 'bg-slate-900', 'text-white', '/images/local-asus-logo.jpg', '/images/local-asus-cover.png', 'Online Education Store', '15% Off Student Discount', 'Online at ASUS', '15% Off', 15, NULL, 'entertainment', 'local', 'ASUS15', 'https://go.skimresources.com?id=130705X1592864&xs=1&url=http%3A%2F%2Fasus.com%2F', false, true, true, 2890, 19, true, '["Valid on Zenbook, Vivobook, TUF Gaming, and ROG laptops via ASUS Education.","Requires student email verification."]'::jsonb, '["15% off student laptops, gaming PCs, and monitors","Free express shipping on eligible laptops","Official ASUS warranty included"]'::jsonb) on conflict (id) do update set title = excluded.title, subtitle = excluded.subtitle, logo_url = excluded.logo_url, cover_url = excluded.cover_url, discount_badge = excluded.discount_badge, code = excluded.code, url = excluded.url;
insert into public.deals (id, slug, brand, brand_initials, brand_bg, brand_text, logo_url, cover_url, location, title, subtitle, discount_badge, discount_value, cashback_bonus, category, type, code, url, featured_code, featured_local, trending, verified_count, expires_in_days, requires_verification, terms, highlights) values ('temu-student', 'temu-student-discount-code', 'Temu', 'TM', 'bg-orange-600', 'text-white', NULL, '/images/card-temu.png', NULL, '30% Off Temu Student Discount Code', 'Save 30% on dorm essentials, study supplies, and accessories.', '30% Off', 30, NULL, 'fashion', 'code', 'act892767', 'https://temu.to/m/uai6it21oih', false, false, true, 4410, 12, false, '["Valid for new app users and eligible student orders."]'::jsonb, '["30% off first student order","Free standard shipping on eligible baskets"]'::jsonb) on conflict (id) do update set title = excluded.title, subtitle = excluded.subtitle, logo_url = excluded.logo_url, cover_url = excluded.cover_url, discount_badge = excluded.discount_badge, code = excluded.code, url = excluded.url;
insert into public.deals (id, slug, brand, brand_initials, brand_bg, brand_text, logo_url, cover_url, location, title, subtitle, discount_badge, discount_value, cashback_bonus, category, type, code, url, featured_code, featured_local, trending, verified_count, expires_in_days, requires_verification, terms, highlights) values ('uber-student', 'uber', 'Uber', 'UB', 'bg-black', 'text-white', NULL, '/images/card-uber.png', NULL, '$20 Off Uber Student Discount Code', 'Save on rides to campus, nights out, and airport transfers.', '$20 Off', 25, NULL, 'student-travel', 'code', 'WOW2023', 'https://www.uber.com/', false, false, false, 3780, 15, false, '["Applies to eligible rides for student accounts."]'::jsonb, '["Instant $20 credit for new student riders","Available in major university cities"]'::jsonb) on conflict (id) do update set title = excluded.title, subtitle = excluded.subtitle, logo_url = excluded.logo_url, cover_url = excluded.cover_url, discount_badge = excluded.discount_badge, code = excluded.code, url = excluded.url;
insert into public.deals (id, slug, brand, brand_initials, brand_bg, brand_text, logo_url, cover_url, location, title, subtitle, discount_badge, discount_value, cashback_bonus, category, type, code, url, featured_code, featured_local, trending, verified_count, expires_in_days, requires_verification, terms, highlights) values ('wolt-student', 'wolt-student-discount', 'Wolt', 'WL', 'bg-sky-500', 'text-white', '/images/logo-wolt.svg', '/images/feat-wolt-delivery.jpg', NULL, '$10 Off Wolt Student Discount Code', 'Save on restaurant meals and groceries delivered fast across Europe & global cities.', '$10 Off', 20, NULL, 'food-drink', 'code', 'STUDENTWOW10', 'https://linktrackrpro.com/?url=https%3A%2F%2Fwolt.com%2F&s=cpa&u=79wdn11n3m2lmdnsnq0b4kmbq25boj57uknh5uhp6sidwadeho1', false, false, false, 2190, 11, false, '["Valid on first delivery orders in participating Wolt cities."]'::jsonb, '["$10 off restaurants & local grocery delivery","Popular in Denmark, Germany & Europe"]'::jsonb) on conflict (id) do update set title = excluded.title, subtitle = excluded.subtitle, logo_url = excluded.logo_url, cover_url = excluded.cover_url, discount_badge = excluded.discount_badge, code = excluded.code, url = excluded.url;
insert into public.deals (id, slug, brand, brand_initials, brand_bg, brand_text, logo_url, cover_url, location, title, subtitle, discount_badge, discount_value, cashback_bonus, category, type, code, url, featured_code, featured_local, trending, verified_count, expires_in_days, requires_verification, terms, highlights) values ('grilld-student', 'grilld-student-discount', 'Grill''d', 'GR', 'bg-amber-600', 'text-white', '/images/partner-grilld.png', NULL, NULL, '2-for-1 Healthy Burgers & Student Perks', 'Enjoy student burger bundles and Relish member rewards in-store across Australia.', '20% Off', 20, NULL, 'food-drink', 'local', NULL, 'https://www.grilld.com.au/', false, false, false, 4860, 24, false, '["Valid at participating Grill’d restaurants with student ID."]'::jsonb, '["Fresh healthy burgers near campus","Stack with Relish loyalty perks"]'::jsonb) on conflict (id) do update set title = excluded.title, subtitle = excluded.subtitle, logo_url = excluded.logo_url, cover_url = excluded.cover_url, discount_badge = excluded.discount_badge, code = excluded.code, url = excluded.url;
insert into public.deals (id, slug, brand, brand_initials, brand_bg, brand_text, logo_url, cover_url, location, title, subtitle, discount_badge, discount_value, cashback_bonus, category, type, code, url, featured_code, featured_local, trending, verified_count, expires_in_days, requires_verification, terms, highlights) values ('anytime-fitness-student', 'anytime-fitness-maroochydore', 'Anytime Fitness', 'AF', 'bg-[#741FA2]', 'text-white', '/images/partner-anytime.jpg', NULL, NULL, 'Zero Joining Fee + Student Gym Rate', '24/7 access to 5,000+ gyms worldwide with discounted student membership plans.', '25% Off', 25, NULL, 'health-fitness', 'exclusive', NULL, 'https://www.anytimefitness.com.au/', false, false, false, 3340, 30, false, '["Participating clubs only. Valid student ID required at sign-up."]'::jsonb, '["24/7 global club access","Reduced student weekly rate"]'::jsonb) on conflict (id) do update set title = excluded.title, subtitle = excluded.subtitle, logo_url = excluded.logo_url, cover_url = excluded.cover_url, discount_badge = excluded.discount_badge, code = excluded.code, url = excluded.url;
insert into public.deals (id, slug, brand, brand_initials, brand_bg, brand_text, logo_url, cover_url, location, title, subtitle, discount_badge, discount_value, cashback_bonus, category, type, code, url, featured_code, featured_local, trending, verified_count, expires_in_days, requires_verification, terms, highlights) values ('subway-student', 'subway-australia', 'Subway', 'SB', 'bg-green-700', 'text-white', '/images/partner-subway.jpg', NULL, NULL, '10% Off Subs & Student Meal Combos', 'Flash your student ID at participating Subway stores for instant lunch savings.', '10% Off', 10, NULL, 'food-drink', 'local', NULL, 'https://www.subway.com/', false, false, false, 5120, 40, false, '["Available at participating campus and local Subway restaurants."]'::jsonb, '["Quick, affordable campus lunch","Valid in-store with student ID"]'::jsonb) on conflict (id) do update set title = excluded.title, subtitle = excluded.subtitle, logo_url = excluded.logo_url, cover_url = excluded.cover_url, discount_badge = excluded.discount_badge, code = excluded.code, url = excluded.url;
insert into public.deals (id, slug, brand, brand_initials, brand_bg, brand_text, logo_url, cover_url, location, title, subtitle, discount_badge, discount_value, cashback_bonus, category, type, code, url, featured_code, featured_local, trending, verified_count, expires_in_days, requires_verification, terms, highlights) values ('grammarly-student', 'grammarly-student-discount', 'Grammarly', 'GM', 'bg-teal-600', 'text-white', NULL, NULL, NULL, '40% Off Grammarly Pro for Essays & Citations', 'Catch grammar errors, check plagiarism, and auto-format citations faster.', '40% Off', 40, NULL, 'entertainment', 'code', 'Grammar', 'https://r.brandreward.com/?key=02b1be0d48924c327124732726097157&url=https%3A%2F%2Fwww.grammarly.com%2F1', false, false, false, 3650, 25, false, '["Valid on annual plans for verified students."]'::jsonb, '["Built-in APA, MLA & Harvard citations","Plagiarism check included"]'::jsonb) on conflict (id) do update set title = excluded.title, subtitle = excluded.subtitle, logo_url = excluded.logo_url, cover_url = excluded.cover_url, discount_badge = excluded.discount_badge, code = excluded.code, url = excluded.url;
insert into public.deals (id, slug, brand, brand_initials, brand_bg, brand_text, logo_url, cover_url, location, title, subtitle, discount_badge, discount_value, cashback_bonus, category, type, code, url, featured_code, featured_local, trending, verified_count, expires_in_days, requires_verification, terms, highlights) values ('emirates-student', 'emirates-student-discount', 'Emirates', 'EK', 'bg-red-700', 'text-white', NULL, NULL, NULL, '10% Off Student Flights + Extra 10kg Baggage', 'Special student fares, flexible date changes, and generous baggage allowances.', '10% Off', 10, NULL, 'student-travel', 'code', 'FLY10', 'https://r.brandreward.com/?key=02b1be0d48924c327124732726097157&url=https%3A%2F%2Fwww.emirates.com%2Fus%2Fenglish%2F', false, false, false, 2940, 60, true, '["For full-time students aged 16–31 with valid student ID at check-in."]'::jsonb, '["Up to 10% off Economy & Business fares","Extra 10kg or 1 extra checked bag"]'::jsonb) on conflict (id) do update set title = excluded.title, subtitle = excluded.subtitle, logo_url = excluded.logo_url, cover_url = excluded.cover_url, discount_badge = excluded.discount_badge, code = excluded.code, url = excluded.url;

insert into public.local_listings (id, listing_type, title, brand, category, location, country, phone, badge, excerpt, cover_url, logo_url, lat, lng, url, status) values ('loc-auszoo', 'deals', '10% Off Australia Zoo Entry Tickets', 'Australia Zoo', 'Fun & Leisure', '1638 Steve Irwin Way, Beerwah QLD 4519', 'Australia', '(07) 5436 2000', '10% Off', 'Present your valid student ID at Australia Zoo gates for 10% off general admission entry tickets in person.', '/images/local-auszoo-cover.jpg', '/images/local-auszoo-logo.jpg', -26.8359, 152.9633, 'https://www.australiazoo.com.au/', 'published') on conflict (id) do update set title = excluded.title, excerpt = excluded.excerpt, cover_url = excluded.cover_url;
insert into public.local_listings (id, listing_type, title, brand, category, location, country, phone, badge, excerpt, cover_url, logo_url, lat, lng, url, status) values ('loc-cinebuzz', 'deals', '$11* Student Movie Tickets at Event Cinemas', 'Event Cinemas CineBuzz', 'Fun & Leisure', 'Sunshine Plaza, Maroochydore & Australia Wide', 'Australia', '(07) 5443 9900', '$11* Ticket', 'Join CineBuzz Student for free and score $11* tickets on standard screenings plus reward points.', '/images/local-cinebuzz-cover.jpg', '/images/local-cinebuzz-logo.jpg', -26.6525, 153.0897, 'https://www.eventcinemas.com.au/', 'published') on conflict (id) do update set title = excluded.title, excerpt = excluded.excerpt, cover_url = excluded.cover_url;
insert into public.local_listings (id, listing_type, title, brand, category, location, country, phone, badge, excerpt, cover_url, logo_url, lat, lng, url, status) values ('loc-grilld', 'deals', 'Student Burger Bundles at Grill''d Healthy Burgers', 'Grill''d', 'Fast Food', 'Sunshine Plaza, Brisbane CBD & Sydney', 'Australia', NULL, '20% Off', 'Enjoy freshly made healthy burgers and student meal perks in-store when you show your student card.', '/images/hero-grilld.jpg', '/images/partner-grilld.png', -27.4698, 153.0251, 'https://www.grilld.com.au/', 'published') on conflict (id) do update set title = excluded.title, excerpt = excluded.excerpt, cover_url = excluded.cover_url;
insert into public.local_listings (id, listing_type, title, brand, category, location, country, phone, badge, excerpt, cover_url, logo_url, lat, lng, url, status) values ('loc-decathlon', 'deals', '15% Off Sports & Outdoor Gear at Decathlon', 'Decathlon', 'Gyms', 'Brisbane, Sydney, Melbourne & Online', 'Australia', NULL, '15% Off', 'Save 15% on activewear, surfboards, hiking packs, bikes, and campus fitness essentials.', '/images/local-decathlon-cover.jpg', '/images/local-decathlon-logo.jpg', -27.3821, 153.0891, 'https://www.decathlon.com.au/', 'published') on conflict (id) do update set title = excluded.title, excerpt = excluded.excerpt, cover_url = excluded.cover_url;
insert into public.local_listings (id, listing_type, title, brand, category, location, country, phone, badge, excerpt, cover_url, logo_url, lat, lng, url, status) values ('loc-wharf-tavern', 'deals', '20% Off Meals at Wharf Tavern Mooloolaba', 'Wharf Tavern', 'Bars & Nightlife', '123 Parkyn Parade, Mooloolaba QLD 4557', 'Australia', NULL, '20% Off', 'Waterfront student dining and live music nights — flash your student ID for 20% off main meals.', '/images/why-wow-deals.jpg', NULL, -26.6836, 153.1243, '/discounts', 'published') on conflict (id) do update set title = excluded.title, excerpt = excluded.excerpt, cover_url = excluded.cover_url;
insert into public.local_listings (id, listing_type, title, brand, category, location, country, phone, badge, excerpt, cover_url, logo_url, lat, lng, url, status) values ('loc-anytime', 'deals', 'Student Gym Rate + $0 Joining Fee', 'Anytime Fitness', 'Gyms', 'Sippy Downs, Brisbane & Nationwide', 'Australia', NULL, '25% Off', 'Train 24/7 near campus with discounted student memberships and global club access.', '/images/local-decathlon-cover.jpg', '/images/partner-anytime.jpg', -26.7166, 153.0638, 'https://www.anytimefitness.com.au/', 'published') on conflict (id) do update set title = excluded.title, excerpt = excluded.excerpt, cover_url = excluded.cover_url;
insert into public.local_listings (id, listing_type, title, brand, category, location, country, phone, badge, excerpt, cover_url, logo_url, lat, lng, url, status) values ('loc-event-upw', 'events', 'UPW Australia Tickets Student Discount', 'Student Events Australia', 'Fun & Leisure', 'Sydney & Brisbane Convention Centres', 'Australia', NULL, 'Student Pass', 'Exclusive student ticket allocation for major Australian conferences, festivals, and O-Week nights.', '/images/local-cinebuzz-cover.jpg', NULL, -33.875, 151.199, '/discounts/entertainment', 'published') on conflict (id) do update set title = excluded.title, excerpt = excluded.excerpt, cover_url = excluded.cover_url;
insert into public.local_listings (id, listing_type, title, brand, category, location, country, phone, badge, excerpt, cover_url, logo_url, lat, lng, url, status) values ('loc-event-oweek', 'events', 'Campus O-Week Welcome Festival & Freebies', 'Student Wow Deals Live', 'Bars & Nightlife', 'University of the Sunshine Coast & UQ', 'Australia', NULL, 'Free Entry', 'Grab free burger vouchers, cinema passes, and partner giveaways during Orientation Week.', '/images/hero-grilld.jpg', NULL, -26.717, 153.065, '/join-now', 'published') on conflict (id) do update set title = excluded.title, excerpt = excluded.excerpt, cover_url = excluded.cover_url;
insert into public.local_listings (id, listing_type, title, brand, category, location, country, phone, badge, excerpt, cover_url, logo_url, lat, lng, url, status) values ('loc-rent-varsity', 'rent', 'Varsity Student Accommodation Sippy Downs', 'Varsity Apartments', 'Student Accommodation', '18 Varsityview Ct, Sippy Downs QLD 4556', 'Australia', NULL, 'Walk to USC', 'Fully furnished student apartments steps from UniSC with pool, study lounges, and high-speed Wi-Fi.', '/images/why-wow-deals.jpg', NULL, -26.7192, 153.0621, '/student-accommodation', 'published') on conflict (id) do update set title = excluded.title, excerpt = excluded.excerpt, cover_url = excluded.cover_url;
insert into public.local_listings (id, listing_type, title, brand, category, location, country, phone, badge, excerpt, cover_url, logo_url, lat, lng, url, status) values ('loc-rent-scape', 'rent', 'Scape Student Living — Brisbane & Sydney', 'Scape Australia', 'Student Accommodation', 'South Bank, Brisbane & Ultimo, Sydney', 'Australia', NULL, 'No Bond Offer', 'Modern studio and shared student rooms with all bills included, 24/7 security, and social events.', '/images/local-asus-cover.png', NULL, -27.4792, 153.0211, '/student-accommodation', 'published') on conflict (id) do update set title = excluded.title, excerpt = excluded.excerpt, cover_url = excluded.cover_url;

insert into public.blog_articles (id, slug, title, category, category_label, date, read_time, image, excerpt, featured, content) values ('student-travel-deals-europe', 'student-travel-deals-europe', '7 Essential Student Travel Deals Europe Can''t Miss in 2025', 'top-10-deals', 'Featured', 'Nov 13, 2025', '12 Mins Read', '/images/blog-europe.avif', 'From Eurail youth passes and budget airlines to hostel discounts and free museum entry across Europe, here are the 7 essential deals every travelling student needs.', true, '["Studying or backpacking across Europe does not have to drain your semester savings. With a valid student ID and a free Student Wow Deals account, you can slash transport, accommodation, and attraction costs by up to 40%.","Start with youth and student rail passes like Eurail and Interrail, combine them with Emirates or StudentUniverse youth airfares, and always ask for student admission at museums in Paris, Madrid, and Rome where EU and international students frequently get discounted or free entry.","Before booking hostels or intercity buses, check our Travel category for stackable codes on FlixBus, Booking.com, and airport transfers."]'::jsonb) on conflict (id) do update set title = excluded.title, excerpt = excluded.excerpt, image = excluded.image, content = excluded.content;
insert into public.blog_articles (id, slug, title, category, category_label, date, read_time, image, excerpt, featured, content) values ('christmas-day-australia', 'whats-open-and-closed-on-christmas-day-in-australia', 'What''s Open and Closed on Christmas Day In Australia: Guide', 'guides', 'Featured', 'Oct 31, 2025', '10 Mins Read', '/images/blog-christmas.avif', 'Staying in Australia over the holidays? Check which supermarkets, pharmacies, cinemas, and fast food spots stay open on December 25.', true, '["Major supermarkets like Coles and Woolworths close on Christmas Day across Australia, while select IGA stores, convenience shops, cinemas, and petrol stations remain open on reduced hours.","If you are an international student celebrating locally, Event Cinemas and many beachside cafes open from midday — and you can still use student movie pricing on eligible sessions."]'::jsonb) on conflict (id) do update set title = excluded.title, excerpt = excluded.excerpt, image = excluded.image, content = excluded.content;
insert into public.blog_articles (id, slug, title, category, category_label, date, read_time, image, excerpt, featured, content) values ('gym-membership-discounts', 'gym-membership-discounts-for-students', '7 Gym Membership Discounts for Students in 2025', 'save-money', 'Save Money', 'Oct 27, 2025', '14 Mins Read', '/images/blog-gym.avif', 'Compare student rates at Anytime Fitness, Goodlife, Fitness First, campus rec centres, and ClassPass to keep fit on a student budget.', true, '["Staying active through exam season is one of the best investments you can make, and you rarely need to pay full adult gym rates as a student.","Look out for zero-joining-fee promos at Anytime Fitness, off-peak university gym passes, and student-discounted activewear from Decathlon and ECHT."]'::jsonb) on conflict (id) do update set title = excluded.title, excerpt = excluded.excerpt, image = excluded.image, content = excluded.content;
insert into public.blog_articles (id, slug, title, category, category_label, date, read_time, image, excerpt, featured, content) values ('budget-tips-students', 'budget-tips-for-students', '10 Essential Budget Tips for Students in 2025', 'budgeting', 'Banking & Budgeting', 'Nov 8, 2025', '24 Mins Read', '/images/blog-budget.avif', 'Master weekly meal prep, zero-fee student bank accounts, bill splitting, and stacking student promo codes to save over $1,200 a year.', false, '["Student Wow Deals members save an average of $1,200 every year simply by checking for a student code before checking out online or asking in-store.","Pair student bank accounts with zero monthly fees alongside weekly grocery lists and automatic savings transfers on payday."]'::jsonb) on conflict (id) do update set title = excluded.title, excerpt = excluded.excerpt, image = excluded.image, content = excluded.content;
insert into public.blog_articles (id, slug, title, category, category_label, date, read_time, image, excerpt, featured, content) values ('student-discount-clothing-stores', 'student-discount-clothing-stores', 'Student Discount Clothing Stores to Save You Money', 'save-money', 'Save Money', 'Nov 5, 2025', '22 Mins Read', '/images/blog-clothing.avif', 'Every major fashion label offering 10% to 20% off for students — including ASOS, H&M, Zalando, City Beach, Vans, and The North Face.', false, '["Never pay full retail price for campus wardrobe updates. Top fashion brands like ASOS, Zalando, H&M, and Culture Kings run year-round student discounts between 10% and 20% off.","Watch for boosted weekend codes at the start of each semester when student discounts often jump to 20–25% off."]'::jsonb) on conflict (id) do update set title = excluded.title, excerpt = excluded.excerpt, image = excluded.image, content = excluded.content;
insert into public.blog_articles (id, slug, title, category, category_label, date, read_time, image, excerpt, featured, content) values ('student-discount-asus-laptops', 'student-discount-asus-laptops', 'Student Discount ASUS Laptops: ASUS Laptops Savings Guide', 'save-money', 'Tech & Gaming', 'Nov 2, 2025', '16 Mins Read', '/images/blog-asus.avif', 'How to claim 15% off ASUS Zenbook, Vivobook, and ROG gaming laptops for university coursework and creative projects.', false, '["Whether you need an ultralight Zenbook for lectures or an ROG machine for engineering and gaming, ASUS offers verified students up to 15% off direct from its education store.","Check our ASUS student deal card to reveal your code and compare warranty inclusions before semester starts."]'::jsonb) on conflict (id) do update set title = excluded.title, excerpt = excluded.excerpt, image = excluded.image, content = excluded.content;
insert into public.blog_articles (id, slug, title, category, category_label, date, read_time, image, excerpt, featured, content) values ('discount-grocery-stores-australia', 'discount-grocery-stores-in-australia', '7 Best Discount Grocery Stores in Australia (2025 Guide)', 'top-10-deals', 'Top 10 List', 'Oct 29, 2025', '23 Mins Read', '/images/blog-grocery.avif', 'Stretch your weekly food budget further with Aldi, local fresh produce markets, markdown times, and student delivery codes.', false, '["Food is one of the biggest weekly expenses for students. Combining discount supermarkets like Aldi with late-afternoon markdowns and local weekend markets can cut your grocery bill by 30%."]'::jsonb) on conflict (id) do update set title = excluded.title, excerpt = excluded.excerpt, image = excluded.image, content = excluded.content;
insert into public.blog_articles (id, slug, title, category, category_label, date, read_time, image, excerpt, featured, content) values ('christmas-events-australia', 'list-of-major-christmas-events-in-australia', 'List Of Major Christmas Events In Australia: 2025 Highlights', 'guides', 'International Students', 'Oct 26, 2025', '22 Mins Read', '/images/blog-events.avif', 'Free outdoor carols, harbour fireworks, summer markets, and student-friendly holiday events across Sydney, Melbourne, and Brisbane.', false, '["Summer Christmas in Australia is packed with free community concerts, beach twilight markets, and city light shows — ideal for students celebrating on a budget."]'::jsonb) on conflict (id) do update set title = excluded.title, excerpt = excluded.excerpt, image = excluded.image, content = excluded.content;
insert into public.blog_articles (id, slug, title, category, category_label, date, read_time, image, excerpt, featured, content) values ('ways-to-earn-money-student', 'ways-to-earn-money-as-a-student', '10 Proven Ways to Earn Money as a Student in 2025', 'make-money', 'Make Money', 'Oct 24, 2025', '18 Mins Read', '/images/blog-earn.avif', 'Flexible side hustles, campus ambassador roles, tutoring, freelance design with Canva, and hospitality shifts that fit around lectures.', false, '["Balancing study with income is easier with flexible student-friendly work — from online tutoring and campus brand ambassador programs to weekend hospitality and freelance content creation.","You can also join the Student Wow Deals Ambassador Program to earn rewards by discovering new local student deals and events around your campus."]'::jsonb) on conflict (id) do update set title = excluded.title, excerpt = excluded.excerpt, image = excluded.image, content = excluded.content;

insert into public.brands_directory (id, letter, name, discount, deal_slug) values ('a-acer-student-discount', 'A', 'Acer Student Discount', '15% Off', 'asus-student-discount') on conflict (id) do update set name = excluded.name, discount = excluded.discount, deal_slug = excluded.deal_slug;
insert into public.brands_directory (id, letter, name, discount, deal_slug) values ('a-adrenaline-student-discount', 'A', 'Adrenaline Student Discount', '12% Off', 'australia-zoo') on conflict (id) do update set name = excluded.name, discount = excluded.discount, deal_slug = excluded.deal_slug;
insert into public.brands_directory (id, letter, name, discount, deal_slug) values ('a-aerie-student-discount', 'A', 'Aerie Student Discount', '20% Off', 'asos-student-discount-code') on conflict (id) do update set name = excluded.name, discount = excluded.discount, deal_slug = excluded.deal_slug;
insert into public.brands_directory (id, letter, name, discount, deal_slug) values ('a-airbnb-student-discount', 'A', 'Airbnb Student Discount', '$35 Off', 'uber-student-discount-code') on conflict (id) do update set name = excluded.name, discount = excluded.discount, deal_slug = excluded.deal_slug;
insert into public.brands_directory (id, letter, name, discount, deal_slug) values ('a-aliexpress-student-discount-code', 'A', 'AliExpress Student Discount Code', '40% Off', 'aliexpress-student-discount-code') on conflict (id) do update set name = excluded.name, discount = excluded.discount, deal_slug = excluded.deal_slug;
insert into public.brands_directory (id, letter, name, discount, deal_slug) values ('a-amazon-student-discount', 'A', 'Amazon Student Discount', '6 Mo Free', 'aliexpress-student-discount-code') on conflict (id) do update set name = excluded.name, discount = excluded.discount, deal_slug = excluded.deal_slug;
insert into public.brands_directory (id, letter, name, discount, deal_slug) values ('a-anytime-fitness-student-discount', 'A', 'Anytime Fitness Student Discount', '25% Off', 'anytime-fitness-student-discount') on conflict (id) do update set name = excluded.name, discount = excluded.discount, deal_slug = excluded.deal_slug;
insert into public.brands_directory (id, letter, name, discount, deal_slug) values ('a-apple-student-discount-code', 'A', 'Apple Student Discount Code', 'Up to $200 Off', 'asus-student-discount') on conflict (id) do update set name = excluded.name, discount = excluded.discount, deal_slug = excluded.deal_slug;
insert into public.brands_directory (id, letter, name, discount, deal_slug) values ('a-armani-beauty-student-discount', 'A', 'Armani Beauty Student Discount', '15% Off', 'asos-student-discount-code') on conflict (id) do update set name = excluded.name, discount = excluded.discount, deal_slug = excluded.deal_slug;
insert into public.brands_directory (id, letter, name, discount, deal_slug) values ('a-asos-student-discount-code', 'A', 'ASOS Student Discount Code', '15% Off', 'asos-student-discount-code') on conflict (id) do update set name = excluded.name, discount = excluded.discount, deal_slug = excluded.deal_slug;
insert into public.brands_directory (id, letter, name, discount, deal_slug) values ('a-asus-student-discount-code', 'A', 'ASUS Student Discount Code', '15% Off', 'asus-student-discount') on conflict (id) do update set name = excluded.name, discount = excluded.discount, deal_slug = excluded.deal_slug;
insert into public.brands_directory (id, letter, name, discount, deal_slug) values ('a-athleta-student-discount', 'A', 'Athleta Student Discount', '20% Off', 'decathlon-student-discount') on conflict (id) do update set name = excluded.name, discount = excluded.discount, deal_slug = excluded.deal_slug;
insert into public.brands_directory (id, letter, name, discount, deal_slug) values ('a-australia-zoo-student-discount', 'A', 'Australia Zoo Student Discount', '10% Off', 'australia-zoo') on conflict (id) do update set name = excluded.name, discount = excluded.discount, deal_slug = excluded.deal_slug;
insert into public.brands_directory (id, letter, name, discount, deal_slug) values ('b-boohoo-student-discount', 'B', 'boohoo Student Discount', '20% Off', 'asos-student-discount-code') on conflict (id) do update set name = excluded.name, discount = excluded.discount, deal_slug = excluded.deal_slug;
insert into public.brands_directory (id, letter, name, discount, deal_slug) values ('b-booking-com-student-discount', 'B', 'Booking.com Student Discount', '15% Off', 'emirates-student-discount') on conflict (id) do update set name = excluded.name, discount = excluded.discount, deal_slug = excluded.deal_slug;
insert into public.brands_directory (id, letter, name, discount, deal_slug) values ('b-boost-juice-student-deal', 'B', 'Boost Juice Student Deal', '10% Off', 'subway-student-discount') on conflict (id) do update set name = excluded.name, discount = excluded.discount, deal_slug = excluded.deal_slug;
insert into public.brands_directory (id, letter, name, discount, deal_slug) values ('c-canva-student-discount-code', 'C', 'Canva Student Discount Code', '20% Off', 'canva-student-discount-code') on conflict (id) do update set name = excluded.name, discount = excluded.discount, deal_slug = excluded.deal_slug;
insert into public.brands_directory (id, letter, name, discount, deal_slug) values ('c-city-beach-student-discount', 'C', 'City Beach Student Discount', '15% Off', 'asos-student-discount-code') on conflict (id) do update set name = excluded.name, discount = excluded.discount, deal_slug = excluded.deal_slug;
insert into public.brands_directory (id, letter, name, discount, deal_slug) values ('c-colette-hayman-student-discount', 'C', 'Colette Hayman Student Discount', '20% Off', 'asos-student-discount-code') on conflict (id) do update set name = excluded.name, discount = excluded.discount, deal_slug = excluded.deal_slug;
insert into public.brands_directory (id, letter, name, discount, deal_slug) values ('c-culture-kings-student-discount', 'C', 'Culture Kings Student Discount', '10% Off', 'asos-student-discount-code') on conflict (id) do update set name = excluded.name, discount = excluded.discount, deal_slug = excluded.deal_slug;
insert into public.brands_directory (id, letter, name, discount, deal_slug) values ('d-decathlon-student-discount', 'D', 'Decathlon Student Discount', '15% Off', 'decathlon-student-discount') on conflict (id) do update set name = excluded.name, discount = excluded.discount, deal_slug = excluded.deal_slug;
insert into public.brands_directory (id, letter, name, discount, deal_slug) values ('d-dell-student-discount', 'D', 'Dell Student Discount', '15% Off', 'asus-student-discount') on conflict (id) do update set name = excluded.name, discount = excluded.discount, deal_slug = excluded.deal_slug;
insert into public.brands_directory (id, letter, name, discount, deal_slug) values ('d-deliveroo-student-offer', 'D', 'Deliveroo Student Offer', '$15 Off', 'uber-eats') on conflict (id) do update set name = excluded.name, discount = excluded.discount, deal_slug = excluded.deal_slug;
insert into public.brands_directory (id, letter, name, discount, deal_slug) values ('e-echt-student-discount-code', 'E', 'ECHT Student Discount Code', '15% Off', 'decathlon-student-discount') on conflict (id) do update set name = excluded.name, discount = excluded.discount, deal_slug = excluded.deal_slug;
insert into public.brands_directory (id, letter, name, discount, deal_slug) values ('e-emirates-student-discount', 'E', 'Emirates Student Discount', '10% Off', 'emirates-student-discount') on conflict (id) do update set name = excluded.name, discount = excluded.discount, deal_slug = excluded.deal_slug;
insert into public.brands_directory (id, letter, name, discount, deal_slug) values ('e-event-cinemas-cinebuzz-student', 'E', 'Event Cinemas CineBuzz Student', '$11* Ticket', 'event-cinemas-student-discount') on conflict (id) do update set name = excluded.name, discount = excluded.discount, deal_slug = excluded.deal_slug;
insert into public.brands_directory (id, letter, name, discount, deal_slug) values ('e-everlane-student-discount', 'E', 'Everlane Student Discount', '15% Off', 'asos-student-discount-code') on conflict (id) do update set name = excluded.name, discount = excluded.discount, deal_slug = excluded.deal_slug;
insert into public.brands_directory (id, letter, name, discount, deal_slug) values ('g-grammarly-student-discount', 'G', 'Grammarly Student Discount', '40% Off', 'grammarly-student-discount') on conflict (id) do update set name = excluded.name, discount = excluded.discount, deal_slug = excluded.deal_slug;
insert into public.brands_directory (id, letter, name, discount, deal_slug) values ('g-greyhound-student-discount', 'G', 'Greyhound Student Discount', '15% Off', 'emirates-student-discount') on conflict (id) do update set name = excluded.name, discount = excluded.discount, deal_slug = excluded.deal_slug;
insert into public.brands_directory (id, letter, name, discount, deal_slug) values ('g-grill-d-student-discount', 'G', 'Grill''d Student Discount', '20% Off', 'grilld-student-discount') on conflict (id) do update set name = excluded.name, discount = excluded.discount, deal_slug = excluded.deal_slug;
insert into public.brands_directory (id, letter, name, discount, deal_slug) values ('h-h-m-student-discount-code', 'H', 'H&M Student Discount Code', '15% Off', 'hm-student-discount-code') on conflict (id) do update set name = excluded.name, discount = excluded.discount, deal_slug = excluded.deal_slug;
insert into public.brands_directory (id, letter, name, discount, deal_slug) values ('h-hoka-student-discount', 'H', 'HOKA Student Discount', '10% Off', 'decathlon-student-discount') on conflict (id) do update set name = excluded.name, discount = excluded.discount, deal_slug = excluded.deal_slug;
insert into public.brands_directory (id, letter, name, discount, deal_slug) values ('h-hydro-flask-student-discount', 'H', 'Hydro Flask Student Discount', '15% Off', 'decathlon-student-discount') on conflict (id) do update set name = excluded.name, discount = excluded.discount, deal_slug = excluded.deal_slug;
insert into public.brands_directory (id, letter, name, discount, deal_slug) values ('k-kate-spade-student-discount', 'K', 'Kate Spade Student Discount', '15% Off', 'asos-student-discount-code') on conflict (id) do update set name = excluded.name, discount = excluded.discount, deal_slug = excluded.deal_slug;
insert into public.brands_directory (id, letter, name, discount, deal_slug) values ('m-mcdonald-s-student-discount', 'M', 'McDonald''s Student Discount', 'Free Cheeseburger', 'grilld-student-discount') on conflict (id) do update set name = excluded.name, discount = excluded.discount, deal_slug = excluded.deal_slug;
insert into public.brands_directory (id, letter, name, discount, deal_slug) values ('m-myprotein-student-discount', 'M', 'Myprotein Student Discount', '35% Off', 'anytime-fitness-student-discount') on conflict (id) do update set name = excluded.name, discount = excluded.discount, deal_slug = excluded.deal_slug;
insert into public.brands_directory (id, letter, name, discount, deal_slug) values ('n-nike-student-discount', 'N', 'Nike Student Discount', '15% Off', 'asos-student-discount-code') on conflict (id) do update set name = excluded.name, discount = excluded.discount, deal_slug = excluded.deal_slug;
insert into public.brands_directory (id, letter, name, discount, deal_slug) values ('n-the-north-face-student-discount', 'N', 'The North Face Student Discount', '15% Off', 'decathlon-student-discount') on conflict (id) do update set name = excluded.name, discount = excluded.discount, deal_slug = excluded.deal_slug;
insert into public.brands_directory (id, letter, name, discount, deal_slug) values ('p-prettylittlething-student-discount', 'P', 'PrettyLittleThing Student Discount', '20% Off', 'asos-student-discount-code') on conflict (id) do update set name = excluded.name, discount = excluded.discount, deal_slug = excluded.deal_slug;
insert into public.brands_directory (id, letter, name, discount, deal_slug) values ('s-spotify-student-discount', 'S', 'Spotify Student Discount', '50% Off', 'canva-student-discount-code') on conflict (id) do update set name = excluded.name, discount = excluded.discount, deal_slug = excluded.deal_slug;
insert into public.brands_directory (id, letter, name, discount, deal_slug) values ('s-steve-madden-student-discount', 'S', 'Steve Madden Student Discount', '20% Off', 'asos-student-discount-code') on conflict (id) do update set name = excluded.name, discount = excluded.discount, deal_slug = excluded.deal_slug;
insert into public.brands_directory (id, letter, name, discount, deal_slug) values ('s-subway-student-discount', 'S', 'Subway Student Discount', '10% Off', 'subway-student-discount') on conflict (id) do update set name = excluded.name, discount = excluded.discount, deal_slug = excluded.deal_slug;
insert into public.brands_directory (id, letter, name, discount, deal_slug) values ('t-temu-student-discount-code', 'T', 'Temu Student Discount Code', '30% Off', 'temu-student-discount-code') on conflict (id) do update set name = excluded.name, discount = excluded.discount, deal_slug = excluded.deal_slug;
insert into public.brands_directory (id, letter, name, discount, deal_slug) values ('u-uber-student-discount-code', 'U', 'Uber Student Discount Code', '$20 Off', 'uber-student-discount-code') on conflict (id) do update set name = excluded.name, discount = excluded.discount, deal_slug = excluded.deal_slug;
insert into public.brands_directory (id, letter, name, discount, deal_slug) values ('u-uber-eats-student-discount-code', 'U', 'Uber Eats Student Discount Code', '15% Off', 'uber-eats') on conflict (id) do update set name = excluded.name, discount = excluded.discount, deal_slug = excluded.deal_slug;
insert into public.brands_directory (id, letter, name, discount, deal_slug) values ('v-vans-student-discount', 'V', 'Vans Student Discount', '15% Off', 'asos-student-discount-code') on conflict (id) do update set name = excluded.name, discount = excluded.discount, deal_slug = excluded.deal_slug;
insert into public.brands_directory (id, letter, name, discount, deal_slug) values ('v-victoria-s-secret-student-discount', 'V', 'Victoria''s Secret Student Discount', '15% Off', 'asos-student-discount-code') on conflict (id) do update set name = excluded.name, discount = excluded.discount, deal_slug = excluded.deal_slug;
insert into public.brands_directory (id, letter, name, discount, deal_slug) values ('w-white-fox-student-discount', 'W', 'White Fox Student Discount', '15% Off', 'asos-student-discount-code') on conflict (id) do update set name = excluded.name, discount = excluded.discount, deal_slug = excluded.deal_slug;
insert into public.brands_directory (id, letter, name, discount, deal_slug) values ('w-wolt-student-discount-code', 'W', 'Wolt Student Discount Code', '$10 Off', 'wolt-student-discount-code') on conflict (id) do update set name = excluded.name, discount = excluded.discount, deal_slug = excluded.deal_slug;
insert into public.brands_directory (id, letter, name, discount, deal_slug) values ('z-zalando-student-discount-code', 'Z', 'Zalando Student Discount Code', '20% Off', 'zalando') on conflict (id) do update set name = excluded.name, discount = excluded.discount, deal_slug = excluded.deal_slug;

insert into public.countries (code, name, deals_count, flag, image, description, sort_order) values ('au', 'Australia', '+400 Deals', '🇦🇺', '/images/country-au.jpg', 'Home of Student Wow Deals since 2014 — local campus deals in Brisbane, Sydney, Melbourne, Sunshine Coast, Perth & Adelaide.', 0) on conflict (code) do update set name = excluded.name, deals_count = excluded.deals_count, image = excluded.image, description = excluded.description, sort_order = excluded.sort_order;
insert into public.countries (code, name, deals_count, flag, image, description, sort_order) values ('uk', 'United Kingdom', '+200 Deals', '🇬🇧', '/images/country-uk.jpg', 'Verified student codes and campus discounts across London, Manchester, Edinburgh, Birmingham, and UK online retailers.', 1) on conflict (code) do update set name = excluded.name, deals_count = excluded.deals_count, image = excluded.image, description = excluded.description, sort_order = excluded.sort_order;
insert into public.countries (code, name, deals_count, flag, image, description, sort_order) values ('es', 'Spain', '+100 Deals', '🇪🇸', '/images/country-es.jpg', 'Descuento estudiantes across Madrid, Barcelona, Valencia, and top European fashion, travel, and food brands.', 2) on conflict (code) do update set name = excluded.name, deals_count = excluded.deals_count, image = excluded.image, description = excluded.description, sort_order = excluded.sort_order;
insert into public.countries (code, name, deals_count, flag, image, description, sort_order) values ('dk', 'Denmark', '+100 Deals', '🇩🇰', '/images/country-dk.jpg', 'Studierabatter on Wolt, Zalando, tech, transport, and local student spots across Copenhagen and Aarhus.', 3) on conflict (code) do update set name = excluded.name, deals_count = excluded.deals_count, image = excluded.image, description = excluded.description, sort_order = excluded.sort_order;
insert into public.countries (code, name, deals_count, flag, image, description, sort_order) values ('nz', 'New Zealand', '+120 Deals', '🇳🇿', '/images/country-nz.jpg', 'Student discounts across Auckland, Wellington, Christchurch, and Dunedin plus online student codes.', 4) on conflict (code) do update set name = excluded.name, deals_count = excluded.deals_count, image = excluded.image, description = excluded.description, sort_order = excluded.sort_order;
insert into public.countries (code, name, deals_count, flag, image, description, sort_order) values ('us', 'United States', '+250 Deals', '🇺🇸', '/images/country-us.jpg', 'College student discounts on tech, fashion, streaming, food delivery, and travel nationwide.', 5) on conflict (code) do update set name = excluded.name, deals_count = excluded.deals_count, image = excluded.image, description = excluded.description, sort_order = excluded.sort_order;
insert into public.countries (code, name, deals_count, flag, image, description, sort_order) values ('ca', 'Canada', '+140 Deals', '🇨🇦', '/images/country-ca.jpg', 'Student savings for university and college students across Toronto, Vancouver, Montreal, and online.', 6) on conflict (code) do update set name = excluded.name, deals_count = excluded.deals_count, image = excluded.image, description = excluded.description, sort_order = excluded.sort_order;
insert into public.countries (code, name, deals_count, flag, image, description, sort_order) values ('fr', 'France', '+90 Deals', '🇫🇷', '/images/country-fr.jpg', 'Réductions étudiantes on fashion, culture, travel, and everyday essentials across France.', 7) on conflict (code) do update set name = excluded.name, deals_count = excluded.deals_count, image = excluded.image, description = excluded.description, sort_order = excluded.sort_order;

notify pgrst, 'reload schema';
