import { useEffect, useMemo, useState } from 'react';
import { Link, Navigate, useNavigate, useParams, useSearchParams } from 'react-router-dom';
import {
  AlertTriangle,
  Bookmark,
  Check,
  CheckCircle2,
  ChevronDown,
  ChevronRight,
  Clock,
  Copy,
  ExternalLink,
  Flag,
  Link2Off,
  Lock,
  MapPin,
  Navigation,
  Pencil,
  QrCode,
  ShieldCheck,
  Sparkles,
  Star,
  ThumbsUp,
  X,
  Zap,
} from 'lucide-react';
import { CATEGORIES, DEALS } from '../data/deals';
import { getAffiliateCoupon } from '../data/affiliateCoupons';
import {
  findSitemapDeal,
  getAllLocalDeals,
  getAllOnlineDeals,
  getAllUkDeals,
  type SitemapDealEntry,
} from '../data/sitemapCatalog';
import { useCatalogDeals } from '../hooks/useCloudData';
import {
  catalogEntryToAdminRecord,
  dealToAdminRecord,
  getDealPathForKind,
  getDealSectionMeta,
  getDeletedDealRedirect,
  getLocalOverrideBySlug,
  isSlugDeletedLocally,
  type AdminDealRecord,
  type DealKind,
} from '../lib/dealOverrides';
import { useApp } from '../context/AppContext';
import { PartnerLogo, resolveBrandLogo } from '../components/PartnerLogo';
import { sanitizeSafeUrl } from '../lib/security';
import { QuickEditDealDrawer } from '../components/QuickEditDealDrawer';
import { ShareDealButton } from '../components/ShareDealButton';
import { WowIdCard } from '../components/WowIdCard';
import { incrementDealVerified } from '../lib/api';
import { trackDealEvent } from '../lib/dealAnalytics';
import {
  fetchApprovedDealReviews,
  fetchMyPendingDealReviews,
  getDealReviewSummary,
  submitDealReview,
  SWD_REVIEWS_EVENT,
  type DealReviewItem,
} from '../lib/dealReviews';
import { resolveDealCover } from '../lib/media';
import {
  checkPublicDealLinkHealth,
  reportBrokenDealLink,
  SWD_LINK_ALERTS_EVENT,
  type DealLinkAlert,
} from '../lib/linkHealth';
import type { Deal } from '../types/deal';
import NotFoundPage from './NotFoundPage';

interface DealDetailPageProps {
  kind: DealKind | 'jasper';
}

function generateDeterministicCode(slug: string): string {
  const cleaned = slug
    .replace(/-?(student|discount|code|coupon|deal|uk|au)$/gi, '')
    .replace(/[^a-z0-9]/gi, '')
    .toUpperCase()
    .slice(0, 6);
  return `SWD${cleaned || 'SAVE'}15`;
}

function generateVerifiedCount(slug: string): number {
  let hash = 0;
  for (let i = 0; i < slug.length; i++) {
    hash = (hash * 31 + slug.charCodeAt(i)) % 3500;
  }
  return 420 + hash;
}

