import { useEffect, useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import {
  AlertTriangle,
  ArrowRight,
  Bookmark,
  Check,
  CheckCircle2,
  Clock,
  Copy,
  ExternalLink,
  Flame,
  GraduationCap,
  KeyRound,
  LayoutDashboard,
  Lock,
  LogOut,
  Mail,
  MapPin,
  Moon,
  QrCode,
  Search,
  Settings,
  ShieldCheck,
  Sparkles,
  Store,
  Sun,
  Tag,
  Unlock,
  Zap,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { useLocale } from '../hooks/useLocale';
import { useCatalogDeals } from '../hooks/useCloudData';
import { CATEGORIES } from '../data/deals';
import { resolveDealCover } from '../lib/media';
import { resolveBrandLogo } from '../components/PartnerLogo';
import { getDealPath } from '../lib/routes';
import { resolveSavedDeals } from '../lib/savedDeals';
import { trackDealEvent } from '../lib/dealAnalytics';
import { isDealAvailableInCountry } from '../lib/geoDeals';
import {
  fetchStudentRedemptions,
  SWD_BUSINESS_PORTAL_EVENT,
} from '../lib/businessPortal';
import { DealCard } from '../components/DealCard';
import { StudentEmailVerificationFlow } from '../components/StudentEmailVerificationFlow';
import { WowIdCard } from '../components/WowIdCard';
import type { Deal, InstoreRedemption } from '../types/deal';

type PortalTab = 'login-deals' | 'all-codes' | 'saved' | 'student-id';

const CLAIMED_STORAGE_KEY = 'swd-portal-claimed-codes-v1';

function readClaimedCodes(): string[] {
  try {
    const raw = localStorage.getItem(CLAIMED_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed.filter((x): x is string => typeof x === 'string') : [];
  } catch {
    return [];
  }
}

interface PortalDealCardProps {
  deal: Deal;
  locked?: boolean;
  copiedId: string | null;
  onCopyCode: (deal: Deal) => void;
  onOpenDetails: (deal: Deal) => void;
}

function PortalDealCard({
  deal,
  locked = false,
  copiedId,
  onCopyCode,
  onOpenDetails,
}: PortalDealCardProps) {
  const { isDealSaved, toggleSaveDeal } = useApp();
  const { isPl, l, t, tCategory, tBadge, tDealTitle, tDealSubtitle } = useLocale();
  const saved = isDealSaved(deal.id);
  const dealPath = l(getDealPath(deal));
  const dealKind = deal.type === 'local' ? 'local' : 'online';
  const coverUrl = resolveDealCover({
    slug: deal.slug,
    brand: deal.brand,
    title: deal.title,
    category: deal.category,
    coverUrl: deal.coverUrl,
  });
  const [coverFailed, setCoverFailed] = useState(false);
  const [logoFailed, setLogoFailed] = useState(false);
  const isCopied = copiedId === deal.id;

  return (
    <article className="swd-card-shadow group flex flex-col overflow-hidden rounded-[12px] border border-slate-200/80 bg-white transition duration-200 hover:-translate-y-0.5 hover:border-[#741FA2]/40 dark:border-purple-900/50 dark:bg-[#1B1226]">
      {/* Cover Image */}
      <div className="relative h-40 w-full overflow-hidden bg-slate-100 dark:bg-[#120B1A]">
        <img
          src={coverFailed ? '/images/deals/niche-online-retail.jpg' : coverUrl}
          alt={`${deal.brand} — ${deal.title}`}
          loading="lazy"
          decoding="async"
          onError={() => setCoverFailed(true)}
          className="h-full w-full object-cover transition duration-300 group-hover:scale-105"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-black/55 via-black/10 to-transparent" />

        <div className="absolute left-3 top-3 flex flex-wrap items-center gap-1.5">
          <span className="inline-flex items-center gap-1 rounded-full bg-[#741FA2] px-3 py-1 text-xs font-bold text-white shadow-sm">
            <Zap className="h-3.5 w-3.5 fill-current" />
            {tBadge(deal.discountBadge)}
          </span>
          {locked ? (
            <span className="inline-flex items-center gap-1 rounded-full bg-black/70 px-2.5 py-1 text-[11px] font-semibold text-white backdrop-blur-xs">
              <Lock className="h-3 w-3 text-[#00E5FF]" />
              {t('Login Exclusive', 'Tylko po zalogowaniu')}
            </span>
          ) : deal.requiresVerification ? (
            <span className="inline-flex items-center gap-1 rounded-full bg-[#23A455] px-2.5 py-1 text-[11px] font-semibold text-white shadow-sm">
              <Unlock className="h-3 w-3" />
              {t('Unlocked', 'Odblokowane')}
            </span>
          ) : (
            <span className="inline-flex items-center gap-1 rounded-full bg-black/65 px-2.5 py-1 text-[11px] font-semibold text-white backdrop-blur-xs">
              <Sparkles className="h-3 w-3 text-[#00E5FF]" />
              {t('Member Code', 'Kod dla członków')}
            </span>
          )}
        </div>

        {!locked && (
          <button
            type="button"
            onClick={() => toggleSaveDeal(deal)}
            aria-label={saved ? `Remove ${deal.brand} from saved` : `Save ${deal.brand}`}
            className={`absolute right-3 top-3 flex h-8 w-8 items-center justify-center rounded-full backdrop-blur-xs transition cursor-pointer ${
              saved
                ? 'bg-[#741FA2] text-white'
                : 'bg-white/90 text-slate-600 hover:bg-white hover:text-[#741FA2]'
            }`}
          >
            <Bookmark className={`h-4 w-4 ${saved ? 'fill-current' : ''}`} />
          </button>
        )}

        {/* Brand badge anchored bottom-left */}
        <div className="absolute bottom-3 left-3 flex items-center gap-2.5">
          {(() => {
            const resolvedLogo = resolveBrandLogo(deal.brand, deal.logoUrl);
            return resolvedLogo && !logoFailed ? (
              <div className="flex h-10 w-10 shrink-0 items-center justify-center overflow-hidden rounded-[8px] border border-white/80 bg-white p-1 shadow-sm">
                <img
                  src={resolvedLogo}
                  alt={deal.brand}
                  loading="lazy"
                  onError={() => setLogoFailed(true)}
                  className="h-full w-full object-contain"
                />
              </div>
            ) : (
              <div
                className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-[8px] text-xs font-bold shadow-sm ${deal.brandBg} ${deal.brandText}`}
              >
                {deal.brandInitials}
              </div>
            );
          })()}
          <div className="min-w-0">
            <p className="truncate text-sm font-bold text-white drop-shadow-xs">{deal.brand}</p>
            <p className="flex items-center gap-1 text-[11px] font-medium text-white/90">
              <CheckCircle2 className="h-3 w-3 text-emerald-300" />
              {deal.verifiedCount.toLocaleString()} verified
            </p>
          </div>
        </div>
      </div>

      {/* Card Body */}
      <div className="flex flex-1 flex-col p-5">
        <div className="flex items-center justify-between gap-2 text-[11px] font-semibold text-slate-500 dark:text-slate-400">
          <span className="uppercase tracking-wider text-[#741FA2] dark:text-purple-300">
            {tCategory(
              deal.category,
              CATEGORIES.find((c) => c.id === deal.category)?.shortName ?? deal.category,
            )}
          </span>
          <span className="inline-flex items-center gap-1">
            <Clock className="h-3 w-3" />
            {isPl ? `${deal.expiresInDays} dni` : `${deal.expiresInDays}d left`}
          </span>
        </div>

        <h3 className="mt-1.5 text-base font-bold leading-snug text-[#020202] dark:text-white">
          <Link to={dealPath} className="hover:text-[#741FA2] dark:hover:text-purple-300">
            {tDealTitle(deal.title, deal.brand)}
          </Link>
        </h3>

        <p className="mt-1 line-clamp-2 text-xs leading-relaxed text-[#3F3F3F] dark:text-slate-300">
          {tDealSubtitle(deal.subtitle, deal.brand)}
        </p>

        {deal.location && (
          <p className="mt-2 inline-flex items-center gap-1 text-xs font-medium text-[#741FA2] dark:text-purple-300">
            <MapPin className="h-3.5 w-3.5 shrink-0" />
            <span className="truncate">{deal.location}</span>
          </p>
        )}

        {/* Code / Action Box */}
        <div className="mt-auto pt-4">
          {locked ? (
            <div className="rounded-[10px] border border-dashed border-[#741FA2]/35 bg-[#741FA2]/[0.05] p-3 text-center dark:border-purple-500/40 dark:bg-purple-500/10">
              <div className="inline-flex items-center gap-1.5 font-mono text-xs font-bold tracking-widest text-slate-400 select-none">
                <Lock className="h-3.5 w-3.5 text-[#741FA2] dark:text-purple-300" />
                {deal.code ? '••••••••' : 'MEMBERS ONLY'}
              </div>
              <p className="mt-1 text-[11px] text-[#3F3F3F] dark:text-slate-400">
                {t(
                  'Verify your student education email to unlock',
                  'Zweryfikuj uczelniany adres e-mail, aby odblokować',
                )}
              </p>
            </div>
          ) : deal.code ? (
            <div className="space-y-2.5">
              <div className="flex items-center gap-2 rounded-[10px] border border-[#741FA2]/25 bg-[#FAF7FC] p-2 dark:border-purple-500/35 dark:bg-[#120B1A]">
                <span className="flex-1 truncate px-2 font-mono text-sm font-extrabold tracking-wider text-[#741FA2] dark:text-[#00E5FF]">
                  {deal.code}
                </span>
                <button
                  type="button"
                  onClick={() => onCopyCode(deal)}
                  className={`inline-flex shrink-0 items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-semibold transition cursor-pointer ${
                    isCopied
                      ? 'bg-[#23A455] text-white'
                      : 'bg-[#741FA2] text-white hover:bg-[#54366D]'
                  }`}
                >
                  {isCopied ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
                  {isCopied ? t('Copied!', 'Skopiowano!') : t('Copy', 'Kopiuj')}
                </button>
              </div>
              <div className="flex items-center gap-2">
                <a
                  href={deal.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  onClick={() => trackDealEvent(dealKind, deal.slug, 'click')}
                  className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-full bg-[#741FA2]/10 px-3.5 py-2 text-xs font-semibold text-[#741FA2] transition hover:bg-[#741FA2] hover:text-white dark:bg-purple-500/20 dark:text-purple-200 dark:hover:bg-[#741FA2] dark:hover:text-white"
                >
                  {isPl ? `Przejdź do ${deal.brand}` : `Shop ${deal.brand}`}
                  <ExternalLink className="h-3.5 w-3.5" />
                </a>
                <button
                  type="button"
                  onClick={() => onOpenDetails(deal)}
                  className="rounded-full border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-[#181818] transition hover:border-[#741FA2] hover:text-[#741FA2] cursor-pointer dark:border-purple-900/60 dark:bg-[#231833] dark:text-slate-200"
                >
                  {t('Details', 'Szczegóły')}
                </button>
              </div>
            </div>
          ) : (
            <div className="flex items-center gap-2">
              <a
                href={deal.url}
                target="_blank"
                rel="noopener noreferrer"
                onClick={() => trackDealEvent(dealKind, deal.slug, 'click')}
                className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-full bg-[#741FA2] px-4 py-2.5 text-xs font-semibold text-white transition hover:bg-[#54366D]"
              >
                {t('Claim Deal', 'Odbierz zniżkę')}
                <ExternalLink className="h-3.5 w-3.5" />
              </a>
              <Link
                to={dealPath}
                className="rounded-full border border-slate-200 bg-white px-3.5 py-2.5 text-xs font-semibold text-[#181818] transition hover:border-[#741FA2] hover:text-[#741FA2] dark:border-purple-900/60 dark:bg-[#231833] dark:text-slate-200"
              >
                {t('Info', 'Info')}
              </Link>
            </div>
          )}
        </div>
      </div>
    </article>
  );
}

export default function StudentPortalPage() {
  const {
    user,
    isAdmin,
    verifiedEmail,
    studentEmail,
    studentVerificationStatus,
    isStudentVerified,
    institutionName,
    wowId,
    savedIds,
    clearSavedDeals,
    sendPasswordReset,
    clearVerification,
    theme,
    toggleTheme,
    openDealModal,
    pushToast,
    countryCode,
  } = useApp();
  const { isPl, l, t, tCategory } = useLocale();

  const { entries: catalogEntries, deals } = useCatalogDeals();
  const [searchParams] = useSearchParams();
  const initialTabParam = searchParams.get('tab');

  const [activeTab, setActiveTab] = useState<PortalTab>(() =>
    initialTabParam === 'wow-id' || initialTabParam === 'student-id'
      ? 'student-id'
      : initialTabParam === 'saved'
        ? 'saved'
        : initialTabParam === 'all-codes'
          ? 'all-codes'
          : 'login-deals',
  );
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<string>('all');
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [claimedIds, setClaimedIds] = useState<string[]>(() => readClaimedCodes());
  const [editingStudentEmail, setEditingStudentEmail] = useState(false);
  const [studentRedemptions, setStudentRedemptions] = useState<InstoreRedemption[]>([]);

  useEffect(() => {
    if (initialTabParam === 'wow-id' || initialTabParam === 'student-id') {
      setActiveTab('student-id');
    }
  }, [initialTabParam]);

  useEffect(() => {
    if (!isStudentVerified || !wowId) {
      setStudentRedemptions([]);
      return;
    }
    let active = true;
    const load = () => {
      fetchStudentRedemptions(user?.id, wowId)
        .then((rows) => {
          if (active) setStudentRedemptions(rows);
        })
        .catch(() => {});
    };
    load();
    window.addEventListener(SWD_BUSINESS_PORTAL_EVENT, load);
    return () => {
      active = false;
      window.removeEventListener(SWD_BUSINESS_PORTAL_EVENT, load);
    };
  }, [isStudentVerified, user?.id, wowId]);

  const meta = (user?.user_metadata ?? {}) as {
    first_name?: string;
    last_name?: string;
    country?: string;
  };
  const firstName = meta.first_name?.trim() || '';
  const lastName = meta.last_name?.trim() || '';
  const emailPrefix = (verifiedEmail ?? '').split('@')[0] || 'Student';
  const displayName = [firstName, lastName].filter(Boolean).join(' ') || (isAdmin ? 'Admin' : emailPrefix);
  const greetingName = firstName || (isAdmin ? 'Admin' : emailPrefix);
  const userCountry = meta.country?.trim() || 'Australia';
  const avatarInitials = (() => {
    if (firstName && lastName) return `${firstName[0]}${lastName[0]}`.toUpperCase();
    if (firstName) return firstName.slice(0, 2).toUpperCase();
    return (emailPrefix.replace(/[^a-zA-Z0-9]/g, '').slice(0, 2) || 'SW').toUpperCase();
  })();

  // Exclusive Login Deals available in the user's country + global online deals
  const loginDeals = useMemo(() => {
    return deals
      .filter((d) => d.requiresVerification && isDealAvailableInCountry(d, countryCode))
      .sort((a, b) => b.verifiedCount - a.verifiedCount);
  }, [deals, countryCode]);

  // All member codes & exclusives available in the user's country + global online deals
  const allMemberCodes = useMemo(() => {
    const withCodeOrExclusive = deals.filter(
      (d) =>
        isDealAvailableInCountry(d, countryCode) &&
        (d.requiresVerification || Boolean(d.code) || d.type === 'exclusive'),
    );
    return [...withCodeOrExclusive].sort((a, b) => {
      if (a.requiresVerification !== b.requiresVerification) {
        return a.requiresVerification ? -1 : 1;
      }
      return b.verifiedCount - a.verifiedCount;
    });
  }, [deals, countryCode]);

  const savedDeals = useMemo(
    () => resolveSavedDeals(savedIds, deals, catalogEntries),
    [savedIds, deals, catalogEntries],
  );

  const activeDealList = activeTab === 'login-deals' ? loginDeals : allMemberCodes;

  const filteredPortalDeals = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return activeDealList.filter((deal) => {
      if (selectedCategory !== 'all' && deal.category !== selectedCategory) return false;
      if (!q) return true;
      return (
        deal.brand.toLowerCase().includes(q) ||
        deal.title.toLowerCase().includes(q) ||
        deal.subtitle.toLowerCase().includes(q) ||
        (deal.code?.toLowerCase().includes(q) ?? false)
      );
    });
  }, [activeDealList, selectedCategory, searchQuery]);

  const handleCopyCode = async (deal: Deal) => {
    if (!deal.code) return;
    const dealKind = deal.type === 'local' ? 'local' : 'online';
    trackDealEvent(dealKind, deal.slug, 'code_copy');

    setClaimedIds((prev) => {
      if (prev.includes(deal.id)) return prev;
      const next = [deal.id, ...prev];
      try {
        localStorage.setItem(CLAIMED_STORAGE_KEY, JSON.stringify(next));
      } catch {}
      return next;
    });

    try {
      await navigator.clipboard.writeText(deal.code);
      setCopiedId(deal.id);
      pushToast({
        title: `Copied ${deal.code}`,
        description: `Paste at ${deal.brand} checkout to save ${deal.discountBadge}.`,
        variant: 'success',
      });
      window.setTimeout(() => {
        setCopiedId((curr) => (curr === deal.id ? null : curr));
      }, 2500);
    } catch {
      pushToast({
        title: `Code: ${deal.code}`,
        description: `Use this code at ${deal.brand} checkout.`,
        variant: 'info',
      });
    }
  };

  // =========================================================================
  // STATE 1: NOT SIGNED IN -> Sleek Student Portal Gate + Locked Deals Teaser
  // =========================================================================
  if (!verifiedEmail) {
    return (
      <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
        <section className="relative overflow-hidden rounded-[16px] bg-gradient-to-br from-[#741FA2] via-[#5E1A86] to-[#3B1259] p-8 text-white shadow-xl sm:p-12">
          <div className="pointer-events-none absolute -right-24 -top-24 h-72 w-72 rounded-full bg-[#00E5FF]/20 blur-3xl" />
          <div className="pointer-events-none absolute -bottom-24 left-1/3 h-64 w-64 rounded-full bg-fuchsia-400/20 blur-3xl" />

          <div className="relative z-10 max-w-2xl">
            <span className="inline-flex items-center gap-1.5 rounded-full border border-white/25 bg-white/10 px-3.5 py-1 text-xs font-bold uppercase tracking-wider text-[#00E5FF]">
              <GraduationCap className="h-3.5 w-3.5" />
              {t('Student Login Portal', 'Panel Studenta')}
            </span>
            <h1 className="mt-4 text-3xl font-extrabold tracking-tight sm:text-5xl">
              {t(
                'Unlock Exclusive Login-Only Student Deals',
                'Odblokuj ekskluzywne zniżki dla zalogowanych studentów',
              )}
            </h1>
            <p className="mt-3 text-base leading-relaxed text-white/85">
              {t(
                'Sign in to access your personalised Student Dashboard, instant 1-click exclusive promo codes, saved watchlist, and verified Digital Student Pass.',
                'Zaloguj się, aby uzyskać dostęp do panelu studenta, szybkich kodów rabatowych, listy zapisanych okazji oraz cyfrowej karty WOW ID.',
              )}
            </p>

            <div className="mt-7 flex flex-wrap items-center gap-3">
              <Link
                to={l('/login?redirect=/student-portal')}
                className="inline-flex items-center gap-2 rounded-full bg-white px-7 py-3 text-sm font-bold text-[#741FA2] shadow-md transition hover:bg-[#00E5FF] hover:text-[#120B1A]"
              >
                {t('Log In to Portal', 'Zaloguj się do panelu')}
                <ArrowRight className="h-4 w-4" />
              </Link>
              <Link
                to={l('/join-now')}
                className="inline-flex items-center gap-2 rounded-full border-2 border-white/70 bg-white/10 px-7 py-3 text-sm font-bold text-white transition hover:bg-white hover:text-[#741FA2]"
              >
                <Sparkles className="h-4 w-4" />
                {t('Join Free (2-Step Student Signup)', 'Dołącz za darmo (rejestracja w 2 krokach)')}
              </Link>
            </div>

            <div className="mt-7 grid gap-3 text-xs text-white/90 sm:grid-cols-3">
              <div className="flex items-center gap-2 rounded-[10px] bg-white/10 px-3.5 py-2.5 backdrop-blur-xs">
                <Lock className="h-4 w-4 shrink-0 text-[#00E5FF]" />
                <span>
                  {isPl
                    ? `${loginDeals.length} ekskluzywnych ofert`
                    : `${loginDeals.length} Exclusive Login Deals`}
                </span>
              </div>
              <div className="flex items-center gap-2 rounded-[10px] bg-white/10 px-3.5 py-2.5 backdrop-blur-xs">
                <ShieldCheck className="h-4 w-4 shrink-0 text-emerald-300" />
                <span>{t('Verified Education Email Only', 'Zweryfikowany e-mail uczelniany')}</span>
              </div>
              <div className="flex items-center gap-2 rounded-[10px] bg-white/10 px-3.5 py-2.5 backdrop-blur-xs">
                <Copy className="h-4 w-4 shrink-0 text-[#00E5FF]" />
                <span>{t('Instant 1-Click Code Copy', 'Kopiowanie kodu jednym kliknięciem')}</span>
              </div>
            </div>
          </div>
        </section>

        {/* Locked Login Deals Preview */}
        <section className="mt-10">
          <div className="flex flex-wrap items-end justify-between gap-3">
            <div>
              <span className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-[#741FA2] dark:text-purple-300">
                <Lock className="h-3.5 w-3.5" />
                {t('Sneak Peek Inside the Portal', 'Podgląd ofert w panelu')}
              </span>
              <h2 className="mt-1 text-2xl font-bold text-[#020202] dark:text-white">
                {t('Exclusive Login Deals', 'Ekskluzywne oferty po zalogowaniu')} ({loginDeals.length})
              </h2>
            </div>
            <Link
              to={l('/join-now')}
              className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#741FA2] hover:underline dark:text-purple-300"
            >
              {t('Unlock all with your student email', 'Odblokuj wszystko adresem uczelnianym')}
              <ArrowRight className="h-4 w-4" />
            </Link>
          </div>

          <div className="mt-5 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {loginDeals.map((deal) => (
              <PortalDealCard
                key={deal.id}
                deal={deal}
                locked
                copiedId={null}
                onCopyCode={() => {}}
                onOpenDetails={() => {}}
              />
            ))}
          </div>
        </section>
      </div>
    );
  }

  // =========================================================================
  // STATE 2: SIGNED IN WITH REGULAR EMAIL — ACCOUNT SITS AS "NOT VERIFIED"
  // UNTIL 2-STEP EDUCATION EMAIL VERIFICATION IS CONFIRMED VIA EMAIL
  // =========================================================================
  if (!isStudentVerified) {
    return (
      <div className="mx-auto max-w-5xl px-4 py-10 sm:px-6 lg:px-8">
        <section className="swd-hero-shadow overflow-hidden rounded-[16px] border border-amber-300/70 bg-white dark:border-amber-700/50 dark:bg-[#1B1226]">
          <div className="bg-gradient-to-r from-[#741FA2] via-[#5E1A86] to-[#441566] px-6 py-6 text-white sm:px-8">
            <div className="flex flex-wrap items-start justify-between gap-4">
              <div className="max-w-2xl">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="inline-flex items-center gap-1.5 rounded-full bg-amber-400 px-3 py-1 text-xs font-extrabold uppercase tracking-wider text-amber-950 shadow-xs">
                    <AlertTriangle className="h-3.5 w-3.5" />
                    Account Status: Not Verified
                  </span>
                  <span className="inline-flex items-center gap-1 rounded-full bg-white/15 px-3 py-1 text-xs font-semibold text-[#00E5FF]">
                    <GraduationCap className="h-3.5 w-3.5" />
                    2-Step Email Verification Required
                  </span>
                </div>
                <h1 className="mt-3 text-2xl font-extrabold sm:text-3xl">
                  {studentVerificationStatus === 'pending_email'
                    ? 'Confirm Your Student Email to Unlock Login Deals'
                    : 'Your Account Is Not Verified — Please Try Again'}
                </h1>
                <p className="mt-1.5 text-sm leading-relaxed text-white/85">
                  You&apos;re signed in as <strong>{verifiedEmail}</strong>, but your student
                  education email has not been confirmed via 2-step email verification yet. Complete
                  verification below to unlock all {loginDeals.length} exclusive login deals.
                </p>
              </div>
              <button
                type="button"
                onClick={() => void clearVerification()}
                className="inline-flex items-center gap-1.5 rounded-full border border-white/30 bg-white/10 px-4 py-2 text-xs font-semibold text-white transition hover:bg-white/20 cursor-pointer"
              >
                <LogOut className="h-3.5 w-3.5" />
                Sign Out
              </button>
            </div>
          </div>

          <div className="p-6 sm:p-8">
            <StudentEmailVerificationFlow />
          </div>
        </section>

        {/* Preview of Locked Login Deals Waiting to Unlock */}
        <section className="mt-9">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="text-lg font-bold text-[#020202] dark:text-white">
              Locked Until Verified ({loginDeals.length} Exclusive Login Deals)
            </h2>
            <span className="inline-flex items-center gap-1.5 rounded-full bg-amber-100 px-3 py-1 text-xs font-bold text-amber-800 dark:bg-amber-950/60 dark:text-amber-300">
              <Lock className="h-3.5 w-3.5" />
              Not Verified
            </span>
          </div>
          <div className="mt-4 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {loginDeals.map((deal) => (
              <PortalDealCard
                key={deal.id}
                deal={deal}
                locked
                copiedId={null}
                onCopyCode={() => {}}
                onOpenDetails={() => {}}
              />
            ))}
          </div>
        </section>
      </div>
    );
  }

  // =========================================================================
  // STATE 3: VERIFIED STUDENT LOGIN PORTAL DASHBOARD
  // =========================================================================
  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
      {/* Top Hero Welcome Banner */}
      <section className="relative overflow-hidden rounded-[16px] bg-gradient-to-br from-[#741FA2] via-[#5E1A86] to-[#391255] p-6 text-white shadow-lg sm:p-8">
        <div className="pointer-events-none absolute -right-16 -top-20 h-64 w-64 rounded-full bg-[#00E5FF]/20 blur-3xl" />
        <div className="pointer-events-none absolute -bottom-24 right-1/4 h-56 w-56 rounded-full bg-fuchsia-400/20 blur-3xl" />

        <div className="relative z-10 flex flex-col gap-6 lg:flex-row lg:items-center lg:justify-between">
          <div className="flex items-start gap-4 sm:items-center">
            <div className="relative flex h-16 w-16 shrink-0 items-center justify-center rounded-2xl border-2 border-white/30 bg-white/15 text-xl font-extrabold text-white shadow-md backdrop-blur-xs">
              {avatarInitials}
              <span
                title="Verified Student"
                className="absolute -bottom-1 -right-1 flex h-6 w-6 items-center justify-center rounded-full bg-[#23A455] text-white ring-2 ring-[#5E1A86]"
              >
                <Check className="h-3.5 w-3.5" />
              </span>
            </div>

            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <span className="inline-flex items-center gap-1 rounded-full bg-emerald-400/20 px-2.5 py-0.5 text-[11px] font-bold text-emerald-200 ring-1 ring-emerald-300/35">
                  <ShieldCheck className="h-3.5 w-3.5" />
                  {isAdmin && !studentEmail ? 'Admin Preview Access' : 'Verified Student Member'}
                </span>
                {institutionName && (
                  <span className="inline-flex items-center gap-1 rounded-full bg-white/15 px-2.5 py-0.5 text-[11px] font-semibold text-white">
                    <GraduationCap className="h-3.5 w-3.5 text-[#00E5FF]" />
                    {institutionName}
                  </span>
                )}
              </div>

              <h1 className="mt-1.5 text-2xl font-extrabold tracking-tight sm:text-3xl">
                {t('Welcome back', 'Witaj ponownie')}, {greetingName}!
              </h1>
              <p className="mt-1 text-xs text-white/80 sm:text-sm">
                {t('Account:', 'Konto:')} <strong className="text-white">{verifiedEmail}</strong>
                {studentEmail && studentEmail !== verifiedEmail && (
                  <>
                    {' '}
                    &middot; {t('Student Email:', 'E-mail studenta:')}{' '}
                    <strong className="text-[#00E5FF]">{studentEmail}</strong>
                  </>
                )}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            {wowId && (
              <button
                type="button"
                onClick={() => setActiveTab('student-id')}
                className="inline-flex items-center gap-1.5 rounded-full bg-[#00E5FF] px-4 py-2.5 text-xs font-extrabold text-[#120B1A] shadow-xs transition hover:bg-white cursor-pointer"
              >
                <QrCode className="h-4 w-4" />
                {t('My WOW ID', 'Moje WOW ID')} ({wowId})
              </button>
            )}
            {isAdmin && (
              <Link
                to="/admin"
                className="inline-flex items-center gap-1.5 rounded-full border border-white/30 bg-white/15 px-4 py-2.5 text-xs font-bold text-white shadow-xs transition hover:bg-white hover:text-[#741FA2]"
              >
                <LayoutDashboard className="h-4 w-4" />
                Manage Deals
              </Link>
            )}
            <Link
              to={l('/discounts')}
              className="inline-flex items-center gap-1.5 rounded-full bg-white px-4 py-2.5 text-xs font-bold text-[#741FA2] shadow-xs transition hover:bg-[#FAF7FC]"
            >
              <Flame className="h-4 w-4" />
              {t('All 950+ Deals', 'Wszystkie zniżki')}
            </Link>
            <Link
              to={l('/my-account')}
              className="inline-flex items-center gap-1.5 rounded-full border border-white/30 bg-white/10 px-4 py-2.5 text-xs font-semibold text-white transition hover:bg-white/20"
            >
              <Settings className="h-4 w-4" />
              {t('Settings', 'Ustawienia')}
            </Link>
            <button
              type="button"
              onClick={() => void clearVerification()}
              className="inline-flex items-center gap-1.5 rounded-full border border-white/25 bg-white/5 px-4 py-2.5 text-xs font-semibold text-white/90 transition hover:bg-rose-500/30 hover:text-white cursor-pointer"
            >
              <LogOut className="h-4 w-4" />
              {t('Sign Out', 'Wyloguj się')}
            </button>
          </div>
        </div>
      </section>

      {/* 4 KPI Stat Cards */}
      <section className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <button
          type="button"
          onClick={() => setActiveTab('login-deals')}
          className="swd-card-shadow flex min-w-0 max-w-full items-center gap-4 overflow-hidden rounded-[12px] border border-slate-200/80 bg-white p-5 text-left transition hover:border-[#741FA2]/40 cursor-pointer dark:border-purple-900/50 dark:bg-[#1B1226]"
        >
          <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-[#741FA2]/10 text-[#741FA2] dark:bg-purple-500/20 dark:text-purple-200">
            <Unlock className="h-6 w-6" />
          </span>
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
              {t('Login Deals Unlocked', 'Odblokowane oferty')}
            </p>
            <p className="mt-0.5 text-2xl font-extrabold text-[#020202] dark:text-white">
              {loginDeals.length}
            </p>
          </div>
        </button>

        <button
          type="button"
          onClick={() => setActiveTab('all-codes')}
          className="swd-card-shadow flex min-w-0 max-w-full items-center gap-4 overflow-hidden rounded-[12px] border border-slate-200/80 bg-white p-5 text-left transition hover:border-[#741FA2]/40 cursor-pointer dark:border-purple-900/50 dark:bg-[#1B1226]"
        >
          <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-sky-500/12 text-sky-600 dark:bg-sky-500/20 dark:text-sky-300">
            <Tag className="h-6 w-6" />
          </span>
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
              {t('Codes Claimed', 'Skopiowane kody')}
            </p>
            <p className="mt-0.5 text-2xl font-extrabold text-[#020202] dark:text-white">
              {claimedIds.length}
            </p>
          </div>
        </button>

        <button
          type="button"
          onClick={() => setActiveTab('saved')}
          className="swd-card-shadow flex min-w-0 max-w-full items-center gap-4 overflow-hidden rounded-[12px] border border-slate-200/80 bg-white p-5 text-left transition hover:border-[#741FA2]/40 cursor-pointer dark:border-purple-900/50 dark:bg-[#1B1226]"
        >
          <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-amber-500/12 text-amber-600 dark:bg-amber-500/20 dark:text-amber-300">
            <Bookmark className="h-6 w-6" />
          </span>
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
              {t('Saved Watchlist', 'Zapisane okazje')}
            </p>
            <p className="mt-0.5 text-2xl font-extrabold text-[#020202] dark:text-white">
              {savedDeals.length}
            </p>
          </div>
        </button>

        <button
          type="button"
          onClick={() => setActiveTab('student-id')}
          className="swd-card-shadow flex min-w-0 max-w-full items-center gap-4 overflow-hidden rounded-[12px] border border-[#741FA2]/25 bg-white p-5 text-left transition hover:border-[#741FA2] cursor-pointer dark:border-purple-700/60 dark:bg-[#1B1226]"
        >
          <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-emerald-500/12 text-[#23A455] dark:bg-emerald-500/20 dark:text-emerald-300">
            <QrCode className="h-6 w-6" />
          </span>
          <div className="min-w-0">
            <p className="text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
              {t('In-Store WOW ID', 'Karta WOW ID')}
            </p>
            <p className="mt-0.5 truncate font-mono text-base font-extrabold text-[#741FA2] dark:text-[#00E5FF]">
              {wowId ?? t('Active', 'Aktywna')}
            </p>
          </div>
        </button>
      </section>

      {/* Dashboard Tab Navigation */}
      <div className="mt-8 flex flex-wrap items-center justify-between gap-4 border-b border-slate-200/80 pb-4 dark:border-purple-900/50">
        <div className="flex flex-wrap items-center gap-2" role="tablist">
          {(
            [
              {
                id: 'login-deals' as const,
                label: t('Exclusive Login Deals', 'Ekskluzywne oferty'),
                count: loginDeals.length,
                icon: Lock,
              },
              {
                id: 'all-codes' as const,
                label: t('All Member Codes', 'Wszystkie kody'),
                count: allMemberCodes.length,
                icon: Sparkles,
              },
              {
                id: 'saved' as const,
                label: t('Saved Watchlist', 'Zapisane'),
                count: savedDeals.length,
                icon: Bookmark,
              },
              {
                id: 'student-id' as const,
                label: t('WOW ID & QR Pass', 'Karta QR WOW ID'),
                icon: QrCode,
              },
            ]
          ).map((tab) => {
            const Icon = tab.icon;
            const active = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setActiveTab(tab.id)}
                className={`inline-flex items-center gap-2 rounded-full px-4 py-2 text-xs font-bold transition cursor-pointer sm:text-sm ${
                  active
                    ? 'bg-[#741FA2] text-white shadow-sm'
                    : 'border border-slate-200 bg-white text-[#181818] hover:border-[#741FA2]/40 hover:text-[#741FA2] dark:border-purple-900/60 dark:bg-[#1B1226] dark:text-slate-200'
                }`}
              >
                <Icon className="h-4 w-4" />
                <span>{tab.label}</span>
                {typeof tab.count === 'number' && (
                  <span
                    className={`rounded-full px-2 py-0.5 text-[11px] font-bold ${
                      active
                        ? 'bg-white/20 text-white'
                        : 'bg-[#741FA2]/10 text-[#741FA2] dark:bg-purple-500/20 dark:text-purple-200'
                    }`}
                  >
                    {tab.count}
                  </span>
                )}
              </button>
            );
          })}
        </div>
      </div>

      {/* TAB 1 & TAB 2: Exclusive Login Deals / All Member Codes */}
      {(activeTab === 'login-deals' || activeTab === 'all-codes') && (
        <section className="mt-6">
          <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <h2 className="text-xl font-bold text-[#020202] dark:text-white">
                {activeTab === 'login-deals'
                  ? t('Unlocked Login-Only Student Deals', 'Odblokowane oferty dla zalogowanych')
                  : t('All Verified Student Codes & Exclusives', 'Wszystkie zweryfikowane kody studenckie')}
              </h2>
              <p className="mt-0.5 text-sm text-[#3F3F3F] dark:text-slate-300">
                {activeTab === 'login-deals'
                  ? t(
                      'These member-only student codes are exclusively unlocked for verified students in your portal.',
                      'Te kody rabatowe są odblokowane wyłącznie dla zweryfikowanych studentów w Twoim panelu.',
                    )
                  : t(
                      'Copy any student promo code in one click and head straight to checkout.',
                      'Skopiuj dowolny kod jednym kliknięciem i przejdź prosto do sklepu.',
                    )}
              </p>
            </div>

            <div className="relative w-full sm:w-72">
              <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <input
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder={t('Search brands or codes...', 'Szukaj marek lub kodów...')}
                aria-label={t('Search portal deals', 'Szukaj ofert w panelu')}
                className="h-10 w-full rounded-full border border-[#A2A2A2]/35 bg-white pl-10 pr-4 text-sm text-[#181818] focus:border-[#741FA2] focus:outline-none dark:border-purple-900/60 dark:bg-[#1B1226] dark:text-white"
              />
            </div>
          </div>

          {/* Category Filter Pills */}
          <div className="mt-4 flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => setSelectedCategory('all')}
              className={`rounded-full px-3.5 py-1.5 text-xs font-semibold transition cursor-pointer ${
                selectedCategory === 'all'
                  ? 'bg-[#741FA2] text-white shadow-xs'
                  : 'border border-slate-200 bg-white text-[#181818] hover:border-[#741FA2] hover:text-[#741FA2] dark:border-purple-900/60 dark:bg-[#1B1226] dark:text-slate-200'
              }`}
            >
              {t('All Categories', 'Wszystkie kategorie')} ({activeDealList.length})
            </button>
            {CATEGORIES.map((cat) => {
              const count = activeDealList.filter((d) => d.category === cat.id).length;
              if (count === 0) return null;
              const active = selectedCategory === cat.id;
              return (
                <button
                  key={cat.id}
                  type="button"
                  onClick={() => setSelectedCategory(cat.id)}
                  className={`rounded-full px-3.5 py-1.5 text-xs font-semibold transition cursor-pointer ${
                    active
                      ? 'bg-[#741FA2] text-white shadow-xs'
                      : 'border border-slate-200 bg-white text-[#181818] hover:border-[#741FA2] hover:text-[#741FA2] dark:border-purple-900/60 dark:bg-[#1B1226] dark:text-slate-200'
                  }`}
                >
                  {tCategory(cat.id, cat.name)} ({count})
                </button>
              );
            })}
          </div>

          {filteredPortalDeals.length > 0 ? (
            <div className="mt-6 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
              {filteredPortalDeals.map((deal) => (
                <PortalDealCard
                  key={deal.id}
                  deal={deal}
                  copiedId={copiedId}
                  onCopyCode={(d) => void handleCopyCode(d)}
                  onOpenDetails={openDealModal}
                />
              ))}
            </div>
          ) : (
            <div className="swd-card-shadow mt-8 rounded-[12px] border border-slate-200/80 bg-white p-10 text-center dark:border-purple-900/50 dark:bg-[#1B1226]">
              <Search className="mx-auto h-9 w-9 text-[#741FA2]/40" />
              <h3 className="mt-3 text-base font-bold text-[#020202] dark:text-white">
                No matching portal deals
              </h3>
              <p className="mt-1 text-sm text-[#3F3F3F] dark:text-slate-300">
                Try clearing your search or switching to All Categories.
              </p>
              <button
                type="button"
                onClick={() => {
                  setSearchQuery('');
                  setSelectedCategory('all');
                }}
                className="mt-4 rounded-full bg-[#741FA2] px-5 py-2 text-xs font-semibold text-white transition hover:bg-[#54366D] cursor-pointer"
              >
                Reset Filters
              </button>
            </div>
          )}
        </section>
      )}

      {/* TAB 3: Saved Watchlist */}
      {activeTab === 'saved' && (
        <section className="mt-6">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="text-xl font-bold text-[#020202] dark:text-white">
                Your Saved Deals ({savedDeals.length})
              </h2>
              <p className="mt-0.5 text-sm text-[#3F3F3F] dark:text-slate-300">
                Bookmarked student discounts synced to your account.
              </p>
            </div>
            {savedDeals.length > 0 && (
              <button
                type="button"
                onClick={clearSavedDeals}
                className="rounded-full border border-slate-200 bg-white px-4 py-2 text-xs font-semibold text-slate-600 transition hover:border-rose-300 hover:bg-rose-50 hover:text-rose-600 cursor-pointer dark:border-purple-900/60 dark:bg-[#231833] dark:text-slate-300"
              >
                Clear Watchlist
              </button>
            )}
          </div>

          {savedDeals.length > 0 ? (
            <div className="mt-6 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
              {savedDeals.map((deal) => (
                <DealCard key={deal.id} deal={deal} />
              ))}
            </div>
          ) : (
            <div className="swd-card-shadow mt-8 rounded-[12px] border border-slate-200/80 bg-white p-12 text-center dark:border-purple-900/50 dark:bg-[#1B1226]">
              <Bookmark className="mx-auto h-10 w-10 text-[#741FA2]/40" />
              <h3 className="mt-4 text-lg font-bold text-[#020202] dark:text-white">
                No saved deals yet
              </h3>
              <p className="mt-1 text-sm text-[#3F3F3F] dark:text-slate-300">
                Click the bookmark icon on any deal in the portal or directory to save it here.
              </p>
              <button
                type="button"
                onClick={() => setActiveTab('login-deals')}
                className="mt-5 inline-flex items-center gap-2 rounded-full bg-[#741FA2] px-6 py-2.5 text-sm font-semibold text-white transition hover:bg-[#54366D] cursor-pointer"
              >
                Explore Login Deals
                <ArrowRight className="h-4 w-4" />
              </button>
            </div>
          )}
        </section>
      )}

      {/* TAB 4: WOW ID QR Pass, In-Store Redemptions & Verified Emails */}
      {activeTab === 'student-id' && (
        <section className="mt-6 grid gap-6 lg:grid-cols-12">
          {/* Interactive Scannable WOW ID QR Card (with NFC Coming Soon) */}
          <div className="lg:col-span-5">
            <WowIdCard
              wowId={wowId}
              isVerified={isStudentVerified}
              displayName={displayName}
              institutionName={institutionName}
              studentEmail={studentEmail ?? verifiedEmail}
              countryCode={countryCode}
              userCountry={userCountry}
              avatarInitials={avatarInitials}
            />
          </div>

          {/* Right Column: Account & Email Verification Details + In-Store Redemptions */}
          <div className="space-y-6 lg:col-span-7">
            <div className="swd-card-shadow rounded-[14px] border border-slate-200/80 bg-white p-6 dark:border-purple-900/50 dark:bg-[#1B1226]">
              <h2 className="text-lg font-bold text-[#020202] dark:text-white">
                Account &amp; Verification Details
              </h2>
              <p className="mt-1 text-xs text-[#3F3F3F] dark:text-slate-400">
                Your regular email is used for login, while your verified education email unlocks
                exclusive student deals and activates your in-store WOW ID QR pass.
              </p>

              <div className="mt-5 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2 rounded-[10px] border border-slate-200/80 bg-[#FAFAFA] px-4 py-3 dark:border-purple-900/50 dark:bg-[#120B1A]">
                  <div className="flex items-center gap-3 min-w-0">
                    <Mail className="h-4 w-4 shrink-0 text-[#741FA2] dark:text-purple-300" />
                    <div className="min-w-0">
                      <p className="text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                        Login Email (Regular)
                      </p>
                      <p className="truncate text-sm font-semibold text-[#020202] dark:text-white">
                        {verifiedEmail}
                      </p>
                    </div>
                  </div>
                  <span className="rounded-full bg-slate-200/70 px-2.5 py-0.5 text-[11px] font-semibold text-slate-700 dark:bg-purple-900/50 dark:text-slate-200">
                    Primary Login
                  </span>
                </div>

                <div className="rounded-[10px] border border-emerald-200/90 bg-emerald-50/60 px-4 py-3 dark:border-emerald-900/50 dark:bg-emerald-950/25">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-3 min-w-0">
                      <GraduationCap className="h-4 w-4 shrink-0 text-[#23A455] dark:text-emerald-300" />
                      <div className="min-w-0">
                        <p className="text-[11px] font-bold uppercase tracking-wider text-emerald-700 dark:text-emerald-300">
                          Verified Education Email
                        </p>
                        <p className="truncate text-sm font-semibold text-[#020202] dark:text-white">
                          {studentEmail ?? (isAdmin ? 'Admin access enabled' : 'Not set')}
                        </p>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => setEditingStudentEmail((prev) => !prev)}
                      className="rounded-full border border-[#741FA2]/30 bg-white px-3 py-1 text-xs font-semibold text-[#741FA2] transition hover:bg-[#741FA2]/8 cursor-pointer dark:bg-[#1B1226] dark:text-purple-200"
                    >
                      {editingStudentEmail ? 'Cancel' : 'Change Student Email'}
                    </button>
                  </div>

                  {editingStudentEmail && (
                    <div className="mt-4 border-t border-emerald-200/70 pt-4 dark:border-emerald-900/40">
                      <StudentEmailVerificationFlow
                        compact
                        heading="Verify a new official education email via 2-step email confirmation:"
                        onVerified={() => setEditingStudentEmail(false)}
                      />
                    </div>
                  )}
                </div>
              </div>

              {/* Quick Settings Actions */}
              <div className="mt-6 flex flex-wrap items-center gap-2.5 border-t border-slate-100 pt-5 dark:border-purple-900/40">
                <Link
                  to={l('/my-account')}
                  className="inline-flex items-center gap-1.5 rounded-full bg-[#741FA2] px-4 py-2 text-xs font-semibold text-white transition hover:bg-[#54366D]"
                >
                  <Settings className="h-3.5 w-3.5" />
                  {t('Edit Profile', 'Edytuj profil')}
                </Link>
                <button
                  type="button"
                  onClick={toggleTheme}
                  className="inline-flex items-center gap-1.5 rounded-full border border-slate-200 bg-white px-4 py-2 text-xs font-semibold text-[#181818] transition hover:border-[#741FA2] hover:text-[#741FA2] cursor-pointer dark:border-purple-900/60 dark:bg-[#231833] dark:text-slate-200"
                >
                  {theme === 'dark' ? (
                    <Sun className="h-3.5 w-3.5" />
                  ) : (
                    <Moon className="h-3.5 w-3.5" />
                  )}
                  {theme === 'dark' ? 'Light Mode' : 'Dark Mode'}
                </button>
                {user && (
                  <button
                    type="button"
                    onClick={() => void sendPasswordReset(verifiedEmail)}
                    className="inline-flex items-center gap-1.5 rounded-full border border-slate-200 bg-white px-4 py-2 text-xs font-semibold text-[#181818] transition hover:border-[#741FA2] hover:text-[#741FA2] cursor-pointer dark:border-purple-900/60 dark:bg-[#231833] dark:text-slate-200"
                  >
                    <KeyRound className="h-3.5 w-3.5" />
                    Reset Password
                  </button>
                )}
              </div>
            </div>

            {/* In-Store WOW ID Redemption History */}
            <div className="swd-card-shadow rounded-[14px] border border-slate-200/80 bg-white p-6 dark:border-purple-900/50 dark:bg-[#1B1226]">
              <div className="flex items-center justify-between gap-2">
                <div>
                  <h3 className="flex items-center gap-2 text-base font-bold text-[#020202] dark:text-white">
                    <Store className="h-4 w-4 text-[#741FA2] dark:text-purple-300" />
                    In-Store WOW ID Redemptions ({studentRedemptions.length})
                  </h3>
                  <p className="mt-0.5 text-xs text-[#3F3F3F] dark:text-slate-400">
                    Tracked automatically whenever a partner business scans your WOW ID QR code.
                  </p>
                </div>
                <Link
                  to={l('/local-deals')}
                  className="text-xs font-semibold text-[#741FA2] hover:underline dark:text-purple-300"
                >
                  {t('Find Local Deals', 'Znajdź lokalne zniżki')} &rarr;
                </Link>
              </div>

              {studentRedemptions.length > 0 ? (
                <div className="mt-4 divide-y divide-slate-100 dark:divide-purple-900/40">
                  {studentRedemptions.slice(0, 8).map((r) => (
                    <div
                      key={r.id}
                      className="flex flex-wrap items-center justify-between gap-2 py-3 text-xs"
                    >
                      <div className="min-w-0">
                        <p className="font-bold text-[#020202] dark:text-white">{r.dealTitle}</p>
                        <p className="text-slate-500 dark:text-slate-400">
                          {r.businessName} &middot;{' '}
                          {new Date(r.redeemedAt).toLocaleString('en-AU', {
                            day: 'numeric',
                            month: 'short',
                            hour: '2-digit',
                            minute: '2-digit',
                          })}
                        </p>
                      </div>
                      <span className="rounded-full bg-emerald-50 px-2.5 py-1 text-[11px] font-bold text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300">
                        {r.discountBadge}
                      </span>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="mt-4 rounded-xl border border-dashed border-slate-200 bg-[#FAFAFA] p-5 text-center dark:border-purple-900/50 dark:bg-[#120B1A]">
                  <p className="text-xs font-semibold text-[#181818] dark:text-slate-200">
                    No in-store scans yet
                  </p>
                  <p className="mt-1 text-[11px] text-slate-500 dark:text-slate-400">
                    Visit any participating local partner and show your WOW ID QR code at checkout.
                  </p>
                </div>
              )}
            </div>
          </div>
        </section>
      )}
    </div>
  );
}
