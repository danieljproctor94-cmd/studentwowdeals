import { useDeferredValue, useEffect, useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  AlertTriangle,
  ArrowLeft,
  Check,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Cloud,
  Copy,
  Database,
  ExternalLink,
  Globe,
  Lock,
  LogOut,
  Mail,
  MapPin,
  Pencil,
  Plus,
  RotateCcw,
  Search,
  Shield,
  Sparkles,
  Tag,
  Trash2,
  X,
} from 'lucide-react';
import { CATEGORIES, DEALS as STATIC_FEATURED_DEALS } from '../data/deals';
import { getAllCatalogDeals, type SitemapDealEntry } from '../data/sitemapCatalog';
import { useApp } from '../context/AppContext';
import { useDeals } from '../hooks/useCloudData';
import {
  deleteDealInCloud,
  fetchIsCurrentUserAdmin,
  invalidateDealsCache,
  upsertDealInCloud,
} from '../lib/api';
import {
  adminRecordToDeal,
  catalogEntryToAdminRecord,
  clearAllLocalDealOverrides,
  dealToAdminRecord,
  deleteLocalDealOverride,
  getDealPathForKind,
  getLocalOverrideCounts,
  notifyDealsUpdated,
  readDealOverrideStore,
  revertLocalDealOverride,
  saveLocalDealOverride,
  type AdminDealRecord,
  type DealKind,
} from '../lib/dealOverrides';
import { resolveDealCover } from '../lib/media';
import { PartnerLogo, resolveBrandLogo } from '../components/PartnerLogo';
import type { CategoryId, DealType } from '../types/deal';

interface AdminPageProps {
  mode?: 'login' | 'dashboard';
}

