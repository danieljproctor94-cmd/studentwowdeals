import { Fragment, useDeferredValue, useEffect, useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  AlertTriangle,
  ArrowLeft,
  BarChart3,
  BellRing,
  Bookmark,
  Briefcase,
  Check,
  CheckCircle2,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Clock,
  Cloud,
  Copy,
  Database,
  ExternalLink,
  Eye,
  Globe,
  Kanban,
  Link2Off,
  Lock,
  Mail,
  MapPin,
  MessageSquareText,
  MousePointerClick,
  Pencil,
  Plus,
  RefreshCw,
  RotateCcw,
  Search,
  Shield,
  Sparkles,
  Store,
  Tag,
  Trash2,
  TrendingUp,
  Users,
  X,
} from 'lucide-react';
import { CATEGORIES, DEALS as STATIC_FEATURED_DEALS } from '../data/deals';
import { getAllCatalogDeals, type SitemapDealEntry } from '../data/sitemapCatalog';
import { useApp } from '../context/AppContext';
import { useDeals } from '../hooks/useCloudData';
import {
  deleteDealInCloud,
  fetchDeals,
  fetchIsCurrentUserAdmin,
  invalidateDealsCache,
  restoreDeletedDealInCloud,
  upsertDealInCloud,
} from '../lib/api';
import {
  adminRecordToDeal,
  catalogEntryToAdminRecord,
  clearAllLocalDealOverrides,
  DEAL_URL_SECTIONS,
  dealToAdminRecord,
  deleteLocalDealOverride,
  getAllDeletedDeals,
  getCloudDeletedRedirects,
  getDealPathForKind,
  getDealSectionMeta,
  getLocalOverrideCounts,
  notifyDealsUpdated,
  readDealOverrideStore,
  revertLocalDealOverride,
  saveLocalDealOverride,
  type AdminDealRecord,
  type DealKind,
  type DeletedDealEntry,
} from '../lib/dealOverrides';
import { getCategoryDisplayName, getCategoryPagePath } from '../lib/routes';
import {
  computeCtr,
  fetchAllDealAnalytics,
  getAnalyticsForDeal,
  getLastNDaysKeys,
  getLocalDateKey,
  type DealAnalyticsStats,
} from '../lib/dealAnalytics';
import { resolveDealCover } from '../lib/media';
import { PartnerLogo, resolveBrandLogo } from '../components/PartnerLogo';
import { CountryFlag } from '../components/CountryFlag';
import { ThemedSelect } from '../components/ThemedSelect';
import { AdminPendingEditsModal } from '../components/AdminPendingEditsModal';
import { AdminReviewsModal } from '../components/AdminReviewsModal';
import { AdminLinkAlertsModal } from '../components/AdminLinkAlertsModal';
import { AdminDeletedDealsModal } from '../components/AdminDeletedDealsModal';
import { DealBusinessAssigner } from '../components/DealBusinessAssigner';
import { fetchPendingReviewCount, SWD_REVIEWS_EVENT } from '../lib/dealReviews';
import {
  fetchAllDealLinkAlertsForAdmin,
  SWD_LINK_ALERTS_EVENT,
  type DealLinkAlert,
} from '../lib/linkHealth';
import {
  buildWowIdAndBusinessSqlSnippet,
  fetchBusinessAssignments,
  SWD_BUSINESS_PORTAL_EVENT,
} from '../lib/businessPortal';
import type { BusinessDealAssignment, CategoryId, DealType } from '../types/deal';

interface AdminPageProps {
  mode?: 'login' | 'dashboard';
}

type ScopeFilter =
  | 'all'
  | 'featured'
  | 'verified_login'
  | 'public_open'
  | 'online'
  | 'local'
  | 'uk'
  | 'edited'
  | 'deleted';
type DealSortMode = 'default' | 'impressions' | 'clicks' | 'ctr';

function formatAnalyticsTime(iso: string | null): string {
  if (!iso) return 'No activity yet';
  const ts = Date.parse(iso);
  if (Number.isNaN(ts)) return 'No activity yet';
  const diffMins = Math.max(0, Math.floor((Date.now() - ts) / 60000));
  if (diffMins < 1) return 'Just now';
  if (diffMins < 60) return `${diffMins}m ago`;
  const diffHours = Math.floor(diffMins / 60);
  if (diffHours < 24) return `${diffHours}h ago`;
  const diffDays = Math.floor(diffHours / 24);
  if (diffDays === 1) return 'Yesterday';
  if (diffDays < 30) return `${diffDays}d ago`;
  return new Date(ts).toLocaleDateString('en-AU', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });
}

const PAGE_SIZE = 25;

const PRIMARY_CATEGORIES: { id: CategoryId; name: string }[] = CATEGORIES.map((c) => ({
  id: c.id,
  name: c.name,
}));

const CATEGORY_LABEL_BY_ID: Record<string, string> = Object.fromEntries(
  PRIMARY_CATEGORIES.map((c) => [c.id, c.name]),
);

const DEAL_TYPES: { id: DealType; label: string }[] = [
  { id: 'code', label: 'Online Promo Code' },
  { id: 'local', label: 'Local In-Store' },
  { id: 'exclusive', label: 'Student Exclusive' },
  { id: 'cashback', label: 'Cashback Bonus' },
  { id: 'free-trial', label: 'Free Trial' },
];

function slugify(input: string): string {
  return input
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 80);
}