export default function DealDetailPage({ kind }: DealDetailPageProps) {
  const { slug: paramSlug } = useParams<{ slug?: string }>();
  const [searchParams] = useSearchParams();
  const isRevealParam = searchParams.get('reveal') === '1';
  const navigate = useNavigate();
  const slug = kind === 'jasper' ? 'jasper-ai' : (paramSlug ?? '').toLowerCase();

  const { entries: catalogEntries, deals } = useCatalogDeals();
  const {
    user,
    isAdmin,
    userRole,
    verifiedEmail,
    studentEmail,
    isStudentVerified,
    institutionName,
    wowId,
    countryCode,
    isDealSaved,
    toggleSaveDeal,
    pushToast,
  } = useApp();

  const [copied, setCopied] = useState(false);
  const [revealed, setRevealed] = useState(isRevealParam);
  const [codeModalOpen, setCodeModalOpen] = useState(isRevealParam);
  const [upvoted, setUpvoted] = useState(false);
  const [extraVotes, setExtraVotes] = useState(0);
  const [openFaq, setOpenFaq] = useState<number | null>(0);
  const [quickEditOpen, setQuickEditOpen] = useState(false);
  const [wowIdModalOpen, setWowIdModalOpen] = useState(false);
  const [approvedReviews, setApprovedReviews] = useState<DealReviewItem[]>([]);
  const [myPendingReviews, setMyPendingReviews] = useState<DealReviewItem[]>([]);
  const [reviewFormOpen, setReviewFormOpen] = useState(false);
  const [reviewRating, setReviewRating] = useState(5);
  const [reviewName, setReviewName] = useState('');
  const [reviewInstitution, setReviewInstitution] = useState('');
  const [reviewText, setReviewText] = useState('');
  const [reviewSubmitting, setReviewSubmitting] = useState(false);
  const [reviewError, setReviewError] = useState('');
  const [reviewSubmittedBanner, setReviewSubmittedBanner] = useState(false);
  const [linkAlert, setLinkAlert] = useState<DealLinkAlert | null>(null);
  const [reportingBrokenLink, setReportingBrokenLink] = useState(false);
  const [linkReported, setLinkReported] = useState(false);

  // Look up rich featured deal OR full sitemap catalog entry (with live admin/cloud overrides)
  const resolved = useMemo(() => {
    if (kind === 'jasper') {
      const entry: SitemapDealEntry = {
        kind: 'online',
        slug: 'jasper-ai',
        path: '/jasper-ai',
        title: 'Jasper AI Promo Code & Student Discount',
        brand: 'Jasper AI',
        category: 'entertainment',
        discountBadge: '7-Day Free Trial',
        tags: ['Software & Study', 'Online Code'],
      };
      return { entry, featured: undefined as Deal | undefined };
    }

    if (isSlugDeletedLocally(slug)) return null;

    const featured =
      deals.find((d) => d.slug.toLowerCase() === slug) ??
      DEALS.find((d) => d.slug.toLowerCase() === slug);
    const sitemapEntry =
      catalogEntries.find((c) => c.kind === kind && c.slug.toLowerCase() === slug) ??
      (kind === 'online' || kind === 'local' || kind === 'uk'
        ? findSitemapDeal(kind, slug)
        : undefined);

    if (!sitemapEntry && !featured) return null;

    const sectionMeta = getDealSectionMeta(kind);
    const entry: SitemapDealEntry = sitemapEntry
      ? {
          ...sitemapEntry,
          title: featured?.title ?? sitemapEntry.title,
          brand: featured?.brand ?? sitemapEntry.brand,
          category: featured?.category ?? sitemapEntry.category,
          logoUrl: featured?.logoUrl ?? sitemapEntry.logoUrl,
          location: featured?.location ?? sitemapEntry.location,
          discountBadge: featured?.discountBadge ?? sitemapEntry.discountBadge,
        }
      : {
          kind,
          slug,
          path: getDealPathForKind(kind, slug),
          title: featured!.title,
          brand: featured!.brand,
          category: featured!.category,
          logoUrl: featured!.logoUrl,
          location: featured!.location ?? sectionMeta.countryName,
          discountBadge: featured!.discountBadge,
          tags: [sectionMeta.defaultTag],
        };

    return { entry, featured };
  }, [kind, slug, deals, catalogEntries]);

  useEffect(() => {
    setCopied(false);
    setRevealed(isRevealParam);
    setCodeModalOpen(isRevealParam);
    setUpvoted(false);
    setExtraVotes(0);
    setOpenFaq(0);
    setQuickEditOpen(false);
    setReviewFormOpen(false);
    setReviewError('');
    setReviewSubmittedBanner(false);
    setLinkAlert(null);
    setLinkReported(false);
  }, [kind, slug, isRevealParam]);

  // Track page impression whenever a valid deal page is viewed
  const resolvedSlug = resolved?.entry.slug;
  const resolvedBrand = resolved?.entry.brand ?? '';
  const resolvedTitle = resolved?.entry.title ?? '';
  const resolvedAffiliateUrl = useMemo(() => {
    if (!resolved) return '';
    const coupon = getAffiliateCoupon(resolved.entry.slug);
    return (
      sanitizeSafeUrl(resolved.featured?.url?.trim()) ??
      sanitizeSafeUrl(coupon?.url) ??
      ''
    );
  }, [resolved]);

  // Check whether this deal's outbound affiliate link is broken / 404 (persisted alert + 6h edge-cached live check)
  useEffect(() => {
    if (!resolvedSlug || !resolvedAffiliateUrl) return;
    let active = true;
    const runCheck = () => {
      checkPublicDealLinkHealth({
        slug: resolvedSlug,
        brand: resolvedBrand,
        title: resolvedTitle,
        kind: kind === 'jasper' ? 'online' : kind,
        affiliateUrl: resolvedAffiliateUrl,
      })
        .then((alert) => {
          if (active) setLinkAlert(alert);
        })
        .catch(() => {});
    };
    runCheck();
    const onUpdated = () => runCheck();
    window.addEventListener(SWD_LINK_ALERTS_EVENT, onUpdated);
    return () => {
      active = false;
      window.removeEventListener(SWD_LINK_ALERTS_EVENT, onUpdated);
    };
  }, [resolvedSlug, resolvedBrand, resolvedTitle, kind, resolvedAffiliateUrl]);
  useEffect(() => {
    if (!resolvedSlug) return;
    trackDealEvent(kind, resolvedSlug, 'impression');
  }, [kind, resolvedSlug]);

  // Fetch admin-approved public reviews + current user's private pending submissions from Supabase
  useEffect(() => {
    if (!resolvedSlug) return;
    let active = true;
    const loadReviews = () => {
      Promise.all([
        fetchApprovedDealReviews(resolvedSlug),
        fetchMyPendingDealReviews(resolvedSlug, user?.id),
      ])
        .then(([approved, pending]) => {
          if (!active) return;
          setApprovedReviews(approved);
          setMyPendingReviews(pending);
        })
        .catch(() => {});
    };
    loadReviews();
    const onUpdated = () => loadReviews();
    window.addEventListener(SWD_REVIEWS_EVENT, onUpdated);
    return () => {
      active = false;
      window.removeEventListener(SWD_REVIEWS_EVENT, onUpdated);
    };
  }, [resolvedSlug, user?.id]);

  const relatedDeals = useMemo(() => {
    if (!resolved) return [];
    const { entry } = resolved;
    const pool =
      kind === 'local'
        ? getAllLocalDeals()
        : kind === 'uk'
          ? getAllUkDeals()
          : getAllOnlineDeals();

    const sameCategory = pool.filter(
      (item) => item.slug !== entry.slug && item.category === entry.category,
    );
    const fallback = pool.filter((item) => item.slug !== entry.slug);
    return (sameCategory.length >= 6 ? sameCategory : [...sameCategory, ...fallback]).slice(0, 6);
  }, [resolved, kind]);

  if (!resolved) {
    const deletedRedirect = getDeletedDealRedirect(slug);
    if (deletedRedirect) {
      return <Navigate to={deletedRedirect} replace />;
    }
    return <NotFoundPage />;
  }

  const { entry, featured } = resolved;
  const categoryInfo =
    CATEGORIES.find((c) => c.id === entry.category) ??
    CATEGORIES.find((c) => c.id === 'fashion')!;

  const isLocal = kind === 'local';
  const sectionMeta = kind === 'jasper' ? null : getDealSectionMeta(kind);
  const rawLocation = featured?.location ?? entry.location;
  const isGenericCountryOnly =
    Boolean(rawLocation) &&
    Boolean(sectionMeta?.countryName) &&
    rawLocation!.trim().toLowerCase() === sectionMeta!.countryName!.toLowerCase();
  const hasPhysicalLocation =
    Boolean(rawLocation) &&
    kind !== 'uk' &&
    !isGenericCountryOnly &&
    !/^online\b/i.test(rawLocation!.trim());

  const googleMapsInfo = (() => {
    if (!hasPhysicalLocation || !rawLocation) return null;
    const loc = rawLocation.trim();
    const brandClean = entry.brand.trim();
    const suburb = loc.split(',')[0].trim().toLowerCase();
    const brandHasSuburb = suburb.length >= 3 && brandClean.toLowerCase().includes(suburb);

    let query: string;
    let zoom = 14;
    if (/^australia wide$/i.test(loc)) {
      query = `${brandClean}, Australia`;
      zoom = 12;
    } else if (/^online & in-store$/i.test(loc)) {
      query = `${brandClean}, Australia`;
      zoom = 12;
    } else if (brandHasSuburb) {
      const rest = loc.includes(',') ? loc.slice(loc.indexOf(',')) : '';
      query = `${brandClean}${rest}`;
    } else {
      query = `${brandClean}, ${loc}`;
    }

    return {
      label: loc,
      embedUrl: `https://maps.google.com/maps?q=${encodeURIComponent(query)}&t=&z=${zoom}&ie=UTF8&iwloc=&output=embed`,
      mapsUrl: `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(query)}`,
      directionsUrl: `https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent(query)}`,
    };
  })();
  const affiliateCoupon = getAffiliateCoupon(entry.slug);
  const promoCode =
    featured?.code ??
    (affiliateCoupon?.noCodeRequired
      ? undefined
      : (affiliateCoupon?.code ?? (!isLocal ? generateDeterministicCode(entry.slug) : undefined)));
  const baseVerified = featured?.verifiedCount ?? generateVerifiedCount(entry.slug);
  const verifiedTotal = baseVerified + extraVotes;
  const preferredLogo = resolveBrandLogo(entry.brand, featured?.logoUrl ?? entry.logoUrl);
  const heroCoverUrl = resolveDealCover({
    slug: entry.slug,
    brand: entry.brand,
    title: entry.title,
    category: entry.category,
    coverUrl: featured?.coverUrl,
    tags: entry.tags,
  });
  const rawOutbound = featured?.url?.trim();
  const safeFeaturedUrl = sanitizeSafeUrl(rawOutbound);
  const safeAffiliateUrl = sanitizeSafeUrl(affiliateCoupon?.url);
  const outboundUrl =
    safeFeaturedUrl ??
    safeAffiliateUrl ??
    (kind === 'jasper'
      ? 'https://www.jasper.ai/'
      : `https://www.google.com/search?q=${encodeURIComponent(`${entry.brand} official student discount`)}`);

  const saveableDeal: Deal = featured ?? {
    id: `${kind}-${entry.slug}`,
    slug: entry.slug,
    brand: entry.brand,
    brandInitials: entry.brand.slice(0, 2).toUpperCase(),
    brandBg: 'bg-[#741FA2]',
    brandText: 'text-white',
    logoUrl: preferredLogo,
    location: entry.location,
    title: entry.title,
    subtitle: isLocal
      ? `In-store student deal at ${entry.brand}${entry.location ? ` (${entry.location})` : ''}.`
      : `Verified ${entry.brand} student discount code and offers on Student Wow Deals.`,
    discountBadge: entry.discountBadge,
    discountValue: 15,
    category: entry.category,
    type: isLocal ? 'local' : 'code',
    code: promoCode,
    url: outboundUrl,
    verifiedCount: baseVerified,
    expiresInDays: 30,
    requiresVerification: false,
    terms: [],
    highlights: [],
  };

  const saved = isDealSaved(saveableDeal.id);
  const requiresVerification =
    getLocalOverrideBySlug(entry.slug)?.requiresVerification ??
    featured?.requiresVerification ??
    false;
  const canClaimDeal = !requiresVerification || isStudentVerified;

  const isCodeRevealed = (revealed || isRevealParam) && canClaimDeal;

  const handleRevealCode = () => {
    if (!promoCode || !canClaimDeal) return;
    trackDealEvent(kind, entry.slug, 'click');

    // Open the code reveal view in a new active tab (without auto-copying to clipboard)
    // and load the affiliate link in the current tab.
    const revealUrl = new URL(window.location.href);
    revealUrl.searchParams.set('reveal', '1');
    const newTab = window.open(revealUrl.toString(), '_blank');

    if (newTab) {
      try {
        newTab.opener = null;
        newTab.focus();
      } catch {
        // Ignore cross-window restrictions
      }
      if (outboundUrl) {
        window.location.assign(outboundUrl);
        return;
      }
    }

    // Fallback if a popup blocker prevented opening the new tab
    setRevealed(true);
    setCodeModalOpen(true);
  };

  const handleManualCopyCode = async () => {
    if (!promoCode || !canClaimDeal) return;
    trackDealEvent(kind, entry.slug, 'code_copy');
    try {
      await navigator.clipboard.writeText(promoCode);
      setCopied(true);
      pushToast({ title: `Copied code ${promoCode} for ${entry.brand}!`, variant: 'success' });
      setTimeout(() => setCopied(false), 2500);
    } catch {
      pushToast({ title: `Use code ${promoCode} at checkout`, variant: 'info' });
    }
  };

  const handleVoteWorked = async () => {
    if (upvoted) return;
    setUpvoted(true);
    setExtraVotes((v) => v + 1);
    pushToast({ title: `Thanks! Verified ${entry.brand} deal for other students.`, variant: 'success' });
    if (featured) {
      await incrementDealVerified(featured.id).catch(() => {});
    }
  };

  const handleReportBrokenLink = async () => {
    if (reportingBrokenLink || linkReported) return;
    setReportingBrokenLink(true);
    await reportBrokenDealLink({
      slug: entry.slug,
      brand: entry.brand,
      title: entry.title,
      kind: kind === 'jasper' ? 'online' : kind,
      affiliateUrl: outboundUrl,
      reason: 'Reported broken or 404 by student',
    });
    setReportingBrokenLink(false);
    setLinkReported(true);
    pushToast({
      title: 'Broken link reported — thank you!',
      description: `Our team has been alerted to check and update the ${entry.brand} link.`,
      variant: 'info',
    });
  };

  const baseReviewSummary = getDealReviewSummary({
    slug: entry.slug,
    brand: entry.brand,
    discountBadge: entry.discountBadge,
    isLocal,
    location: rawLocation,
    category: entry.category,
  });
  // Only admin-approved reviews go into the public list and public rating count
  const combinedReviews = [...approvedReviews, ...baseReviewSummary.reviews];
  const displayReviewCount = baseReviewSummary.reviewCount + approvedReviews.length;
  const displayRatingValue =
    approvedReviews.length > 0
      ? (
          (Number(baseReviewSummary.ratingValue) * baseReviewSummary.reviewCount +
            approvedReviews.reduce((acc, r) => acc + r.rating, 0)) /
          displayReviewCount
        ).toFixed(1)
      : baseReviewSummary.ratingValue;

  const handleSubmitReview = async (e: React.FormEvent) => {
    e.preventDefault();
    const body = reviewText.trim();
    if (body.length < 10) {
      setReviewError('Please write at least 10 characters about how this student deal worked.');
      return;
    }

    const m = (user?.user_metadata ?? {}) as { first_name?: string; last_name?: string };
    const defaultName =
      [m.first_name, m.last_name ? `${m.last_name[0]}.` : ''].filter(Boolean).join(' ').trim() ||
      'Student Member';
    const finalAuthor = reviewName.trim() || defaultName;
    const finalInstitution = reviewInstitution.trim() || institutionName || undefined;

    setReviewError('');
    setReviewSubmitting(true);
    const res = await submitDealReview({
      dealSlug: entry.slug,
      dealKind: kind,
      dealBrand: entry.brand,
      dealTitle: entry.title,
      userId: user?.id ?? null,
      authorName: finalAuthor,
      institution: finalInstitution,
      rating: reviewRating,
      reviewBody: body,
    });
    setReviewSubmitting(false);

    if (!res.ok) {
      setReviewError(res.error || 'Could not submit your review. Please try again.');
      return;
    }

    if (res.review) {
      setMyPendingReviews((prev) => [res.review!, ...prev.filter((r) => r.id !== res.review!.id)]);
    }
    setReviewText('');
    setReviewRating(5);
    setReviewFormOpen(false);
    setReviewSubmittedBanner(true);
    pushToast({
      title: 'Review submitted for moderation',
      description: `Your ${entry.brand} review is pending admin approval before going public.`,
      variant: 'info',
    });
  };

  const faqs = isLocal
    ? [
        {
          q: `How do I redeem the ${entry.brand} student discount in-store?`,
          a: `Visit ${entry.brand}${entry.location ? ` in ${entry.location}` : ''} and present your valid student ID card or show this listing on the Student Wow Deals app before ordering or paying.`,
        },
        {
          q: `Is the ${entry.brand} student deal free to use?`,
          a: 'Yes! Student Wow Deals is 100% free for university, TAFE, college, and high school students. Simply bring your current student ID.',
        },
        {
          q: `Can I combine this ${entry.brand} student offer with other specials?`,
          a: 'Most local student offers cannot be stacked with other in-store promos or public holiday specials. Check with staff when ordering.',
        },
      ]
    : [
        {
          q: `Does ${entry.brand} offer a student discount?`,
          a: `Yes! Students can unlock savings at ${entry.brand} using our verified student code or direct student offer link above.`,
        },
        {
          q: `How do I apply my ${entry.brand} student discount code?`,
          a: `Click "Reveal Code" to view your code and open ${entry.brand}'s official store, then enter the promo code into the discount/coupon box at checkout.`,
        },
        {
          q: `Do I need a student email to claim the ${entry.brand} deal?`,
          a: `Some ${entry.brand} offers require quick verification with a university/college email (.edu, .edu.au, .ac.uk) or Student Wow Deals membership, while select codes apply instantly at checkout.`,
        },
      ];

  const terms = featured?.terms?.length
    ? featured.terms
    : isLocal
      ? [
          `Valid at participating ${entry.brand} location${entry.location ? ` (${entry.location})` : ''}.`,
          'Valid current student photo ID must be shown at the time of purchase.',
          'Not valid in conjunction with any other offer or third-party delivery app.',
        ]
      : [
          `Valid for eligible students shopping online at ${entry.brand}.`,
          'Exclusions may apply on gift cards, clearance items, or select new-season drops.',
          'Offers are verified regularly and may change at partner discretion.',
        ];

  const highlights = featured?.highlights?.length
    ? featured.highlights
    : isLocal
      ? [
          `Instant in-store savings at ${entry.brand}`,
          `Located in ${entry.location ?? 'Australia'}`,
          '100% free to claim — just flash your student ID',
        ]
      : [
          `Verified ${entry.brand} student savings (${entry.discountBadge})`,
          'Quick copy-and-paste checkout redemption',
          'Updated for 2026 student shoppers',
        ];

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
      {/* Breadcrumbs */}
      <nav aria-label="Breadcrumb" className="flex flex-wrap items-center gap-1.5 text-xs font-medium text-[#3F3F3F] dark:text-slate-400">
        <Link to="/" className="hover:text-[#741FA2] hover:underline">
          Home
        </Link>
        <ChevronRight className="h-3.5 w-3.5 text-slate-400" />
        {isLocal ? (
          <Link to="/local-deals" className="hover:text-[#741FA2] hover:underline">
            Local Deals
          </Link>
        ) : sectionMeta?.countryPath && sectionMeta.countryName ? (
          <Link to={sectionMeta.countryPath} className="hover:text-[#741FA2] hover:underline">
            {sectionMeta.countryName}
          </Link>
        ) : (
          <>
            <Link to="/discounts" className="hover:text-[#741FA2] hover:underline">
              Discounts
            </Link>
            <ChevronRight className="h-3.5 w-3.5 text-slate-400" />
            <Link to={`/discounts/${categoryInfo.id}`} className="hover:text-[#741FA2] hover:underline">
              {categoryInfo.name}
            </Link>
          </>
        )}
        <ChevronRight className="h-3.5 w-3.5 text-slate-400" />
        <span className="truncate font-semibold text-[#741FA2] dark:text-purple-300">
          {entry.brand}
        </span>
      </nav>

      {/* Main Deal Hero Card */}
      <div className="swd-hero-shadow mt-5 rounded-[12px] border border-white bg-white dark:border-purple-900/50 dark:bg-[#1B1226]">
        {heroCoverUrl && (
          <div className="relative h-52 w-full overflow-hidden rounded-t-[12px] sm:h-64">
            <img
              src={heroCoverUrl}
              alt={entry.title}
              className="h-full w-full object-cover"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-black/55 via-black/15 to-transparent" />
            <span className="absolute bottom-4 left-6 inline-flex items-center gap-1.5 rounded-full bg-[#741FA2] px-4 py-1.5 text-xs font-bold text-white shadow-md">
              <Zap className="h-3.5 w-3.5 fill-current" />
              {entry.discountBadge}
            </span>
          </div>
        )}

        <div className="p-5 sm:p-8 lg:p-10">
          <div className="flex flex-col gap-5 md:flex-row md:items-start md:justify-between md:gap-6">
            <div className="flex items-start gap-3.5 sm:gap-5">
              <PartnerLogo
                name={entry.brand}
                logoUrl={preferredLogo}
                sizeClass="h-16 w-16 sm:h-20 sm:w-20"
                paddingClass="p-2"
              />
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <span className="inline-flex items-center gap-1 rounded-full bg-[#23A455]/12 px-2.5 py-0.5 text-xs font-semibold text-[#1B8142] dark:bg-emerald-500/20 dark:text-emerald-300">
                    <CheckCircle2 className="h-3.5 w-3.5" />
                    Verified {isLocal ? 'Local Listing' : 'Student Offer'}
                  </span>
                  <Link
                    to={`/discounts/${categoryInfo.id}`}
                    className="inline-flex items-center gap-1 rounded-full bg-[#741FA2]/10 px-2.5 py-0.5 text-xs font-semibold text-[#741FA2] transition hover:bg-[#741FA2] hover:text-white dark:bg-purple-500/20 dark:text-purple-200"
                  >
                    {categoryInfo.name}
                  </Link>
                  {entry.tags
                    .filter((t) => t !== 'Online Code' && t !== 'In-Store')
                    .map((tag) => (
                      <Link
                        key={tag}
                        to={`/discounts/${categoryInfo.id}?tag=${encodeURIComponent(tag)}`}
                        className="inline-flex items-center rounded-full bg-slate-100 px-2.5 py-0.5 text-xs font-medium text-[#3F3F3F] transition hover:bg-[#741FA2]/15 hover:text-[#741FA2] dark:bg-purple-950/60 dark:text-slate-300"
                      >
                        #{tag}
                      </Link>
                    ))}
                  {googleMapsInfo ? (
                    <a
                      href="#location-map"
                      className="inline-flex items-center gap-1 rounded-full bg-slate-100 px-2.5 py-0.5 text-xs font-medium text-[#3F3F3F] transition hover:bg-[#741FA2]/15 hover:text-[#741FA2] dark:bg-purple-950/60 dark:text-slate-300"
                    >
                      <MapPin className="h-3 w-3 text-[#741FA2]" />
                      {googleMapsInfo.label}
                    </a>
                  ) : (
                    rawLocation && (
                      <span className="inline-flex items-center gap-1 rounded-full bg-slate-100 px-2.5 py-0.5 text-xs font-medium text-[#3F3F3F] dark:bg-purple-950/60 dark:text-slate-300">
                        <MapPin className="h-3 w-3 text-[#741FA2]" />
                        {rawLocation}
                      </span>
                    )
                  )}
                </div>

                <h1 className="mt-2.5 text-2xl font-bold leading-tight text-[#020202] sm:text-4xl dark:text-white">
                  {entry.title}
                </h1>
                <p className="mt-2 max-w-2xl text-[15px] leading-relaxed text-[#3F3F3F] dark:text-slate-300">
                  {featured?.subtitle ??
                    (isLocal
                      ? `Flash your student ID at ${entry.brand}${entry.location ? ` (${entry.location})` : ''} to claim this exclusive in-store student discount.`
                      : `Unlock verified ${entry.brand} student discount codes, promo deals, and student perks. Updated for 2026.`)}
                </p>
              </div>
            </div>

            <div className="grid w-full grid-cols-2 gap-2.5 border-t border-slate-100 pt-4 md:flex md:w-auto md:shrink-0 md:items-center md:border-t-0 md:pt-0 dark:border-purple-900/40">
              {isAdmin && (
                <button
                  type="button"
                  onClick={() => setQuickEditOpen(true)}
                  className="col-span-2 inline-flex h-11 w-full shrink-0 items-center justify-center gap-2 whitespace-nowrap rounded-full bg-[#741FA2] px-4 text-sm font-semibold text-white shadow-xs transition hover:bg-[#54366D] cursor-pointer md:col-span-1 md:h-10 md:w-auto"
                >
                  <Pencil className="h-4 w-4 shrink-0" />
                  <span>Quick Edit</span>
                </button>
              )}
              <ShareDealButton
                title={entry.title}
                brand={entry.brand}
                discountBadge={entry.discountBadge}
                className="w-full md:w-auto"
              />
              <button
                type="button"
                onClick={() => {
                  if (!saved) trackDealEvent(kind, entry.slug, 'save');
                  toggleSaveDeal(saveableDeal);
                }}
                className={`inline-flex h-11 w-full shrink-0 items-center justify-center gap-2 whitespace-nowrap rounded-full border px-4 text-sm font-semibold transition cursor-pointer md:h-10 md:w-auto ${
                  saved
                    ? 'border-[#741FA2] bg-[#741FA2]/10 text-[#741FA2] dark:text-purple-200'
                    : 'border-slate-200 bg-white text-[#181818] hover:border-[#741FA2] hover:text-[#741FA2] dark:border-purple-900/60 dark:bg-[#120B1A] dark:text-slate-200'
                }`}
              >
                <Bookmark className={`h-4 w-4 shrink-0 ${saved ? 'fill-current' : ''}`} />
                <span>{saved ? 'Saved' : 'Save Deal'}</span>
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Main Content + Sidebar Grid */}
      <div className="mt-8 grid gap-8 lg:grid-cols-12">
        {/* Left 8 Columns: Offer Box + How to Redeem + FAQs */}
        <div className="min-w-0 space-y-8 lg:col-span-8">
          {/* Active Offer / Code Box */}
          <section className="swd-card-shadow rounded-[10px] border border-white bg-white p-6 sm:p-7 dark:border-purple-900/50 dark:bg-[#1B1226]">
            <h2 className="text-xl font-bold text-[#020202] dark:text-white">
              {isLocal
                ? `How to Claim ${entry.brand} In-Store`
                : `All ${entry.brand} Discount Codes & Offers`}
            </h2>

            {isAdmin && linkAlert && (linkAlert.status === 'broken' || linkAlert.status === 'warning') && (
              <div
                role="alert"
                className={`mt-4 flex flex-col gap-3 rounded-[10px] border p-4 sm:flex-row sm:items-start sm:justify-between ${
                  linkAlert.status === 'broken'
                    ? 'border-rose-300 bg-rose-50/90 text-rose-950 dark:border-rose-800/70 dark:bg-rose-950/40 dark:text-rose-100'
                    : 'border-amber-300 bg-amber-50/90 text-amber-950 dark:border-amber-800/70 dark:bg-amber-950/40 dark:text-amber-100'
                }`}
              >
                <div className="flex items-start gap-2.5">
                  {linkAlert.status === 'broken' ? (
                    <Link2Off className="mt-0.5 h-5 w-5 shrink-0 text-rose-600 dark:text-rose-400" />
                  ) : (
                    <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0 text-amber-600 dark:text-amber-400" />
                  )}
                  <div className="min-w-0 text-xs leading-relaxed">
                    <div className="flex flex-wrap items-center gap-2">
                      <p className="text-sm font-extrabold">
                        {linkAlert.status === 'broken'
                          ? `Partner Link Warning${linkAlert.httpStatus ? ` (HTTP ${linkAlert.httpStatus})` : ' — Broken Link Detected'}`
                          : 'Partner Link Under Review'}
                      </p>
                      <span className="rounded-full bg-slate-900/10 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider dark:bg-white/15">
                        Admin Only
                      </span>
                    </div>
                    <p className="mt-0.5 opacity-90">
                      {linkAlert.status === 'broken'
                        ? `Automated link monitor flagged an issue with the ${entry.brand} affiliate link (${linkAlert.errorReason || '404 / destination unavailable'}). Hidden from public visitors.`
                        : `This ${entry.brand} affiliate link was flagged for verification (${linkAlert.errorReason || 'reported broken'}). Hidden from public visitors.`}
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setQuickEditOpen(true)}
                  className="inline-flex shrink-0 items-center gap-1.5 self-start rounded-full bg-rose-600 px-3.5 py-1.5 text-xs font-bold text-white shadow-2xs transition hover:bg-rose-700 cursor-pointer"
                >
                  <Pencil className="h-3 w-3" />
                  Fix Affiliate Link
                </button>
              </div>
            )}

            <div className="mt-5 rounded-[10px] border border-[#741FA2]/20 bg-[#741FA2]/[0.03] p-5 dark:border-purple-500/30 dark:bg-purple-950/30">
              <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="inline-flex items-center gap-1 rounded-full bg-[#741FA2] px-3 py-1 text-xs font-bold text-white">
                      <Zap className="h-3.5 w-3.5 fill-current" />
                      {entry.discountBadge}
                    </span>
                    {requiresVerification && (
                      <span className="inline-flex items-center gap-1 rounded-full bg-[#741FA2]/12 px-2.5 py-1 text-[11px] font-bold text-[#741FA2] dark:bg-purple-500/20 dark:text-purple-200">
                        <Lock className="h-3 w-3" />
                        Verified Students Only
                      </span>
                    )}
                  </div>
                  <h3 className="mt-2.5 text-lg font-bold text-[#020202] dark:text-white">
                    {entry.title}
                  </h3>
                  <p className="mt-1 text-xs text-[#3F3F3F] dark:text-slate-300">
                    {verifiedTotal.toLocaleString()} students verified this deal &middot; 100% Free
                  </p>
                </div>

                {!canClaimDeal ? (
                  <div className="flex shrink-0 flex-col gap-2 sm:items-end">
                    <div className="flex flex-wrap items-center gap-2">
                      {promoCode && (
                        <span className="inline-flex items-center gap-1.5 rounded-[8px] border-2 border-dashed border-[#741FA2]/40 bg-white px-3.5 py-2 font-mono text-xs font-bold tracking-wider text-slate-400 dark:bg-[#120B1A] dark:text-slate-400">
                          <Lock className="h-3.5 w-3.5 text-[#741FA2]" />
                          LOCKED
                        </span>
                      )}
                      {verifiedEmail && userRole === 'business' ? (
                        <span className="rounded-full border border-[#741FA2]/30 bg-white px-4 py-2 text-xs font-semibold text-[#741FA2] dark:bg-[#120B1A] dark:text-purple-200">
                          Student Account Required
                        </span>
                      ) : verifiedEmail ? (
                        <Link
                          to="/verify"
                          className="inline-flex items-center gap-1.5 rounded-full bg-[#741FA2] px-5 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-[#54366D]"
                        >
                          <Lock className="h-3.5 w-3.5" />
                          Verify Student Education Email
                        </Link>
                      ) : (
                        <>
                          <Link
                            to="/join-now"
                            className="inline-flex items-center gap-1.5 rounded-full bg-[#741FA2] px-5 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-[#54366D]"
                          >
                            <Lock className="h-3.5 w-3.5" />
                            Verify &amp; Unlock Free
                          </Link>
                          <Link
                            to="/login?redirect=/student-portal"
                            className="inline-flex items-center justify-center rounded-full border border-[#741FA2]/35 bg-white px-4 py-2.5 text-sm font-semibold text-[#741FA2] transition hover:bg-[#741FA2]/8 dark:bg-[#120B1A] dark:text-purple-200"
                          >
                            Log In
                          </Link>
                        </>
                      )}
                    </div>
                    <p className="text-[11px] font-medium text-[#3F3F3F] dark:text-slate-400">
                      Sign in as a verified student to reveal &amp; claim this offer.
                    </p>
                  </div>
                ) : promoCode ? (
                  <div className="flex shrink-0 flex-col gap-2 sm:items-end">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="select-all rounded-[8px] border-2 border-dashed border-[#741FA2]/50 bg-white px-4 py-2 font-mono text-sm font-bold tracking-wider text-[#741FA2] dark:bg-[#120B1A] dark:text-[#00E5FF]">
                        {isCodeRevealed ? promoCode : `${promoCode.slice(0, 3)}••••`}
                      </span>
                      {isCodeRevealed ? (
                        <button
                          type="button"
                          onClick={() => void handleManualCopyCode()}
                          className="inline-flex items-center gap-1.5 rounded-full bg-[#741FA2] px-5 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-[#54366D] cursor-pointer"
                        >
                          {copied ? <Check className="h-4 w-4" /> : <Copy className="h-4 w-4" />}
                          {copied ? 'Copied!' : 'Copy Code'}
                        </button>
                      ) : (
                        <button
                          type="button"
                          onClick={handleRevealCode}
                          className="inline-flex items-center gap-1.5 rounded-full bg-[#741FA2] px-5 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-[#54366D] cursor-pointer"
                        >
                          <Sparkles className="h-4 w-4 text-[#00E5FF]" />
                          Reveal Code
                        </button>
                      )}
                    </div>
                    <a
                      href={outboundUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      onClick={() => trackDealEvent(kind, entry.slug, 'click')}
                      className="inline-flex items-center gap-1 text-xs font-semibold text-[#741FA2] hover:underline dark:text-purple-300"
                    >
                      Go to {entry.brand}
                      <ExternalLink className="h-3.5 w-3.5" />
                    </a>
                  </div>
                ) : !isLocal ? (
                  <div className="flex shrink-0 flex-col gap-2 sm:items-end">
                    <a
                      href={outboundUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      onClick={() => trackDealEvent(kind, entry.slug, 'click')}
                      className="inline-flex items-center justify-center gap-2 rounded-full bg-[#741FA2] px-6 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-[#54366D]"
                    >
                      Claim Deal at {entry.brand}
                      <ExternalLink className="h-4 w-4" />
                    </a>
                    <span className="text-[11px] font-medium text-[#3F3F3F] dark:text-slate-400">
                      No code required &mdash; student offer applies via link
                    </span>
                  </div>
                ) : (
                  <div className="flex shrink-0 flex-col gap-2 sm:items-end">
                    {isStudentVerified && wowId ? (
                      <button
                        type="button"
                        onClick={() => {
                          trackDealEvent(kind, entry.slug, 'click');
                          setWowIdModalOpen(true);
                        }}
                        className="inline-flex items-center justify-center gap-2 rounded-full bg-[#741FA2] px-6 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-[#54366D] cursor-pointer"
                      >
                        <QrCode className="h-4 w-4 text-[#00E5FF]" />
                        Redeem In-Store with WOW ID
                      </button>
                    ) : verifiedEmail ? (
                      <Link
                        to="/verify"
                        onClick={() => trackDealEvent(kind, entry.slug, 'click')}
                        className="inline-flex items-center justify-center gap-2 rounded-full bg-[#741FA2] px-6 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-[#54366D]"
                      >
                        <QrCode className="h-4 w-4 text-[#00E5FF]" />
                        Verify Student Email for WOW ID
                      </Link>
                    ) : (
                      <Link
                        to="/join-now"
                        onClick={() => trackDealEvent(kind, entry.slug, 'click')}
                        className="inline-flex items-center justify-center gap-2 rounded-full bg-[#741FA2] px-6 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-[#54366D]"
                      >
                        <QrCode className="h-4 w-4 text-[#00E5FF]" />
                        Get Free WOW ID QR Pass
                      </Link>
                    )}
                    <span className="text-[11px] font-medium text-[#3F3F3F] dark:text-slate-400">
                      {isStudentVerified && wowId
                        ? `Show your WOW ID (${wowId}) QR code at counter · NFC coming soon`
                        : 'Verified students get a free WOW ID QR code for in-store redemption'}
                    </span>
                    <Link
                      to="/local-deals"
                      onClick={() => trackDealEvent(kind, entry.slug, 'click')}
                      className="inline-flex items-center gap-1 text-xs font-semibold text-[#741FA2] hover:underline dark:text-purple-300"
                    >
                      <MapPin className="h-3.5 w-3.5" />
                      View on Local Deals Map
                    </Link>
                  </div>
                )}
              </div>

              {/* Highlights + Feedback bar */}
              <ul className="mt-5 grid gap-2 border-t border-[#741FA2]/15 pt-4 text-sm text-[#181818] sm:grid-cols-2 dark:text-slate-200">
                {highlights.map((h) => (
                  <li key={h} className="flex items-start gap-2">
                    <Sparkles className="mt-0.5 h-4 w-4 shrink-0 text-[#741FA2] dark:text-[#00E5FF]" />
                    <span>{h}</span>
                  </li>
                ))}
              </ul>

              <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-[#741FA2]/15 pt-3.5 text-xs text-[#3F3F3F] dark:text-slate-400">
                <span>Did this {entry.brand} student deal work for you?</span>
                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={handleVoteWorked}
                    disabled={upvoted}
                    className={`inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 font-semibold transition ${
                      upvoted
                        ? 'bg-[#23A455]/15 text-[#1B8142] dark:text-emerald-300'
                        : 'bg-white text-[#741FA2] shadow-2xs ring-1 ring-[#741FA2]/25 hover:bg-[#741FA2] hover:text-white cursor-pointer dark:bg-[#120B1A] dark:text-purple-200'
                    }`}
                  >
                    <ThumbsUp className="h-3.5 w-3.5" />
                    {upvoted ? 'Verified! Thanks' : 'Yes, it worked!'}
                  </button>
                  {/^https?:\/\//i.test(outboundUrl) && (
                    <button
                      type="button"
                      onClick={() => void handleReportBrokenLink()}
                      disabled={reportingBrokenLink || linkReported}
                      className={`inline-flex items-center gap-1 rounded-full px-3 py-1.5 font-semibold transition ${
                        linkReported
                          ? 'bg-amber-100 text-amber-800 dark:bg-amber-950/60 dark:text-amber-300'
                          : 'text-slate-500 hover:bg-rose-50 hover:text-rose-700 cursor-pointer dark:text-slate-400 dark:hover:bg-rose-950/40 dark:hover:text-rose-300'
                      }`}
                    >
                      <Flag className="h-3 w-3" />
                      {linkReported
                        ? 'Link Reported'
                        : reportingBrokenLink
                          ? 'Reporting...'
                          : 'Report broken link'}
                    </button>
                  )}
                </div>
              </div>
            </div>

            <p className="mt-4 text-xs text-[#3F3F3F] dark:text-slate-400">
              When you buy through links on Student Wow Deals{' '}
              <Link
                to="/terms-and-conditions"
                className="font-medium text-[#741FA2] underline hover:text-[#54366D] dark:text-purple-300"
              >
                we may earn a commission.
              </Link>
            </p>
          </section>

          {/* Interactive Google Maps Embed for Deals with a Location */}
          {googleMapsInfo && (
            <section
              id="location-map"
              className="swd-card-shadow rounded-[12px] border border-white bg-white p-5 sm:p-7 dark:border-purple-900/50 dark:bg-[#1B1226]"
            >
              <div className="flex items-start gap-3.5">
                <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-[10px] bg-[#741FA2]/10 text-[#741FA2] dark:bg-purple-500/20 dark:text-purple-200">
                  <MapPin className="h-5 w-5" />
                </span>
                <div className="min-w-0">
                  <h2 className="text-lg font-bold text-[#020202] dark:text-white">
                    Location &amp; Map
                  </h2>
                  <p className="mt-1 text-sm leading-snug text-[#3F3F3F] dark:text-slate-300">
                    {entry.brand} &middot; {googleMapsInfo.label}
                  </p>
                </div>
              </div>

              <div className="mt-5 overflow-hidden rounded-[10px] border border-slate-200/80 bg-slate-100 h-64 sm:h-80 dark:border-purple-900/50 dark:bg-[#120B1A]">
                <iframe
                  title={`${entry.brand} Google Map`}
                  src={googleMapsInfo.embedUrl}
                  loading="lazy"
                  referrerPolicy="no-referrer-when-downgrade"
                  allowFullScreen
                  className="h-full w-full border-0"
                />
              </div>

              <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2">
                <a
                  href={googleMapsInfo.directionsUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  onClick={() => trackDealEvent(kind, entry.slug, 'click')}
                  className="inline-flex h-11 w-full items-center justify-center gap-2 whitespace-nowrap rounded-full bg-[#741FA2] px-5 text-sm font-semibold text-white shadow-2xs transition hover:bg-[#54366D]"
                >
                  <Navigation className="h-4 w-4 shrink-0" />
                  <span>Get Directions</span>
                </a>
                <a
                  href={googleMapsInfo.mapsUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  onClick={() => trackDealEvent(kind, entry.slug, 'click')}
                  className="inline-flex h-11 w-full items-center justify-center gap-2 whitespace-nowrap rounded-full border border-slate-200 bg-white px-5 text-sm font-semibold text-[#181818] transition hover:border-[#741FA2] hover:text-[#741FA2] dark:border-purple-900/60 dark:bg-[#120B1A] dark:text-slate-200"
                >
                  <span>Open in Google Maps</span>
                  <ExternalLink className="h-4 w-4 shrink-0" />
                </a>
              </div>
            </section>
          )}

          {/* Student Reviews & Rating (matches Product/LocalBusiness Review Schema) */}
          <section className="swd-card-shadow rounded-[10px] border border-white bg-white p-6 sm:p-7 dark:border-purple-900/50 dark:bg-[#1B1226]">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="text-lg font-bold text-[#020202] dark:text-white">
                  Student Reviews for {entry.brand}
                </h2>
                <div className="mt-1.5 flex flex-wrap items-center gap-2">
                  <div className="flex items-center gap-0.5 text-amber-400" aria-label={`Rated ${displayRatingValue} out of 5`}>
                    {[1, 2, 3, 4, 5].map((star) => (
                      <Star
                        key={star}
                        className={`h-4 w-4 ${
                          star <= Math.round(Number(displayRatingValue))
                            ? 'fill-amber-400 text-amber-400'
                            : 'text-slate-300 dark:text-slate-600'
                        }`}
                      />
                    ))}
                  </div>
                  <span className="text-sm font-extrabold text-[#020202] dark:text-white">
                    {displayRatingValue} / 5
                  </span>
                  <span className="text-xs text-[#3F3F3F] dark:text-slate-400">
                    ({displayReviewCount} student {displayReviewCount === 1 ? 'review' : 'reviews'})
                  </span>
                </div>
              </div>

              <button
                type="button"
                onClick={() => setReviewFormOpen((prev) => !prev)}
                className="inline-flex items-center gap-1.5 rounded-full border border-[#741FA2]/30 bg-[#741FA2]/5 px-4 py-2 text-xs font-bold text-[#741FA2] transition hover:bg-[#741FA2] hover:text-white cursor-pointer dark:border-purple-500/40 dark:bg-purple-500/15 dark:text-purple-200"
              >
                <Star className="h-3.5 w-3.5" />
                {reviewFormOpen ? 'Cancel' : 'Write a Review'}
              </button>
            </div>

            {reviewSubmittedBanner && (
              <div className="mt-4 flex items-start gap-3 rounded-[10px] border border-amber-300/80 bg-amber-50 p-4 dark:border-amber-700/60 dark:bg-amber-950/30">
                <Clock className="mt-0.5 h-4 w-4 shrink-0 text-amber-600 dark:text-amber-300" />
                <div className="min-w-0 flex-1 text-xs leading-relaxed text-amber-950 dark:text-amber-100">
                  <p className="font-bold">Thank you! Your review is pending admin moderation.</p>
                  <p className="mt-0.5 text-amber-900/90 dark:text-amber-200/90">
                    All student reviews are checked by our team before going live. Once approved, it
                    will appear publicly below.
                  </p>
                </div>
              </div>
            )}

            {reviewFormOpen && (
              <form
                onSubmit={(e) => void handleSubmitReview(e)}
                className="mt-4 space-y-3 rounded-[10px] border border-[#741FA2]/20 bg-[#FAF7FC] p-4 dark:border-purple-800/60 dark:bg-[#120B1A]"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex flex-wrap items-center gap-3">
                    <span className="text-xs font-bold text-[#181818] dark:text-slate-200">
                      Your Rating:
                    </span>
                    <div className="flex items-center gap-1">
                      {[1, 2, 3, 4, 5].map((star) => (
                        <button
                          key={star}
                          type="button"
                          onClick={() => setReviewRating(star)}
                          aria-label={`Rate ${star} stars`}
                          className="cursor-pointer p-0.5"
                        >
                          <Star
                            className={`h-5 w-5 transition ${
                              star <= reviewRating
                                ? 'fill-amber-400 text-amber-400'
                                : 'text-slate-300 dark:text-slate-600'
                            }`}
                          />
                        </button>
                      ))}
                    </div>
                  </div>
                </div>
                <div className="grid gap-2.5 sm:grid-cols-2">
                  <input
                    type="text"
                    value={reviewName}
                    onChange={(e) => setReviewName(e.target.value)}
                    placeholder="Your name (e.g. Alex M.)"
                    maxLength={80}
                    className="h-9 w-full rounded-[8px] border border-slate-200 bg-white px-3 text-xs text-[#181818] focus:border-[#741FA2] focus:outline-none dark:border-purple-900/60 dark:bg-[#1B1226] dark:text-white"
                  />
                  <input
                    type="text"
                    value={reviewInstitution}
                    onChange={(e) => setReviewInstitution(e.target.value)}
                    placeholder={
                      institutionName
                        ? `University (${institutionName})`
                        : 'University / College (optional)'
                    }
                    maxLength={120}
                    className="h-9 w-full rounded-[8px] border border-slate-200 bg-white px-3 text-xs text-[#181818] focus:border-[#741FA2] focus:outline-none dark:border-purple-900/60 dark:bg-[#1B1226] dark:text-white"
                  />
                </div>
                <textarea
                  rows={3}
                  required
                  minLength={10}
                  maxLength={1500}
                  value={reviewText}
                  onChange={(e) => {
                    setReviewText(e.target.value);
                    if (reviewError) setReviewError('');
                  }}
                  placeholder={`Share how the ${entry.brand} student discount worked for you (at least 10 characters)...`}
                  className="w-full rounded-[8px] border border-slate-200 bg-white p-3 text-xs text-[#181818] focus:border-[#741FA2] focus:outline-none dark:border-purple-900/60 dark:bg-[#1B1226] dark:text-white"
                />
                {reviewError && (
                  <p className="text-xs font-semibold text-rose-600 dark:text-rose-400">
                    {reviewError}
                  </p>
                )}
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <p className="text-[11px] text-[#3F3F3F] dark:text-slate-400">
                    New reviews are held in pending moderation until approved.
                  </p>
                  <button
                    type="submit"
                    disabled={reviewSubmitting}
                    className="rounded-full bg-[#741FA2] px-5 py-2 text-xs font-bold text-white transition hover:bg-[#54366D] disabled:opacity-60 cursor-pointer"
                  >
                    {reviewSubmitting ? 'Submitting...' : 'Submit for Moderation'}
                  </button>
                </div>
              </form>
            )}

            {myPendingReviews.length > 0 && (
              <div className="mt-4 space-y-2.5">
                {myPendingReviews.map((rev) => (
                  <div
                    key={rev.id}
                    className="rounded-[10px] border border-dashed border-amber-300 bg-amber-50/70 p-3.5 dark:border-amber-700/60 dark:bg-amber-950/25"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="inline-flex items-center gap-1 rounded-full bg-amber-200/90 px-2 py-0.5 text-[10px] font-extrabold uppercase tracking-wider text-amber-900 dark:bg-amber-900/70 dark:text-amber-200">
                          <Clock className="h-3 w-3" />
                          Pending Admin Approval
                        </span>
                        <span className="text-xs font-bold text-[#020202] dark:text-white">
                          {rev.author}
                        </span>
                        <div className="flex items-center gap-0.5 text-amber-400">
                          {[1, 2, 3, 4, 5].map((star) => (
                            <Star
                              key={star}
                              className={`h-3 w-3 ${
                                star <= rev.rating
                                  ? 'fill-amber-400 text-amber-400'
                                  : 'text-slate-300 dark:text-slate-600'
                              }`}
                            />
                          ))}
                        </div>
                      </div>
                      <span className="text-[10px] font-medium text-amber-800 dark:text-amber-300">
                        Only visible to you until approved
                      </span>
                    </div>
                    <p className="mt-1.5 text-xs leading-relaxed text-[#3F3F3F] dark:text-slate-300">
                      {rev.reviewBody}
                    </p>
                  </div>
                ))}
              </div>
            )}

            <div className="mt-4 divide-y divide-slate-100 dark:divide-purple-900/40">
              {combinedReviews.slice(0, 8).map((rev) => (
                <article key={rev.id} className="py-3.5 first:pt-1 last:pb-0">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="text-xs font-bold text-[#020202] dark:text-white">
                        {rev.author}
                      </span>
                      <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2 py-0.5 text-[10px] font-bold text-emerald-700 ring-1 ring-emerald-200/80 dark:bg-emerald-950/60 dark:text-emerald-300 dark:ring-emerald-800/60">
                        <CheckCircle2 className="h-3 w-3" />
                        Verified Student
                      </span>
                      {rev.institution && (
                        <span className="rounded-full bg-[#741FA2]/8 px-2 py-0.5 text-[10px] font-semibold text-[#741FA2] dark:bg-purple-500/20 dark:text-purple-200">
                          {rev.institution}
                        </span>
                      )}
                      <div className="flex items-center gap-0.5 text-amber-400">
                        {[1, 2, 3, 4, 5].map((star) => (
                          <Star
                            key={star}
                            className={`h-3 w-3 ${
                              star <= rev.rating
                                ? 'fill-amber-400 text-amber-400'
                                : 'text-slate-300 dark:text-slate-600'
                            }`}
                          />
                        ))}
                      </div>
                    </div>
                    <time
                      dateTime={rev.datePublished}
                      className="text-[11px] text-slate-400"
                    >
                      {rev.datePublished}
                    </time>
                  </div>
                  <p className="mt-1.5 text-xs leading-relaxed text-[#3F3F3F] dark:text-slate-300">
                    {rev.reviewBody}
                  </p>
                </article>
              ))}
            </div>
          </section>

          {/* Terms & Conditions */}
          <section className="swd-card-shadow rounded-[10px] border border-white bg-white p-6 sm:p-7 dark:border-purple-900/50 dark:bg-[#1B1226]">
            <h2 className="text-lg font-bold text-[#020202] dark:text-white">
              Terms &amp; Eligibility
            </h2>
            <ul className="mt-3 space-y-2 text-sm leading-relaxed text-[#3F3F3F] dark:text-slate-300">
              {terms.map((t) => (
                <li key={t} className="flex items-start gap-2.5">
                  <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-[#741FA2]" />
                  <span>{t}</span>
                </li>
              ))}
            </ul>
          </section>

          {/* Brand FAQs */}
          <section className="swd-card-shadow rounded-[10px] border border-white bg-white p-6 sm:p-7 dark:border-purple-900/50 dark:bg-[#1B1226]">
            <h2 className="text-lg font-bold text-[#020202] dark:text-white">
              {entry.brand} Student Discount FAQs
            </h2>
            <div className="mt-4 divide-y divide-slate-200/80 dark:divide-purple-900/50">
              {faqs.map((faq, idx) => {
                const isOpen = openFaq === idx;
                return (
                  <div key={faq.q} className="py-3.5">
                    <button
                      type="button"
                      onClick={() => setOpenFaq(isOpen ? null : idx)}
                      className="flex w-full items-center justify-between gap-4 text-left text-[15px] font-semibold text-[#020202] cursor-pointer dark:text-white"
                    >
                      <span>{faq.q}</span>
                      <ChevronDown
                        className={`h-4 w-4 shrink-0 text-[#741FA2] transition-transform ${
                          isOpen ? 'rotate-180' : ''
                        }`}
                      />
                    </button>
                    {isOpen && (
                      <p className="mt-2 text-sm leading-relaxed text-[#3F3F3F] dark:text-slate-300">
                        {faq.a}
                      </p>
                    )}
                  </div>
                );
              })}
            </div>
          </section>
        </div>

        {/* Right 4 Columns: Quick Summary + Join CTA */}
        <aside className="min-w-0 space-y-6 lg:col-span-4">
          <div className="swd-card-shadow rounded-[10px] border border-white bg-white p-6 dark:border-purple-900/50 dark:bg-[#1B1226]">
            <h2 className="text-base font-bold text-[#020202] dark:text-white">
              Deal Summary
            </h2>
            <dl className="mt-4 space-y-3 text-sm">
              <div className="flex items-center justify-between border-b border-slate-100 pb-2.5 dark:border-purple-900/40">
                <dt className="text-[#3F3F3F] dark:text-slate-400">Brand</dt>
                <dd className="font-semibold text-[#020202] dark:text-white">{entry.brand}</dd>
              </div>
              <div className="flex items-center justify-between border-b border-slate-100 pb-2.5 dark:border-purple-900/40">
                <dt className="text-[#3F3F3F] dark:text-slate-400">Offer</dt>
                <dd className="font-semibold text-[#741FA2] dark:text-purple-300">{entry.discountBadge}</dd>
              </div>
              <div className="flex items-center justify-between border-b border-slate-100 pb-2.5 dark:border-purple-900/40">
                <dt className="text-[#3F3F3F] dark:text-slate-400">Category</dt>
                <dd>
                  <Link
                    to={`/discounts/${categoryInfo.id}`}
                    className="font-semibold text-[#741FA2] hover:underline dark:text-purple-300"
                  >
                    {categoryInfo.name}
                  </Link>
                </dd>
              </div>
              <div className="flex items-center justify-between">
                <dt className="text-[#3F3F3F] dark:text-slate-400">Redemption</dt>
                <dd className="font-semibold text-[#020202] dark:text-white">
                  {isLocal ? 'In-Store (Student ID)' : 'Online Code / Link'}
                </dd>
              </div>
            </dl>
          </div>

          <div className="swd-card-shadow rounded-[10px] bg-[#741FA2] p-6 text-white">
            <h2 className="text-lg font-bold">Never miss a student drop</h2>
            <p className="mt-2 text-sm leading-relaxed text-white/90">
              Join Student Wow Deals free to save your favourite offers and unlock exclusive local campus deals.
            </p>
            <div className="mt-5 flex flex-col gap-2.5">
              <Link
                to="/join-now"
                className="inline-flex items-center justify-center rounded-full bg-white px-5 py-2.5 text-sm font-semibold text-[#54366D] transition hover:bg-[#FAFAFA]"
              >
                Join Now — It&apos;s Free
              </Link>
              <Link
                to="/brands"
                className="inline-flex items-center justify-center rounded-full border border-white/40 px-5 py-2.5 text-sm font-medium text-white transition hover:bg-white/15"
              >
                Browse All 800+ Brands
              </Link>
            </div>
          </div>
        </aside>
      </div>

      {/* Related Deals Section */}
      {relatedDeals.length > 0 && (
        <section className="mt-14">
          <div className="flex items-center justify-between gap-4">
            <h2 className="text-xl font-bold text-[#020202] dark:text-white">
              {isLocal
                ? 'You May Also Be Interested In'
                : `Interested in more ${categoryInfo.name} discounts?`}
            </h2>
            <Link
              to={isLocal ? '/local-deals' : `/discounts/${categoryInfo.id}`}
              className="inline-flex items-center gap-0.5 text-sm font-semibold text-[#741FA2] hover:underline dark:text-purple-300"
            >
              View All
              <ChevronRight className="h-4 w-4" />
            </Link>
          </div>

          <div className="mt-5 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {relatedDeals.map((rel) => (
              <Link
                key={rel.path}
                to={rel.path}
                className="swd-card-shadow group flex min-w-0 max-w-full items-center gap-4 overflow-hidden rounded-[9px] border border-white bg-white p-4 transition hover:-translate-y-0.5 hover:border-[#741FA2]/40 dark:border-purple-900/50 dark:bg-[#1B1226]"
              >
                <PartnerLogo
                  name={rel.brand}
                  logoUrl={resolveBrandLogo(rel.brand, rel.logoUrl)}
                  sizeClass="h-12 w-12"
                  paddingClass="p-1.5"
                />
                <div className="min-w-0 flex-1">
                  <span className="inline-block rounded-full bg-[#741FA2]/10 px-2 py-0.5 text-[11px] font-semibold text-[#741FA2] dark:text-purple-200">
                    {rel.discountBadge}
                  </span>
                  <h3 className="mt-1 truncate text-sm font-bold text-[#020202] group-hover:text-[#741FA2] dark:text-white">
                    {rel.title}
                  </h3>
                  {rel.location && (
                    <p className="mt-0.5 truncate text-xs text-[#3F3F3F] dark:text-slate-400">
                      {rel.location}
                    </p>
                  )}
                </div>
                <ChevronRight className="h-4 w-4 shrink-0 text-slate-400 group-hover:text-[#741FA2]" />
              </Link>
            ))}
          </div>
        </section>
      )}
      {isAdmin && quickEditOpen && (
        <QuickEditDealDrawer
          open={quickEditOpen}
          initialRecord={(() => {
            const override = getLocalOverrideBySlug(entry.slug);
            if (override) return override;
            const base: AdminDealRecord = featured
              ? dealToAdminRecord(featured, entry)
              : catalogEntryToAdminRecord(entry);
            return {
              ...base,
              kind: kind === 'jasper' ? 'online' : kind,
              code: base.code ?? promoCode,
              url: base.url || outboundUrl,
              logoUrl: base.logoUrl ?? preferredLogo,
              coverUrl: base.coverUrl ?? heroCoverUrl,
              location: base.location ?? rawLocation,
              highlights: base.highlights.length > 0 ? base.highlights : highlights,
              terms: base.terms.length > 0 ? base.terms : terms,
            };
          })()}
          onClose={() => setQuickEditOpen(false)}
          onSaved={(savedRecord, newPath) => {
            if (kind !== 'jasper' && savedRecord.kind !== kind) {
              navigate(newPath, { replace: true });
            }
          }}
        />
      )}

      {/* Revealed Promo Code Modal (shown in the new active tab, no auto-copy) */}
      {codeModalOpen && promoCode && canClaimDeal && (
        <div
          className="fixed inset-0 z-[70] flex items-center justify-center bg-black/65 p-4 backdrop-blur-xs"
          onClick={() => setCodeModalOpen(false)}
        >
          <div
            className="relative w-full max-w-md rounded-[18px] border border-[#741FA2]/20 bg-white p-6 text-center shadow-2xl dark:border-purple-900/60 dark:bg-[#1B1226]"
            onClick={(e) => e.stopPropagation()}
          >
            <button
              type="button"
              onClick={() => setCodeModalOpen(false)}
              aria-label="Close code popup"
              className="absolute right-4 top-4 flex h-8 w-8 items-center justify-center rounded-full bg-slate-100 text-slate-500 transition hover:bg-slate-200 cursor-pointer dark:bg-purple-950/60 dark:text-slate-300"
            >
              <X className="h-4 w-4" />
            </button>

            <div className="mx-auto flex justify-center">
              <PartnerLogo
                name={entry.brand}
                logoUrl={preferredLogo}
                sizeClass="h-14 w-14"
                paddingClass="p-2"
              />
            </div>

            <span className="mt-3 inline-flex items-center gap-1 rounded-full bg-[#741FA2]/10 px-3 py-1 text-xs font-bold text-[#741FA2] dark:bg-purple-500/20 dark:text-purple-200">
              <Zap className="h-3.5 w-3.5 fill-current" />
              {entry.discountBadge}
            </span>

            <h3 className="mt-2.5 text-lg font-extrabold text-[#020202] dark:text-white">
              Your {entry.brand} Student Code
            </h3>
            <p className="mt-1 text-xs text-[#3F3F3F] dark:text-slate-300">
              Enter this code at {entry.brand} checkout to claim your student discount.
            </p>

            <div className="mt-4 rounded-[12px] border-2 border-dashed border-[#741FA2]/50 bg-[#FAF7FC] px-4 py-4 dark:border-purple-500/50 dark:bg-[#120B1A]">
              <p className="select-all font-mono text-2xl font-black tracking-widest text-[#741FA2] dark:text-[#00E5FF]">
                {promoCode}
              </p>
            </div>

            <div className="mt-5 flex flex-col gap-2.5 sm:flex-row">
              <button
                type="button"
                onClick={() => void handleManualCopyCode()}
                className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-full border border-[#741FA2]/35 bg-white px-5 py-2.5 text-sm font-semibold text-[#741FA2] transition hover:bg-[#741FA2]/8 cursor-pointer dark:border-purple-500/40 dark:bg-[#231833] dark:text-purple-200"
              >
                {copied ? <Check className="h-4 w-4" /> : <Copy className="h-4 w-4" />}
                {copied ? 'Copied!' : 'Copy Code'}
              </button>
              <a
                href={outboundUrl}
                target="_blank"
                rel="noopener noreferrer"
                onClick={() => trackDealEvent(kind, entry.slug, 'click')}
                className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-full bg-[#741FA2] px-5 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-[#54366D]"
              >
                Go to {entry.brand}
                <ExternalLink className="h-4 w-4" />
              </a>
            </div>
          </div>
        </div>
      )}

      {/* In-Store WOW ID QR Redemption Modal */}
      {wowIdModalOpen && (
        <div
          className="fixed inset-0 z-[70] flex items-center justify-center bg-black/70 p-4 backdrop-blur-xs"
          onClick={() => setWowIdModalOpen(false)}
        >
          <div
            className="relative w-full max-w-md"
            onClick={(e) => e.stopPropagation()}
          >
            <button
              type="button"
              onClick={() => setWowIdModalOpen(false)}
              aria-label="Close WOW ID pass"
              className="absolute -right-2 -top-2 z-20 flex h-9 w-9 items-center justify-center rounded-full bg-white text-slate-700 shadow-lg hover:bg-slate-100 cursor-pointer"
            >
              <X className="h-4 w-4" />
            </button>
            <WowIdCard
              wowId={wowId}
              isVerified={isStudentVerified}
              displayName={(() => {
                const m = (user?.user_metadata ?? {}) as {
                  first_name?: string;
                  last_name?: string;
                };
                const full = [m.first_name, m.last_name].filter(Boolean).join(' ').trim();
                return full || (verifiedEmail ?? '').split('@')[0] || 'Verified Student';
              })()}
              institutionName={institutionName}
              studentEmail={studentEmail ?? verifiedEmail}
              countryCode={countryCode}
              userCountry={
                ((user?.user_metadata ?? {}) as { country?: string }).country?.trim() ||
                'Australia'
              }
              avatarInitials={(() => {
                const m = (user?.user_metadata ?? {}) as {
                  first_name?: string;
                  last_name?: string;
                };
                if (m.first_name && m.last_name) {
                  return `${m.first_name[0]}${m.last_name[0]}`.toUpperCase();
                }
                return ((verifiedEmail ?? 'SW').slice(0, 2) || 'SW').toUpperCase();
              })()}
              dealContext={{
                brand: entry.brand,
                title: entry.title,
                discountBadge: entry.discountBadge,
              }}
              compact
            />
          </div>
        </div>
      )}
    </div>
  );
}