type ScopeFilter = 'all' | 'featured' | 'online' | 'local' | 'uk' | 'edited';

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
  return `-- Self-contained & idempotent: safe to run in Supabase Dashboard → SQL Editor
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
  is_admin boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table public.profiles
  add column if not exists is_admin boolean not null default false;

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
    where id = auth.uid() and is_admin = true
  );
$$;

drop policy if exists "Public read deals" on public.deals;
create policy "Public read deals" on public.deals for select using (true);

drop policy if exists "Users read own profile" on public.profiles;
create policy "Users read own profile" on public.profiles for select using (auth.uid() = id);

drop policy if exists "Users insert own profile" on public.profiles;
create policy "Users insert own profile" on public.profiles for insert with check (auth.uid() = id);

drop policy if exists "Users update own profile" on public.profiles;
create policy "Users update own profile" on public.profiles for update using (auth.uid() = id);

drop policy if exists "Admins insert deals" on public.deals;
create policy "Admins insert deals" on public.deals
  for insert with check (public.is_admin_user());

drop policy if exists "Admins update deals" on public.deals;
create policy "Admins update deals" on public.deals
  for update using (public.is_admin_user()) with check (public.is_admin_user());

drop policy if exists "Admins delete deals" on public.deals;
create policy "Admins delete deals" on public.deals
  for delete using (public.is_admin_user());

-- Grant admin permissions to your signed-in account:
insert into public.profiles (id, email, is_admin)
select id, email, true
from auth.users
where lower(email) = lower('${safeEmail}')
on conflict (id) do update set is_admin = true, email = excluded.email;`;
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
    clearVerification,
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
      onSignOut={async () => {
        await clearVerification();
        navigate('/admin/login', { replace: true });
      }}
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
  onSignOut,
  pushToast,
}: {
  userId: string;
  userEmail: string;
  onSignOut: () => Promise<void>;
  pushToast: (toast: { title: string; description?: string; variant?: 'success' | 'info' | 'warning' }) => void;
}) {
  const { deals: liveDeals } = useDeals();

  const [isCloudAdmin, setIsCloudAdmin] = useState<boolean | null>(null);
  const [search, setSearch] = useState('');
  const [categoryFilter, setCategoryFilter] = useState<string>('all');
  const [scopeFilter, setScopeFilter] = useState<ScopeFilter>('all');
  const [page, setPage] = useState(1);
  const [revision, setRevision] = useState(0);

  const [editorOpen, setEditorOpen] = useState(false);
  const [isCreatingNew, setIsCreatingNew] = useState(false);
  const [draft, setDraft] = useState<AdminDealRecord>(createEmptyDealRecord);
  const [tagsText, setTagsText] = useState('');
  const [highlightsText, setHighlightsText] = useState('');
  const [termsText, setTermsText] = useState('');
  const [saving, setSaving] = useState(false);

  const [confirmDelete, setConfirmDelete] = useState<UnifiedDealRow | null>(null);
  const [showSqlModal, setShowSqlModal] = useState(false);
  const [copiedSql, setCopiedSql] = useState(false);

  const deferredSearch = useDeferredValue(search.trim().toLowerCase());

  useEffect(() => {
    let active = true;
    fetchIsCurrentUserAdmin(userId).then((res) => {
      if (active) setIsCloudAdmin(res.isAdmin);
    });
    return () => {
      active = false;
    };
  }, [userId]);

  // Build unified editable list across ALL 958+ sitemap deals + Supabase deals + custom deals
  const allRows = useMemo<UnifiedDealRow[]>(() => {
    void revision; // depend on local override changes
    const store = readDealOverrideStore();
    const deletedSet = new Set(store.deletedSlugs.map((s) => s.toLowerCase()));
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
    for (const row of allRows) {
      if (row.isFeaturedSource || row.record.featuredCode || row.record.featuredLocal) featured++;
      if (row.record.kind === 'local') local++;
      else if (row.record.kind === 'uk') uk++;
      else online++;
      if (row.isLocallyModified) edited++;
    }
    return { total: allRows.length, featured, online, local, uk, edited };
  }, [allRows]);

  const overrideCounts = useMemo(() => {
    void revision;
    return getLocalOverrideCounts();
  }, [revision]);

  const filteredRows = useMemo(() => {
    return allRows.filter((row) => {
      const r = row.record;
      if (categoryFilter !== 'all' && r.category !== categoryFilter) return false;
      if (scopeFilter === 'featured' && !row.isFeaturedSource && !r.featuredCode && !r.featuredLocal) {
        return false;
      }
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
  }, [allRows, categoryFilter, scopeFilter, deferredSearch]);

  useEffect(() => {
    setPage(1);
  }, [categoryFilter, scopeFilter, deferredSearch]);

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
    const { id, slug, brand } = row.record;
    const cloudRes = await deleteDealInCloud(id, slug);
    deleteLocalDealOverride(slug);
    invalidateDealsCache();
    notifyDealsUpdated();
    setRevision((r) => r + 1);
    setConfirmDelete(null);

    pushToast({
      title: cloudRes.ok ? `Deleted "${brand}" from Cloud` : `Hidden "${brand}" locally`,
      description: cloudRes.ok
        ? 'Removed from Supabase and hidden from the catalog.'
        : 'Hidden in this browser. Enable Cloud Sync SQL to delete from Supabase.',
      variant: cloudRes.ok ? 'success' : 'info',
    });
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
              onClick={() => setShowSqlModal(true)}
              className="inline-flex items-center gap-1.5 rounded-full border border-slate-200 bg-white px-3.5 py-2.5 text-xs font-semibold text-[#181818] transition hover:border-[#741FA2] hover:text-[#741FA2] cursor-pointer dark:border-purple-900/60 dark:bg-[#231833] dark:text-slate-200"
            >
              <Database className="h-3.5 w-3.5" />
              Cloud SQL
            </button>
            <Link
              to="/discounts"
              className="inline-flex items-center gap-1.5 rounded-full border border-slate-200 bg-white px-3.5 py-2.5 text-xs font-semibold text-[#181818] transition hover:border-[#741FA2] hover:text-[#741FA2] dark:border-purple-900/60 dark:bg-[#231833] dark:text-slate-200"
            >
              <ExternalLink className="h-3.5 w-3.5" />
              View Site
            </Link>
            <button
              type="button"
              onClick={() => void onSignOut()}
              className="inline-flex items-center gap-1.5 rounded-full border border-slate-200 bg-white px-3.5 py-2.5 text-xs font-semibold text-rose-600 transition hover:border-rose-300 hover:bg-rose-50 cursor-pointer dark:border-purple-900/60 dark:bg-[#231833] dark:text-rose-400"
            >
              <LogOut className="h-3.5 w-3.5" />
              Sign Out
            </button>
          </div>
        </div>
      </div>

      <div className="mx-auto max-w-7xl px-4 pt-6 sm:px-6 lg:px-8">
        {/* Compact KPI Summary */}
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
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
            <p className="text-xs font-medium text-slate-500 dark:text-slate-400">Online &amp; UK</p>
            <p className="mt-1 text-2xl font-bold text-[#020202] dark:text-white">
              {stats.online + stats.uk}
            </p>
          </div>
          <div className="rounded-xl border border-slate-200/80 bg-white p-4 shadow-2xs dark:border-purple-900/50 dark:bg-[#1B1226]">
            <p className="text-xs font-medium text-slate-500 dark:text-slate-400">Local In-Store</p>
            <p className="mt-1 text-2xl font-bold text-[#020202] dark:text-white">{stats.local}</p>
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
            <select
              aria-label="Filter by category"
              value={categoryFilter}
              onChange={(e) => setCategoryFilter(e.target.value)}
              className="h-10 rounded-[10px] border border-slate-200 bg-white px-3 text-sm font-medium text-[#181818] focus:border-[#741FA2] focus:outline-none dark:border-purple-900/60 dark:bg-[#231833] dark:text-slate-200"
            >
              <option value="all">All Categories</option>
              {PRIMARY_CATEGORIES.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </select>

            <select
              aria-label="Filter by deal scope"
              value={scopeFilter}
              onChange={(e) => setScopeFilter(e.target.value as ScopeFilter)}
              className="h-10 rounded-[10px] border border-slate-200 bg-white px-3 text-sm font-medium text-[#181818] focus:border-[#741FA2] focus:outline-none dark:border-purple-900/60 dark:bg-[#231833] dark:text-slate-200"
            >
              <option value="all">All Deal Types ({stats.total})</option>
              <option value="featured">Featured ({stats.featured})</option>
              <option value="online">Online Codes ({stats.online})</option>
              <option value="local">Local In-Store ({stats.local})</option>
              <option value="uk">UK Exclusive ({stats.uk})</option>
              <option value="edited">Edited / Custom ({stats.edited})</option>
            </select>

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
          <div className="flex items-center justify-between border-b border-slate-100 px-4 py-3 text-xs text-slate-500 dark:border-purple-900/40 dark:text-slate-400">
            <span>
              Showing{' '}
              <strong className="text-[#181818] dark:text-white">
                {filteredRows.length === 0 ? 0 : (safePage - 1) * PAGE_SIZE + 1}–
                {Math.min(safePage * PAGE_SIZE, filteredRows.length)}
              </strong>{' '}
              of <strong className="text-[#181818] dark:text-white">{filteredRows.length}</strong>{' '}
              deals
            </span>
            <span>Click any deal to edit title, discount, promo code, category, map location &amp; images</span>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full min-w-[780px] text-left text-sm">
              <thead>
                <tr className="border-b border-slate-100 bg-slate-50/80 text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:border-purple-900/40 dark:bg-[#150E20] dark:text-slate-400">
                  <th className="px-4 py-3">Brand &amp; Deal</th>
                  <th className="px-4 py-3">Category</th>
                  <th className="px-4 py-3">Offer / Code</th>
                  <th className="px-4 py-3">Type / Location</th>
                  <th className="px-4 py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-purple-900/40">
                {pageRows.length === 0 ? (
                  <tr>
                    <td colSpan={5} className="px-4 py-12 text-center text-sm text-slate-500">
                      No deals match your current search or filter.
                    </td>
                  </tr>
                ) : (
                  pageRows.map((row) => {
                    const r = row.record;
                    const dealPath = getDealPathForKind(r.kind, r.slug);
                    const resolvedLogo = resolveBrandLogo(r.brand, r.logoUrl);

                    return (
                      <tr
                        key={`${r.kind}-${r.slug}`}
                        className="transition hover:bg-[#FAF7FC]/80 dark:hover:bg-purple-950/30"
                      >
                        <td className="px-4 py-3">
                          <div className="flex items-center gap-3">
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
                              </div>
                              <p className="max-w-md truncate text-xs text-[#3F3F3F] dark:text-slate-300">
                                {r.title}
                              </p>
                              <Link
                                to={dealPath}
                                target="_blank"
                                rel="noreferrer"
                                className="mt-0.5 inline-flex items-center gap-1 text-[11px] text-slate-400 hover:text-[#741FA2]"
                              >
                                <span className="truncate max-w-[260px]">{dealPath}</span>
                                <ExternalLink className="h-2.5 w-2.5 shrink-0" />
                              </Link>
                            </div>
                          </div>
                        </td>

                        <td className="px-4 py-3 whitespace-nowrap">
                          <span className="inline-flex items-center gap-1 rounded-full bg-slate-100 px-2.5 py-1 text-xs font-medium text-[#181818] dark:bg-[#231833] dark:text-slate-200">
                            <Tag className="h-3 w-3 text-[#741FA2] dark:text-purple-300" />
                            {CATEGORY_LABEL_BY_ID[r.category] ?? r.category}
                          </span>
                        </td>

                        <td className="px-4 py-3 whitespace-nowrap">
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

                        <td className="px-4 py-3 whitespace-nowrap">
                          <div className="flex items-center gap-1.5 text-xs text-[#3F3F3F] dark:text-slate-300">
                            {r.kind === 'local' ? (
                              <>
                                <MapPin className="h-3.5 w-3.5 shrink-0 text-[#741FA2]" />
                                <span className="max-w-[160px] truncate">
                                  {r.location || 'In-Store Local'}
                                </span>
                              </>
                            ) : (
                              <>
                                <Globe className="h-3.5 w-3.5 shrink-0 text-slate-400" />
                                <span>{r.kind === 'uk' ? 'UK Online' : 'Online Code'}</span>
                              </>
                            )}
                          </div>
                        </td>

                        <td className="px-4 py-3 text-right whitespace-nowrap">
                          <div className="inline-flex items-center gap-1.5">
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
                    );
                  })
                )}
              </tbody>
            </table>
          </div>

          {/* Pagination */}
          {totalPages > 1 && (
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
                  <select
                    value={draft.category}
                    onChange={(e) =>
                      setDraft((prev) => ({ ...prev, category: e.target.value as CategoryId }))
                    }
                    className="mt-1.5 h-10 w-full rounded-[9px] border border-slate-200 bg-[#FAFAFA] px-2.5 text-sm text-[#181818] focus:border-[#741FA2] focus:outline-none dark:border-purple-900/60 dark:bg-[#120B1A] dark:text-white"
                  >
                    {PRIMARY_CATEGORIES.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.name}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-bold uppercase tracking-wider text-slate-600 dark:text-slate-300">
                    URL Section
                  </label>
                  <select
                    value={draft.kind}
                    onChange={(e) => {
                      const nextKind = e.target.value as DealKind;
                      setDraft((prev) => ({
                        ...prev,
                        kind: nextKind,
                        type: nextKind === 'local' ? 'local' : prev.type === 'local' ? 'code' : prev.type,
                      }));
                    }}
                    className="mt-1.5 h-10 w-full rounded-[9px] border border-slate-200 bg-[#FAFAFA] px-2.5 text-sm text-[#181818] focus:border-[#741FA2] focus:outline-none dark:border-purple-900/60 dark:bg-[#120B1A] dark:text-white"
                  >
                    <option value="online">Online (/discounts/)</option>
                    <option value="local">Local (/discount/)</option>
                    <option value="uk">UK (/uk/)</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-bold uppercase tracking-wider text-slate-600 dark:text-slate-300">
                    Deal Type
                  </label>
                  <select
                    value={draft.type}
                    onChange={(e) =>
                      setDraft((prev) => ({ ...prev, type: e.target.value as DealType }))
                    }
                    className="mt-1.5 h-10 w-full rounded-[9px] border border-slate-200 bg-[#FAFAFA] px-2.5 text-sm text-[#181818] focus:border-[#741FA2] focus:outline-none dark:border-purple-900/60 dark:bg-[#120B1A] dark:text-white"
                  >
                    {DEAL_TYPES.map((t) => (
                      <option key={t.id} value={t.id}>
                        {t.label}
                      </option>
                    ))}
                  </select>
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
      {confirmDelete && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div
            onClick={() => setConfirmDelete(null)}
            className="absolute inset-0 bg-slate-950/45 backdrop-blur-xs"
          />
          <div className="relative w-full max-w-sm rounded-2xl bg-white p-6 shadow-2xl dark:border dark:border-purple-900/50 dark:bg-[#1B1226]">
            <h3 className="text-lg font-bold text-[#020202] dark:text-white">
              Delete {confirmDelete.record.brand}?
            </h3>
            <p className="mt-2 text-sm text-[#3F3F3F] dark:text-slate-300">
              This will remove <strong>{confirmDelete.record.title}</strong> from the storefront
              listings and Supabase Cloud (if Cloud Sync is enabled).
            </p>
            <div className="mt-6 flex justify-end gap-2.5">
              <button
                type="button"
                onClick={() => setConfirmDelete(null)}
                className="rounded-full border border-slate-200 px-4 py-2 text-sm font-medium text-[#181818] cursor-pointer dark:border-purple-900/60 dark:text-slate-200"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() => void handleDeleteRow(confirmDelete)}
                className="rounded-full bg-rose-600 px-5 py-2 text-sm font-semibold text-white hover:bg-rose-700 cursor-pointer"
              >
                Delete Deal
              </button>
            </div>
          </div>
        </div>
      )}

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
              <pre className="overflow-x-auto rounded-xl bg-slate-950 p-4 text-xs leading-relaxed text-emerald-300">
                <code>{sqlSnippet}</code>
              </pre>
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
    </div>
  );
}