function buildAdminSqlSnippet(email: string): string {
  const safeEmail = email.replace(/'/g, "''");
  return `create table if not exists public.deals (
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

insert into public.profiles (id, first_name, last_name, email, country, role, is_admin)
select
  u.id,
  nullif(trim(coalesce(u.raw_user_meta_data->>'first_name', '')), ''),
  nullif(trim(coalesce(u.raw_user_meta_data->>'last_name', '')), ''),
  coalesce(u.email, ''),
  coalesce(nullif(trim(coalesce(u.raw_user_meta_data->>'country', '')), ''), 'Australia'),
  case when lower(coalesce(u.email, '')) = lower('${safeEmail}') then 'admin' else 'student' end,
  lower(coalesce(u.email, '')) = lower('${safeEmail}')
from auth.users u
on conflict (id) do update set
  email = excluded.email,
  role = case when lower(excluded.email) = lower('${safeEmail}') then 'admin' else public.profiles.role end,
  is_admin = case when lower(excluded.email) = lower('${safeEmail}') then true else (public.profiles.role = 'admin') end;

-- Deal Analytics (Impressions, Clicks, Code Copies & Saves per deal page)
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

${buildWowIdAndBusinessSqlSnippet()}`;
}

function createEmptyDealRecord(): AdminDealRecord {
  return {
    id: `deal-${Date.now()}`,
    kind: 'online',
    slug: '',
    brand: '',
    title: '',
    subtitle: '',
    discountBadge: '15% Off',
    discountValue: 15,
    category: 'fashion',
    type: 'code',
    code: '',
    url: '',
    location: '',
    logoUrl: '',
    coverUrl: '',
    cashbackBonus: '',
    tags: ['Online Code'],
    terms: ['Valid for verified students.'],
    highlights: ['Free instant student access'],
    featuredCode: false,
    featuredLocal: false,
    trending: false,
    verifiedCount: 100,
    expiresInDays: 30,
    requiresVerification: false,
  };
}

interface UnifiedDealRow {
  record: AdminDealRecord;
  isCatalog: boolean;
  isFeaturedSource: boolean;
  isLocallyModified: boolean;
  isCloudSynced: boolean;
}

export default function AdminPage({ mode = 'dashboard' }: AdminPageProps) {
  const {
    user,
    signInWithSupabase,
    signUpWithSupabase,
    sendMagicLink,
    sendPasswordReset,
    pushToast,
  } = useApp();
  const navigate = useNavigate();

  // If user visits /admin/login while already signed in, redirect straight to /admin
  useEffect(() => {
    if (mode === 'login' && user) {
      navigate('/admin', { replace: true });
    }
  }, [mode, user, navigate]);

  if (!user || mode === 'login') {
    return (
      <AdminLoginView
        onSignIn={signInWithSupabase}
        onSignUp={signUpWithSupabase}
        onMagicLink={sendMagicLink}
        onPasswordReset={sendPasswordReset}
        onSuccess={() => navigate('/admin', { replace: true })}
      />
    );
  }

  return (
    <AdminDealsDashboard
      userId={user.id}
      userEmail={user.email ?? 'Admin'}
      pushToast={pushToast}
    />
  );
}

/* -------------------------------------------------------------------------- */
/*                               Admin Login UI                               */
/* -------------------------------------------------------------------------- */

function AdminLoginView({
  onSignIn,
  onSignUp,
  onMagicLink,
  onPasswordReset,
  onSuccess,
}: {
  onSignIn: (email: string, password: string) => Promise<{ error?: string }>;
  onSignUp: (input: {
    email: string;
    password: string;
    firstName: string;
    lastName: string;
    country: string;
  }) => Promise<{ error?: string }>;
  onMagicLink: (email: string) => Promise<{ error?: string }>;
  onPasswordReset: (email: string) => Promise<{ error?: string }>;
  onSuccess: () => void;
}) {
  const [authTab, setAuthTab] = useState<'signin' | 'signup'>('signin');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [firstName, setFirstName] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [info, setInfo] = useState('');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email.trim() || !password) return;
    setError('');
    setInfo('');
    setLoading(true);

    if (authTab === 'signin') {
      const res = await onSignIn(email.trim(), password);
      setLoading(false);
      if (res.error) {
        setError(res.error);
        return;
      }
      onSuccess();
      return;
    }

    if (password.length < 6) {
      setLoading(false);
      setError('Password must be at least 6 characters.');
      return;
    }

    const res = await onSignUp({
      email: email.trim(),
      password,
      firstName: firstName.trim() || 'Admin',
      lastName: '',
      country: 'Australia',
    });
    setLoading(false);
    if (res.error) {
      setError(res.error);
      return;
    }
    setInfo('Account created! If email confirmation is enabled, verify your inbox, or sign in now.');
    setAuthTab('signin');
  };

  const handleMagicLink = async () => {
    if (!email.trim() || !email.includes('@')) {
      setError('Enter your admin email address first.');
      return;
    }
    setError('');
    setInfo('');
    setLoading(true);
    const res = await onMagicLink(email.trim());
    setLoading(false);
    if (res.error) {
      setError(res.error);
      return;
    }
    setInfo('Magic login link sent! Check your inbox to open the dashboard.');
  };

  const handleReset = async () => {
    if (!email.trim() || !email.includes('@')) {
      setError('Enter your admin email address first.');
      return;
    }
    setError('');
    setInfo('');
    const res = await onPasswordReset(email.trim());
    if (res.error) {
      setError(res.error);
      return;
    }
    setInfo('Password reset link sent to your email.');
  };

  return (
    <div className="min-h-[calc(100vh-140px)] bg-gradient-to-b from-[#FAF7FC] via-white to-[#FAF7FC] px-4 py-12 dark:from-[#120B1A] dark:via-[#160E21] dark:to-[#120B1A] sm:px-6">
      <div className="mx-auto max-w-md">
        <Link
          to="/"
          className="mb-6 inline-flex items-center gap-1.5 text-xs font-semibold text-[#54366D] transition hover:text-[#741FA2] dark:text-purple-300"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          Back to Student Wow Deals
        </Link>

        <div className="swd-hero-shadow rounded-2xl border border-slate-200/80 bg-white p-7 sm:p-8 dark:border-purple-900/50 dark:bg-[#1B1226]">
          <div className="flex items-center gap-3">
            <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-[#741FA2] text-white shadow-md shadow-[#741FA2]/25">
              <Shield className="h-5 w-5" />
            </div>
            <div>
              <h1 className="text-xl font-bold text-[#020202] dark:text-white">Admin Portal</h1>
              <p className="text-xs text-[#3F3F3F] dark:text-slate-400">
                Manage &amp; edit all Student Wow Deals offers
              </p>
            </div>
          </div>

          <div className="mt-6 grid grid-cols-2 rounded-xl bg-slate-100 p-1 text-xs font-semibold dark:bg-[#120B1A]">
            <button
              type="button"
              onClick={() => {
                setAuthTab('signin');
                setError('');
              }}
              className={`rounded-lg py-2 transition cursor-pointer ${
                authTab === 'signin'
                  ? 'bg-white text-[#741FA2] shadow-xs dark:bg-[#231833] dark:text-purple-200'
                  : 'text-slate-500 hover:text-slate-800 dark:text-slate-400'
              }`}
            >
              Admin Sign In
            </button>
            <button
              type="button"
              onClick={() => {
                setAuthTab('signup');
                setError('');
              }}
              className={`rounded-lg py-2 transition cursor-pointer ${
                authTab === 'signup'
                  ? 'bg-white text-[#741FA2] shadow-xs dark:bg-[#231833] dark:text-purple-200'
                  : 'text-slate-500 hover:text-slate-800 dark:text-slate-400'
              }`}
            >
              Create Account
            </button>
          </div>

          <form onSubmit={handleSubmit} className="mt-5 space-y-4">
            {authTab === 'signup' && (
              <div>
                <label
                  htmlFor="admin-name"
                  className="block text-xs font-bold uppercase tracking-wider text-[#181818] dark:text-slate-300"
                >
                  Name
                </label>
                <input
                  id="admin-name"
                  type="text"
                  value={firstName}
                  onChange={(e) => setFirstName(e.target.value)}
                  placeholder="Daniel"
                  className="mt-1.5 h-11 w-full rounded-[10px] border border-[#A2A2A2]/35 bg-[#FAFAFA] px-3.5 text-sm text-[#181818] focus:border-[#741FA2] focus:bg-white focus:outline-none dark:border-purple-900/60 dark:bg-[#120B1A] dark:text-white"
                />
              </div>
            )}

            <div>
              <label
                htmlFor="admin-email"
                className="block text-xs font-bold uppercase tracking-wider text-[#181818] dark:text-slate-300"
              >
                Admin Email
              </label>
              <div className="relative mt-1.5">
                <Mail className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                <input
                  id="admin-email"
                  type="email"
                  required
                  autoComplete="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="admin@studentwowdeals.com"
                  className="h-11 w-full rounded-[10px] border border-[#A2A2A2]/35 bg-[#FAFAFA] pl-10 pr-4 text-sm text-[#181818] focus:border-[#741FA2] focus:bg-white focus:outline-none dark:border-purple-900/60 dark:bg-[#120B1A] dark:text-white"
                />
              </div>
            </div>

            <div>
              <label
                htmlFor="admin-password"
                className="block text-xs font-bold uppercase tracking-wider text-[#181818] dark:text-slate-300"
              >
                Password
              </label>
              <div className="relative mt-1.5">
                <Lock className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                <input
                  id="admin-password"
                  type="password"
                  required
                  autoComplete={authTab === 'signin' ? 'current-password' : 'new-password'}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••"
                  className="h-11 w-full rounded-[10px] border border-[#A2A2A2]/35 bg-[#FAFAFA] pl-10 pr-4 text-sm text-[#181818] focus:border-[#741FA2] focus:bg-white focus:outline-none dark:border-purple-900/60 dark:bg-[#120B1A] dark:text-white"
                />
              </div>
            </div>

            {error && (
              <div className="flex items-start gap-2 rounded-lg border border-rose-200 bg-rose-50 px-3 py-2.5 text-xs font-medium text-rose-700 dark:border-rose-900/60 dark:bg-rose-950/40 dark:text-rose-300">
                <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0" />
                <span>{error}</span>
              </div>
            )}

            {info && (
              <div className="flex items-start gap-2 rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-2.5 text-xs font-medium text-emerald-700 dark:border-emerald-900/60 dark:bg-emerald-950/40 dark:text-emerald-300">
                <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0" />
                <span>{info}</span>
              </div>
            )}

            <button
              type="submit"
              disabled={loading}
              className="w-full rounded-full bg-[#741FA2] py-3 text-sm font-semibold text-white shadow-sm transition hover:bg-[#54366D] disabled:opacity-60 cursor-pointer"
            >
              {loading
                ? 'Please wait...'
                : authTab === 'signin'
                  ? 'Sign In to Deals Dashboard'
                  : 'Create Admin Account'}
            </button>
          </form>

          {authTab === 'signin' && (
            <>
              <div className="my-5 flex items-center gap-3 text-xs text-slate-400">
                <span className="h-px flex-1 bg-slate-200 dark:bg-purple-900/50" />
                <span>Or</span>
                <span className="h-px flex-1 bg-slate-200 dark:bg-purple-900/50" />
              </div>

              <button
                type="button"
                disabled={loading}
                onClick={() => void handleMagicLink()}
                className="w-full rounded-full border border-[#A2A2A2]/35 bg-white py-2.5 text-sm font-medium text-[#181818] transition hover:border-[#741FA2] hover:text-[#741FA2] cursor-pointer dark:border-purple-900/60 dark:bg-[#231833] dark:text-slate-200"
              >
                Email me a magic login link
              </button>

              <div className="mt-5 text-center">
                <button
                  type="button"
                  onClick={() => void handleReset()}
                  className="text-xs font-medium text-[#741FA2] hover:underline cursor-pointer dark:text-purple-300"
                >
                  Forgot your password?
                </button>
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/*                           Admin Deals Dashboard                            */
/* -------------------------------------------------------------------------- */

function AdminDealsDashboard({
  userId,
  userEmail,
  pushToast,
}: {
  userId: string;
  userEmail: string;
  pushToast: (toast: { title: string; description?: string; variant?: 'success' | 'info' | 'warning' }) => void;
}) {
  const { deals: liveDeals } = useDeals();
  const { pendingBusinessEditsCount } = useApp();

  const [isCloudAdmin, setIsCloudAdmin] = useState<boolean | null>(null);
  const [showPendingEditsModal, setShowPendingEditsModal] = useState(false);
  const [businessAssignments, setBusinessAssignments] = useState<BusinessDealAssignment[]>([]);
  const [assignModalRow, setAssignModalRow] = useState<UnifiedDealRow | null>(null);
  const [search, setSearch] = useState('');
  const [categoryFilter, setCategoryFilter] = useState<string>('all');
  const [scopeFilter, setScopeFilter] = useState<ScopeFilter>('all');
  const [sortMode, setSortMode] = useState<DealSortMode>('default');
  const [page, setPage] = useState(1);
  const [revision, setRevision] = useState(0);

  // Deal Analytics & expandable row state
  const [analyticsMap, setAnalyticsMap] = useState<Record<string, DealAnalyticsStats>>({});
  const [analyticsCloudReady, setAnalyticsCloudReady] = useState(false);
  const [analyticsLoading, setAnalyticsLoading] = useState(false);
  const [expandedDealKey, setExpandedDealKey] = useState<string | null>(null);

  const [editorOpen, setEditorOpen] = useState(false);
  const [isCreatingNew, setIsCreatingNew] = useState(false);
  const [draft, setDraft] = useState<AdminDealRecord>(createEmptyDealRecord);
  const [tagsText, setTagsText] = useState('');
  const [highlightsText, setHighlightsText] = useState('');
  const [termsText, setTermsText] = useState('');
  const [saving, setSaving] = useState(false);

  const [confirmDelete, setConfirmDelete] = useState<UnifiedDealRow | null>(null);
  const [deletingDeal, setDeletingDeal] = useState(false);
  const [restoringDeletedSlug, setRestoringDeletedSlug] = useState<string | null>(null);
  const [lastDeletedRedirect, setLastDeletedRedirect] = useState<{
    brand: string;
    slug: string;
    fromPath: string;
    redirectTo: string;
    categoryLabel: string;
    cloudSynced: boolean;
  } | null>(null);
  const [togglingVerifySlug, setTogglingVerifySlug] = useState<string | null>(null);
  const [showSqlModal, setShowSqlModal] = useState(false);
  const [copiedSql, setCopiedSql] = useState(false);
  const [showReviewsModal, setShowReviewsModal] = useState(false);
  const [pendingReviewsCount, setPendingReviewsCount] = useState(0);
  const [showLinkAlertsModal, setShowLinkAlertsModal] = useState(false);
  const [showDeletedModal, setShowDeletedModal] = useState(false);
  const [linkAlertsBySlug, setLinkAlertsBySlug] = useState<Map<string, DealLinkAlert>>(new Map());
  const [brokenLinksCount, setBrokenLinksCount] = useState(0);
  const [warningLinksCount, setWarningLinksCount] = useState(0);

  const deferredSearch = useDeferredValue(search.trim().toLowerCase());

  const loadAnalytics = async () => {
    setAnalyticsLoading(true);
    const res = await fetchAllDealAnalytics();
    setAnalyticsMap(res.statsByKey);
    setAnalyticsCloudReady(res.cloudReady);
    setAnalyticsLoading(false);
  };

  const loadBusinessAssignments = async () => {
    const res = await fetchBusinessAssignments();
    setBusinessAssignments(res.assignments);
  };

  const loadPendingReviewsCount = async () => {
    const count = await fetchPendingReviewCount();
    setPendingReviewsCount(count);
  };

  const loadLinkAlerts = async () => {
    const res = await fetchAllDealLinkAlertsForAdmin();
    const map = new Map<string, DealLinkAlert>();
    let broken = 0;
    let warning = 0;
    for (const a of res.alerts) {
      map.set(a.dealSlug.toLowerCase(), a);
      if (a.status === 'broken') broken++;
      else if (a.status === 'warning') warning++;
    }
    setLinkAlertsBySlug(map);
    setBrokenLinksCount(broken);
    setWarningLinksCount(warning);
  };

  useEffect(() => {
    let active = true;
    fetchIsCurrentUserAdmin(userId).then((res) => {
      if (active) setIsCloudAdmin(res.isAdmin);
    });
    void loadAnalytics();
    void loadBusinessAssignments();
    void loadPendingReviewsCount();
    void loadLinkAlerts();

    const onWindowFocus = () => {
      void loadAnalytics();
      void loadPendingReviewsCount();
      void loadLinkAlerts();
    };
    const onPortalUpdate = () => {
      void loadBusinessAssignments();
    };
    const onReviewsUpdate = () => {
      void loadPendingReviewsCount();
    };
    const onLinkAlertsUpdate = () => {
      void loadLinkAlerts();
    };
    window.addEventListener('focus', onWindowFocus);
    window.addEventListener(SWD_BUSINESS_PORTAL_EVENT, onPortalUpdate);
    window.addEventListener(SWD_REVIEWS_EVENT, onReviewsUpdate);
    window.addEventListener(SWD_LINK_ALERTS_EVENT, onLinkAlertsUpdate);
    return () => {
      active = false;
      window.removeEventListener('focus', onWindowFocus);
      window.removeEventListener(SWD_BUSINESS_PORTAL_EVENT, onPortalUpdate);
      window.removeEventListener(SWD_REVIEWS_EVENT, onReviewsUpdate);
      window.removeEventListener(SWD_LINK_ALERTS_EVENT, onLinkAlertsUpdate);
    };
  }, [userId]);

  const assignmentsBySlug = useMemo(() => {
    const map = new Map<string, BusinessDealAssignment[]>();
    for (const a of businessAssignments) {
      const k = a.dealSlug.toLowerCase();
      const list = map.get(k) ?? [];
      list.push(a);
      map.set(k, list);
    }
    return map;
  }, [businessAssignments]);

  const deletedDeals = useMemo<DeletedDealEntry[]>(() => {
    void revision;
    void liveDeals;
    return getAllDeletedDeals();
  }, [revision, liveDeals]);

  // Build unified editable list across ALL 958+ sitemap deals + Supabase deals + custom deals
  const allRows = useMemo<UnifiedDealRow[]>(() => {
    void revision; // depend on local override changes
    const store = readDealOverrideStore();
    const deletedSet = new Set([
      ...store.deletedSlugs.map((s) => s.toLowerCase()),
      ...Object.keys(getCloudDeletedRedirects()).map((s) => s.toLowerCase()),
    ]);
    const staticCatalog = getAllCatalogDeals();
    const catalogBySlug = new Map<string, SitemapDealEntry>();
    for (const entry of staticCatalog) {
      catalogBySlug.set(entry.slug.toLowerCase(), entry);
    }

    const staticFeaturedSlugs = new Set(STATIC_FEATURED_DEALS.map((d) => d.slug.toLowerCase()));
    const liveDealBySlug = new Map(liveDeals.map((d) => [d.slug.toLowerCase(), d]));

    const bySlug = new Map<string, UnifiedDealRow>();

    // 1. Add all static catalog deals (online + UK + local)
    for (const entry of staticCatalog) {
      const slug = entry.slug.toLowerCase();
      if (deletedSet.has(slug)) continue;

      const localOverride = store.upserts[slug];
      const liveDeal = liveDealBySlug.get(slug);

      if (localOverride) {
        bySlug.set(slug, {
          record: localOverride,
          isCatalog: true,
          isFeaturedSource:
            localOverride.featuredCode || localOverride.featuredLocal || staticFeaturedSlugs.has(slug),
          isLocallyModified: true,
          isCloudSynced: Boolean(liveDeal),
        });
      } else if (liveDeal) {
        bySlug.set(slug, {
          record: dealToAdminRecord(liveDeal, entry),
          isCatalog: true,
          isFeaturedSource:
            Boolean(liveDeal.featuredCode || liveDeal.featuredLocal) || staticFeaturedSlugs.has(slug),
          isLocallyModified: false,
          isCloudSynced: true,
        });
      } else {
        bySlug.set(slug, {
          record: catalogEntryToAdminRecord(entry),
          isCatalog: true,
          isFeaturedSource: false,
          isLocallyModified: false,
          isCloudSynced: false,
        });
      }
    }

    // 2. Add any Supabase / featured deals not in static catalog
    for (const deal of liveDeals) {
      const slug = deal.slug.toLowerCase();
      if (deletedSet.has(slug) || bySlug.has(slug)) continue;
      const localOverride = store.upserts[slug];
      bySlug.set(slug, {
        record: localOverride ?? dealToAdminRecord(deal),
        isCatalog: false,
        isFeaturedSource: Boolean(deal.featuredCode || deal.featuredLocal),
        isLocallyModified: Boolean(localOverride),
        isCloudSynced: true,
      });
    }

    // 3. Add any newly created local deals not yet in catalog or Supabase
    for (const [slugKey, record] of Object.entries(store.upserts)) {
      const slug = slugKey.toLowerCase();
      if (deletedSet.has(slug) || bySlug.has(slug)) continue;
      bySlug.set(slug, {
        record,
        isCatalog: catalogBySlug.has(slug),
        isFeaturedSource: record.featuredCode || record.featuredLocal,
        isLocallyModified: true,
        isCloudSynced: false,
      });
    }

    // Sort: Edited / Featured first, then alphabetical by brand
    return Array.from(bySlug.values()).sort((a, b) => {
      if (a.isLocallyModified !== b.isLocallyModified) return a.isLocallyModified ? -1 : 1;
      if (a.isFeaturedSource !== b.isFeaturedSource) return a.isFeaturedSource ? -1 : 1;
      return a.record.brand.localeCompare(b.record.brand);
    });
  }, [liveDeals, revision]);

  const stats = useMemo(() => {
    let featured = 0;
    let online = 0;
    let local = 0;
    let uk = 0;
    let edited = 0;
    let verifiedOnly = 0;
    let totalImpressions = 0;
    let totalClicks = 0;
    for (const row of allRows) {
      if (row.isFeaturedSource || row.record.featuredCode || row.record.featuredLocal) featured++;
      if (row.record.kind === 'local') local++;
      else if (row.record.kind === 'uk') uk++;
      else online++;
      if (row.isLocallyModified) edited++;
      if (row.record.requiresVerification) verifiedOnly++;
      const a = getAnalyticsForDeal(analyticsMap, row.record.kind, row.record.slug);
      totalImpressions += a.impressions;
      totalClicks += a.clicks;
    }
    return {
      total: allRows.length,
      featured,
      online,
      local,
      uk,
      edited,
      verifiedOnly,
      publicOpen: allRows.length - verifiedOnly,
      totalImpressions,
      totalClicks,
    };
  }, [allRows, analyticsMap]);

  const overrideCounts = useMemo(() => {
    void revision;
    return getLocalOverrideCounts();
  }, [revision]);

  const filteredDeletedDeals = useMemo(() => {
    return deletedDeals.filter((entry) => {
      if (categoryFilter !== 'all' && entry.category !== categoryFilter) return false;
      if (!deferredSearch) return true;
      return (
        entry.brand.toLowerCase().includes(deferredSearch) ||
        entry.title.toLowerCase().includes(deferredSearch) ||
        entry.slug.toLowerCase().includes(deferredSearch) ||
        entry.redirectTo.toLowerCase().includes(deferredSearch) ||
        getCategoryDisplayName(entry.category).toLowerCase().includes(deferredSearch)
      );
    });
  }, [deletedDeals, categoryFilter, deferredSearch]);

  const filteredRows = useMemo(() => {
    if (scopeFilter === 'deleted') return [];
    const filtered = allRows.filter((row) => {
      const r = row.record;
      if (categoryFilter !== 'all' && r.category !== categoryFilter) return false;
      if (scopeFilter === 'featured' && !row.isFeaturedSource && !r.featuredCode && !r.featuredLocal) {
        return false;
      }
      if (scopeFilter === 'verified_login' && !r.requiresVerification) return false;
      if (scopeFilter === 'public_open' && r.requiresVerification) return false;
      if (scopeFilter === 'online' && r.kind !== 'online') return false;
      if (scopeFilter === 'local' && r.kind !== 'local') return false;
      if (scopeFilter === 'uk' && r.kind !== 'uk') return false;
      if (scopeFilter === 'edited' && !row.isLocallyModified) return false;

      if (!deferredSearch) return true;
      return (
        r.brand.toLowerCase().includes(deferredSearch) ||
        r.title.toLowerCase().includes(deferredSearch) ||
        r.slug.toLowerCase().includes(deferredSearch) ||
        (r.code?.toLowerCase().includes(deferredSearch) ?? false) ||
        (r.location?.toLowerCase().includes(deferredSearch) ?? false) ||
        r.tags.some((t) => t.toLowerCase().includes(deferredSearch))
      );
    });

    if (sortMode === 'default') return filtered;

    return [...filtered].sort((a, b) => {
      const statsA = getAnalyticsForDeal(analyticsMap, a.record.kind, a.record.slug);
      const statsB = getAnalyticsForDeal(analyticsMap, b.record.kind, b.record.slug);
      if (sortMode === 'impressions') {
        return statsB.impressions - statsA.impressions || statsB.clicks - statsA.clicks;
      }
      if (sortMode === 'clicks') {
        return statsB.clicks - statsA.clicks || statsB.impressions - statsA.impressions;
      }
      const ctrA = statsA.impressions > 0 ? statsA.clicks / statsA.impressions : 0;
      const ctrB = statsB.impressions > 0 ? statsB.clicks / statsB.impressions : 0;
      return ctrB - ctrA || statsB.clicks - statsA.clicks;
    });
  }, [allRows, analyticsMap, categoryFilter, scopeFilter, deferredSearch, sortMode]);

  useEffect(() => {
    setPage(1);
  }, [categoryFilter, scopeFilter, deferredSearch, sortMode]);

  const totalPages = Math.max(1, Math.ceil(filteredRows.length / PAGE_SIZE));
  const safePage = Math.min(page, totalPages);
  const pageRows = useMemo(() => {
    const start = (safePage - 1) * PAGE_SIZE;
    return filteredRows.slice(start, start + PAGE_SIZE);
  }, [filteredRows, safePage]);

  const openCreateModal = () => {
    const blank = createEmptyDealRecord();
    setDraft(blank);
    setTagsText(blank.tags.join(', '));
    setHighlightsText(blank.highlights.join('\n'));
    setTermsText(blank.terms.join('\n'));
    setIsCreatingNew(true);
    setEditorOpen(true);
  };

  const openEditModal = (row: UnifiedDealRow) => {
    setDraft({ ...row.record });
    setTagsText(row.record.tags.join(', '));
    setHighlightsText(row.record.highlights.join('\n'));
    setTermsText(row.record.terms.join('\n'));
    setIsCreatingNew(false);
    setEditorOpen(true);
  };

  const handleSaveDeal = async (e: React.FormEvent) => {
    e.preventDefault();
    const brand = draft.brand.trim();
    const title = draft.title.trim();
    const cleanSlug = slugify(draft.slug || `${brand}-student-discount`);

    if (!brand || !title || !cleanSlug) {
      pushToast({
        title: 'Missing required fields',
        description: 'Brand name, deal title, and URL slug are required.',
        variant: 'warning',
      });
      return;
    }

    const parsedTags = tagsText
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean);
    const parsedHighlights = highlightsText
      .split('\n')
      .map((s) => s.trim())
      .filter(Boolean);
    const parsedTerms = termsText
      .split('\n')
      .map((s) => s.trim())
      .filter(Boolean);

    const record: AdminDealRecord = {
      ...draft,
      id: draft.id || `deal-${cleanSlug}`,
      slug: cleanSlug,
      brand,
      title,
      subtitle:
        draft.subtitle.trim() ||
        (draft.kind === 'local'
          ? `Exclusive in-store student deal at ${brand}${draft.location ? ` (${draft.location})` : ''}.`
          : `Verified ${brand} student discount code and offers on Student Wow Deals.`),
      discountBadge: draft.discountBadge.trim() || 'Student Deal',
      discountValue: Number.isFinite(Number(draft.discountValue))
        ? Number(draft.discountValue)
        : 15,
      code: draft.code?.trim() || undefined,
      url: draft.url.trim() || getDealPathForKind(draft.kind, cleanSlug),
      location: draft.location?.trim() || undefined,
      logoUrl: draft.logoUrl?.trim() || undefined,
      coverUrl: draft.coverUrl?.trim() || undefined,
      cashbackBonus: draft.cashbackBonus?.trim() || undefined,
      tags:
        parsedTags.length > 0
          ? parsedTags
          : draft.kind === 'local'
            ? ['In-Store']
            : draft.kind === 'uk'
              ? ['UK Exclusive']
              : ['Online Code'],
      highlights: parsedHighlights,
      terms: parsedTerms,
    };

    setSaving(true);
    const dealPayload = adminRecordToDeal(record);
    const cloudResult = await upsertDealInCloud(dealPayload);
    saveLocalDealOverride(record);
    invalidateDealsCache();
    notifyDealsUpdated();
    setRevision((r) => r + 1);
    setSaving(false);
    setEditorOpen(false);

    if (cloudResult.ok) {
      setIsCloudAdmin(true);
      pushToast({
        title: `Saved "${brand}" to Supabase Cloud`,
        description: 'Changes are live across the site immediately.',
        variant: 'success',
      });
    } else {
      pushToast({
        title: `Saved "${brand}" locally`,
        description: 'Changes are live in this browser. Click "Enable Cloud Sync" to persist to Supabase Cloud.',
        variant: 'info',
      });
    }
  };

  const handleDeleteRow = async (row: UnifiedDealRow) => {
    const { id, slug, brand, title, category, kind } = row.record;
    const fromPath = getDealPathForKind(kind, slug);
    const redirectTo = getCategoryPagePath(category);
    const categoryLabel = getCategoryDisplayName(category);
    const wasCustomOrEdited = !row.isCatalog || row.isLocallyModified || row.isCloudSynced;

    setDeletingDeal(true);
    try {
      const cloudRes = await deleteDealInCloud(id, slug, {
        category,
        brand,
        title,
        record: row.record,
        wasCustomOrEdited,
      });
      const finalTarget = cloudRes.redirectTo || redirectTo;
      deleteLocalDealOverride(slug, finalTarget, {
        slug: slug.toLowerCase(),
        brand,
        title,
        category,
        kind,
        fromPath,
        redirectTo: finalTarget,
        logoUrl: row.record.logoUrl,
        deletedAt: new Date().toISOString(),
        snapshot: row.record,
      });
      invalidateDealsCache();
      notifyDealsUpdated();
      setRevision((r) => r + 1);
      setConfirmDelete(null);

      setLastDeletedRedirect({
        brand,
        slug,
        fromPath,
        redirectTo: finalTarget,
        categoryLabel,
        cloudSynced: cloudRes.ok,
      });

      pushToast({
        title: cloudRes.ok
          ? `Deleted "${brand}" — 301 Redirect Active`
          : `Deleted "${brand}" locally — Redirect Active`,
        description: cloudRes.ok
          ? `Confirmed: ${fromPath} now permanently 301 redirects to ${finalTarget} (${categoryLabel}). You can undo anytime in Deleted / 301s.`
          : `${fromPath} redirects to ${finalTarget} in this browser. You can undo anytime in Deleted / 301s.`,
        variant: cloudRes.ok ? 'success' : 'info',
      });
    } finally {
      setDeletingDeal(false);
    }
  };

  const handleRestoreDeletedDeal = async (entry: Pick<DeletedDealEntry, 'slug' | 'brand' | 'snapshot'>) => {
    const res = await restoreDeletedDealInCloud(entry.slug, entry.snapshot);
    revertLocalDealOverride(entry.slug, res.restoredSnapshot);
    invalidateDealsCache();
    notifyDealsUpdated();
    setRevision((r) => r + 1);
    if (lastDeletedRedirect?.slug.toLowerCase() === entry.slug.toLowerCase()) {
      setLastDeletedRedirect(null);
    }
    pushToast({
      title: `Restored "${entry.brand}"`,
      description: 'Deal is live again and its 301 redirect has been removed.',
      variant: 'success',
    });
  };

  const handleUndoDeletedRedirect = async () => {
    if (!lastDeletedRedirect) return;
    const match = deletedDeals.find(
      (d) => d.slug.toLowerCase() === lastDeletedRedirect.slug.toLowerCase(),
    );
    await handleRestoreDeletedDeal(
      match ?? { slug: lastDeletedRedirect.slug, brand: lastDeletedRedirect.brand },
    );
  };

  const handleRevertRow = (row: UnifiedDealRow) => {
    revertLocalDealOverride(row.record.slug);
    setRevision((r) => r + 1);
    pushToast({
      title: `Restored "${row.record.brand}"`,
      description: 'Reverted local draft back to catalog default.',
      variant: 'info',
    });
  };

  const handleToggleRequiresVerification = async (row: UnifiedDealRow) => {
    const nextRequired = !row.record.requiresVerification;
    const updated: AdminDealRecord = {
      ...row.record,
      requiresVerification: nextRequired,
      updatedAt: new Date().toISOString(),
    };
    setTogglingVerifySlug(row.record.slug);
    saveLocalDealOverride(updated);
    invalidateDealsCache();
    setRevision((prev) => prev + 1);

    const cloudRes = await upsertDealInCloud(adminRecordToDeal(updated));
    notifyDealsUpdated();
    setTogglingVerifySlug(null);

    pushToast({
      title: nextRequired
        ? `Student login required for ${updated.brand}`
        : `${updated.brand} is now open to public`,
      description: cloudRes.ok
        ? 'Synced live to Supabase Cloud.'
        : 'Saved locally — run Cloud SQL to sync across devices.',
      variant: 'success',
    });
  };

  const handleClearAllOverrides = () => {
    clearAllLocalDealOverrides();
    setRevision((r) => r + 1);
    pushToast({
      title: 'Reset local browser drafts',
      description: 'Showing default catalog and Supabase Cloud deals.',
      variant: 'info',
    });
  };

  const sqlSnippet = useMemo(() => buildAdminSqlSnippet(userEmail), [userEmail]);

  const handleCopySql = async () => {
    try {
      await navigator.clipboard.writeText(sqlSnippet);
      setCopiedSql(true);
      setTimeout(() => setCopiedSql(false), 2500);
      pushToast({ title: 'Copied Supabase Admin SQL!', variant: 'success' });
    } catch {
      pushToast({ title: 'Select and copy the SQL snippet manually.', variant: 'info' });
    }
  };

  const previewCover = useMemo(() => {
    if (!editorOpen) return '';
    return resolveDealCover({
      slug: draft.slug || 'preview',
      brand: draft.brand || 'Brand',
      category: draft.category,
      coverUrl: draft.coverUrl?.trim() || undefined,
      tags: tagsText.split(',').map((t) => t.trim()).filter(Boolean),
    });
  }, [editorOpen, draft.slug, draft.brand, draft.category, draft.coverUrl, tagsText]);

  return (
    <div className="min-h-screen bg-[#F8F6FB] pb-16 dark:bg-[#120B1A]">
      {/* Top Admin Header */}
      <div className="border-b border-slate-200/80 bg-white dark:border-purple-900/50 dark:bg-[#1B1226]">
        <div className="mx-auto flex max-w-7xl flex-col gap-4 px-4 py-5 sm:flex-row sm:items-center sm:justify-between sm:px-6 lg:px-8">
          <div>
            <div className="flex flex-wrap items-center gap-2.5">
              <span className="inline-flex h-8 w-8 items-center justify-center rounded-lg bg-[#741FA2] text-white">
                <Shield className="h-4 w-4" />
              </span>
              <h1 className="text-xl font-bold text-[#020202] dark:text-white sm:text-2xl">
                Deals Admin Dashboard
              </h1>
              {isCloudAdmin === true ? (
                <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2.5 py-1 text-xs font-semibold text-emerald-700 ring-1 ring-emerald-200 dark:bg-emerald-950/50 dark:text-emerald-300 dark:ring-emerald-900">
                  <Cloud className="h-3.5 w-3.5" />
                  Supabase Cloud Admin
                </span>
              ) : isCloudAdmin === false ? (
                <button
                  type="button"
                  onClick={() => setShowSqlModal(true)}
                  className="inline-flex items-center gap-1 rounded-full bg-amber-50 px-2.5 py-1 text-xs font-semibold text-amber-800 ring-1 ring-amber-200 transition hover:bg-amber-100 cursor-pointer dark:bg-amber-950/50 dark:text-amber-300 dark:ring-amber-900"
                >
                  <Database className="h-3.5 w-3.5" />
                  Local Draft Mode · Enable Cloud Sync
                </button>
              ) : null}
            </div>
            <p className="mt-1 text-xs text-[#3F3F3F] dark:text-slate-400">
              Signed in as <span className="font-semibold text-[#181818] dark:text-slate-200">{userEmail}</span>
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <button
              type="button"
              onClick={openCreateModal}
              className="inline-flex items-center gap-1.5 rounded-full bg-[#741FA2] px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-[#54366D] cursor-pointer"
            >
              <Plus className="h-4 w-4" />
              New Deal
            </button>
            <button
              type="button"
              onClick={() => setShowPendingEditsModal(true)}
              className={`inline-flex items-center gap-1.5 rounded-full px-3.5 py-2.5 text-xs font-bold transition cursor-pointer ${
                pendingBusinessEditsCount > 0
                  ? 'bg-amber-400 text-amber-950 shadow-sm hover:bg-amber-300'
                  : 'border border-[#741FA2]/25 bg-[#741FA2]/8 text-[#741FA2] hover:bg-[#741FA2] hover:text-white dark:border-purple-500/30 dark:bg-purple-500/15 dark:text-purple-200'
              }`}
            >
              <BellRing className={`h-3.5 w-3.5 ${pendingBusinessEditsCount > 0 ? 'animate-bounce' : ''}`} />
              Business Edits
              {pendingBusinessEditsCount > 0 && (
                <span className="rounded-full bg-amber-950 px-1.5 py-0.5 text-[10px] font-extrabold text-white">
                  {pendingBusinessEditsCount}
                </span>
              )}
            </button>
            <button
              type="button"
              onClick={() => setShowLinkAlertsModal(true)}
              className={`inline-flex items-center gap-1.5 rounded-full px-3.5 py-2.5 text-xs font-bold transition cursor-pointer ${
                brokenLinksCount > 0
                  ? 'bg-rose-600 text-white shadow-sm hover:bg-rose-700'
                  : warningLinksCount > 0
                    ? 'bg-amber-400 text-amber-950 shadow-sm hover:bg-amber-300'
                    : 'border border-[#741FA2]/25 bg-[#741FA2]/8 text-[#741FA2] hover:bg-[#741FA2] hover:text-white dark:border-purple-500/30 dark:bg-purple-500/15 dark:text-purple-200'
              }`}
            >
              <Link2Off className="h-3.5 w-3.5" />
              Link Health
              {brokenLinksCount + warningLinksCount > 0 && (
                <span className="rounded-full bg-black/25 px-1.5 py-0.5 text-[10px] font-extrabold text-white">
                  {brokenLinksCount + warningLinksCount}
                </span>
              )}
            </button>
            <button
              type="button"
              onClick={() => setShowDeletedModal(true)}
              className={`inline-flex items-center gap-1.5 rounded-full px-3.5 py-2.5 text-xs font-bold transition cursor-pointer ${
                deletedDeals.length > 0
                  ? 'border border-rose-300 bg-rose-50 text-rose-700 hover:bg-rose-600 hover:text-white dark:border-rose-800/70 dark:bg-rose-950/40 dark:text-rose-300'
                  : 'border border-[#741FA2]/25 bg-[#741FA2]/8 text-[#741FA2] hover:bg-[#741FA2] hover:text-white dark:border-purple-500/30 dark:bg-purple-500/15 dark:text-purple-200'
              }`}
            >
              <Trash2 className="h-3.5 w-3.5" />
              Deleted / 301s
              {deletedDeals.length > 0 && (
                <span className="rounded-full bg-rose-600 px-1.5 py-0.5 text-[10px] font-extrabold text-white">
                  {deletedDeals.length}
                </span>
              )}
            </button>
            <button
              type="button"
              onClick={() => setShowReviewsModal(true)}
              className={`inline-flex items-center gap-1.5 rounded-full px-3.5 py-2.5 text-xs font-bold transition cursor-pointer ${
                pendingReviewsCount > 0
                  ? 'bg-amber-400 text-amber-950 shadow-sm hover:bg-amber-300'
                  : 'border border-[#741FA2]/25 bg-[#741FA2]/8 text-[#741FA2] hover:bg-[#741FA2] hover:text-white dark:border-purple-500/30 dark:bg-purple-500/15 dark:text-purple-200'
              }`}
            >
              <MessageSquareText className={`h-3.5 w-3.5 ${pendingReviewsCount > 0 ? 'animate-bounce' : ''}`} />
              Reviews
              {pendingReviewsCount > 0 && (
                <span className="rounded-full bg-amber-950 px-1.5 py-0.5 text-[10px] font-extrabold text-white">
                  {pendingReviewsCount}
                </span>
              )}
            </button>
            <Link
              to="/business"
              className="inline-flex items-center gap-1.5 rounded-full border border-sky-300/70 bg-sky-50 px-3.5 py-2.5 text-xs font-semibold text-sky-800 transition hover:bg-sky-600 hover:text-white dark:border-sky-800/60 dark:bg-sky-950/40 dark:text-sky-300"
            >
              <Store className="h-3.5 w-3.5" />
              Business Portal
            </Link>
            <Link
              to="/admin/leads"
              className="inline-flex items-center gap-1.5 rounded-full border border-[#741FA2]/25 bg-[#741FA2]/8 px-3.5 py-2.5 text-xs font-semibold text-[#741FA2] transition hover:bg-[#741FA2] hover:text-white dark:border-purple-500/30 dark:bg-purple-500/15 dark:text-purple-200"
            >
              <Kanban className="h-3.5 w-3.5" />
              Lead Dashboard
            </Link>
            <Link
              to="/admin/users"
              className="inline-flex items-center gap-1.5 rounded-full border border-[#741FA2]/25 bg-[#741FA2]/8 px-3.5 py-2.5 text-xs font-semibold text-[#741FA2] transition hover:bg-[#741FA2] hover:text-white dark:border-purple-500/30 dark:bg-purple-500/15 dark:text-purple-200"
            >
              <Users className="h-3.5 w-3.5" />
              Users &amp; Roles
            </Link>
            <button
              type="button"
              onClick={() => setShowSqlModal(true)}
              className="inline-flex items-center gap-1.5 rounded-full border border-slate-200 bg-white px-3.5 py-2.5 text-xs font-semibold text-[#181818] transition hover:border-[#741FA2] hover:text-[#741FA2] cursor-pointer dark:border-purple-900/60 dark:bg-[#231833] dark:text-slate-200"
            >
              <Database className="h-3.5 w-3.5" />
              Cloud SQL
            </button>
          </div>
        </div>
      </div>

      <div className="mx-auto max-w-7xl px-4 pt-6 sm:px-6 lg:px-8">
        {/* Deleted Deal + 301 Redirect Confirmation Banner */}
        {lastDeletedRedirect && (
          <div className="mb-5 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-emerald-300 bg-emerald-50 px-4 py-3.5 shadow-2xs dark:border-emerald-700/70 dark:bg-emerald-950/40">
            <div className="flex items-start gap-3">
              <span className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-emerald-500 text-white">
                <CheckCircle2 className="h-5 w-5" />
              </span>
              <div>
                <p className="text-sm font-extrabold text-emerald-950 dark:text-emerald-100">
                  &ldquo;{lastDeletedRedirect.brand}&rdquo; deleted &amp; 301 redirect confirmed
                </p>
                <p className="mt-0.5 text-xs text-emerald-800 dark:text-emerald-200/90">
                  <code className="rounded bg-emerald-100 px-1.5 py-0.5 font-mono text-[11px] font-semibold text-emerald-950 dark:bg-emerald-900/60 dark:text-emerald-100">
                    {lastDeletedRedirect.fromPath}
                  </code>{' '}
                  now automatically returns an{' '}
                  <strong>HTTP 301 permanent redirect</strong> to{' '}
                  <code className="rounded bg-emerald-100 px-1.5 py-0.5 font-mono text-[11px] font-semibold text-emerald-950 dark:bg-emerald-900/60 dark:text-emerald-100">
                    {lastDeletedRedirect.redirectTo}
                  </code>{' '}
                  ({lastDeletedRedirect.categoryLabel}).
                </p>
              </div>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <a
                href={`${lastDeletedRedirect.fromPath}?verify_redirect=1`}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 rounded-full bg-emerald-600 px-3.5 py-1.5 text-xs font-bold text-white shadow-xs transition hover:bg-emerald-700"
              >
                <ExternalLink className="h-3.5 w-3.5" />
                Test 301 Redirect
              </a>
              <button
                type="button"
                onClick={() => void handleUndoDeletedRedirect()}
                className="inline-flex items-center gap-1 rounded-full border border-emerald-400/70 bg-white px-3 py-1.5 text-xs font-semibold text-emerald-900 transition hover:bg-emerald-100 cursor-pointer dark:border-emerald-700 dark:bg-emerald-950 dark:text-emerald-200"
              >
                <RotateCcw className="h-3.5 w-3.5" />
                Undo
              </button>
              <button
                type="button"
                onClick={() => setShowDeletedModal(true)}
                className="inline-flex items-center gap-1 rounded-full border border-emerald-400/70 bg-white px-3 py-1.5 text-xs font-semibold text-emerald-900 transition hover:bg-emerald-100 cursor-pointer dark:border-emerald-700 dark:bg-emerald-950 dark:text-emerald-200"
              >
                All Deleted ({deletedDeals.length})
              </button>
              <button
                type="button"
                onClick={() => setLastDeletedRedirect(null)}
                aria-label="Dismiss confirmation"
                className="flex h-7 w-7 items-center justify-center rounded-full text-emerald-700 transition hover:bg-emerald-200/70 cursor-pointer dark:text-emerald-300"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
          </div>
        )}

        {/* Pending Business Deal Edit Alert Banner */}
        {pendingBusinessEditsCount > 0 && (
          <div className="mb-5 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-amber-300 bg-amber-50 px-4 py-3.5 shadow-2xs dark:border-amber-700/70 dark:bg-amber-950/40">
            <div className="flex items-center gap-3">
              <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-amber-400 text-amber-950">
                <BellRing className="h-4.5 w-4.5" />
              </span>
              <div>
                <p className="text-sm font-extrabold text-amber-950 dark:text-amber-100">
                  {pendingBusinessEditsCount} Pending Business Deal{' '}
                  {pendingBusinessEditsCount === 1 ? 'Edit Request' : 'Edit Requests'} Waiting for
                  Approval
                </p>
                <p className="text-xs text-amber-800 dark:text-amber-200/85">
                  A partner business has submitted deal updates that require your review before
                  going live.
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => setShowPendingEditsModal(true)}
              className="inline-flex items-center gap-1.5 rounded-full bg-[#741FA2] px-4 py-2 text-xs font-bold text-white shadow-xs transition hover:bg-[#54366D] cursor-pointer"
            >
              Review &amp; Approve Now
            </button>
          </div>
        )}

        {/* Broken Affiliate Links Alert Banner */}
        {(brokenLinksCount > 0 || warningLinksCount > 0) && (
          <div className="mb-5 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-rose-300 bg-rose-50 px-4 py-3.5 shadow-2xs dark:border-rose-800/70 dark:bg-rose-950/40">
            <div className="flex items-center gap-3">
              <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-rose-600 text-white">
                <Link2Off className="h-4.5 w-4.5" />
              </span>
              <div>
                <p className="text-sm font-extrabold text-rose-950 dark:text-rose-100">
                  {brokenLinksCount > 0
                    ? `${brokenLinksCount} Broken Affiliate ${brokenLinksCount === 1 ? 'Link' : 'Links'} (404 / Dead)`
                    : `${warningLinksCount} Affiliate Link ${warningLinksCount === 1 ? 'Warning' : 'Warnings'} Need Review`}
                  {brokenLinksCount > 0 && warningLinksCount > 0
                    ? ` · ${warningLinksCount} Warning${warningLinksCount === 1 ? '' : 's'}`
                    : ''}
                </p>
                <p className="text-xs text-rose-800 dark:text-rose-200/85">
                  Affected deal pages show a broken-link warning until you update or resolve their outbound affiliate URL.
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => setShowLinkAlertsModal(true)}
              className="inline-flex items-center gap-1.5 rounded-full bg-rose-600 px-4 py-2 text-xs font-bold text-white shadow-xs transition hover:bg-rose-700 cursor-pointer"
            >
              Inspect &amp; Fix Links
            </button>
          </div>
        )}

        {/* Pending Student Reviews Alert Banner */}
        {pendingReviewsCount > 0 && (
          <div className="mb-5 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-purple-300 bg-purple-50 px-4 py-3.5 shadow-2xs dark:border-purple-700/70 dark:bg-purple-950/40">
            <div className="flex items-center gap-3">
              <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[#741FA2] text-white">
                <MessageSquareText className="h-4.5 w-4.5" />
              </span>
              <div>
                <p className="text-sm font-extrabold text-[#1E0E2F] dark:text-purple-100">
                  {pendingReviewsCount} Pending Student{' '}
                  {pendingReviewsCount === 1 ? 'Review' : 'Reviews'} Awaiting Moderation
                </p>
                <p className="text-xs text-[#54366D] dark:text-purple-200/85">
                  New student reviews stay hidden from public deal pages until you approve them.
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => setShowReviewsModal(true)}
              className="inline-flex items-center gap-1.5 rounded-full bg-[#741FA2] px-4 py-2 text-xs font-bold text-white shadow-xs transition hover:bg-[#54366D] cursor-pointer"
            >
              Moderate Reviews Now
            </button>
          </div>
        )}

        {/* Compact KPI Summary */}
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
          <div className="rounded-xl border border-slate-200/80 bg-white p-4 shadow-2xs dark:border-purple-900/50 dark:bg-[#1B1226]">
            <p className="text-xs font-medium text-slate-500 dark:text-slate-400">Total Deals</p>
            <p className="mt-1 text-2xl font-bold text-[#020202] dark:text-white">{stats.total}</p>
          </div>
          <div className="rounded-xl border border-slate-200/80 bg-white p-4 shadow-2xs dark:border-purple-900/50 dark:bg-[#1B1226]">
            <p className="text-xs font-medium text-slate-500 dark:text-slate-400">Featured Deals</p>
            <p className="mt-1 text-2xl font-bold text-[#741FA2] dark:text-purple-300">
              {stats.featured}
            </p>
          </div>
          <div className="rounded-xl border border-slate-200/80 bg-white p-4 shadow-2xs dark:border-purple-900/50 dark:bg-[#1B1226]">
            <p className="text-xs font-medium text-slate-500 dark:text-slate-400">Online</p>
            <p className="mt-1 text-2xl font-bold text-[#020202] dark:text-white">
              {stats.online + stats.uk}
            </p>
          </div>
          <div className="rounded-xl border border-slate-200/80 bg-white p-4 shadow-2xs dark:border-purple-900/50 dark:bg-[#1B1226]">
            <p className="text-xs font-medium text-slate-500 dark:text-slate-400">Local In-Store</p>
            <p className="mt-1 text-2xl font-bold text-[#020202] dark:text-white">{stats.local}</p>
          </div>
          <div className="rounded-xl border border-[#741FA2]/20 bg-[#FAF7FC] p-4 shadow-2xs dark:border-purple-800/60 dark:bg-[#1B1226]">
            <p className="inline-flex items-center gap-1 text-xs font-medium text-[#741FA2] dark:text-purple-300">
              <Eye className="h-3.5 w-3.5" />
              Impressions
            </p>
            <p className="mt-1 text-2xl font-bold text-[#020202] dark:text-white">
              {stats.totalImpressions.toLocaleString()}
            </p>
          </div>
          <div className="rounded-xl border border-emerald-200/80 bg-emerald-50/40 p-4 shadow-2xs dark:border-emerald-900/50 dark:bg-[#1B1226]">
            <p className="inline-flex items-center gap-1 text-xs font-medium text-emerald-700 dark:text-emerald-300">
              <MousePointerClick className="h-3.5 w-3.5" />
              Clicks ({computeCtr(stats.totalImpressions, stats.totalClicks)})
            </p>
            <p className="mt-1 text-2xl font-bold text-emerald-700 dark:text-emerald-300">
              {stats.totalClicks.toLocaleString()}
            </p>
          </div>
        </div>

        {/* Search & Filter Toolbar */}
        <div className="mt-5 flex flex-col gap-3 rounded-xl border border-slate-200/80 bg-white p-4 shadow-2xs dark:border-purple-900/50 dark:bg-[#1B1226] lg:flex-row lg:items-center">
          <div className="relative flex-1">
            <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search any of the 958+ deals by brand, title, slug, code, or suburb..."
              className="h-10 w-full rounded-[10px] border border-slate-200 bg-[#FAFAFA] pl-10 pr-9 text-sm text-[#181818] focus:border-[#741FA2] focus:bg-white focus:outline-none dark:border-purple-900/60 dark:bg-[#120B1A] dark:text-white"
            />
            {search && (
              <button
                type="button"
                onClick={() => setSearch('')}
                aria-label="Clear search"
                className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded-full p-1 text-slate-400 hover:text-slate-700 cursor-pointer"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <ThemedSelect
              ariaLabel="Filter by category"
              value={categoryFilter}
              onChange={setCategoryFilter}
              variant="field"
              size="sm"
              leftIcon={<Tag className="h-3.5 w-3.5" />}
              className="min-w-[185px]"
              options={[
                { value: 'all', label: 'All Categories' },
                ...PRIMARY_CATEGORIES.map((c) => ({ value: c.id, label: c.name })),
              ]}
            />

            <ThemedSelect
              ariaLabel="Filter by deal scope"
              value={scopeFilter}
              onChange={(val) => setScopeFilter(val as ScopeFilter)}
              variant="field"
              size="sm"
              menuAlign="right"
              className="min-w-[220px]"
              options={[
                { value: 'all', label: 'All Deal Types', badge: stats.total },
                {
                  value: 'verified_login',
                  label: 'Verified Login Only',
                  badge: stats.verifiedOnly,
                  icon: <Lock className="h-3.5 w-3.5 text-[#741FA2]" />,
                },
                { value: 'public_open', label: 'Public / Open', badge: stats.publicOpen },
                { value: 'featured', label: 'Featured', badge: stats.featured },
                { value: 'online', label: 'Online Codes', badge: stats.online },
                { value: 'local', label: 'Local In-Store', badge: stats.local },
                { value: 'uk', label: 'UK Exclusive', badge: stats.uk },
                { value: 'edited', label: 'Edited / Custom', badge: stats.edited },
                {
                  value: 'deleted',
                  label: 'Deleted (301 Redirect)',
                  badge: deletedDeals.length,
                  icon: <Trash2 className="h-3.5 w-3.5 text-rose-600" />,
                },
              ]}
            />

            <ThemedSelect
              ariaLabel="Sort deals"
              value={sortMode}
              onChange={(val) => setSortMode(val as DealSortMode)}
              variant="field"
              size="sm"
              menuAlign="right"
              leftIcon={<BarChart3 className="h-3.5 w-3.5" />}
              className="min-w-[175px]"
              options={[
                { value: 'default', label: 'Default Order' },
                { value: 'impressions', label: 'Most Viewed' },
                { value: 'clicks', label: 'Most Clicked' },
                { value: 'ctr', label: 'Highest CTR' },
              ]}
            />

            <button
              type="button"
              onClick={() => void loadAnalytics()}
              disabled={analyticsLoading}
              title="Refresh impressions & click stats"
              className="inline-flex h-10 items-center gap-1.5 rounded-[10px] border border-slate-200 bg-white px-3 text-xs font-semibold text-[#181818] transition hover:border-[#741FA2] hover:text-[#741FA2] cursor-pointer dark:border-purple-900/60 dark:bg-[#231833] dark:text-slate-200"
            >
              <RefreshCw className={`h-3.5 w-3.5 ${analyticsLoading ? 'animate-spin' : ''}`} />
              Stats
            </button>

            {(overrideCounts.edited > 0 || overrideCounts.deleted > 0) && (
              <button
                type="button"
                onClick={handleClearAllOverrides}
                className="inline-flex h-10 items-center gap-1.5 rounded-[10px] border border-slate-200 px-3 text-xs font-semibold text-slate-600 transition hover:border-rose-300 hover:text-rose-600 cursor-pointer dark:border-purple-900/60 dark:text-slate-300"
              >
                <RotateCcw className="h-3.5 w-3.5" />
                Reset Drafts ({overrideCounts.edited + overrideCounts.deleted})
              </button>
            )}
          </div>
        </div>

        {/* Deals Table */}
        <div className="mt-5 overflow-hidden rounded-xl border border-slate-200/80 bg-white shadow-2xs dark:border-purple-900/50 dark:bg-[#1B1226]">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 px-4 py-3 text-xs text-slate-500 dark:border-purple-900/40 dark:text-slate-400">
            {scopeFilter === 'deleted' ? (
              <>
                <span>
                  Showing{' '}
                  <strong className="text-[#181818] dark:text-white">
                    {filteredDeletedDeals.length}
                  </strong>{' '}
                  deleted {filteredDeletedDeals.length === 1 ? 'deal' : 'deals'} (301 redirects active)
                </span>
                <span>Click Restore Deal on any row to undo deletion and remove its 301 redirect</span>
              </>
            ) : (
              <>
                <span>
                  Showing{' '}
                  <strong className="text-[#181818] dark:text-white">
                    {filteredRows.length === 0 ? 0 : (safePage - 1) * PAGE_SIZE + 1}–
                    {Math.min(safePage * PAGE_SIZE, filteredRows.length)}
                  </strong>{' '}
                  of <strong className="text-[#181818] dark:text-white">{filteredRows.length}</strong>{' '}
                  deals
                </span>
                <span>Click any deal row to expand analytics (impressions, clicks &amp; 7-day trend)</span>
              </>
            )}
          </div>

          {scopeFilter === 'deleted' ? (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[820px] text-left text-sm">
                <thead>
                  <tr className="border-b border-slate-100 bg-slate-50/80 text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:border-purple-900/40 dark:bg-[#150E20] dark:text-slate-400">
                    <th className="px-4 py-3">Deleted Brand &amp; Deal</th>
                    <th className="px-4 py-3">Category</th>
                    <th className="px-4 py-3">Active 301 Redirect</th>
                    <th className="px-4 py-3">Status</th>
                    <th className="px-4 py-3 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-purple-900/40">
                  {filteredDeletedDeals.length === 0 ? (
                    <tr>
                      <td colSpan={5} className="px-4 py-12 text-center text-sm text-slate-500">
                        {deletedDeals.length === 0
                          ? 'No deleted deals yet. When you delete a deal, it will stay here with an active 301 redirect so you can restore it anytime.'
                          : 'No deleted deals match your current search or category filter.'}
                      </td>
                    </tr>
                  ) : (
                    filteredDeletedDeals.map((entry) => {
                      const isRestoring = restoringDeletedSlug === entry.slug;
                      const resolvedLogo = resolveBrandLogo(entry.brand, entry.logoUrl);
                      const categoryLabel = getCategoryDisplayName(entry.category);
                      return (
                        <tr
                          key={entry.slug}
                          className="transition hover:bg-[#FAF7FC]/80 dark:hover:bg-purple-950/25"
                        >
                          <td className="px-4 py-3">
                            <div className="flex items-center gap-3">
                              <PartnerLogo
                                name={entry.brand}
                                logoUrl={resolvedLogo}
                                brandInitials={entry.brand.slice(0, 2).toUpperCase()}
                                sizeClass="h-10 w-10 shrink-0 rounded-lg border border-slate-200/80 dark:border-purple-900/60"
                                paddingClass="p-1"
                              />
                              <div className="min-w-0">
                                <div className="flex flex-wrap items-center gap-1.5">
                                  <span className="font-semibold text-[#020202] dark:text-white">
                                    {entry.brand}
                                  </span>
                                  <span className="inline-flex items-center rounded-full bg-rose-100 px-2 py-0.5 text-[10px] font-bold text-rose-700 dark:bg-rose-950/70 dark:text-rose-300">
                                    Deleted
                                  </span>
                                </div>
                                <p className="mt-0.5 max-w-xs truncate text-xs text-[#3F3F3F] dark:text-slate-300">
                                  {entry.title}
                                </p>
                              </div>
                            </div>
                          </td>
                          <td className="px-4 py-3">
                            <span className="inline-flex rounded-full bg-[#741FA2]/10 px-2.5 py-1 text-xs font-semibold text-[#741FA2] dark:bg-purple-500/20 dark:text-purple-200">
                              {categoryLabel}
                            </span>
                          </td>
                          <td className="px-4 py-3">
                            <div className="flex flex-wrap items-center gap-1.5 text-xs">
                              <span className="rounded bg-rose-100 px-1.5 py-0.5 font-mono text-[11px] font-bold text-rose-700 dark:bg-rose-950/70 dark:text-rose-300">
                                301
                              </span>
                              <code className="rounded bg-slate-100 px-1.5 py-0.5 font-mono text-[11px] text-slate-700 dark:bg-purple-950/60 dark:text-slate-300">
                                {entry.fromPath}
                              </code>
                              <span className="text-slate-400">&rarr;</span>
                              <code className="rounded bg-emerald-50 px-1.5 py-0.5 font-mono text-[11px] font-semibold text-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300">
                                {entry.redirectTo}
                              </code>
                            </div>
                          </td>
                          <td className="px-4 py-3">
                            <span
                              className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[11px] font-bold ${
                                entry.source === 'cloud'
                                  ? 'bg-emerald-50 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300'
                                  : 'bg-amber-50 text-amber-800 dark:bg-amber-950/60 dark:text-amber-300'
                              }`}
                            >
                              <Cloud className="h-3 w-3" />
                              {entry.source === 'cloud' ? 'Global 301 Active' : 'Local Only'}
                            </span>
                          </td>
                          <td className="px-4 py-3 text-right">
                            <div className="inline-flex items-center justify-end gap-2">
                              <a
                                href={`${entry.fromPath}?verify_redirect=1`}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="inline-flex items-center gap-1 rounded-full border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-[#181818] transition hover:border-[#741FA2] hover:text-[#741FA2] dark:border-purple-900/60 dark:bg-[#231833] dark:text-slate-200"
                              >
                                <ExternalLink className="h-3.5 w-3.5" />
                                Test 301
                              </a>
                              <button
                                type="button"
                                disabled={isRestoring}
                                onClick={async () => {
                                  setRestoringDeletedSlug(entry.slug);
                                  try {
                                    await handleRestoreDeletedDeal(entry);
                                  } finally {
                                    setRestoringDeletedSlug(null);
                                  }
                                }}
                                className="inline-flex items-center gap-1.5 rounded-full bg-[#741FA2] px-3.5 py-1.5 text-xs font-bold text-white shadow-2xs transition hover:bg-[#54366D] cursor-pointer disabled:opacity-60"
                              >
                                <RotateCcw className={`h-3.5 w-3.5 ${isRestoring ? 'animate-spin' : ''}`} />
                                {isRestoring ? 'Restoring...' : 'Restore Deal'}
                              </button>
                            </div>
                          </td>
                        </tr>
                      );
                    })
                  )}
                </tbody>
              </table>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[880px] text-left text-sm">
              <thead>
                <tr className="border-b border-slate-100 bg-slate-50/80 text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:border-purple-900/40 dark:bg-[#150E20] dark:text-slate-400">
                  <th className="px-4 py-3">Brand &amp; Deal</th>
                  <th className="px-4 py-3">Category</th>
                  <th className="px-4 py-3">Offer / Code</th>
                  <th className="px-4 py-3">Type / Location</th>
                  <th className="px-4 py-3">Traffic</th>
                  <th className="px-4 py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-purple-900/40">
                {pageRows.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="px-4 py-12 text-center text-sm text-slate-500">
                      No deals match your current search or filter.
                    </td>
                  </tr>
                ) : (
                  pageRows.map((row) => {
                    const r = row.record;
                    const rowKey = `${r.kind}-${r.slug}`;
                    const dealPath = getDealPathForKind(r.kind, r.slug);
                    const resolvedLogo = resolveBrandLogo(r.brand, r.logoUrl);
                    const dealAnalytics = getAnalyticsForDeal(analyticsMap, r.kind, r.slug);
                    const isExpanded = expandedDealKey === rowKey;
                    const todayKey = getLocalDateKey();
                    const todayBucket = dealAnalytics.daily[todayKey] ?? {
                      impressions: 0,
                      clicks: 0,
                    };
                    const last7Days = getLastNDaysKeys(7).map((d) => ({
                      ...d,
                      impressions: dealAnalytics.daily[d.key]?.impressions ?? 0,
                      clicks: dealAnalytics.daily[d.key]?.clicks ?? 0,
                    }));
                    const maxDailyBar = Math.max(
                      1,
                      ...last7Days.map((d) => Math.max(d.impressions, d.clicks)),
                    );

                    return (
                      <Fragment key={rowKey}>
                        <tr
                          onClick={() =>
                            setExpandedDealKey((prev) => (prev === rowKey ? null : rowKey))
                          }
                          className={`cursor-pointer transition ${
                            isExpanded
                              ? 'bg-[#FAF7FC] dark:bg-purple-950/35'
                              : 'hover:bg-[#FAF7FC]/80 dark:hover:bg-purple-950/25'
                          }`}
                        >
                          <td className="px-4 py-3">
                            <div className="flex items-center gap-2.5">
                              <button
                                type="button"
                                aria-expanded={isExpanded}
                                aria-label={`Toggle analytics for ${r.brand}`}
                                onClick={(e) => {
                                  e.stopPropagation();
                                  setExpandedDealKey((prev) => (prev === rowKey ? null : rowKey));
                                }}
                                className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-md transition cursor-pointer ${
                                  isExpanded
                                    ? 'bg-[#741FA2] text-white'
                                    : 'text-slate-400 hover:bg-[#741FA2]/10 hover:text-[#741FA2]'
                                }`}
                              >
                                <ChevronDown
                                  className={`h-4 w-4 transition-transform duration-200 ${
                                    isExpanded ? 'rotate-180' : '-rotate-90'
                                  }`}
                                />
                              </button>
                              <PartnerLogo
                                name={r.brand}
                                logoUrl={resolvedLogo}
                                brandInitials={r.brand.slice(0, 2).toUpperCase()}
                                sizeClass="h-10 w-10 shrink-0 rounded-lg border border-slate-200/80 dark:border-purple-900/60"
                                paddingClass="p-1"
                              />
                              <div className="min-w-0">
                                <div className="flex flex-wrap items-center gap-1.5">
                                  <span className="font-semibold text-[#020202] dark:text-white">
                                    {r.brand}
                                  </span>
                                  {(r.featuredCode || r.featuredLocal) && (
                                    <span className="inline-flex items-center gap-0.5 rounded-full bg-[#741FA2]/10 px-2 py-0.5 text-[10px] font-bold text-[#741FA2] dark:bg-purple-500/20 dark:text-purple-200">
                                      <Sparkles className="h-2.5 w-2.5" />
                                      Featured
                                    </span>
                                  )}
                                  {row.isLocallyModified && (
                                    <span className="rounded-full bg-amber-100 px-2 py-0.5 text-[10px] font-bold text-amber-800 dark:bg-amber-900/40 dark:text-amber-200">
                                      Edited
                                    </span>
                                  )}
                                  {(assignmentsBySlug.get(r.slug.toLowerCase()) ?? []).map((a) => (
                                    <span
                                      key={a.businessUserId}
                                      title={`Assigned business: ${a.businessEmail || a.businessName || a.businessUserId}`}
                                      className="inline-flex items-center gap-1 rounded-full bg-sky-100 px-2 py-0.5 text-[10px] font-bold text-sky-800 dark:bg-sky-950/60 dark:text-sky-300"
                                    >
                                      <Briefcase className="h-2.5 w-2.5" />
                                      {a.businessName || a.businessEmail || 'Business'}
                                    </span>
                                  ))}
                                  {(() => {
                                    const linkAlert = linkAlertsBySlug.get(r.slug.toLowerCase());
                                    if (!linkAlert || (linkAlert.status !== 'broken' && linkAlert.status !== 'warning')) {
                                      return null;
                                    }
                                    return (
                                      <button
                                        type="button"
                                        onClick={(e) => {
                                          e.stopPropagation();
                                          setShowLinkAlertsModal(true);
                                        }}
                                        title={linkAlert.errorReason || 'Affiliate link alert'}
                                        className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-bold cursor-pointer ${
                                          linkAlert.status === 'broken'
                                            ? 'bg-rose-100 text-rose-800 dark:bg-rose-950/70 dark:text-rose-200'
                                            : 'bg-amber-100 text-amber-800 dark:bg-amber-950/70 dark:text-amber-200'
                                        }`}
                                      >
                                        <Link2Off className="h-2.5 w-2.5" />
                                        {linkAlert.status === 'broken'
                                          ? `Broken Link${linkAlert.httpStatus ? ` (${linkAlert.httpStatus})` : ''}`
                                          : 'Link Warning'}
                                      </button>
                                    );
                                  })()}
                                </div>
                                <p className="max-w-md truncate text-xs text-[#3F3F3F] dark:text-slate-300">
                                  {r.title}
                                </p>
                                <Link
                                  to={dealPath}
                                  target="_blank"
                                  rel="noreferrer"
                                  onClick={(e) => e.stopPropagation()}
                                  className="mt-0.5 inline-flex items-center gap-1 text-[11px] text-slate-400 hover:text-[#741FA2]"
                                >
                                  <span className="max-w-[260px] truncate">{dealPath}</span>
                                  <ExternalLink className="h-2.5 w-2.5 shrink-0" />
                                </Link>
                              </div>
                            </div>
                          </td>

                          <td className="whitespace-nowrap px-4 py-3">
                            <span className="inline-flex items-center gap-1 rounded-full bg-slate-100 px-2.5 py-1 text-xs font-medium text-[#181818] dark:bg-[#231833] dark:text-slate-200">
                              <Tag className="h-3 w-3 text-[#741FA2] dark:text-purple-300" />
                              {CATEGORY_LABEL_BY_ID[r.category] ?? r.category}
                            </span>
                          </td>

                          <td className="whitespace-nowrap px-4 py-3">
                            <div className="flex flex-col items-start gap-1">
                              <span className="rounded-md bg-emerald-50 px-2 py-0.5 text-xs font-bold text-emerald-700 dark:bg-emerald-950/50 dark:text-emerald-300">
                                {r.discountBadge}
                              </span>
                              {r.code && (
                                <span className="rounded border border-dashed border-[#741FA2]/40 bg-[#741FA2]/5 px-1.5 py-0.5 font-mono text-[11px] font-semibold text-[#741FA2] dark:text-purple-300">
                                  {r.code}
                                </span>
                              )}
                            </div>
                          </td>

                          <td className="whitespace-nowrap px-4 py-3">
                            {(() => {
                              const section = getDealSectionMeta(r.kind);
                              return (
                                <div className="flex items-center gap-1.5 text-xs text-[#3F3F3F] dark:text-slate-300">
                                  {r.kind === 'local' ? (
                                    <>
                                      <MapPin className="h-3.5 w-3.5 shrink-0 text-[#741FA2]" />
                                      <span className="max-w-[160px] truncate">
                                        {r.location || 'In-Store Local'}
                                      </span>
                                    </>
                                  ) : section.countryFlagCode ? (
                                    <>
                                      <CountryFlag code={section.countryFlagCode} className="h-4 w-4 shrink-0" />
                                      <span>{section.shortLabel}</span>
                                    </>
                                  ) : (
                                    <>
                                      <Globe className="h-3.5 w-3.5 shrink-0 text-slate-400" />
                                      <span>Online Code</span>
                                    </>
                                  )}
                                </div>
                              );
                            })()}
                          </td>

                          <td className="whitespace-nowrap px-4 py-3">
                            <div className="flex items-center gap-2 text-xs">
                              <span
                                title="Page impressions"
                                className="inline-flex items-center gap-1 rounded-full bg-[#741FA2]/8 px-2 py-0.5 font-semibold text-[#741FA2] dark:bg-purple-500/20 dark:text-purple-200"
                              >
                                <Eye className="h-3 w-3" />
                                {dealAnalytics.impressions.toLocaleString()}
                              </span>
                              <span
                                title="Outbound & claim clicks"
                                className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2 py-0.5 font-semibold text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300"
                              >
                                <MousePointerClick className="h-3 w-3" />
                                {dealAnalytics.clicks.toLocaleString()}
                              </span>
                            </div>
                          </td>

                          <td
                            className="whitespace-nowrap px-4 py-3 text-right"
                            onClick={(e) => e.stopPropagation()}
                          >
                            <div className="inline-flex items-center gap-1.5">
                              <label
                                title={
                                  r.requiresVerification
                                    ? 'Verified Student Only: users must be logged in & verified to claim/reveal'
                                    : 'Open to Public: anyone can claim/reveal (check to require student login)'
                                }
                                className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-xs font-semibold transition cursor-pointer select-none ${
                                  r.requiresVerification
                                    ? 'border-[#741FA2]/45 bg-[#741FA2]/10 text-[#741FA2] dark:border-purple-500/50 dark:bg-purple-500/20 dark:text-purple-200'
                                    : 'border-slate-200 bg-white text-slate-600 hover:border-[#741FA2]/40 hover:text-[#741FA2] dark:border-purple-900/60 dark:bg-[#231833] dark:text-slate-300'
                                } ${togglingVerifySlug === r.slug ? 'opacity-60 pointer-events-none' : ''}`}
                              >
                                <input
                                  type="checkbox"
                                  checked={Boolean(r.requiresVerification)}
                                  disabled={togglingVerifySlug === r.slug}
                                  onChange={() => void handleToggleRequiresVerification(row)}
                                  className="h-3.5 w-3.5 accent-[#741FA2] cursor-pointer"
                                />
                                <Lock className="h-3 w-3 shrink-0" />
                                <span>Verify</span>
                              </label>
                              <button
                                type="button"
                                onClick={() => setAssignModalRow(row)}
                                title="Assign business users to manage this deal"
                                className={`inline-flex items-center gap-1 rounded-lg border px-2.5 py-1.5 text-xs font-semibold transition cursor-pointer ${
                                  (assignmentsBySlug.get(r.slug.toLowerCase())?.length ?? 0) > 0
                                    ? 'border-sky-300 bg-sky-50 text-sky-800 hover:bg-sky-600 hover:text-white dark:border-sky-800 dark:bg-sky-950/50 dark:text-sky-300'
                                    : 'border-slate-200 bg-white text-slate-600 hover:border-sky-400 hover:text-sky-700 dark:border-purple-900/60 dark:bg-[#231833] dark:text-slate-300'
                                }`}
                              >
                                <Briefcase className="h-3.5 w-3.5" />
                                <span>
                                  {(assignmentsBySlug.get(r.slug.toLowerCase())?.length ?? 0) > 0
                                    ? `Biz (${assignmentsBySlug.get(r.slug.toLowerCase())?.length})`
                                    : 'Assign'}
                                </span>
                              </button>
                              <button
                                type="button"
                                onClick={() => openEditModal(row)}
                                className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-semibold text-[#181818] transition hover:border-[#741FA2] hover:text-[#741FA2] cursor-pointer dark:border-purple-900/60 dark:bg-[#231833] dark:text-slate-200"
                              >
                                <Pencil className="h-3.5 w-3.5" />
                                Edit
                              </button>
                              {row.isLocallyModified && row.isCatalog && (
                                <button
                                  type="button"
                                  title="Revert local draft"
                                  onClick={() => handleRevertRow(row)}
                                  className="inline-flex items-center justify-center rounded-lg border border-slate-200 p-1.5 text-slate-500 transition hover:border-amber-400 hover:text-amber-700 cursor-pointer dark:border-purple-900/60 dark:text-slate-400"
                                >
                                  <RotateCcw className="h-3.5 w-3.5" />
                                </button>
                              )}
                              <button
                                type="button"
                                title="Delete deal"
                                onClick={() => setConfirmDelete(row)}
                                className="inline-flex items-center justify-center rounded-lg border border-slate-200 p-1.5 text-slate-400 transition hover:border-rose-300 hover:bg-rose-50 hover:text-rose-600 cursor-pointer dark:border-purple-900/60 dark:hover:bg-rose-950/40"
                              >
                                <Trash2 className="h-3.5 w-3.5" />
                              </button>
                            </div>
                          </td>
                        </tr>

                        {/* Expanded Inline Deal Analytics Panel */}
                        {isExpanded && (
                          <tr className="bg-[#FAF7FC]/90 dark:bg-[#140D1E]">
                            <td colSpan={6} className="px-5 py-5">
                              <div className="rounded-[12px] border border-[#741FA2]/15 bg-white p-5 shadow-2xs dark:border-purple-900/60 dark:bg-[#1B1226]">
                                <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 pb-3.5 dark:border-purple-900/50">
                                  <div className="flex flex-wrap items-center gap-2.5">
                                    <span className="inline-flex items-center gap-1.5 rounded-full bg-[#741FA2]/10 px-3 py-1 text-xs font-bold text-[#741FA2] dark:bg-purple-500/20 dark:text-purple-200">
                                      <BarChart3 className="h-3.5 w-3.5" />
                                      Deal Page Analytics
                                    </span>
                                    <span className="inline-flex items-center gap-1 text-xs text-slate-500 dark:text-slate-400">
                                      <Clock className="h-3.5 w-3.5" />
                                      Last activity: {formatAnalyticsTime(dealAnalytics.lastEventAt)}
                                    </span>
                                    <span
                                      className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${
                                        analyticsCloudReady
                                          ? 'bg-emerald-100 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300'
                                          : 'bg-amber-100 text-amber-800 dark:bg-amber-950/60 dark:text-amber-300'
                                      }`}
                                    >
                                      <Cloud className="h-3 w-3" />
                                      {analyticsCloudReady
                                        ? 'Cloud Synced'
                                        : 'Local Tracking · Run Cloud SQL for All Visitors'}
                                    </span>
                                  </div>

                                  <div className="flex flex-wrap items-center gap-2">
                                    <button
                                      type="button"
                                      onClick={() => void loadAnalytics()}
                                      className="inline-flex items-center gap-1 rounded-full border border-slate-200 px-3 py-1 text-xs font-semibold text-[#181818] transition hover:border-[#741FA2] hover:text-[#741FA2] cursor-pointer dark:border-purple-900/60 dark:text-slate-200"
                                    >
                                      <RefreshCw
                                        className={`h-3 w-3 ${analyticsLoading ? 'animate-spin' : ''}`}
                                      />
                                      Refresh
                                    </button>
                                    <Link
                                      to={dealPath}
                                      target="_blank"
                                      rel="noreferrer"
                                      className="inline-flex items-center gap-1 rounded-full border border-[#741FA2]/25 bg-[#741FA2]/8 px-3 py-1 text-xs font-semibold text-[#741FA2] transition hover:bg-[#741FA2] hover:text-white dark:text-purple-200"
                                    >
                                      Open Live Page
                                      <ExternalLink className="h-3 w-3" />
                                    </Link>
                                    <button
                                      type="button"
                                      onClick={() => openEditModal(row)}
                                      className="inline-flex items-center gap-1 rounded-full bg-[#741FA2] px-3.5 py-1 text-xs font-semibold text-white transition hover:bg-[#54366D] cursor-pointer"
                                    >
                                      <Pencil className="h-3 w-3" />
                                      Edit Deal
                                    </button>
                                  </div>
                                </div>

                                <div className="mt-4 grid gap-4 lg:grid-cols-12">
                                  {/* 4 Core Metric Tiles */}
                                  <div className="grid grid-cols-2 gap-3 sm:grid-cols-4 lg:col-span-7">
                                    <div className="rounded-[10px] border border-slate-100 bg-[#FAF7FC] p-3.5 dark:border-purple-900/50 dark:bg-[#120B1A]">
                                      <p className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                                        <Eye className="h-3.5 w-3.5 text-[#741FA2]" />
                                        Impressions
                                      </p>
                                      <p className="mt-1.5 text-2xl font-bold text-[#020202] dark:text-white">
                                        {dealAnalytics.impressions.toLocaleString()}
                                      </p>
                                      <p className="mt-0.5 text-[11px] text-slate-500">
                                        +{todayBucket.impressions} today
                                      </p>
                                    </div>

                                    <div className="rounded-[10px] border border-slate-100 bg-[#FAF7FC] p-3.5 dark:border-purple-900/50 dark:bg-[#120B1A]">
                                      <p className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                                        <MousePointerClick className="h-3.5 w-3.5 text-emerald-600" />
                                        Clicks
                                      </p>
                                      <p className="mt-1.5 text-2xl font-bold text-emerald-700 dark:text-emerald-300">
                                        {dealAnalytics.clicks.toLocaleString()}
                                      </p>
                                      <p className="mt-0.5 text-[11px] text-slate-500">
                                        +{todayBucket.clicks} today
                                      </p>
                                    </div>

                                    <div className="rounded-[10px] border border-slate-100 bg-[#FAF7FC] p-3.5 dark:border-purple-900/50 dark:bg-[#120B1A]">
                                      <p className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                                        <TrendingUp className="h-3.5 w-3.5 text-sky-600" />
                                        Click Rate
                                      </p>
                                      <p className="mt-1.5 text-2xl font-bold text-[#741FA2] dark:text-purple-300">
                                        {computeCtr(dealAnalytics.impressions, dealAnalytics.clicks)}
                                      </p>
                                      <p className="mt-0.5 text-[11px] text-slate-500">
                                        Clicks / Views
                                      </p>
                                    </div>

                                    <div className="rounded-[10px] border border-slate-100 bg-[#FAF7FC] p-3.5 dark:border-purple-900/50 dark:bg-[#120B1A]">
                                      <p className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                                        <Bookmark className="h-3.5 w-3.5 text-amber-600" />
                                        Copies &amp; Saves
                                      </p>
                                      <p className="mt-1.5 text-2xl font-bold text-[#020202] dark:text-white">
                                        {dealAnalytics.codeCopies.toLocaleString()}
                                      </p>
                                      <p className="mt-0.5 text-[11px] text-slate-500">
                                        {dealAnalytics.saves.toLocaleString()} saved · {r.verifiedCount.toLocaleString()} verified
                                      </p>
                                    </div>
                                  </div>

                                  {/* 7-Day Mini Bar Chart */}
                                  <div className="rounded-[10px] border border-slate-100 bg-[#FAF7FC] p-3.5 lg:col-span-5 dark:border-purple-900/50 dark:bg-[#120B1A]">
                                    <div className="flex items-center justify-between text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                                      <span>Last 7 Days Activity</span>
                                      <span className="flex items-center gap-3 font-medium normal-case">
                                        <span className="inline-flex items-center gap-1">
                                          <span className="h-2 w-2 rounded-full bg-[#741FA2]" />
                                          Views
                                        </span>
                                        <span className="inline-flex items-center gap-1">
                                          <span className="h-2 w-2 rounded-full bg-emerald-500" />
                                          Clicks
                                        </span>
                                      </span>
                                    </div>

                                    <div className="mt-3 grid h-20 grid-cols-7 items-end gap-2">
                                      {last7Days.map((day) => {
                                        const impH =
                                          day.impressions > 0
                                            ? Math.max(12, Math.round((day.impressions / maxDailyBar) * 100))
                                            : 4;
                                        const clkH =
                                          day.clicks > 0
                                            ? Math.max(12, Math.round((day.clicks / maxDailyBar) * 100))
                                            : 4;
                                        return (
                                          <div
                                            key={day.key}
                                            title={`${day.key}: ${day.impressions} impressions, ${day.clicks} clicks`}
                                            className="flex h-full flex-col items-center justify-end gap-1"
                                          >
                                            <div className="flex h-14 w-full items-end justify-center gap-1">
                                              <div
                                                style={{ height: `${impH}%` }}
                                                className={`w-2.5 rounded-t-sm transition-all ${
                                                  day.impressions > 0
                                                    ? 'bg-[#741FA2]'
                                                    : 'bg-slate-200 dark:bg-purple-950/60'
                                                }`}
                                              />
                                              <div
                                                style={{ height: `${clkH}%` }}
                                                className={`w-2.5 rounded-t-sm transition-all ${
                                                  day.clicks > 0
                                                    ? 'bg-emerald-500'
                                                    : 'bg-slate-200 dark:bg-purple-950/60'
                                                }`}
                                              />
                                            </div>
                                            <span className="text-[10px] font-medium text-slate-500 dark:text-slate-400">
                                              {day.label}
                                            </span>
                                          </div>
                                        );
                                      })}
                                    </div>
                                  </div>
                                </div>
                              </div>
                            </td>
                          </tr>
                        )}
                      </Fragment>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
          )}

          {/* Pagination */}
          {scopeFilter !== 'deleted' && totalPages > 1 && (
            <div className="flex items-center justify-between border-t border-slate-100 px-4 py-3 dark:border-purple-900/40">
              <button
                type="button"
                disabled={safePage <= 1}
                onClick={() => setPage((p) => Math.max(1, p - 1))}
                className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-semibold text-[#181818] transition hover:border-[#741FA2] disabled:opacity-40 cursor-pointer dark:border-purple-900/60 dark:text-slate-200"
              >
                <ChevronLeft className="h-3.5 w-3.5" />
                Previous
              </button>
              <span className="text-xs font-medium text-slate-500 dark:text-slate-400">
                Page <strong className="text-[#181818] dark:text-white">{safePage}</strong> of{' '}
                <strong className="text-[#181818] dark:text-white">{totalPages}</strong>
              </span>
              <button
                type="button"
                disabled={safePage >= totalPages}
                onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-semibold text-[#181818] transition hover:border-[#741FA2] disabled:opacity-40 cursor-pointer dark:border-purple-900/60 dark:text-slate-200"
              >
                Next
                <ChevronRight className="h-3.5 w-3.5" />
              </button>
            </div>
          )}
        </div>
      </div>

      {/* Slide-Over Deal Editor Drawer */}
      {editorOpen && (
        <div className="fixed inset-0 z-50 flex justify-end">
          <div
            onClick={() => !saving && setEditorOpen(false)}
            className="absolute inset-0 bg-slate-950/45 backdrop-blur-xs"
          />
          <aside
            role="dialog"
            aria-modal="true"
            aria-label={isCreatingNew ? 'Create New Deal' : `Edit ${draft.brand}`}
            className="relative flex h-full w-full max-w-xl flex-col bg-white shadow-2xl dark:bg-[#1B1226]"
          >
            {/* Sticky Editor Header */}
            <div className="flex items-center justify-between border-b border-slate-200 px-6 py-4 dark:border-purple-900/50">
              <div>
                <h2 className="text-lg font-bold text-[#020202] dark:text-white">
                  {isCreatingNew ? 'Add New Deal' : `Edit Deal: ${draft.brand}`}
                </h2>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  {getDealPathForKind(draft.kind, draft.slug || 'new-deal')}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setEditorOpen(false)}
                aria-label="Close editor"
                className="flex h-9 w-9 items-center justify-center rounded-full text-slate-500 hover:bg-slate-100 cursor-pointer dark:hover:bg-purple-950/60"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            {/* Scrollable Form Body */}
            <form
              id="admin-deal-form"
              onSubmit={(e) => void handleSaveDeal(e)}
              className="flex-1 space-y-5 overflow-y-auto px-6 py-5"
            >
              {/* Core Details */}
              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label className="block text-xs font-bold uppercase tracking-wider text-slate-600 dark:text-slate-300">
                    Brand Name *
                  </label>
                  <input
                    type="text"
                    required
                    value={draft.brand}
                    onChange={(e) => {
                      const val = e.target.value;
                      setDraft((prev) => ({
                        ...prev,
                        brand: val,
                        slug: isCreatingNew && !prev.slug ? slugify(`${val}-student-discount`) : prev.slug,
                      }));
                    }}
                    placeholder="e.g. ASOS"
                    className="mt-1.5 h-10 w-full rounded-[9px] border border-slate-200 bg-[#FAFAFA] px-3 text-sm text-[#181818] focus:border-[#741FA2] focus:bg-white focus:outline-none dark:border-purple-900/60 dark:bg-[#120B1A] dark:text-white"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold uppercase tracking-wider text-slate-600 dark:text-slate-300">
                    URL Slug *
                  </label>
                  <input
                    type="text"
                    required
                    value={draft.slug}
                    onChange={(e) => setDraft((prev) => ({ ...prev, slug: slugify(e.target.value) }))}
                    placeholder="asos-student-discount-code"
                    className="mt-1.5 h-10 w-full rounded-[9px] border border-slate-200 bg-[#FAFAFA] px-3 font-mono text-xs text-[#181818] focus:border-[#741FA2] focus:bg-white focus:outline-none dark:border-purple-900/60 dark:bg-[#120B1A] dark:text-white"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-slate-600 dark:text-slate-300">
                  Deal Headline / Title *
                </label>
                <input
                  type="text"
                  required
                  value={draft.title}
                  onChange={(e) => setDraft((prev) => ({ ...prev, title: e.target.value }))}
                  placeholder="10% Off ASOS Student Discount Code"
                  className="mt-1.5 h-10 w-full rounded-[9px] border border-slate-200 bg-[#FAFAFA] px-3 text-sm text-[#181818] focus:border-[#741FA2] focus:bg-white focus:outline-none dark:border-purple-900/60 dark:bg-[#120B1A] dark:text-white"
                />
              </div>

              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-slate-600 dark:text-slate-300">
                  Short Description
                </label>
                <textarea
                  rows={2}
                  value={draft.subtitle}
                  onChange={(e) => setDraft((prev) => ({ ...prev, subtitle: e.target.value }))}
                  placeholder="Describe the student offer and how to claim it..."
                  className="mt-1.5 w-full rounded-[9px] border border-slate-200 bg-[#FAFAFA] p-3 text-sm text-[#181818] focus:border-[#741FA2] focus:bg-white focus:outline-none dark:border-purple-900/60 dark:bg-[#120B1A] dark:text-white"
                />
              </div>

              {/* Category, Kind, Type */}
              <div className="grid gap-4 sm:grid-cols-3">
                <div>
                  <label className="block text-xs font-bold uppercase tracking-wider text-slate-600 dark:text-slate-300">
                    Category
                  </label>
                  <ThemedSelect
                    ariaLabel="Deal category"
                    value={draft.category}
                    onChange={(val) =>
                      setDraft((prev) => ({ ...prev, category: val as CategoryId }))
                    }
                    variant="field"
                    size="sm"
                    className="mt-1.5"
                    options={PRIMARY_CATEGORIES.map((c) => ({ value: c.id, label: c.name }))}
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold uppercase tracking-wider text-slate-600 dark:text-slate-300">
                    URL Section
                  </label>
                  <ThemedSelect
                    ariaLabel="Deal URL section"
                    value={draft.kind}
                    onChange={(val) => {
                      const nextKind = val as DealKind;
                      const prevMeta = getDealSectionMeta(draft.kind);
                      const nextMeta = getDealSectionMeta(nextKind);
                      setDraft((prev) => {
                        const prevLoc = (prev.location ?? '').trim();
                        const shouldAutoLoc =
                          !prevLoc ||
                          (prevMeta.countryName &&
                            prevLoc.toLowerCase() === prevMeta.countryName.toLowerCase());
                        return {
                          ...prev,
                          kind: nextKind,
                          location: nextMeta.countryName
                            ? shouldAutoLoc
                              ? nextMeta.countryName
                              : prev.location
                            : shouldAutoLoc
                              ? ''
                              : prev.location,
                          url:
                            !prev.url || prev.url.startsWith('/')
                              ? getDealPathForKind(nextKind, prev.slug || 'new-deal')
                              : prev.url,
                          type:
                            nextKind === 'local'
                              ? 'local'
                              : prev.type === 'local'
                                ? 'code'
                                : prev.type,
                        };
                      });
                    }}
                    variant="field"
                    size="sm"
                    className="mt-1.5"
                    options={DEAL_URL_SECTIONS.map((s) => ({
                      value: s.kind,
                      label: s.label,
                      icon: s.countryFlagCode ? (
                        <CountryFlag code={s.countryFlagCode} className="h-4 w-4" />
                      ) : s.kind === 'local' ? (
                        <MapPin className="h-3.5 w-3.5 text-[#741FA2]" />
                      ) : (
                        <Globe className="h-3.5 w-3.5 text-[#741FA2]" />
                      ),
                    }))}
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold uppercase tracking-wider text-slate-600 dark:text-slate-300">
                    Deal Type
                  </label>
                  <ThemedSelect
                    ariaLabel="Deal type"
                    value={draft.type}
                    onChange={(val) => setDraft((prev) => ({ ...prev, type: val as DealType }))}
                    variant="field"
                    size="sm"
                    menuAlign="right"
                    className="mt-1.5"
                    options={DEAL_TYPES.map((t) => ({ value: t.id, label: t.label }))}
                  />
                </div>
              </div>

              {/* Offer & Redemption */}
              <div className="grid gap-4 sm:grid-cols-3">
                <div>
                  <label className="block text-xs font-bold uppercase tracking-wider text-slate-600 dark:text-slate-300">
                    Discount Badge
                  </label>
                  <input
                    type="text"
                    value={draft.discountBadge}
                    onChange={(e) => setDraft((prev) => ({ ...prev, discountBadge: e.target.value }))}
                    placeholder="20% Off"
                    className="mt-1.5 h-10 w-full rounded-[9px] border border-slate-200 bg-[#FAFAFA] px-3 text-sm text-[#181818] focus:border-[#741FA2] focus:bg-white focus:outline-none dark:border-purple-900/60 dark:bg-[#120B1A] dark:text-white"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold uppercase tracking-wider text-slate-600 dark:text-slate-300">
                    Discount Value (%)
                  </label>
                  <input
                    type="number"
                    min={0}
                    max={100}
                    value={draft.discountValue}
                    onChange={(e) =>
                      setDraft((prev) => ({ ...prev, discountValue: Number(e.target.value) || 0 }))
                    }
                    className="mt-1.5 h-10 w-full rounded-[9px] border border-slate-200 bg-[#FAFAFA] px-3 text-sm text-[#181818] focus:border-[#741FA2] focus:bg-white focus:outline-none dark:border-purple-900/60 dark:bg-[#120B1A] dark:text-white"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold uppercase tracking-wider text-slate-600 dark:text-slate-300">
                    Promo Code
                  </label>
                  <input
                    type="text"
                    value={draft.code ?? ''}
                    onChange={(e) => setDraft((prev) => ({ ...prev, code: e.target.value }))}
                    placeholder="STUDENT15"
                    className="mt-1.5 h-10 w-full rounded-[9px] border border-slate-200 bg-[#FAFAFA] px-3 font-mono text-sm text-[#181818] focus:border-[#741FA2] focus:bg-white focus:outline-none dark:border-purple-900/60 dark:bg-[#120B1A] dark:text-white"
                  />
                </div>
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label className="block text-xs font-bold uppercase tracking-wider text-slate-600 dark:text-slate-300">
                    Partner / Redeem URL
                  </label>
                  <input
                    type="text"
                    value={draft.url}
                    onChange={(e) => setDraft((prev) => ({ ...prev, url: e.target.value }))}
                    placeholder="https://brand.com/student-discount"
                    className="mt-1.5 h-10 w-full rounded-[9px] border border-slate-200 bg-[#FAFAFA] px-3 text-sm text-[#181818] focus:border-[#741FA2] focus:bg-white focus:outline-none dark:border-purple-900/60 dark:bg-[#120B1A] dark:text-white"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold uppercase tracking-wider text-slate-600 dark:text-slate-300">
                    Physical Location (Shows Google Map)
                  </label>
                  <input
                    type="text"
                    value={draft.location ?? ''}
                    onChange={(e) => setDraft((prev) => ({ ...prev, location: e.target.value }))}
                    placeholder="e.g. Brisbane CBD, QLD"
                    className="mt-1.5 h-10 w-full rounded-[9px] border border-slate-200 bg-[#FAFAFA] px-3 text-sm text-[#181818] focus:border-[#741FA2] focus:bg-white focus:outline-none dark:border-purple-900/60 dark:bg-[#120B1A] dark:text-white"
                  />
                </div>
              </div>

              {/* Media & Preview */}
              <div className="rounded-xl border border-slate-200/80 bg-[#FAFAFA] p-4 dark:border-purple-900/50 dark:bg-[#140D1E]">
                <p className="text-xs font-bold uppercase tracking-wider text-slate-600 dark:text-slate-300">
                  Images &amp; Branding
                </p>
                <div className="mt-3 grid gap-3 sm:grid-cols-2">
                  <div>
                    <label className="block text-[11px] font-semibold text-slate-500">
                      Feature Cover Image URL
                    </label>
                    <input
                      type="text"
                      value={draft.coverUrl ?? ''}
                      onChange={(e) => setDraft((prev) => ({ ...prev, coverUrl: e.target.value }))}
                      placeholder="/images/feat-fashion-streetwear.jpg"
                      className="mt-1 h-9 w-full rounded-[8px] border border-slate-200 bg-white px-2.5 text-xs text-[#181818] focus:border-[#741FA2] focus:outline-none dark:border-purple-900/60 dark:bg-[#1B1226] dark:text-white"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-semibold text-slate-500">
                      Brand Logo URL
                    </label>
                    <input
                      type="text"
                      value={draft.logoUrl ?? ''}
                      onChange={(e) => setDraft((prev) => ({ ...prev, logoUrl: e.target.value }))}
                      placeholder="https://..."
                      className="mt-1 h-9 w-full rounded-[8px] border border-slate-200 bg-white px-2.5 text-xs text-[#181818] focus:border-[#741FA2] focus:outline-none dark:border-purple-900/60 dark:bg-[#1B1226] dark:text-white"
                    />
                  </div>
                </div>
                {previewCover && (
                  <div className="mt-3 flex items-center gap-3">
                    <img
                      src={previewCover}
                      alt="Cover preview"
                      className="h-14 w-24 rounded-lg object-cover ring-1 ring-slate-200 dark:ring-purple-900/60"
                    />
                    <PartnerLogo
                      name={draft.brand || 'SW'}
                      logoUrl={resolveBrandLogo(draft.brand || 'SW', draft.logoUrl)}
                      brandInitials={(draft.brand || 'SW').slice(0, 2).toUpperCase()}
                      sizeClass="h-12 w-12 shrink-0 rounded-lg border border-slate-200"
                      paddingClass="p-1.5"
                    />
                    <span className="text-[11px] text-slate-500 dark:text-slate-400">
                      Live cover &amp; logo preview
                    </span>
                  </div>
                )}
              </div>

              {/* Tags, Highlights & Terms */}
              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-slate-600 dark:text-slate-300">
                  Tags (comma-separated)
                </label>
                <input
                  type="text"
                  value={tagsText}
                  onChange={(e) => setTagsText(e.target.value)}
                  placeholder="Online Code, Clothing, Streetwear"
                  className="mt-1.5 h-10 w-full rounded-[9px] border border-slate-200 bg-[#FAFAFA] px-3 text-sm text-[#181818] focus:border-[#741FA2] focus:bg-white focus:outline-none dark:border-purple-900/60 dark:bg-[#120B1A] dark:text-white"
                />
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label className="block text-xs font-bold uppercase tracking-wider text-slate-600 dark:text-slate-300">
                    Highlights (1 per line)
                  </label>
                  <textarea
                    rows={3}
                    value={highlightsText}
                    onChange={(e) => setHighlightsText(e.target.value)}
                    placeholder="Free express delivery&#10;Instant code reveal"
                    className="mt-1.5 w-full rounded-[9px] border border-slate-200 bg-[#FAFAFA] p-2.5 text-xs text-[#181818] focus:border-[#741FA2] focus:bg-white focus:outline-none dark:border-purple-900/60 dark:bg-[#120B1A] dark:text-white"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold uppercase tracking-wider text-slate-600 dark:text-slate-300">
                    Terms &amp; Conditions (1 per line)
                  </label>
                  <textarea
                    rows={3}
                    value={termsText}
                    onChange={(e) => setTermsText(e.target.value)}
                    placeholder="Valid student ID required&#10;Cannot combine with other offers"
                    className="mt-1.5 w-full rounded-[9px] border border-slate-200 bg-[#FAFAFA] p-2.5 text-xs text-[#181818] focus:border-[#741FA2] focus:bg-white focus:outline-none dark:border-purple-900/60 dark:bg-[#120B1A] dark:text-white"
                  />
                </div>
              </div>

              {/* Placement Flags */}
              <div className="grid grid-cols-2 gap-3 rounded-xl border border-slate-200/80 p-4 dark:border-purple-900/50">
                <label className="flex items-center gap-2 text-xs font-medium text-[#181818] cursor-pointer dark:text-slate-200">
                  <input
                    type="checkbox"
                    checked={draft.featuredCode}
                    onChange={(e) =>
                      setDraft((prev) => ({ ...prev, featuredCode: e.target.checked }))
                    }
                    className="h-4 w-4 accent-[#741FA2]"
                  />
                  Featured Code (Home)
                </label>

                <label className="flex items-center gap-2 text-xs font-medium text-[#181818] cursor-pointer dark:text-slate-200">
                  <input
                    type="checkbox"
                    checked={draft.featuredLocal}
                    onChange={(e) =>
                      setDraft((prev) => ({ ...prev, featuredLocal: e.target.checked }))
                    }
                    className="h-4 w-4 accent-[#741FA2]"
                  />
                  Featured Local (Home)
                </label>

                <label className="flex items-center gap-2 text-xs font-medium text-[#181818] cursor-pointer dark:text-slate-200">
                  <input
                    type="checkbox"
                    checked={draft.trending}
                    onChange={(e) =>
                      setDraft((prev) => ({ ...prev, trending: e.target.checked }))
                    }
                    className="h-4 w-4 accent-[#741FA2]"
                  />
                  Trending / Hot Deal
                </label>

                <label className="flex items-center gap-2 text-xs font-medium text-[#181818] cursor-pointer dark:text-slate-200">
                  <input
                    type="checkbox"
                    checked={draft.requiresVerification}
                    onChange={(e) =>
                      setDraft((prev) => ({ ...prev, requiresVerification: e.target.checked }))
                    }
                    className="h-4 w-4 accent-[#741FA2]"
                  />
                  Requires Student Verify
                </label>
              </div>

              {/* Assign Business Partner Accounts to This Deal */}
              {(draft.slug || draft.brand) && (
                <DealBusinessAssigner
                  dealSlug={draft.slug || slugify(draft.brand)}
                  dealKind={draft.kind}
                  dealBrand={draft.brand || draft.slug}
                  dealTitle={draft.title || draft.brand}
                  onChanged={() => void loadBusinessAssignments()}
                />
              )}
            </form>

            {/* Sticky Footer */}
            <div className="flex items-center justify-end gap-2.5 border-t border-slate-200 bg-slate-50 px-6 py-4 dark:border-purple-900/50 dark:bg-[#150E20]">
              <button
                type="button"
                disabled={saving}
                onClick={() => setEditorOpen(false)}
                className="rounded-full border border-slate-300 bg-white px-5 py-2.5 text-sm font-medium text-[#181818] transition hover:border-slate-400 cursor-pointer dark:border-purple-900/60 dark:bg-[#231833] dark:text-slate-200"
              >
                Cancel
              </button>
              <button
                type="submit"
                form="admin-deal-form"
                disabled={saving}
                className="inline-flex items-center gap-1.5 rounded-full bg-[#741FA2] px-6 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-[#54366D] disabled:opacity-60 cursor-pointer"
              >
                <Check className="h-4 w-4" />
                {saving ? 'Saving...' : isCreatingNew ? 'Publish Deal' : 'Save Changes'}
              </button>
            </div>
          </aside>
        </div>
      )}

      {/* Delete Confirmation Modal */}
      {confirmDelete && (() => {
        const fromPath = getDealPathForKind(confirmDelete.record.kind, confirmDelete.record.slug);
        const targetPath = getCategoryPagePath(confirmDelete.record.category);
        const categoryLabel = getCategoryDisplayName(confirmDelete.record.category);
        return (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
            <div
              onClick={() => !deletingDeal && setConfirmDelete(null)}
              className="absolute inset-0 bg-slate-950/45 backdrop-blur-xs"
            />
            <div className="relative w-full max-w-md rounded-2xl bg-white p-6 shadow-2xl dark:border dark:border-purple-900/50 dark:bg-[#1B1226]">
              <h3 className="text-lg font-bold text-[#020202] dark:text-white">
                Delete {confirmDelete.record.brand}?
              </h3>
              <p className="mt-2 text-sm text-[#3F3F3F] dark:text-slate-300">
                This will remove <strong>{confirmDelete.record.title}</strong> from the storefront
                listings and Supabase Cloud.
              </p>
              <div className="mt-3 rounded-xl border border-[#741FA2]/20 bg-[#741FA2]/6 px-3.5 py-2.5 text-xs text-[#2E1047] dark:border-purple-700/50 dark:bg-purple-950/40 dark:text-purple-200">
                <p className="font-bold">Automatic 301 Redirect</p>
                <p className="mt-1 leading-relaxed">
                  <code className="font-mono font-semibold">{fromPath}</code> will automatically{' '}
                  <strong>301 redirect</strong> to{' '}
                  <code className="font-mono font-semibold">{targetPath}</code> ({categoryLabel}).
                </p>
              </div>
              <div className="mt-6 flex justify-end gap-2.5">
                <button
                  type="button"
                  disabled={deletingDeal}
                  onClick={() => setConfirmDelete(null)}
                  className="rounded-full border border-slate-200 px-4 py-2 text-sm font-medium text-[#181818] cursor-pointer disabled:opacity-60 dark:border-purple-900/60 dark:text-slate-200"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  disabled={deletingDeal}
                  onClick={() => void handleDeleteRow(confirmDelete)}
                  className="rounded-full bg-rose-600 px-5 py-2 text-sm font-semibold text-white hover:bg-rose-700 cursor-pointer disabled:opacity-60"
                >
                  {deletingDeal ? 'Deleting & Setting 301...' : 'Delete & 301 Redirect'}
                </button>
              </div>
            </div>
          </div>
        );
      })()}

      {/* Supabase Cloud Admin SQL Helper Modal */}
      {showSqlModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div
            onClick={() => setShowSqlModal(false)}
            className="absolute inset-0 bg-slate-950/50 backdrop-blur-xs"
          />
          <div className="relative flex max-h-[85vh] w-full max-w-2xl flex-col overflow-hidden rounded-2xl bg-white shadow-2xl dark:border dark:border-purple-900/50 dark:bg-[#1B1226]">
            <div className="flex items-center justify-between border-b border-slate-200 px-6 py-4 dark:border-purple-900/50">
              <div>
                <h3 className="text-base font-bold text-[#020202] dark:text-white">
                  Enable Supabase Cloud Admin Writes
                </h3>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  Run this once in Supabase SQL Editor so edits persist globally for all visitors.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setShowSqlModal(false)}
                className="rounded-full p-1.5 text-slate-500 hover:bg-slate-100 cursor-pointer dark:hover:bg-purple-950/60"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <div className="flex-1 overflow-y-auto p-6">
              <textarea
                readOnly
                value={sqlSnippet}
                onClick={(e) => e.currentTarget.select()}
                aria-label="Supabase Admin Cloud SQL"
                className="h-80 w-full resize-none rounded-xl bg-slate-950 p-4 font-mono text-xs leading-relaxed text-emerald-300 focus:outline-none"
              />
            </div>
            <div className="flex items-center justify-between border-t border-slate-200 bg-slate-50 px-6 py-3.5 dark:border-purple-900/50 dark:bg-[#150E20]">
              <span className="text-xs text-slate-500">
                Pre-configured for <strong>{userEmail}</strong>
              </span>
              <button
                type="button"
                onClick={() => void handleCopySql()}
                className="inline-flex items-center gap-1.5 rounded-full bg-[#741FA2] px-4 py-2 text-xs font-semibold text-white hover:bg-[#54366D] cursor-pointer"
              >
                {copiedSql ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
                {copiedSql ? 'Copied SQL!' : 'Copy SQL'}
              </button>
            </div>
          </div>
        </div>
      )}
      {/* Quick Assign Business Users to Deal Modal */}
      {assignModalRow && (
        <div
          className="fixed inset-0 z-[70] flex items-center justify-center bg-black/65 p-4 backdrop-blur-xs"
          onClick={() => setAssignModalRow(null)}
        >
          <div
            className="w-full max-w-xl rounded-[18px] bg-white p-6 shadow-2xl dark:border dark:border-purple-900/60 dark:bg-[#1B1226]"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="mb-4 flex items-start justify-between gap-3">
              <div>
                <h3 className="text-lg font-extrabold text-[#020202] dark:text-white">
                  Assign Business Users &mdash; {assignModalRow.record.brand}
                </h3>
                <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
                  {assignModalRow.record.title}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setAssignModalRow(null)}
                className="flex h-8 w-8 items-center justify-center rounded-full bg-slate-100 text-slate-500 hover:bg-slate-200 cursor-pointer dark:bg-purple-950/60 dark:text-slate-300"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <DealBusinessAssigner
              dealSlug={assignModalRow.record.slug}
              dealKind={assignModalRow.record.kind}
              dealBrand={assignModalRow.record.brand}
              dealTitle={assignModalRow.record.title}
              onChanged={() => void loadBusinessAssignments()}
            />
            <div className="mt-4 flex justify-end">
              <button
                type="button"
                onClick={() => setAssignModalRow(null)}
                className="rounded-full bg-[#741FA2] px-5 py-2 text-xs font-bold text-white hover:bg-[#54366D] cursor-pointer"
              >
                Done
              </button>
            </div>
          </div>
        </div>
      )}

      <AdminPendingEditsModal
        open={showPendingEditsModal}
        onClose={() => setShowPendingEditsModal(false)}
        existingDealsBySlug={
          new Map(allRows.map((row) => [row.record.slug.toLowerCase(), row.record]))
        }
        onDealPublished={() => setRevision((prev) => prev + 1)}
      />

      <AdminReviewsModal
        open={showReviewsModal}
        onClose={() => setShowReviewsModal(false)}
        onCountChanged={(count) => setPendingReviewsCount(count)}
      />

      <AdminLinkAlertsModal
        open={showLinkAlertsModal}
        onClose={() => setShowLinkAlertsModal(false)}
        scanTargets={allRows
          .filter((row) => /^https?:\/\//i.test(row.record.url))
          .map((row) => ({
            slug: row.record.slug,
            brand: row.record.brand,
            title: row.record.title,
            kind: row.record.kind,
            url: row.record.url,
          }))}
        featuredSlugs={
          new Set(
            allRows
              .filter((row) => row.isFeaturedSource || row.record.featuredCode || row.record.featuredLocal)
              .map((row) => row.record.slug.toLowerCase()),
          )
        }
        onEditDealSlug={(slug) => {
          const match = allRows.find((row) => row.record.slug.toLowerCase() === slug.toLowerCase());
          if (match) openEditModal(match);
        }}
        onCountsChanged={({ broken, warning }) => {
          setBrokenLinksCount(broken);
          setWarningLinksCount(warning);
        }}
      />

      <AdminDeletedDealsModal
        open={showDeletedModal}
        onClose={() => setShowDeletedModal(false)}
        deletedDeals={deletedDeals}
        onRestore={handleRestoreDeletedDeal}
        onRefresh={async () => {
          invalidateDealsCache();
          await fetchDeals(true);
          setRevision((r) => r + 1);
        }}
      />
    </div>
  );
}
