import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  AlertTriangle,
  ArrowRight,
  BarChart3,
  Briefcase,
  Check,
  CheckCircle2,
  Clock,
  Copy,
  Database,
  Download,
  ExternalLink,
  Eye,
  FileEdit,
  GraduationCap,
  Lock,
  LogOut,
  Mail,
  MapPin,
  MousePointerClick,
  Pencil,
  Plus,
  QrCode,
  RefreshCw,
  Send,
  ShieldCheck,
  Sparkles,
  Store,
  Users,
  X,
  XCircle,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { useCatalogDeals } from '../hooks/useCloudData';
import { CATEGORIES } from '../data/deals';
import {
  buildWowIdAndBusinessSqlSnippet,
  fetchBusinessAssignments,
  fetchBusinessRedemptions,
  fetchDealEditRequests,
  redeemStudentWowId,
  submitBusinessDealEditRequest,
  SWD_BUSINESS_PORTAL_EVENT,
} from '../lib/businessPortal';
import {
  fetchAllDealAnalytics,
  getAnalyticsForDeal,
  getLastNDaysKeys,
  getLocalDateKey,
  type DealAnalyticsStats,
} from '../lib/dealAnalytics';
import { getDealPath } from '../lib/routes';
import { QrScannerPanel } from '../components/QrScannerPanel';
import { ThemedSelect } from '../components/ThemedSelect';
import type {
  BusinessDealAssignment,
  BusinessDealEditRequest,
  CategoryId,
  Deal,
  InstoreRedemption,
  ProposedDealChanges,
  RedemptionMethod,
} from '../types/deal';

interface BusinessPortalPageProps {
  mode?: 'login' | 'dashboard';
}

type BusinessTab = 'scanner' | 'deals' | 'stats';

function formatRelativeTime(iso: string): string {
  const ts = Date.parse(iso);
  if (Number.isNaN(ts)) return 'Just now';
  const diffMins = Math.max(0, Math.floor((Date.now() - ts) / 60000));
  if (diffMins < 1) return 'Just now';
  if (diffMins < 60) return `${diffMins}m ago`;
  const diffHours = Math.floor(diffMins / 60);
  if (diffHours < 24) return `${diffHours}h ago`;
  return new Date(ts).toLocaleDateString('en-AU', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });
}

function slugify(input: string): string {
  return input
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 72);
}

export default function BusinessPortalPage({ mode = 'dashboard' }: BusinessPortalPageProps) {
  const {
    user,
    userRole,
    isAdmin,
    verifiedEmail,
    signInWithSupabase,
    sendMagicLink,
    sendPasswordReset,
    clearVerification,
    pushToast,
  } = useApp();
  const { deals, entries: catalogEntries } = useCatalogDeals();

  const isAuthorisedBusiness = Boolean(verifiedEmail && (userRole === 'business' || isAdmin));

  // Login gate state
  const [loginEmail, setLoginEmail] = useState('');
  const [loginPassword, setLoginPassword] = useState('');
  const [loginLoading, setLoginLoading] = useState(false);
  const [loginError, setLoginError] = useState('');

  // Dashboard state
  const [activeTab, setActiveTab] = useState<BusinessTab>('scanner');
  const [assignments, setAssignments] = useState<BusinessDealAssignment[]>([]);
  const [editRequests, setEditRequests] = useState<BusinessDealEditRequest[]>([]);
  const [redemptions, setRedemptions] = useState<InstoreRedemption[]>([]);
  const [analyticsMap, setAnalyticsMap] = useState<Record<string, DealAnalyticsStats>>({});
  const [cloudReady, setCloudReady] = useState<boolean | null>(null);
  const [loadingData, setLoadingData] = useState(false);

  // Scanner state
  const [selectedDealSlug, setSelectedDealSlug] = useState<string>('');
  const [redeemProcessing, setRedeemProcessing] = useState(false);
  const [lastScanResult, setLastScanResult] = useState<{
    ok: boolean;
    message: string;
    redemption?: InstoreRedemption;
    cloudVerified?: boolean;
  } | null>(null);

  // Request Edit / New Deal Modal state
  const [editModalOpen, setEditModalOpen] = useState(false);
  const [editMode, setEditMode] = useState<'edit' | 'new_deal'>('edit');
  const [editingDeal, setEditingDeal] = useState<Deal | null>(null);
  const [draftBrand, setDraftBrand] = useState('');
  const [draftTitle, setDraftTitle] = useState('');
  const [draftBadge, setDraftBadge] = useState('');
  const [draftSubtitle, setDraftSubtitle] = useState('');
  const [draftLocation, setDraftLocation] = useState('');
  const [draftCategory, setDraftCategory] = useState<CategoryId>('food-drink');
  const [draftTerms, setDraftTerms] = useState('');
  const [draftHighlights, setDraftHighlights] = useState('');
  const [draftSummary, setDraftSummary] = useState('');
  const [submittingEdit, setSubmittingEdit] = useState(false);

  // Admin Cloud SQL modal
  const [showSqlModal, setShowSqlModal] = useState(false);
  const [copiedSql, setCopiedSql] = useState(false);

  const meta = (user?.user_metadata ?? {}) as {
    first_name?: string;
    last_name?: string;
  };
  const businessDisplayName =
    [meta.first_name, meta.last_name].filter(Boolean).join(' ').trim() ||
    (verifiedEmail ?? '').split('@')[0] ||
    'Business Partner';

  const loadPortalData = useCallback(async () => {
    if (!isAuthorisedBusiness || !user?.id) return;
    setLoadingData(true);
    try {
      const [assignRes, reqRes, redeemRes, analyticsRes] = await Promise.all([
        fetchBusinessAssignments(isAdmin ? undefined : user.id),
        fetchDealEditRequests(isAdmin ? undefined : { businessUserId: user.id }),
        fetchBusinessRedemptions(isAdmin ? undefined : user.id),
        fetchAllDealAnalytics(),
      ]);
      setAssignments(assignRes.assignments);
      setEditRequests(reqRes.requests);
      setRedemptions(redeemRes.redemptions);
      setAnalyticsMap(analyticsRes.statsByKey);
      setCloudReady(assignRes.cloudReady && reqRes.cloudReady && redeemRes.cloudReady);
    } finally {
      setLoadingData(false);
    }
  }, [isAuthorisedBusiness, isAdmin, user?.id]);

  useEffect(() => {
    void loadPortalData();
    const onUpdate = () => void loadPortalData();
    window.addEventListener(SWD_BUSINESS_PORTAL_EVENT, onUpdate);
    return () => window.removeEventListener(SWD_BUSINESS_PORTAL_EVENT, onUpdate);
  }, [loadPortalData]);

  // All local/in-store deals available in catalog
  const allLocalDeals = useMemo<Deal[]>(() => {
    const bySlug = new Map<string, Deal>();
    for (const d of deals) {
      if (d.type === 'local' || d.featuredLocal) {
        bySlug.set(d.slug.toLowerCase(), d);
      }
    }
    for (const entry of catalogEntries) {
      if (entry.kind !== 'local') continue;
      const key = entry.slug.toLowerCase();
      if (bySlug.has(key)) continue;
      bySlug.set(key, {
        id: `local-${key}`,
        slug: entry.slug,
        brand: entry.brand,
        brandInitials: entry.brand.slice(0, 2).toUpperCase(),
        brandBg: 'bg-[#741FA2]',
        brandText: 'text-white',
        logoUrl: entry.logoUrl,
        location: entry.location,
        title: entry.title,
        subtitle: `In-store student discount at ${entry.brand}.`,
        discountBadge: entry.discountBadge,
        discountValue: 15,
        category: entry.category,
        type: 'local',
        url: entry.path || `/discount/${entry.slug}`,
        featuredLocal: true,
        verifiedCount: 120,
        expiresInDays: 30,
        requiresVerification: false,
        terms: ['Valid student WOW ID must be scanned at checkout.'],
        highlights: [`In-store offer at ${entry.brand}`],
      });
    }
    return Array.from(bySlug.values());
  }, [deals, catalogEntries]);

  // Deals managed by this business (or all local deals if Admin is previewing without specific assignments)
  const managedDeals = useMemo<Deal[]>(() => {
    const myAssignments = isAdmin
      ? assignments
      : assignments.filter((a) => a.businessUserId === user?.id);

    if (myAssignments.length > 0) {
      const slugSet = new Set(myAssignments.map((a) => a.dealSlug.toLowerCase()));
      const matched: Deal[] = [];
      for (const a of myAssignments) {
        const found =
          deals.find((d) => d.slug.toLowerCase() === a.dealSlug.toLowerCase()) ??
          allLocalDeals.find((d) => d.slug.toLowerCase() === a.dealSlug.toLowerCase());
        if (found) {
          matched.push(found);
        } else {
          matched.push({
            id: `assigned-${a.dealSlug}`,
            slug: a.dealSlug,
            brand: a.dealBrand,
            brandInitials: a.dealBrand.slice(0, 2).toUpperCase(),
            brandBg: 'bg-[#741FA2]',
            brandText: 'text-white',
            title: a.dealTitle,
            subtitle: `Managed in-store student offer for ${a.dealBrand}.`,
            discountBadge: 'Student Deal',
            discountValue: 15,
            category: 'food-drink',
            type: 'local',
            url: `/discount/${a.dealSlug}`,
            verifiedCount: 0,
            expiresInDays: 30,
            requiresVerification: false,
            terms: ['Show and scan your Student WOW ID QR code at checkout.'],
            highlights: ['In-store verified student offer'],
          });
        }
      }
      // Deduplicate by slug
      const uniq = new Map<string, Deal>();
      for (const d of matched) {
        if (slugSet.has(d.slug.toLowerCase()) && !uniq.has(d.slug.toLowerCase())) {
          uniq.set(d.slug.toLowerCase(), d);
        }
      }
      return Array.from(uniq.values());
    }

    // Admin preview fallback: allow testing with the first 25 local deals
    if (isAdmin) {
      return allLocalDeals.slice(0, 25);
    }

    return [];
  }, [assignments, deals, allLocalDeals, isAdmin, user?.id]);

  // Keep selected scanner deal synced
  useEffect(() => {
    if (managedDeals.length === 0) {
      setSelectedDealSlug('');
      return;
    }
    if (!managedDeals.some((d) => d.slug === selectedDealSlug)) {
      setSelectedDealSlug(managedDeals[0].slug);
    }
  }, [managedDeals, selectedDealSlug]);

  const activeScanDeal = useMemo(
    () => managedDeals.find((d) => d.slug === selectedDealSlug) ?? managedDeals[0] ?? null,
    [managedDeals, selectedDealSlug],
  );

  // Analytics & Redemption KPIs
  const dashboardStats = useMemo(() => {
    const todayKey = getLocalDateKey();
    const managedSlugs = new Set(managedDeals.map((d) => d.slug.toLowerCase()));
    const relevantRedemptions = isAdmin
      ? redemptions
      : redemptions.filter((r) => r.businessUserId === user?.id || managedSlugs.has(r.dealSlug));

    const todayCount = relevantRedemptions.filter(
      (r) => getLocalDateKey(new Date(r.redeemedAt)) === todayKey,
    ).length;
    const uniqueStudents = new Set(relevantRedemptions.map((r) => r.wowId.toUpperCase())).size;

    let totalViews = 0;
    let totalClicks = 0;
    let totalSaves = 0;
    const perDeal = managedDeals.map((d) => {
      const a = getAnalyticsForDeal(analyticsMap, 'local', d.slug);
      const count = relevantRedemptions.filter(
        (r) => r.dealSlug.toLowerCase() === d.slug.toLowerCase(),
      ).length;
      totalViews += a.impressions;
      totalClicks += a.clicks;
      totalSaves += a.saves;
      return {
        deal: d,
        impressions: a.impressions,
        clicks: a.clicks,
        saves: a.saves,
        redemptions: count,
      };
    });

    const days = getLastNDaysKeys(7).map((day) => {
      const dayRedemptions = relevantRedemptions.filter(
        (r) => getLocalDateKey(new Date(r.redeemedAt)) === day.key,
      ).length;
      let dayViews = 0;
      for (const d of managedDeals) {
        const a = getAnalyticsForDeal(analyticsMap, 'local', d.slug);
        dayViews += a.daily[day.key]?.impressions ?? 0;
      }
      return {
        ...day,
        redemptions: dayRedemptions,
        views: dayViews,
      };
    });

    const pendingEdits = editRequests.filter((r) => r.status === 'pending').length;

    return {
      relevantRedemptions,
      totalRedemptions: relevantRedemptions.length,
      todayCount,
      uniqueStudents,
      totalViews,
      totalClicks,
      totalSaves,
      perDeal,
      days,
      pendingEdits,
    };
  }, [managedDeals, redemptions, analyticsMap, editRequests, isAdmin, user?.id]);

  // Handlers
  const handleBusinessLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!loginEmail.trim() || !loginPassword) return;
    setLoginError('');
    setLoginLoading(true);
    const res = await signInWithSupabase(loginEmail, loginPassword);
    setLoginLoading(false);
    if (res.error) {
      setLoginError(res.error);
    }
  };

  const handleMagicLogin = async () => {
    if (!loginEmail.trim() || !loginEmail.includes('@')) {
      setLoginError('Enter your business account email first.');
      return;
    }
    setLoginError('');
    setLoginLoading(true);
    const res = await sendMagicLink(loginEmail);
    setLoginLoading(false);
    if (res.error) setLoginError(res.error);
  };

  const handleScanRedeem = async (
    rawPayload: string,
    method: RedemptionMethod,
    notes?: string,
  ) => {
    if (!activeScanDeal || !user?.id) {
      setLastScanResult({
        ok: false,
        message: 'Please select an active in-store deal before scanning a student WOW ID.',
      });
      return;
    }

    setRedeemProcessing(true);
    setLastScanResult(null);
    const res = await redeemStudentWowId({
      rawScanOrCode: rawPayload,
      businessUserId: user.id,
      businessName: activeScanDeal.brand || businessDisplayName,
      dealSlug: activeScanDeal.slug,
      dealTitle: activeScanDeal.title,
      discountBadge: activeScanDeal.discountBadge,
      method,
      notes,
    });
    setRedeemProcessing(false);

    if (!res.ok || !res.redemption) {
      setLastScanResult({
        ok: false,
        message: res.error || 'Could not redeem WOW ID.',
      });
      pushToast({
        title: 'Redemption failed',
        description: res.error || 'Invalid or unverified WOW ID.',
        variant: 'warning',
      });
      return;
    }

    setLastScanResult({
      ok: true,
      message: `Verified & redeemed ${activeScanDeal.discountBadge} for ${res.redemption.studentName}!`,
      redemption: res.redemption,
      cloudVerified: res.cloudVerified,
    });
    pushToast({
      title: 'In-store deal redeemed!',
      description: `${res.redemption.studentName} (${res.redemption.wowId}) · ${activeScanDeal.brand}`,
      variant: 'success',
    });
    void loadPortalData();
  };

  const openEditRequestModal = (deal: Deal) => {
    setEditMode('edit');
    setEditingDeal(deal);
    setDraftBrand(deal.brand);
    setDraftTitle(deal.title);
    setDraftBadge(deal.discountBadge);
    setDraftSubtitle(deal.subtitle);
    setDraftLocation(deal.location ?? '');
    setDraftCategory(deal.category);
    setDraftTerms((deal.terms ?? []).join('\n'));
    setDraftHighlights((deal.highlights ?? []).join('\n'));
    setDraftSummary('');
    setEditModalOpen(true);
  };

  const openNewDealRequestModal = () => {
    setEditMode('new_deal');
    setEditingDeal(null);
    setDraftBrand(businessDisplayName);
    setDraftTitle('');
    setDraftBadge('15% OFF');
    setDraftSubtitle('');
    setDraftLocation('');
    setDraftCategory('food-drink');
    setDraftTerms('Valid student WOW ID must be scanned in-store.\nNot valid with other promotions.');
    setDraftHighlights('Exclusive in-store student discount\nInstant WOW ID QR redemption');
    setDraftSummary('New in-store student offer submission for admin approval.');
    setEditModalOpen(true);
  };

  const handleSubmitEditRequest = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user?.id || !verifiedEmail) return;
    if (!draftTitle.trim() || !draftBadge.trim()) {
      pushToast({
        title: 'Missing required fields',
        description: 'Please enter a deal title and discount badge.',
        variant: 'warning',
      });
      return;
    }

    const termsList = draftTerms
      .split('\n')
      .map((s) => s.trim())
      .filter(Boolean);
    const highlightsList = draftHighlights
      .split('\n')
      .map((s) => s.trim())
      .filter(Boolean);

    const proposed: ProposedDealChanges = {
      brand: draftBrand.trim() || editingDeal?.brand || businessDisplayName,
      title: draftTitle.trim(),
      discountBadge: draftBadge.trim(),
      subtitle: draftSubtitle.trim(),
      location: draftLocation.trim(),
      category: draftCategory,
      terms: termsList,
      highlights: highlightsList,
    };

    const currentSnapshot: ProposedDealChanges = editingDeal
      ? {
          brand: editingDeal.brand,
          title: editingDeal.title,
          discountBadge: editingDeal.discountBadge,
          subtitle: editingDeal.subtitle,
          location: editingDeal.location ?? '',
          category: editingDeal.category,
          terms: editingDeal.terms,
          highlights: editingDeal.highlights,
        }
      : {};

    const slug =
      editMode === 'edit' && editingDeal
        ? editingDeal.slug
        : slugify(`${draftBrand || businessDisplayName}-${draftTitle}`) || `local-${Date.now()}`;

    setSubmittingEdit(true);
    const res = await submitBusinessDealEditRequest({
      businessUserId: user.id,
      businessEmail: verifiedEmail,
      businessName: draftBrand.trim() || businessDisplayName,
      dealSlug: slug,
      dealKind: 'local',
      requestType: editMode,
      currentSnapshot,
      proposedChanges: proposed,
      changeSummary:
        draftSummary.trim() ||
        (editMode === 'new_deal'
          ? 'Requested to publish a new in-store student deal.'
          : 'Requested updates to live in-store deal details.'),
    });
    setSubmittingEdit(false);

    if (res.ok) {
      setEditModalOpen(false);
      pushToast({
        title: 'Submitted for Admin Approval!',
        description: res.cloudSynced
          ? 'Your edit request is now Pending and Admin has been alerted.'
          : 'Saved to Pending queue locally — run Cloud SQL in Admin to sync across devices.',
        variant: 'success',
      });
      void loadPortalData();
    }
  };

  const handleExportRedemptionsCsv = () => {
    const rows = dashboardStats.relevantRedemptions;
    const headers = [
      'Redeemed At',
      'WOW ID',
      'Student Name',
      'Institution',
      'Deal',
      'Discount',
      'Method',
      'Notes',
    ];
    const escape = (val: string) => `"${val.replace(/"/g, '""')}"`;
    const csvLines = [
      headers.join(','),
      ...rows.map((r) =>
        [
          r.redeemedAt,
          r.wowId,
          r.studentName,
          r.studentInstitution ?? '',
          r.dealTitle,
          r.discountBadge,
          r.method,
          r.notes ?? '',
        ]
          .map((v) => escape(String(v)))
          .join(','),
      ),
    ];
    const blob = new Blob([csvLines.join('\n')], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `wow-id-redemptions-${getLocalDateKey()}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const sqlSnippet = useMemo(() => buildWowIdAndBusinessSqlSnippet(), []);

  const handleCopySql = async () => {
    try {
      await navigator.clipboard.writeText(sqlSnippet);
      setCopiedSql(true);
      setTimeout(() => setCopiedSql(false), 2500);
      pushToast({ title: 'Copied WOW ID & Business Portal SQL!', variant: 'success' });
    } catch {
      pushToast({ title: 'Select and copy the SQL manually.', variant: 'info' });
    }
  };

  // ===========================================================================
  // GATE 1: NOT SIGNED IN OR NOT A BUSINESS / ADMIN USER
  // ===========================================================================
  if (!isAuthorisedBusiness || (mode === 'login' && !isAuthorisedBusiness)) {
    return (
      <div className="mx-auto max-w-5xl px-4 py-10 sm:px-6 lg:px-8">
        <div className="grid gap-8 lg:grid-cols-12 lg:items-center">
          {/* Left Pitch */}
          <div className="lg:col-span-6">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-sky-500/12 px-3 py-1 text-xs font-bold uppercase tracking-wider text-sky-700 dark:bg-sky-500/20 dark:text-sky-300">
              <Briefcase className="h-3.5 w-3.5" />
              Partner Business Portal
            </span>
            <h1 className="mt-4 text-3xl font-extrabold tracking-tight text-[#020202] sm:text-4xl dark:text-white">
              Scan Student WOW IDs &amp; Manage Your In-Store Deals
            </h1>
            <p className="mt-3 text-sm leading-relaxed text-[#3F3F3F] dark:text-slate-300">
              Authorised in-store partner businesses log in here to scan verified student WOW ID QR
              codes at the counter, track real-time deal stats, and submit deal updates for instant
              admin approval.
            </p>

            <div className="mt-6 space-y-3 text-sm">
              {[
                {
                  icon: QrCode,
                  title: 'Live WOW ID QR Redemption Scanner',
                  desc: 'Scan verified student QR passes from any phone, tablet, or counter webcam (NFC tap coming soon).',
                },
                {
                  icon: BarChart3,
                  title: 'Real-Time Deal Performance Stats',
                  desc: 'Track in-store redemptions, unique students reached, deal views, and export CSV logs.',
                },
                {
                  icon: FileEdit,
                  title: 'Managed Deal Edit Requests',
                  desc: 'Request changes to your offer, discount, or terms — edits enter Pending review and alert Admin immediately.',
                },
              ].map((item) => {
                const Icon = item.icon;
                return (
                  <div
                    key={item.title}
                    className="flex items-start gap-3 rounded-xl border border-slate-200/80 bg-white p-3.5 dark:border-purple-900/50 dark:bg-[#1B1226]"
                  >
                    <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-[#741FA2]/10 text-[#741FA2] dark:bg-purple-500/20 dark:text-purple-200">
                      <Icon className="h-4 w-4" />
                    </span>
                    <div>
                      <p className="text-xs font-bold text-[#020202] dark:text-white">
                        {item.title}
                      </p>
                      <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
                        {item.desc}
                      </p>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Right Business Sign-In Card */}
          <div className="lg:col-span-6">
            <div className="swd-hero-shadow rounded-[16px] border border-slate-200/80 bg-white p-7 sm:p-8 dark:border-purple-900/50 dark:bg-[#1B1226]">
              {verifiedEmail ? (
                <div className="text-center">
                  <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-amber-100 text-amber-700 dark:bg-amber-950/60 dark:text-amber-300">
                    <Lock className="h-7 w-7" />
                  </div>
                  <h2 className="mt-4 text-xl font-bold text-[#020202] dark:text-white">
                    Business Partner Access Required
                  </h2>
                  <p className="mt-2 text-xs leading-relaxed text-[#3F3F3F] dark:text-slate-300">
                    You&apos;re currently signed in as <strong>{verifiedEmail}</strong> with a{' '}
                    <strong className="capitalize">{userRole}</strong> account. To access the
                    Business Portal, ask Student Wow Deals Admin to upgrade your account to the{' '}
                    <strong>Business</strong> role and link your in-store deal, or sign in with your
                    Business Partner credentials.
                  </p>
                  <div className="mt-6 flex flex-col gap-2.5">
                    <Link
                      to="/student-portal"
                      className="inline-flex items-center justify-center gap-2 rounded-full bg-[#741FA2] py-2.5 text-xs font-bold text-white transition hover:bg-[#54366D]"
                    >
                      <GraduationCap className="h-4 w-4" />
                      Go to Student Portal &amp; WOW ID
                    </Link>
                    <Link
                      to="/advertise"
                      className="inline-flex items-center justify-center gap-2 rounded-full border border-[#741FA2]/30 bg-[#741FA2]/5 py-2.5 text-xs font-bold text-[#741FA2] transition hover:bg-[#741FA2]/12 dark:border-purple-500/40 dark:text-purple-200"
                    >
                      Apply as an In-Store Business Partner
                    </Link>
                    <button
                      type="button"
                      onClick={() => void clearVerification()}
                      className="rounded-full border border-slate-200 py-2.5 text-xs font-semibold text-slate-600 hover:border-rose-300 hover:text-rose-600 cursor-pointer dark:border-purple-900/60 dark:text-slate-300"
                    >
                      Sign Out &amp; Switch Account
                    </button>
                  </div>
                </div>
              ) : (
                <>
                  <div className="inline-flex items-center gap-1.5 rounded-full bg-[#741FA2]/10 px-3 py-1 text-xs font-bold text-[#741FA2] dark:bg-purple-500/20 dark:text-purple-200">
                    <Store className="h-3.5 w-3.5" />
                    Business Partner Sign In
                  </div>
                  <h2 className="mt-3 text-2xl font-bold text-[#020202] dark:text-white">
                    Log in to Business Portal
                  </h2>
                  <p className="mt-1 text-xs text-[#3F3F3F] dark:text-slate-400">
                    Sign in with your partner business email to scan student WOW IDs and manage your
                    offers.
                  </p>

                  <form onSubmit={handleBusinessLogin} className="mt-5 space-y-4">
                    <div>
                      <label
                        htmlFor="biz-email"
                        className="block text-xs font-bold uppercase tracking-wider text-[#181818] dark:text-slate-300"
                      >
                        Business Email
                      </label>
                      <div className="relative mt-1.5">
                        <Mail className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                        <input
                          id="biz-email"
                          type="email"
                          required
                          value={loginEmail}
                          onChange={(e) => setLoginEmail(e.target.value)}
                          placeholder="manager@yourbusiness.com"
                          className="h-11 w-full rounded-[9px] border border-slate-200 bg-[#FAFAFA] pl-10 pr-4 text-sm text-[#181818] focus:border-[#741FA2] focus:bg-white focus:outline-none dark:border-purple-900/60 dark:bg-[#120B1A] dark:text-white"
                        />
                      </div>
                    </div>

                    <div>
                      <label
                        htmlFor="biz-password"
                        className="block text-xs font-bold uppercase tracking-wider text-[#181818] dark:text-slate-300"
                      >
                        Password
                      </label>
                      <div className="relative mt-1.5">
                        <Lock className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                        <input
                          id="biz-password"
                          type="password"
                          required
                          value={loginPassword}
                          onChange={(e) => setLoginPassword(e.target.value)}
                          placeholder="••••••••"
                          className="h-11 w-full rounded-[9px] border border-slate-200 bg-[#FAFAFA] pl-10 pr-4 text-sm text-[#181818] focus:border-[#741FA2] focus:bg-white focus:outline-none dark:border-purple-900/60 dark:bg-[#120B1A] dark:text-white"
                        />
                      </div>
                    </div>

                    {loginError && (
                      <p className="text-xs font-semibold text-rose-600">{loginError}</p>
                    )}

                    <button
                      type="submit"
                      disabled={loginLoading}
                      className="w-full rounded-full bg-[#741FA2] py-3 text-sm font-bold text-white transition hover:bg-[#54366D] disabled:opacity-60 cursor-pointer"
                    >
                      {loginLoading ? 'Signing In...' : 'Log In to Business Portal'}
                    </button>
                  </form>

                  <div className="mt-4 flex flex-col gap-2">
                    <button
                      type="button"
                      disabled={loginLoading}
                      onClick={() => void handleMagicLogin()}
                      className="w-full rounded-full border border-slate-200 bg-white py-2.5 text-xs font-semibold text-[#181818] transition hover:border-[#741FA2] hover:text-[#741FA2] cursor-pointer dark:border-purple-900/60 dark:bg-[#231833] dark:text-slate-200"
                    >
                      Email me a one-click login link
                    </button>
                  </div>

                  <div className="mt-5 flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 pt-4 text-xs text-slate-500 dark:border-purple-900/40 dark:text-slate-400">
                    <button
                      type="button"
                      onClick={() => {
                        if (!loginEmail.trim()) {
                          setLoginError('Enter your email above first to reset password.');
                          return;
                        }
                        void sendPasswordReset(loginEmail);
                      }}
                      className="text-[#741FA2] hover:underline cursor-pointer dark:text-purple-300"
                    >
                      Forgot password?
                    </button>
                    <Link
                      to="/advertise"
                      className="inline-flex items-center gap-1 font-semibold text-[#741FA2] hover:underline dark:text-purple-300"
                    >
                      List your business
                      <ArrowRight className="h-3.5 w-3.5" />
                    </Link>
                  </div>
                </>
              )}
            </div>
          </div>
        </div>
      </div>
    );
  }

  // ===========================================================================
  // AUTHENTICATED BUSINESS PARTNER PORTAL
  // ===========================================================================
  const maxDayValue = Math.max(
    1,
    ...dashboardStats.days.map((d) => Math.max(d.redemptions, d.views)),
  );

  return (
    <div className="min-h-screen bg-[#F8F6FB] pb-16 dark:bg-[#120B1A]">
      {/* Business Portal Hero Header */}
      <div className="border-b border-slate-200/80 bg-white dark:border-purple-900/50 dark:bg-[#1B1226]">
        <div className="mx-auto flex max-w-7xl flex-col gap-4 px-4 py-6 sm:flex-row sm:items-center sm:justify-between sm:px-6 lg:px-8">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-[#741FA2] to-[#54366D] text-white shadow-xs">
                <Store className="h-4.5 w-4.5" />
              </span>
              <h1 className="text-xl font-extrabold text-[#020202] sm:text-2xl dark:text-white">
                Business Partner Portal
              </h1>
              <span className="inline-flex items-center gap-1 rounded-full bg-sky-100 px-2.5 py-0.5 text-[11px] font-bold text-sky-800 dark:bg-sky-950/60 dark:text-sky-300">
                <Briefcase className="h-3 w-3" />
                {isAdmin ? 'Admin Preview' : 'Authorised Partner'}
              </span>
              {cloudReady === false && isAdmin && (
                <button
                  type="button"
                  onClick={() => setShowSqlModal(true)}
                  className="inline-flex items-center gap-1 rounded-full bg-amber-50 px-2.5 py-1 text-xs font-semibold text-amber-800 ring-1 ring-amber-200 hover:bg-amber-100 cursor-pointer dark:bg-amber-950/50 dark:text-amber-300"
                >
                  <Database className="h-3.5 w-3.5" />
                  Run WOW ID Cloud SQL
                </button>
              )}
            </div>
            <p className="mt-1 text-xs text-[#3F3F3F] dark:text-slate-400">
              Signed in as <strong className="text-[#181818] dark:text-white">{verifiedEmail}</strong>{' '}
              &middot; Managing <strong>{managedDeals.length}</strong> in-store{' '}
              {managedDeals.length === 1 ? 'deal' : 'deals'}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => setActiveTab('scanner')}
              className="inline-flex items-center gap-1.5 rounded-full bg-[#741FA2] px-4 py-2.5 text-xs font-bold text-white shadow-sm transition hover:bg-[#54366D] cursor-pointer"
            >
              <QrCode className="h-4 w-4 text-[#00E5FF]" />
              Scan WOW ID
            </button>
            <button
              type="button"
              onClick={openNewDealRequestModal}
              className="inline-flex items-center gap-1.5 rounded-full border border-[#741FA2]/30 bg-[#741FA2]/8 px-3.5 py-2.5 text-xs font-semibold text-[#741FA2] transition hover:bg-[#741FA2] hover:text-white cursor-pointer dark:border-purple-500/40 dark:bg-purple-500/15 dark:text-purple-200"
            >
              <Plus className="h-3.5 w-3.5" />
              Request New Deal
            </button>
            {isAdmin && (
              <Link
                to="/admin"
                className="inline-flex items-center gap-1.5 rounded-full border border-slate-200 bg-white px-3.5 py-2.5 text-xs font-semibold text-[#181818] transition hover:border-[#741FA2] hover:text-[#741FA2] dark:border-purple-900/60 dark:bg-[#231833] dark:text-slate-200"
              >
                Admin Dashboard
              </Link>
            )}
            <button
              type="button"
              onClick={() => void loadPortalData()}
              disabled={loadingData}
              className="inline-flex items-center gap-1 rounded-full border border-slate-200 bg-white px-3 py-2.5 text-xs font-semibold text-[#181818] transition hover:border-[#741FA2] hover:text-[#741FA2] cursor-pointer dark:border-purple-900/60 dark:bg-[#231833] dark:text-slate-200"
            >
              <RefreshCw className={`h-3.5 w-3.5 ${loadingData ? 'animate-spin' : ''}`} />
            </button>
            <button
              type="button"
              onClick={() => void clearVerification()}
              className="inline-flex items-center gap-1.5 rounded-full border border-slate-200 bg-white px-3.5 py-2.5 text-xs font-semibold text-slate-600 transition hover:border-rose-300 hover:text-rose-600 cursor-pointer dark:border-purple-900/60 dark:bg-[#231833] dark:text-slate-300"
            >
              <LogOut className="h-3.5 w-3.5" />
              Sign Out
            </button>
          </div>
        </div>
      </div>

      <div className="mx-auto max-w-7xl px-4 pt-6 sm:px-6 lg:px-8">
        {/* Top KPI Bar */}
        <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
          <div className="rounded-xl border border-slate-200/80 bg-white p-4 shadow-2xs dark:border-purple-900/50 dark:bg-[#1B1226]">
            <p className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#741FA2] dark:text-purple-300">
              <QrCode className="h-3.5 w-3.5" />
              Total WOW ID Redemptions
            </p>
            <p className="mt-1.5 text-2xl font-extrabold text-[#020202] dark:text-white">
              {dashboardStats.totalRedemptions.toLocaleString()}
            </p>
            <p className="mt-0.5 text-[11px] text-emerald-600 dark:text-emerald-300">
              +{dashboardStats.todayCount} redeemed today
            </p>
          </div>

          <div className="rounded-xl border border-slate-200/80 bg-white p-4 shadow-2xs dark:border-purple-900/50 dark:bg-[#1B1226]">
            <p className="inline-flex items-center gap-1.5 text-xs font-semibold text-sky-600 dark:text-sky-300">
              <Users className="h-3.5 w-3.5" />
              Unique Verified Students
            </p>
            <p className="mt-1.5 text-2xl font-extrabold text-[#020202] dark:text-white">
              {dashboardStats.uniqueStudents.toLocaleString()}
            </p>
            <p className="mt-0.5 text-[11px] text-slate-500 dark:text-slate-400">
              Verified via WOW ID
            </p>
          </div>

          <div className="rounded-xl border border-slate-200/80 bg-white p-4 shadow-2xs dark:border-purple-900/50 dark:bg-[#1B1226]">
            <p className="inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-700 dark:text-emerald-300">
              <Eye className="h-3.5 w-3.5" />
              Deal Page Views
            </p>
            <p className="mt-1.5 text-2xl font-extrabold text-[#020202] dark:text-white">
              {dashboardStats.totalViews.toLocaleString()}
            </p>
            <p className="mt-0.5 text-[11px] text-slate-500 dark:text-slate-400">
              {dashboardStats.totalSaves.toLocaleString()} student saves
            </p>
          </div>

          <div className="rounded-xl border border-slate-200/80 bg-white p-4 shadow-2xs dark:border-purple-900/50 dark:bg-[#1B1226]">
            <p className="inline-flex items-center gap-1.5 text-xs font-semibold text-amber-700 dark:text-amber-300">
              <Clock className="h-3.5 w-3.5" />
              Pending Edit Requests
            </p>
            <p className="mt-1.5 text-2xl font-extrabold text-[#020202] dark:text-white">
              {dashboardStats.pendingEdits}
            </p>
            <p className="mt-0.5 text-[11px] text-slate-500 dark:text-slate-400">
              {dashboardStats.pendingEdits > 0 ? 'Awaiting Admin review' : 'All up to date'}
            </p>
          </div>
        </div>

        {/* Navigation Tabs */}
        <div className="mt-6 flex flex-wrap items-center gap-2 border-b border-slate-200/80 pb-4 dark:border-purple-900/50">
          {(
            [
              { id: 'scanner' as const, label: 'Scan WOW ID & Redeem', icon: QrCode },
              {
                id: 'deals' as const,
                label: 'My Deals & Edit Requests',
                icon: FileEdit,
                badge: dashboardStats.pendingEdits || undefined,
              },
              { id: 'stats' as const, label: 'Deal Stats & Analytics', icon: BarChart3 },
            ]
          ).map((tab) => {
            const Icon = tab.icon;
            const active = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id)}
                className={`inline-flex items-center gap-2 rounded-full px-4 py-2 text-xs font-bold transition cursor-pointer sm:text-sm ${
                  active
                    ? 'bg-[#741FA2] text-white shadow-sm'
                    : 'border border-slate-200 bg-white text-[#181818] hover:border-[#741FA2]/40 hover:text-[#741FA2] dark:border-purple-900/60 dark:bg-[#1B1226] dark:text-slate-200'
                }`}
              >
                <Icon className="h-4 w-4" />
                <span>{tab.label}</span>
                {tab.badge ? (
                  <span className="rounded-full bg-amber-400 px-2 py-0.5 text-[10px] font-extrabold text-amber-950">
                    {tab.badge}
                  </span>
                ) : null}
              </button>
            );
          })}
        </div>

        {/* ================================================================= */}
        {/* TAB 1: QR SCANNER & LIVE REDEMPTION DESK                          */}
        {/* ================================================================= */}
        {activeTab === 'scanner' && (
          <div className="mt-6 grid gap-6 lg:grid-cols-12">
            {/* Left 6 Cols: Scanner Desk */}
            <div className="rounded-[16px] border border-slate-200/80 bg-white p-6 shadow-2xs lg:col-span-6 dark:border-purple-900/50 dark:bg-[#1B1226]">
              <h2 className="flex items-center gap-2 text-lg font-bold text-[#020202] dark:text-white">
                <QrCode className="h-5 w-5 text-[#741FA2] dark:text-purple-300" />
                Redeem In-Store Student Deal
              </h2>
              <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                Select your active in-store deal below, then scan the student&apos;s WOW ID QR code
                to verify their status and record the redemption for tracking.
              </p>

              {managedDeals.length === 0 ? (
                <div className="mt-5 rounded-xl border border-amber-200 bg-amber-50/70 p-5 text-xs text-amber-900 dark:border-amber-800/60 dark:bg-amber-950/30 dark:text-amber-200">
                  <p className="font-bold">No in-store deal linked to your account yet</p>
                  <p className="mt-1">
                    Submit a new in-store deal request below (or ask Admin to assign your existing
                    listing in Users &amp; Roles) to start scanning student WOW IDs.
                  </p>
                  <button
                    type="button"
                    onClick={openNewDealRequestModal}
                    className="mt-3 inline-flex items-center gap-1.5 rounded-full bg-[#741FA2] px-4 py-2 text-xs font-bold text-white transition hover:bg-[#54366D] cursor-pointer"
                  >
                    <Plus className="h-3.5 w-3.5" />
                    Submit My In-Store Deal
                  </button>
                </div>
              ) : (
                <div className="mt-5 space-y-5">
                  <div>
                    <label className="mb-1.5 block text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                      Active Deal Being Redeemed
                    </label>
                    <ThemedSelect
                      ariaLabel="Select deal to redeem"
                      value={selectedDealSlug}
                      onChange={setSelectedDealSlug}
                      variant="field"
                      size="md"
                      options={managedDeals.map((d) => ({
                        value: d.slug,
                        label: `${d.brand} — ${d.discountBadge} (${d.title})`,
                      }))}
                    />
                  </div>

                  {/* Last Scan Result Banner */}
                  {lastScanResult && (
                    <div
                      className={`rounded-xl border p-4 ${
                        lastScanResult.ok
                          ? 'border-emerald-300 bg-emerald-50/85 text-emerald-950 dark:border-emerald-800 dark:bg-emerald-950/40 dark:text-emerald-100'
                          : 'border-rose-300 bg-rose-50/85 text-rose-950 dark:border-rose-800 dark:bg-rose-950/40 dark:text-rose-100'
                      }`}
                    >
                      <div className="flex items-start gap-3">
                        {lastScanResult.ok ? (
                          <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-[#23A455]" />
                        ) : (
                          <XCircle className="mt-0.5 h-5 w-5 shrink-0 text-rose-600" />
                        )}
                        <div className="min-w-0 flex-1">
                          <p className="text-sm font-extrabold">
                            {lastScanResult.ok
                              ? 'Verified Student · Deal Redeemed!'
                              : 'Verification Failed'}
                          </p>
                          <p className="mt-0.5 text-xs">{lastScanResult.message}</p>
                          {lastScanResult.redemption && (
                            <div className="mt-2.5 flex flex-wrap items-center gap-2 text-[11px]">
                              <span className="rounded-full bg-white/80 px-2.5 py-0.5 font-mono font-bold text-[#741FA2] dark:bg-black/30 dark:text-[#00E5FF]">
                                {lastScanResult.redemption.wowId}
                              </span>
                              {lastScanResult.redemption.studentInstitution && (
                                <span className="rounded-full bg-white/70 px-2.5 py-0.5 font-semibold dark:bg-black/30">
                                  {lastScanResult.redemption.studentInstitution}
                                </span>
                              )}
                              <span className="rounded-full bg-emerald-600 px-2.5 py-0.5 font-bold text-white">
                                {lastScanResult.redemption.discountBadge}
                              </span>
                            </div>
                          )}
                        </div>
                        <button
                          type="button"
                          onClick={() => setLastScanResult(null)}
                          className="text-slate-400 hover:text-slate-700 cursor-pointer"
                        >
                          <X className="h-4 w-4" />
                        </button>
                      </div>
                    </div>
                  )}

                  <QrScannerPanel
                    disabled={!activeScanDeal}
                    processing={redeemProcessing}
                    onScan={(payload, method, notes) =>
                      void handleScanRedeem(payload, method, notes)
                    }
                  />
                </div>
              )}
            </div>

            {/* Right 6 Cols: Live Redemption Log */}
            <div className="rounded-[16px] border border-slate-200/80 bg-white p-6 shadow-2xs lg:col-span-6 dark:border-purple-900/50 dark:bg-[#1B1226]">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h2 className="text-lg font-bold text-[#020202] dark:text-white">
                    Recent In-Store Redemptions ({dashboardStats.totalRedemptions})
                  </h2>
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    Every scanned student WOW ID is logged for transparent tracking.
                  </p>
                </div>
                {dashboardStats.relevantRedemptions.length > 0 && (
                  <button
                    type="button"
                    onClick={handleExportRedemptionsCsv}
                    className="inline-flex items-center gap-1.5 rounded-full border border-slate-200 bg-white px-3.5 py-1.5 text-xs font-semibold text-[#181818] transition hover:border-[#741FA2] hover:text-[#741FA2] cursor-pointer dark:border-purple-900/60 dark:bg-[#231833] dark:text-slate-200"
                  >
                    <Download className="h-3.5 w-3.5" />
                    Export CSV
                  </button>
                )}
              </div>

              {dashboardStats.relevantRedemptions.length === 0 ? (
                <div className="mt-6 rounded-xl border border-dashed border-slate-200 bg-[#FAFAFA] p-10 text-center dark:border-purple-900/50 dark:bg-[#120B1A]">
                  <ShieldCheck className="mx-auto h-9 w-9 text-[#741FA2]/35" />
                  <p className="mt-3 text-sm font-bold text-[#020202] dark:text-white">
                    No redemptions logged yet
                  </p>
                  <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                    Scan your first student&apos;s WOW ID QR code on the left and it will appear
                    here immediately.
                  </p>
                </div>
              ) : (
                <div className="mt-4 max-h-[540px] divide-y divide-slate-100 overflow-y-auto pr-1 dark:divide-purple-900/40">
                  {dashboardStats.relevantRedemptions.slice(0, 30).map((item) => (
                    <div
                      key={item.id}
                      className="flex flex-wrap items-center justify-between gap-3 py-3"
                    >
                      <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="text-sm font-bold text-[#020202] dark:text-white">
                            {item.studentName}
                          </span>
                          <span className="rounded-full bg-[#741FA2]/10 px-2 py-0.5 font-mono text-[10px] font-bold text-[#741FA2] dark:bg-purple-500/20 dark:text-[#00E5FF]">
                            {item.wowId}
                          </span>
                          <span className="rounded-full bg-slate-100 px-2 py-0.5 text-[10px] font-semibold uppercase text-slate-600 dark:bg-purple-950/60 dark:text-slate-300">
                            {item.method}
                          </span>
                        </div>
                        <p className="mt-0.5 truncate text-xs text-slate-600 dark:text-slate-300">
                          {item.dealTitle}
                          {item.studentInstitution ? ` · ${item.studentInstitution}` : ''}
                        </p>
                        {item.notes && (
                          <p className="mt-0.5 text-[11px] italic text-slate-400">
                            Note: {item.notes}
                          </p>
                        )}
                      </div>
                      <div className="text-right">
                        <span className="inline-block rounded-full bg-emerald-50 px-2.5 py-0.5 text-[11px] font-bold text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300">
                          {item.discountBadge}
                        </span>
                        <p className="mt-1 text-[11px] text-slate-400">
                          {formatRelativeTime(item.redeemedAt)}
                        </p>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}

        {/* ================================================================= */}
        {/* TAB 2: MY DEALS & PENDING EDIT REQUESTS                           */}
        {/* ================================================================= */}
        {activeTab === 'deals' && (
          <div className="mt-6 space-y-6">
            {/* Active Deals List */}
            <section className="rounded-[16px] border border-slate-200/80 bg-white p-6 shadow-2xs dark:border-purple-900/50 dark:bg-[#1B1226]">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h2 className="text-lg font-bold text-[#020202] dark:text-white">
                    Your Managed In-Store Deals ({managedDeals.length})
                  </h2>
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    Request edits anytime — updates enter Pending status and alert Student Wow Deals
                    Admin for fast review before going live.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={openNewDealRequestModal}
                  className="inline-flex items-center gap-1.5 rounded-full bg-[#741FA2] px-4 py-2 text-xs font-bold text-white transition hover:bg-[#54366D] cursor-pointer"
                >
                  <Plus className="h-3.5 w-3.5" />
                  Request New In-Store Deal
                </button>
              </div>

              {managedDeals.length === 0 ? (
                <div className="mt-5 rounded-xl border border-dashed border-slate-200 bg-[#FAFAFA] p-8 text-center dark:border-purple-900/50 dark:bg-[#120B1A]">
                  <Store className="mx-auto h-9 w-9 text-[#741FA2]/35" />
                  <p className="mt-3 text-sm font-bold text-[#020202] dark:text-white">
                    No deals assigned yet
                  </p>
                  <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                    Click &ldquo;Request New In-Store Deal&rdquo; to submit your student offer for
                    Admin approval, or contact Admin to link an existing deal.
                  </p>
                </div>
              ) : (
                <div className="mt-5 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                  {managedDeals.map((deal) => {
                    const statsRow = dashboardStats.perDeal.find((p) => p.deal.slug === deal.slug);
                    const hasPending = editRequests.some(
                      (r) =>
                        r.dealSlug.toLowerCase() === deal.slug.toLowerCase() &&
                        r.status === 'pending',
                    );
                    return (
                      <div
                        key={deal.slug}
                        className="flex flex-col rounded-xl border border-slate-200/80 bg-[#FAFAFA] p-4 dark:border-purple-900/50 dark:bg-[#120B1A]"
                      >
                        <div className="flex items-start justify-between gap-2">
                          <span className="inline-flex items-center rounded-full bg-[#741FA2] px-2.5 py-0.5 text-[11px] font-bold text-white">
                            {deal.discountBadge}
                          </span>
                          {hasPending && (
                            <span className="inline-flex items-center gap-1 rounded-full bg-amber-100 px-2.5 py-0.5 text-[10px] font-bold text-amber-800 dark:bg-amber-950/60 dark:text-amber-300">
                              <Clock className="h-3 w-3" />
                              Edit Pending
                            </span>
                          )}
                        </div>
                        <h3 className="mt-2.5 text-sm font-bold text-[#020202] dark:text-white">
                          {deal.brand}
                        </h3>
                        <p className="mt-0.5 text-xs font-medium text-[#3F3F3F] dark:text-slate-300">
                          {deal.title}
                        </p>
                        {deal.location && (
                          <p className="mt-1.5 inline-flex items-center gap-1 text-[11px] text-slate-500 dark:text-slate-400">
                            <MapPin className="h-3 w-3 text-[#741FA2]" />
                            <span className="truncate">{deal.location}</span>
                          </p>
                        )}
                        <div className="mt-3 grid grid-cols-2 gap-2 rounded-lg bg-white p-2.5 text-center text-[11px] dark:bg-[#1B1226]">
                          <div>
                            <p className="text-slate-400">QR Redeems</p>
                            <p className="font-extrabold text-[#741FA2] dark:text-[#00E5FF]">
                              {statsRow?.redemptions ?? 0}
                            </p>
                          </div>
                          <div>
                            <p className="text-slate-400">Views</p>
                            <p className="font-extrabold text-[#020202] dark:text-white">
                              {statsRow?.impressions ?? 0}
                            </p>
                          </div>
                        </div>

                        <div className="mt-auto flex items-center gap-2 pt-3.5">
                          <button
                            type="button"
                            onClick={() => openEditRequestModal(deal)}
                            className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-full bg-[#741FA2] px-3.5 py-2 text-xs font-bold text-white transition hover:bg-[#54366D] cursor-pointer"
                          >
                            <Pencil className="h-3.5 w-3.5" />
                            Request Edit
                          </button>
                          <Link
                            to={getDealPath(deal)}
                            target="_blank"
                            className="inline-flex items-center justify-center rounded-full border border-slate-200 bg-white p-2 text-slate-600 transition hover:border-[#741FA2] hover:text-[#741FA2] dark:border-purple-900/60 dark:bg-[#1B1226] dark:text-slate-300"
                            title="View live deal page"
                          >
                            <ExternalLink className="h-3.5 w-3.5" />
                          </Link>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </section>

            {/* Submitted Edit Requests History */}
            <section className="rounded-[16px] border border-slate-200/80 bg-white p-6 shadow-2xs dark:border-purple-900/50 dark:bg-[#1B1226]">
              <h2 className="text-lg font-bold text-[#020202] dark:text-white">
                Submitted Edit Requests ({editRequests.length})
              </h2>
              <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
                Track admin review status for every deal edit or new offer request you&apos;ve
                submitted.
              </p>

              {editRequests.length === 0 ? (
                <div className="mt-4 rounded-xl border border-dashed border-slate-200 bg-[#FAFAFA] p-8 text-center text-xs text-slate-500 dark:border-purple-900/50 dark:bg-[#120B1A] dark:text-slate-400">
                  You haven&apos;t submitted any deal edit requests yet.
                </div>
              ) : (
                <div className="mt-4 space-y-3">
                  {editRequests.map((req) => (
                    <div
                      key={req.id}
                      className="rounded-xl border border-slate-200/80 bg-[#FAFAFA] p-4 dark:border-purple-900/50 dark:bg-[#120B1A]"
                    >
                      <div className="flex flex-wrap items-start justify-between gap-2">
                        <div>
                          <div className="flex flex-wrap items-center gap-2">
                            <span className="text-sm font-bold text-[#020202] dark:text-white">
                              {req.proposedChanges.brand || req.businessName} &mdash;{' '}
                              {req.proposedChanges.title || req.dealSlug}
                            </span>
                            <span className="rounded-full bg-[#741FA2]/10 px-2.5 py-0.5 text-[10px] font-bold uppercase text-[#741FA2] dark:bg-purple-500/20 dark:text-purple-200">
                              {req.requestType === 'new_deal' ? 'New Deal' : 'Deal Edit'}
                            </span>
                          </div>
                          <p className="mt-1 text-xs text-slate-600 dark:text-slate-300">
                            {req.changeSummary}
                          </p>
                          <p className="mt-1 text-[11px] text-slate-400">
                            Submitted {formatRelativeTime(req.createdAt)}
                          </p>
                        </div>
                        <span
                          className={`inline-flex items-center gap-1 rounded-full px-3 py-1 text-xs font-bold ${
                            req.status === 'pending'
                              ? 'bg-amber-100 text-amber-800 dark:bg-amber-950/60 dark:text-amber-300'
                              : req.status === 'approved'
                                ? 'bg-emerald-100 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300'
                                : 'bg-rose-100 text-rose-700 dark:bg-rose-950/60 dark:text-rose-300'
                          }`}
                        >
                          {req.status === 'pending' && <Clock className="h-3.5 w-3.5" />}
                          {req.status === 'approved' && <CheckCircle2 className="h-3.5 w-3.5" />}
                          {req.status === 'rejected' && <XCircle className="h-3.5 w-3.5" />}
                          {req.status === 'pending'
                            ? 'Pending Admin Review'
                            : req.status === 'approved'
                              ? 'Approved & Live'
                              : 'Rejected'}
                        </span>
                      </div>

                      {req.adminNote && (
                        <div className="mt-3 rounded-lg border border-slate-200/80 bg-white px-3 py-2 text-xs text-[#3F3F3F] dark:border-purple-900/50 dark:bg-[#1B1226] dark:text-slate-300">
                          <strong className="text-[#741FA2] dark:text-purple-300">
                            Admin Note:
                          </strong>{' '}
                          {req.adminNote}
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </section>
          </div>
        )}

        {/* ================================================================= */}
        {/* TAB 3: DEAL PERFORMANCE STATS & ANALYTICS                         */}
        {/* ================================================================= */}
        {activeTab === 'stats' && (
          <div className="mt-6 space-y-6">
            {/* 7-Day Activity Bar Chart */}
            <section className="rounded-[16px] border border-slate-200/80 bg-white p-6 shadow-2xs dark:border-purple-900/50 dark:bg-[#1B1226]">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h2 className="text-lg font-bold text-[#020202] dark:text-white">
                    7-Day Redemptions &amp; Deal Views
                  </h2>
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    Daily breakdown of student WOW ID redemptions vs. deal page impressions.
                  </p>
                </div>
                <div className="flex items-center gap-4 text-xs font-semibold">
                  <span className="inline-flex items-center gap-1.5 text-[#741FA2] dark:text-[#00E5FF]">
                    <span className="h-2.5 w-2.5 rounded-full bg-[#741FA2] dark:bg-[#00E5FF]" />
                    QR Redemptions
                  </span>
                  <span className="inline-flex items-center gap-1.5 text-emerald-600 dark:text-emerald-300">
                    <span className="h-2.5 w-2.5 rounded-full bg-emerald-500" />
                    Page Views
                  </span>
                </div>
              </div>

              <div className="mt-6 grid grid-cols-7 gap-2 sm:gap-4">
                {dashboardStats.days.map((day) => {
                  const redeemHeight = Math.max(
                    day.redemptions > 0 ? 12 : 4,
                    Math.round((day.redemptions / maxDayValue) * 100),
                  );
                  const viewHeight = Math.max(
                    day.views > 0 ? 12 : 4,
                    Math.round((day.views / maxDayValue) * 100),
                  );
                  return (
                    <div key={day.key} className="flex flex-col items-center">
                      <div className="flex h-36 w-full items-end justify-center gap-1.5 rounded-xl bg-slate-50 px-1.5 py-2 dark:bg-[#120B1A]">
                        <div
                          title={`${day.redemptions} QR redemptions`}
                          style={{ height: `${redeemHeight}%` }}
                          className="w-3.5 rounded-t-md bg-[#741FA2] transition-all sm:w-5 dark:bg-[#00E5FF]"
                        />
                        <div
                          title={`${day.views} page views`}
                          style={{ height: `${viewHeight}%` }}
                          className="w-3.5 rounded-t-md bg-emerald-500/80 transition-all sm:w-5"
                        />
                      </div>
                      <p className="mt-2 text-[11px] font-bold text-[#181818] dark:text-slate-200">
                        {day.label}
                      </p>
                      <p className="text-[10px] text-slate-400">
                        {day.redemptions}r / {day.views}v
                      </p>
                    </div>
                  );
                })}
              </div>
            </section>

            {/* Per-Deal Breakdown Table */}
            <section className="rounded-[16px] border border-slate-200/80 bg-white p-6 shadow-2xs dark:border-purple-900/50 dark:bg-[#1B1226]">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <h2 className="text-lg font-bold text-[#020202] dark:text-white">
                  Per-Deal Performance Breakdown
                </h2>
                <button
                  type="button"
                  onClick={handleExportRedemptionsCsv}
                  className="inline-flex items-center gap-1.5 rounded-full border border-slate-200 bg-white px-4 py-2 text-xs font-semibold text-[#181818] transition hover:border-[#741FA2] hover:text-[#741FA2] cursor-pointer dark:border-purple-900/60 dark:bg-[#231833] dark:text-slate-200"
                >
                  <Download className="h-3.5 w-3.5" />
                  Export Redemptions CSV
                </button>
              </div>

              <div className="mt-4 overflow-x-auto">
                <table className="w-full min-w-[600px] text-left text-xs">
                  <thead>
                    <tr className="border-b border-slate-100 text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:border-purple-900/40 dark:text-slate-400">
                      <th className="py-3 pr-4">Deal</th>
                      <th className="px-3 py-3 text-right">QR Redemptions</th>
                      <th className="px-3 py-3 text-right">Page Views</th>
                      <th className="px-3 py-3 text-right">Clicks</th>
                      <th className="px-3 py-3 text-right">Saves</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 dark:divide-purple-900/40">
                    {dashboardStats.perDeal.map((row) => (
                      <tr key={row.deal.slug}>
                        <td className="py-3 pr-4">
                          <p className="font-bold text-[#020202] dark:text-white">
                            {row.deal.brand} &mdash; {row.deal.discountBadge}
                          </p>
                          <p className="text-slate-500 dark:text-slate-400">{row.deal.title}</p>
                        </td>
                        <td className="px-3 py-3 text-right font-extrabold text-[#741FA2] dark:text-[#00E5FF]">
                          {row.redemptions.toLocaleString()}
                        </td>
                        <td className="px-3 py-3 text-right font-semibold text-[#181818] dark:text-slate-200">
                          {row.impressions.toLocaleString()}
                        </td>
                        <td className="px-3 py-3 text-right text-slate-600 dark:text-slate-300">
                          <span className="inline-flex items-center gap-1">
                            <MousePointerClick className="h-3 w-3 text-emerald-600" />
                            {row.clicks.toLocaleString()}
                          </span>
                        </td>
                        <td className="px-3 py-3 text-right text-slate-600 dark:text-slate-300">
                          {row.saves.toLocaleString()}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </section>
          </div>
        )}
      </div>

      {/* =================================================================== */}
      {/* REQUEST EDIT / NEW DEAL MODAL                                       */}
      {/* =================================================================== */}
      {editModalOpen && (
        <div
          className="fixed inset-0 z-[70] flex items-center justify-center bg-black/65 p-4 backdrop-blur-xs"
          onClick={() => setEditModalOpen(false)}
        >
          <div
            className="max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-[18px] bg-white p-6 shadow-2xl dark:border dark:border-purple-900/60 dark:bg-[#1B1226]"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-3">
              <div>
                <span className="inline-flex items-center gap-1 rounded-full bg-amber-100 px-2.5 py-0.5 text-[10px] font-bold uppercase text-amber-800 dark:bg-amber-950/60 dark:text-amber-300">
                  <AlertTriangle className="h-3 w-3" />
                  Goes to Pending &amp; Alerts Admin
                </span>
                <h3 className="mt-2 text-xl font-bold text-[#020202] dark:text-white">
                  {editMode === 'new_deal'
                    ? 'Request New In-Store Student Deal'
                    : `Request Edit for ${editingDeal?.brand}`}
                </h3>
                <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
                  Changes will not modify the live deal until reviewed and approved by Student Wow
                  Deals Admin.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setEditModalOpen(false)}
                className="flex h-8 w-8 items-center justify-center rounded-full bg-slate-100 text-slate-500 hover:bg-slate-200 cursor-pointer dark:bg-purple-950/60 dark:text-slate-300"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <form onSubmit={handleSubmitEditRequest} className="mt-5 space-y-4">
              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label className="block text-xs font-bold text-[#181818] dark:text-slate-200">
                    Business / Brand Name
                  </label>
                  <input
                    type="text"
                    required
                    value={draftBrand}
                    onChange={(e) => setDraftBrand(e.target.value)}
                    className="mt-1 h-10 w-full rounded-[9px] border border-slate-200 bg-[#FAFAFA] px-3.5 text-sm text-[#181818] focus:border-[#741FA2] focus:bg-white focus:outline-none dark:border-purple-900/60 dark:bg-[#120B1A] dark:text-white"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-[#181818] dark:text-slate-200">
                    Discount Badge
                  </label>
                  <input
                    type="text"
                    required
                    value={draftBadge}
                    onChange={(e) => setDraftBadge(e.target.value)}
                    placeholder="e.g. 20% OFF or Free Drink"
                    className="mt-1 h-10 w-full rounded-[9px] border border-slate-200 bg-[#FAFAFA] px-3.5 text-sm text-[#181818] focus:border-[#741FA2] focus:bg-white focus:outline-none dark:border-purple-900/60 dark:bg-[#120B1A] dark:text-white"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-[#181818] dark:text-slate-200">
                  Deal Headline / Title
                </label>
                <input
                  type="text"
                  required
                  value={draftTitle}
                  onChange={(e) => setDraftTitle(e.target.value)}
                  placeholder="e.g. 20% Off All Meals & Coffee for Verified Students"
                  className="mt-1 h-10 w-full rounded-[9px] border border-slate-200 bg-[#FAFAFA] px-3.5 text-sm text-[#181818] focus:border-[#741FA2] focus:bg-white focus:outline-none dark:border-purple-900/60 dark:bg-[#120B1A] dark:text-white"
                />
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label className="block text-xs font-bold text-[#181818] dark:text-slate-200">
                    Store Location / Address
                  </label>
                  <input
                    type="text"
                    value={draftLocation}
                    onChange={(e) => setDraftLocation(e.target.value)}
                    placeholder="e.g. Brisbane CBD, QLD"
                    className="mt-1 h-10 w-full rounded-[9px] border border-slate-200 bg-[#FAFAFA] px-3.5 text-sm text-[#181818] focus:border-[#741FA2] focus:bg-white focus:outline-none dark:border-purple-900/60 dark:bg-[#120B1A] dark:text-white"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-[#181818] dark:text-slate-200">
                    Category
                  </label>
                  <div className="mt-1">
                    <ThemedSelect
                      ariaLabel="Deal category"
                      value={draftCategory}
                      onChange={(val) => setDraftCategory(val as CategoryId)}
                      variant="field"
                      size="sm"
                      options={CATEGORIES.map((c) => ({ value: c.id, label: c.name }))}
                    />
                  </div>
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-[#181818] dark:text-slate-200">
                  Offer Description / Subtitle
                </label>
                <textarea
                  rows={2}
                  value={draftSubtitle}
                  onChange={(e) => setDraftSubtitle(e.target.value)}
                  className="mt-1 w-full rounded-[9px] border border-slate-200 bg-[#FAFAFA] p-3 text-sm text-[#181818] focus:border-[#741FA2] focus:bg-white focus:outline-none dark:border-purple-900/60 dark:bg-[#120B1A] dark:text-white"
                />
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label className="block text-xs font-bold text-[#181818] dark:text-slate-200">
                    Terms &amp; Conditions (one per line)
                  </label>
                  <textarea
                    rows={3}
                    value={draftTerms}
                    onChange={(e) => setDraftTerms(e.target.value)}
                    className="mt-1 w-full rounded-[9px] border border-slate-200 bg-[#FAFAFA] p-3 text-xs text-[#181818] focus:border-[#741FA2] focus:bg-white focus:outline-none dark:border-purple-900/60 dark:bg-[#120B1A] dark:text-white"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-[#181818] dark:text-slate-200">
                    Highlights (one per line)
                  </label>
                  <textarea
                    rows={3}
                    value={draftHighlights}
                    onChange={(e) => setDraftHighlights(e.target.value)}
                    className="mt-1 w-full rounded-[9px] border border-slate-200 bg-[#FAFAFA] p-3 text-xs text-[#181818] focus:border-[#741FA2] focus:bg-white focus:outline-none dark:border-purple-900/60 dark:bg-[#120B1A] dark:text-white"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-[#181818] dark:text-slate-200">
                  Note for Admin Reviewer
                </label>
                <input
                  type="text"
                  required
                  value={draftSummary}
                  onChange={(e) => setDraftSummary(e.target.value)}
                  placeholder="Briefly explain what changed (e.g. Increased student discount from 10% to 15%)"
                  className="mt-1 h-10 w-full rounded-[9px] border border-slate-200 bg-[#FAFAFA] px-3.5 text-sm text-[#181818] focus:border-[#741FA2] focus:bg-white focus:outline-none dark:border-purple-900/60 dark:bg-[#120B1A] dark:text-white"
                />
              </div>

              <div className="flex items-center justify-end gap-2.5 border-t border-slate-100 pt-4 dark:border-purple-900/40">
                <button
                  type="button"
                  onClick={() => setEditModalOpen(false)}
                  className="rounded-full border border-slate-200 px-5 py-2.5 text-xs font-semibold text-slate-600 hover:bg-slate-50 cursor-pointer dark:border-purple-900/60 dark:text-slate-300"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={submittingEdit}
                  className="inline-flex items-center gap-1.5 rounded-full bg-[#741FA2] px-6 py-2.5 text-xs font-bold text-white shadow-sm transition hover:bg-[#54366D] disabled:opacity-50 cursor-pointer"
                >
                  <Send className="h-3.5 w-3.5" />
                  {submittingEdit ? 'Submitting...' : 'Submit for Admin Approval'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Admin Cloud SQL Setup Modal */}
      {showSqlModal && isAdmin && (
        <div
          className="fixed inset-0 z-[70] flex items-center justify-center bg-black/65 p-4 backdrop-blur-xs"
          onClick={() => setShowSqlModal(false)}
        >
          <div
            className="max-h-[90vh] w-full max-w-3xl overflow-y-auto rounded-[18px] bg-white p-6 shadow-2xl dark:border dark:border-purple-900/60 dark:bg-[#1B1226]"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <Sparkles className="h-5 w-5 text-[#741FA2]" />
                <h3 className="text-lg font-bold text-[#020202] dark:text-white">
                  WOW ID &amp; Business Portal Cloud SQL
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setShowSqlModal(false)}
                className="flex h-8 w-8 items-center justify-center rounded-full bg-slate-100 text-slate-500 cursor-pointer dark:bg-purple-950/60"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <p className="mt-1.5 text-xs text-slate-500 dark:text-slate-400">
              Run this idempotent SQL once in Supabase Dashboard &rarr; SQL Editor to enable cloud
              storage for Student WOW IDs, business deal assignments, pending edit alerts, and
              cross-device QR redemption tracking.
            </p>
            <div className="mt-4 flex justify-end">
              <button
                type="button"
                onClick={() => void handleCopySql()}
                className="inline-flex items-center gap-1.5 rounded-full bg-[#741FA2] px-4 py-2 text-xs font-bold text-white hover:bg-[#54366D] cursor-pointer"
              >
                {copiedSql ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
                {copiedSql ? 'Copied SQL!' : 'Copy Cloud SQL'}
              </button>
            </div>
            <pre className="mt-3 max-h-96 overflow-auto rounded-xl bg-[#120B1A] p-4 font-mono text-[11px] leading-relaxed text-emerald-300">
              {sqlSnippet}
            </pre>
          </div>
        </div>
      )}
    </div>
  );
}
