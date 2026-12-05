import { supabase } from './supabase';
import { resolveDealCover } from './media';
import { createLeadId, upsertLocalLead } from './leadsStorage';
import { getCategoryPagePath } from './routes';
import {
  adminRecordToDeal,
  getDealPathForKind,
  registerCloudDeletedDeal,
  setCloudDeletedDeals,
  unregisterCloudDeletedRedirect,
  type AdminDealRecord,
  type DealKind,
  type DeletedDealEntry,
} from './dealOverrides';
import { getAffiliateCoupon } from '../data/affiliateCoupons';

export const DELETED_REDIRECT_DEAL_TYPE = 'deleted_redirect';
import type {
  BlogArticle,
  CategoryId,
  CountryItem,
  Deal,
  DealType,
  LeadRecord,
  LeadSource,
  LeadStage,
  LocalListing,
  UserProfileRecord,
  UserRole,
} from '../types/deal';

interface DealRow {
  id: string;
  slug: string;
  brand: string;
  brand_initials: string;
  brand_bg: string;
  brand_text: string;
  logo_url: string | null;
  cover_url: string | null;
  location: string | null;
  title: string;
  subtitle: string;
  discount_badge: string;
  discount_value: number;
  cashback_bonus: string | null;
  category: string;
  type: string;
  code: string | null;
  url: string;
  featured_code: boolean;
  featured_local: boolean;
  trending: boolean;
  verified_count: number;
  expires_in_days: number;
  requires_verification: boolean;
  terms: string[] | null;
  highlights: string[] | null;
}

interface LocalListingRow {
  id: string;
  listing_type: 'deals' | 'events' | 'rent';
  title: string;
  brand: string;
  category: string;
  location: string;
  country: string;
  phone: string | null;
  badge: string;
  excerpt: string;
  cover_url: string;
  logo_url: string | null;
  lat: number;
  lng: number;
  url: string;
}

interface BlogArticleRow {
  id: string;
  slug: string;
  title: string;
  category: BlogArticle['category'];
  category_label: string;
  date: string;
  read_time: string;
  image: string;
  excerpt: string;
  featured: boolean;
  content: string[] | null;
}

interface BrandRow {
  id: string;
  letter: string;
  name: string;
  discount: string;
  deal_slug: string;
}

interface CountryRow {
  code: string;
  name: string;
  deals_count: string;
  flag: string;
  image: string | null;
  description: string;
}

const LEGACY_DEAL_SLUG_MAP: Record<string, string> = {
  'uber-student-discount-code': 'uber',
  'wolt-student-discount-code': 'wolt-student-discount',
  'anytime-fitness-student-discount': 'anytime-fitness-maroochydore',
  'subway-student-discount': 'subway-australia',
};

const LEGACY_CATEGORY_MAP: Record<string, CategoryId> = {
  tech: 'entertainment',
  software: 'entertainment',
  study: 'entertainment',
  food: 'food-drink',
  health: 'health-fitness',
  travel: 'student-travel',
};

const LEGACY_SEED_CODES = new Set([
  'SWDALI40',
  'ZALWOW20',
  'CANVASTU20',
  'HMWOW15',
  'WOWEATS15',
  'ASOSWOW15',
  'DECWOW15',
  'ASUSWOW15',
  'TEMUWOW30',
  'UBERWOW20',
  'WOLTWOW10',
  'GRAMWOW40',
  'STUDENT',
]);

const LEGACY_SEED_URLS = new Set([
  'https://www.aliexpress.com/',
  'https://www.zalando.com/',
  'https://www.canva.com/',
  'https://www2.hm.com/',
  'https://www.asos.com/',
  'https://www.decathlon.com.au/',
  'https://www.eventcinemas.com.au/',
  'https://www.asus.com/',
  'https://www.temu.com/',
  'https://wolt.com/',
  'https://www.grammarly.com/',
  'https://www.emirates.com/',
]);

function mapDeal(row: DealRow): Deal {
  const normalizedSlug = LEGACY_DEAL_SLUG_MAP[row.slug] ?? row.slug;
  const normalizedCategory = (LEGACY_CATEGORY_MAP[row.category] ?? row.category) as CategoryId;
  const affiliate = getAffiliateCoupon(normalizedSlug);

  const resolvedCode =
    affiliate && (!row.code || LEGACY_SEED_CODES.has(row.code.trim()))
      ? affiliate.noCodeRequired
        ? undefined
        : (affiliate.code ?? row.code ?? undefined)
      : (row.code ?? undefined);

  const resolvedUrl =
    affiliate && (!row.url || LEGACY_SEED_URLS.has(row.url.trim()))
      ? affiliate.url
      : row.url;

  return {
    id: row.id,
    slug: normalizedSlug,
    brand: row.brand,
    brandInitials: row.brand_initials,
    brandBg: row.brand_bg,
    brandText: row.brand_text,
    logoUrl:
      row.logo_url && row.logo_url !== '/images/card-wolt.png'
        ? row.logo_url
        : normalizedSlug === 'wolt-student-discount'
          ? '/images/logo-wolt.svg'
          : normalizedSlug === 'temu-student-discount-code'
            ? '/images/logo-temu.svg'
            : normalizedSlug === 'uber'
              ? '/images/logo-uber.svg'
              : undefined,
    coverUrl: resolveDealCover({
      slug: normalizedSlug,
      brand: row.brand,
      title: row.title,
      category: normalizedCategory,
      coverUrl: row.cover_url ?? undefined,
    }),
    location: row.location ?? undefined,
    title: row.title,
    subtitle: row.subtitle,
    discountBadge: row.discount_badge,
    discountValue: row.discount_value,
    cashbackBonus: row.cashback_bonus ?? undefined,
    category: normalizedCategory,
    type: row.type as DealType,
    code: resolvedCode,
    url: resolvedUrl,
    featuredCode: row.featured_code,
    featuredLocal: row.featured_local,
    trending: row.trending,
    verifiedCount: row.verified_count,
    expiresInDays: row.expires_in_days,
    requiresVerification: row.requires_verification,
    terms: Array.isArray(row.terms) ? row.terms : [],
    highlights: Array.isArray(row.highlights) ? row.highlights : [],
  };
}

function mapLocalListing(row: LocalListingRow): LocalListing {
  return {
    id: row.id,
    listingType: row.listing_type,
    title: row.title,
    brand: row.brand,
    category: row.category,
    location: row.location,
    country: row.country,
    phone: row.phone ?? undefined,
    badge: row.badge,
    excerpt: row.excerpt,
    coverUrl: row.cover_url,
    logoUrl: row.logo_url ?? undefined,
    lat: row.lat,
    lng: row.lng,
    url: row.url,
  };
}

function mapBlogArticle(row: BlogArticleRow): BlogArticle {
  return {
    id: row.id,
    slug: row.slug,
    title: row.title,
    category: row.category,
    categoryLabel: row.category_label,
    date: row.date,
    readTime: row.read_time,
    image: row.image,
    excerpt: row.excerpt,
    featured: row.featured,
    content: Array.isArray(row.content) ? row.content : [],
  };
}

const LOCAL_COUNTRY_IMAGES: Record<string, string> = {
  au: '/images/country-au.jpg',
  uk: '/images/country-uk.jpg',
  es: '/images/country-es.jpg',
  dk: '/images/country-dk.jpg',
  nz: '/images/country-nz.jpg',
  us: '/images/country-us.jpg',
  ca: '/images/country-ca.jpg',
  fr: '/images/country-fr.jpg',
  th: '/images/country-th.jpg',
  pl: '/images/country-pl.jpg',
};

function mapCountry(row: CountryRow): CountryItem {
  const code = row.code.toLowerCase();
  const isLegacyLocalPng = row.image?.startsWith('/images/country-') && row.image.endsWith('.png');
  const resolvedImage =
    !row.image || isLegacyLocalPng
      ? LOCAL_COUNTRY_IMAGES[code] ?? undefined
      : row.image;

  return {
    code: row.code,
    name: row.name,
    dealsCount: row.deals_count,
    flag: row.flag,
    image: resolvedImage,
    description: row.description,
  };
}

// Lightweight session cache so route transitions stay instant while always sourcing from Supabase
let dealsCache: Deal[] | null = null;
let dealsPromise: Promise<Deal[]> | null = null;

let listingsCache: LocalListing[] | null = null;
let listingsPromise: Promise<LocalListing[]> | null = null;

let blogCache: BlogArticle[] | null = null;
let blogPromise: Promise<BlogArticle[]> | null = null;

let brandsCache: Record<string, { name: string; discount: string; slug: string }[]> | null = null;
let brandsPromise: Promise<Record<string, { name: string; discount: string; slug: string }[]>> | null = null;

let countriesCache: CountryItem[] | null = null;
let countriesPromise: Promise<CountryItem[]> | null = null;

export function getCachedDeals() {
  return dealsCache;
}

interface DeletedDealMetaPayload {
  __swdDeletedMeta: true;
  originalId?: string;
  originalType?: DealType;
  originalUrl?: string;
  originalCashbackBonus?: string | null;
  kind?: DealKind;
  deletedAt?: string;
  wasCustomOrEdited?: boolean;
}

function parseDeletedDealRow(row: DealRow): DeletedDealEntry {
  let meta: DeletedDealMetaPayload | null = null;
  if (row.cashback_bonus && row.cashback_bonus.trim().startsWith('{')) {
    try {
      const parsed = JSON.parse(row.cashback_bonus) as Partial<DeletedDealMetaPayload>;
      if (parsed && parsed.__swdDeletedMeta) {
        meta = parsed as DeletedDealMetaPayload;
      }
    } catch {
      // ignore non-JSON cashback_bonus
    }
  }

  const normalizedCategory = (LEGACY_CATEGORY_MAP[row.category] ?? row.category) as CategoryId;
  const redirectTo =
    row.url && row.url.startsWith('/')
      ? row.url
      : getCategoryPagePath(normalizedCategory);
  const kind: DealKind = meta?.kind ?? 'online';
  const fromPath = getDealPathForKind(kind, row.slug);
  const deletedAt = meta?.deletedAt || new Date().toISOString();

  const snapshot: AdminDealRecord | undefined = meta?.originalUrl
    ? {
        id: meta.originalId || row.slug,
        slug: row.slug.toLowerCase(),
        kind,
        brand: row.brand || row.slug,
        title: row.title || row.brand || row.slug,
        subtitle: row.subtitle || '',
        discountBadge: row.discount_badge || 'Student Deal',
        discountValue: Number.isFinite(row.discount_value) ? row.discount_value : 15,
        cashbackBonus: meta.originalCashbackBonus ?? undefined,
        category: normalizedCategory,
        type: meta.originalType ?? 'code',
        code: row.code ?? undefined,
        url: meta.originalUrl,
        location: row.location ?? undefined,
        logoUrl: row.logo_url ?? undefined,
        coverUrl: row.cover_url ?? undefined,
        tags: [],
        terms: Array.isArray(row.terms) ? row.terms : [],
        highlights: Array.isArray(row.highlights) ? row.highlights : [],
        featuredCode: Boolean(row.featured_code),
        featuredLocal: Boolean(row.featured_local),
        trending: Boolean(row.trending),
        verifiedCount: Number.isFinite(row.verified_count) ? row.verified_count : 500,
        expiresInDays: Number.isFinite(row.expires_in_days) ? row.expires_in_days : 30,
        requiresVerification: Boolean(row.requires_verification),
      }
    : undefined;

  return {
    slug: row.slug.toLowerCase(),
    brand: row.brand || row.slug,
    title: row.title || row.brand || row.slug,
    category: normalizedCategory,
    kind,
    fromPath,
    redirectTo,
    logoUrl: row.logo_url ?? undefined,
    deletedAt,
    source: 'cloud',
    snapshot,
  };
}

export async function fetchDeals(force = false): Promise<Deal[]> {
  if (!force && dealsCache) return dealsCache;
  if (!force && dealsPromise) return dealsPromise;

  dealsPromise = (async () => {
    const { data, error } = await supabase
      .from('deals')
      .select('*')
      .order('verified_count', { ascending: false });
    if (error) throw error;
    const rows = (data as DealRow[]) ?? [];
    const deletedEntries: DeletedDealEntry[] = [];
    const activeRows: DealRow[] = [];

    for (const row of rows) {
      if (row.type === DELETED_REDIRECT_DEAL_TYPE) {
        deletedEntries.push(parseDeletedDealRow(row));
      } else {
        activeRows.push(row);
      }
    }

    setCloudDeletedDeals(deletedEntries);
    dealsCache = activeRows.map(mapDeal);
    return dealsCache;
  })();

  try {
    return await dealsPromise;
  } finally {
    dealsPromise = null;
  }
}

export function getCachedLocalListings() {
  return listingsCache && listingsCache.length > 0 ? listingsCache : null;
}

export async function fetchLocalListings(force = false): Promise<LocalListing[]> {
  if (!force && listingsCache && listingsCache.length > 0) return listingsCache;
  if (!force && listingsPromise) return listingsPromise;

  listingsPromise = (async () => {
    const { data, error } = await supabase
      .from('local_listings')
      .select('*')
      .order('created_at', { ascending: false });
    if (error) throw error;
    const mapped = (data as LocalListingRow[]).map(mapLocalListing);
    if (mapped.length > 0) {
      listingsCache = mapped;
    }
    return mapped;
  })();

  try {
    return await listingsPromise;
  } finally {
    listingsPromise = null;
  }
}

export function getCachedBlogArticles() {
  return blogCache && blogCache.length > 0 ? blogCache : null;
}

export async function fetchBlogArticles(force = false): Promise<BlogArticle[]> {
  if (!force && blogCache && blogCache.length > 0) return blogCache;
  if (!force && blogPromise) return blogPromise;

  blogPromise = (async () => {
    const { data, error } = await supabase
      .from('blog_articles')
      .select('*')
      .order('featured', { ascending: false });
    if (error) throw error;
    const mapped = (data as BlogArticleRow[]).map(mapBlogArticle);
    if (mapped.length > 0) {
      blogCache = mapped;
    }
    return mapped;
  })();

  try {
    return await blogPromise;
  } finally {
    blogPromise = null;
  }
}

export function getCachedBrandsAZ() {
  return brandsCache && Object.keys(brandsCache).length > 0 ? brandsCache : null;
}

export async function fetchBrandsAZ(
  force = false,
): Promise<Record<string, { name: string; discount: string; slug: string }[]>> {
  if (!force && brandsCache && Object.keys(brandsCache).length > 0) return brandsCache;
  if (!force && brandsPromise) return brandsPromise;

  brandsPromise = (async () => {
    const { data, error } = await supabase
      .from('brands_directory')
      .select('*')
      .order('name', { ascending: true });
    if (error) throw error;

    const grouped: Record<string, { name: string; discount: string; slug: string }[]> = {};
    for (const row of data as BrandRow[]) {
      const letter = row.letter.toUpperCase();
      if (!grouped[letter]) grouped[letter] = [];
      grouped[letter].push({
        name: row.name,
        discount: row.discount,
        slug: row.deal_slug,
      });
    }
    if (Object.keys(grouped).length > 0) {
      brandsCache = grouped;
    }
    return grouped;
  })();

  try {
    return await brandsPromise;
  } finally {
    brandsPromise = null;
  }
}

export function getCachedCountries() {
  return countriesCache && countriesCache.length > 0 ? countriesCache : null;
}

export async function fetchCountries(force = false): Promise<CountryItem[]> {
  if (!force && countriesCache && countriesCache.length > 0) return countriesCache;
  if (!force && countriesPromise) return countriesPromise;

  countriesPromise = (async () => {
    const { data, error } = await supabase
      .from('countries')
      .select('*')
      .order('sort_order', { ascending: true });
    if (error) throw error;
    const mapped = (data as CountryRow[]).map(mapCountry);
    if (mapped.length > 0) {
      countriesCache = mapped;
    }
    return mapped;
  })();

  try {
    return await countriesPromise;
  } finally {
    countriesPromise = null;
  }
}

export async function incrementDealVerified(dealId: string): Promise<number | null> {
  const { data, error } = await supabase.rpc('increment_deal_verified', {
    target_deal_id: dealId,
  });
  if (error) return null;
  if (dealsCache && typeof data === 'number') {
    dealsCache = dealsCache.map((d) => (d.id === dealId ? { ...d, verifiedCount: data } : d));
  }
  return typeof data === 'number' ? data : null;
}

export async function fetchUserSavedDealIds(userId: string): Promise<string[]> {
  const { data, error } = await supabase
    .from('saved_deals')
    .select('deal_id')
    .eq('user_id', userId);
  if (error) throw error;
  return (data as { deal_id: string }[]).map((r) => r.deal_id);
}

export async function saveUserDeal(userId: string, dealId: string) {
  const { error } = await supabase
    .from('saved_deals')
    .upsert({ user_id: userId, deal_id: dealId }, { onConflict: 'user_id,deal_id' });
  if (error) throw error;
}

export async function removeUserDeal(userId: string, dealId: string) {
  const { error } = await supabase
    .from('saved_deals')
    .delete()
    .eq('user_id', userId)
    .eq('deal_id', dealId);
  if (error) throw error;
}

export async function upsertUserProfile(profile: {
  id: string;
  firstName?: string;
  lastName?: string;
  email: string;
  studentEmail?: string | null;
  studentVerifiedAt?: string | null;
  wowId?: string | null;
  country?: string;
  role?: UserRole;
}) {
  const payload: Record<string, unknown> = {
    id: profile.id,
    first_name: profile.firstName ?? null,
    last_name: profile.lastName ?? null,
    email: profile.email,
    country: profile.country ?? 'Australia',
    updated_at: new Date().toISOString(),
  };
  if (profile.role) {
    payload.role = profile.role;
  }
  if (profile.studentEmail !== undefined) {
    payload.student_email = profile.studentEmail;
  }
  if (profile.studentVerifiedAt !== undefined) {
    payload.student_verified_at = profile.studentVerifiedAt;
  }
  if (profile.wowId !== undefined) {
    payload.wow_id = profile.wowId;
  }

  const { error } = await supabase.from('profiles').upsert(payload, { onConflict: 'id' });
  if (
    error &&
    (error.code === '42703' ||
      /role|student_email|student_verified_at|wow_id/i.test(error.message ?? ''))
  ) {
    // Graceful fallback if optional columns haven't been migrated yet
    delete payload.role;
    delete payload.student_email;
    delete payload.student_verified_at;
    delete payload.wow_id;
    const retry = await supabase.from('profiles').upsert(payload, { onConflict: 'id' });
    if (retry.error) throw retry.error;
    return;
  }
  if (error) throw error;
}

export async function fetchUserStudentVerification(userId: string): Promise<{
  studentEmail: string | null;
  studentVerifiedAt: string | null;
  wowId: string | null;
}> {
  try {
    const { data, error } = await supabase
      .from('profiles')
      .select('student_email, student_verified_at, wow_id')
      .eq('id', userId)
      .maybeSingle();
    if (error) {
      if (error.code === '42703' || /wow_id/i.test(error.message ?? '')) {
        const legacy = await supabase
          .from('profiles')
          .select('student_email, student_verified_at')
          .eq('id', userId)
          .maybeSingle();
        if (legacy.error || !legacy.data) {
          return { studentEmail: null, studentVerifiedAt: null, wowId: null };
        }
        const row = legacy.data as {
          student_email?: string | null;
          student_verified_at?: string | null;
        };
        return {
          studentEmail: row.student_email ? row.student_email.trim().toLowerCase() : null,
          studentVerifiedAt: row.student_verified_at ?? null,
          wowId: null,
        };
      }
      return { studentEmail: null, studentVerifiedAt: null, wowId: null };
    }
    if (!data) {
      return { studentEmail: null, studentVerifiedAt: null, wowId: null };
    }
    const row = data as {
      student_email?: string | null;
      student_verified_at?: string | null;
      wow_id?: string | null;
    };
    return {
      studentEmail: row.student_email ? row.student_email.trim().toLowerCase() : null,
      studentVerifiedAt: row.student_verified_at ?? null,
      wowId: row.wow_id ? row.wow_id.trim().toUpperCase() : null,
    };
  } catch {
    return { studentEmail: null, studentVerifiedAt: null, wowId: null };
  }
}

export async function submitLocalListing(input: {
  listingType: 'deals' | 'events' | 'rent';
  title: string;
  brand: string;
  contactName: string;
  email: string;
  phone: string;
  website?: string;
  category: string;
  location: string;
  details: string;
}) {
  const id = `user-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
  const sourceRecordId = `local_listing:${id}`;
  const cleanEmail = input.email.trim().toLowerCase();
  const cleanPhone = input.phone.trim();
  const cleanContact = input.contactName.trim();
  const rawWebsite = (input.website ?? '').trim();
  const cleanWebsite =
    rawWebsite && !/^https?:\/\//i.test(rawWebsite) && /^[a-z0-9.-]+\.[a-z]{2,}/i.test(rawWebsite)
      ? `https://${rawWebsite}`
      : rawWebsite;
  const cleanBrand = input.brand.trim() || input.title.trim();
  const cleanTitle = input.title.trim();
  const cleanLocation = input.location.trim();
  const cleanDetails = input.details.trim();

  const coverUrl =
    input.listingType === 'rent'
      ? '/images/deals/niche-student-accommodation.jpg'
      : input.listingType === 'events'
        ? '/images/deals/niche-live-events.jpg'
        : '/images/deals/niche-online-retail.jpg';

  // 1. Always capture into Supabase `partner_enquiries` so every submission flows directly into
  //    the Lead Dashboard (/admin/leads/) across all devices with email, phone, contact & offer details.
  const leadNotesLines = [
    `Source: Local Listing`,
    `ListingRef: ${sourceRecordId}`,
    `ListingType: ${input.listingType.toUpperCase()}`,
    cleanContact ? `Contact: ${cleanContact}` : '',
    cleanPhone ? `Phone: ${cleanPhone}` : '',
    cleanWebsite ? `Website: ${cleanWebsite}` : '',
    `Location: ${cleanLocation}`,
    `ListingTitle: ${cleanTitle}`,
    cleanDetails,
  ]
    .filter(Boolean)
    .join('\n');

  const { error: enquiryError } = await supabase.from('partner_enquiries').insert({
    brand_name: cleanBrand,
    email: cleanEmail,
    offer_details: leadNotesLines,
  });
  if (enquiryError) throw enquiryError;

  // 2. Also submit as a pending local listing for moderation
  await supabase
    .from('local_listings')
    .insert({
      id,
      listing_type: input.listingType,
      title: cleanTitle,
      brand: cleanBrand,
      category: input.category,
      location: cleanLocation,
      country: 'Australia',
      phone: cleanPhone || null,
      badge:
        input.listingType === 'events'
          ? 'Student Event'
          : input.listingType === 'rent'
            ? 'Student Living'
            : 'Community Deal',
      excerpt: cleanDetails,
      cover_url: coverUrl,
      url: /^https?:\/\//i.test(cleanWebsite) ? cleanWebsite : '/local-deals/',
      status: 'pending',
    })
    .then(() => {
      listingsCache = null;
    }, () => {});

  // 3. Mirror locally using the exact same sourceRecordId so Lead Dashboard deduplicates seamlessly
  const now = new Date().toISOString();
  upsertLocalLead({
    id: createLeadId(),
    companyName: cleanBrand,
    contactName: cleanContact,
    email: cleanEmail,
    phone: cleanPhone,
    website: cleanWebsite,
    source: 'local_listing',
    sourceRecordId,
    stage: 'new',
    value: 0,
    currency: 'AUD',
    lastContactedAt: null,
    nextMeetingAt: null,
    nextMeetingTitle: '',
    notes: `[${input.listingType.toUpperCase()} — ${cleanLocation}]\n${cleanTitle}\n\n${cleanDetails}`,
    createdAt: now,
    updatedAt: now,
  });
}

export async function submitPartnerEnquiry(input: {
  brandName: string;
  contactName?: string;
  email: string;
  phone?: string;
  offerDetails: string;
}) {
  const detailsWithContact = [
    input.contactName?.trim() ? `Contact: ${input.contactName.trim()}` : '',
    input.phone?.trim() ? `Phone: ${input.phone.trim()}` : '',
    input.offerDetails.trim(),
  ]
    .filter(Boolean)
    .join('\n');

  const { error } = await supabase.from('partner_enquiries').insert({
    brand_name: input.brandName,
    email: input.email,
    offer_details: detailsWithContact,
  });
  if (error) throw error;

  const now = new Date().toISOString();
  upsertLocalLead({
    id: createLeadId(),
    companyName: input.brandName,
    contactName: input.contactName?.trim() ?? '',
    email: input.email,
    phone: input.phone?.trim() ?? '',
    website: '',
    source: 'business_enquiry',
    sourceRecordId: `partner_local:${input.email.toLowerCase()}:${now.slice(0, 16)}`,
    stage: 'new',
    value: 0,
    currency: 'AUD',
    lastContactedAt: null,
    nextMeetingAt: null,
    nextMeetingTitle: '',
    notes: input.offerDetails.trim(),
    createdAt: now,
    updatedAt: now,
  });
}

export async function submitContactMessage(input: {
  userId?: string | null;
  contactName?: string;
  email: string;
  subject: string;
  message: string;
}) {
  const { error } = await supabase.from('contact_messages').insert({
    user_id: input.userId ?? null,
    email: input.email,
    subject: input.subject,
    message: input.message,
  });
  if (error) throw error;

  const now = new Date().toISOString();
  upsertLocalLead({
    id: createLeadId(),
    companyName: input.subject || 'Contact Form Enquiry',
    contactName: input.contactName?.trim() ?? '',
    email: input.email,
    phone: '',
    website: '',
    source: 'contact_form',
    sourceRecordId: `contact_local:${input.email.toLowerCase()}:${now.slice(0, 16)}`,
    stage: 'new',
    value: 0,
    currency: 'AUD',
    lastContactedAt: null,
    nextMeetingAt: null,
    nextMeetingTitle: '',
    notes: `Subject: ${input.subject}\n\n${input.message}`,
    createdAt: now,
    updatedAt: now,
  });
}

export function invalidateDealsCache(): void {
  dealsCache = null;
}

function normalizeRole(rawRole: unknown, isAdminFlag: unknown): UserRole {
  if (rawRole === 'admin' || rawRole === 'business' || rawRole === 'student') {
    return rawRole;
  }
  return Boolean(isAdminFlag) ? 'admin' : 'student';
}

export async function fetchCurrentUserRole(
  userId: string,
): Promise<{ role: UserRole; isAdmin: boolean; schemaReady: boolean }> {
  try {
    const { data, error } = await supabase
      .from('profiles')
      .select('role, is_admin')
      .eq('id', userId)
      .maybeSingle();

    if (error) {
      // Fallback if role column isn't migrated yet, try is_admin only
      if (error.code === '42703' || /role/i.test(error.message ?? '')) {
        const legacy = await supabase
          .from('profiles')
          .select('is_admin')
          .eq('id', userId)
          .maybeSingle();
        if (legacy.error) {
          return { role: 'student', isAdmin: false, schemaReady: false };
        }
        const adminFlag = Boolean((legacy.data as { is_admin?: boolean } | null)?.is_admin);
        return {
          role: adminFlag ? 'admin' : 'student',
          isAdmin: adminFlag,
          schemaReady: false,
        };
      }
      return { role: 'student', isAdmin: false, schemaReady: false };
    }

    const row = data as { role?: string; is_admin?: boolean } | null;
    const role = normalizeRole(row?.role, row?.is_admin);
    return {
      role,
      isAdmin: role === 'admin' || Boolean(row?.is_admin),
      schemaReady: true,
    };
  } catch {
    return { role: 'student', isAdmin: false, schemaReady: true };
  }
}

export async function fetchIsCurrentUserAdmin(
  userId: string,
): Promise<{ isAdmin: boolean; schemaReady: boolean }> {
  const res = await fetchCurrentUserRole(userId);
  return { isAdmin: res.isAdmin, schemaReady: res.schemaReady };
}

interface ProfileRow {
  id: string;
  first_name: string | null;
  last_name: string | null;
  email: string;
  student_email?: string | null;
  student_verified_at?: string | null;
  wow_id?: string | null;
  country: string | null;
  role?: string | null;
  is_admin?: boolean | null;
  created_at: string;
  updated_at: string;
}

export async function fetchAllUserProfiles(): Promise<{
  users: UserProfileRecord[];
  roleColumnReady: boolean;
  error?: string;
}> {
  try {
    const { data, error } = await supabase
      .from('profiles')
      .select(
        'id, first_name, last_name, email, student_email, student_verified_at, wow_id, country, role, is_admin, created_at, updated_at',
      )
      .order('created_at', { ascending: false });

    if (error) {
      // Graceful fallback if optional columns haven't been added yet
      if (
        error.code === '42703' ||
        /role|student_email|student_verified_at|wow_id/i.test(error.message ?? '')
      ) {
        const legacy = await supabase
          .from('profiles')
          .select('id, first_name, last_name, email, country, role, is_admin, created_at, updated_at')
          .order('created_at', { ascending: false });
        if (legacy.error) {
          const minimal = await supabase
            .from('profiles')
            .select('id, first_name, last_name, email, country, is_admin, created_at, updated_at')
            .order('created_at', { ascending: false });
          if (minimal.error) {
            return { users: [], roleColumnReady: false, error: minimal.error.message };
          }
          const mappedMin = ((minimal.data ?? []) as ProfileRow[]).map((r) => {
            const role = normalizeRole(undefined, r.is_admin);
            return {
              id: r.id,
              firstName: r.first_name ?? '',
              lastName: r.last_name ?? '',
              email: r.email,
              country: r.country ?? 'Australia',
              role,
              isAdmin: role === 'admin',
              createdAt: r.created_at,
              updatedAt: r.updated_at,
            };
          });
          return { users: mappedMin, roleColumnReady: false };
        }
        const mappedLegacy = ((legacy.data ?? []) as ProfileRow[]).map((r) => {
          const role = normalizeRole(r.role, r.is_admin);
          return {
            id: r.id,
            firstName: r.first_name ?? '',
            lastName: r.last_name ?? '',
            email: r.email,
            country: r.country ?? 'Australia',
            role,
            isAdmin: role === 'admin' || Boolean(r.is_admin),
            createdAt: r.created_at,
            updatedAt: r.updated_at,
          };
        });
        return { users: mappedLegacy, roleColumnReady: true };
      }
      return { users: [], roleColumnReady: false, error: error.message };
    }

    const mapped = ((data ?? []) as ProfileRow[]).map((r) => {
      const role = normalizeRole(r.role, r.is_admin);
      return {
        id: r.id,
        firstName: r.first_name ?? '',
        lastName: r.last_name ?? '',
        email: r.email,
        studentEmail: r.student_email ?? null,
        studentVerifiedAt: r.student_verified_at ?? null,
        wowId: r.wow_id ?? null,
        country: r.country ?? 'Australia',
        role,
        isAdmin: role === 'admin' || Boolean(r.is_admin),
        createdAt: r.created_at,
        updatedAt: r.updated_at,
      };
    });
    return { users: mapped, roleColumnReady: true };
  } catch (err) {
    return {
      users: [],
      roleColumnReady: false,
      error: err instanceof Error ? err.message : 'Unable to fetch user profiles.',
    };
  }
}

export async function updateUserRoleInCloud(
  userId: string,
  role: UserRole,
): Promise<{ ok: boolean; error?: string }> {
  try {
    const { error } = await supabase
      .from('profiles')
      .update({
        role,
        is_admin: role === 'admin',
        updated_at: new Date().toISOString(),
      })
      .eq('id', userId);

    if (error) {
      return { ok: false, error: error.message };
    }
    return { ok: true };
  } catch (err) {
    return {
      ok: false,
      error: err instanceof Error ? err.message : 'Unable to update user role.',
    };
  }
}

export async function upsertDealInCloud(
  deal: Deal,
): Promise<{ ok: boolean; error?: string }> {
  try {
    const row: DealRow = {
      id: deal.id,
      slug: deal.slug.toLowerCase(),
      brand: deal.brand,
      brand_initials: deal.brandInitials,
      brand_bg: deal.brandBg || 'bg-[#741FA2]',
      brand_text: deal.brandText || 'text-white',
      logo_url: deal.logoUrl ?? null,
      cover_url: deal.coverUrl ?? null,
      location: deal.location ?? null,
      title: deal.title,
      subtitle: deal.subtitle,
      discount_badge: deal.discountBadge,
      discount_value: Number.isFinite(deal.discountValue) ? Math.round(deal.discountValue) : 15,
      cashback_bonus: deal.cashbackBonus ?? null,
      category: deal.category,
      type: deal.type,
      code: deal.code ?? null,
      url: deal.url,
      featured_code: Boolean(deal.featuredCode),
      featured_local: Boolean(deal.featuredLocal),
      trending: Boolean(deal.trending),
      verified_count: Number.isFinite(deal.verifiedCount) ? Math.round(deal.verifiedCount) : 500,
      expires_in_days: Number.isFinite(deal.expiresInDays) ? Math.round(deal.expiresInDays) : 30,
      requires_verification: Boolean(deal.requiresVerification),
      terms: Array.isArray(deal.terms) ? deal.terms : [],
      highlights: Array.isArray(deal.highlights) ? deal.highlights : [],
    };

    const { error } = await supabase
      .from('deals')
      .upsert(row, { onConflict: 'slug' });

    if (error) {
      return { ok: false, error: error.message };
    }

    unregisterCloudDeletedRedirect(deal.slug);
    dealsCache = null;
    return { ok: true };
  } catch (err) {
    return {
      ok: false,
      error: err instanceof Error ? err.message : 'Unable to save deal to Supabase Cloud.',
    };
  }
}

export async function deleteDealInCloud(
  dealId: string,
  slug?: string,
  meta?: {
    category?: string;
    brand?: string;
    title?: string;
    record?: AdminDealRecord;
    wasCustomOrEdited?: boolean;
  },
): Promise<{ ok: boolean; redirectTo: string; deletedEntry?: DeletedDealEntry; error?: string }> {
  const cleanSlug = (slug ?? dealId).trim().toLowerCase().replace(/^\/+|\/+$/g, '');
  const rec = meta?.record;
  const rawCategory = rec?.category ?? meta?.category ?? 'fashion';
  const normalizedCategory = (LEGACY_CATEGORY_MAP[rawCategory] ?? rawCategory) as CategoryId;
  const redirectTo = getCategoryPagePath(normalizedCategory);
  const kind: DealKind = rec?.kind ?? 'online';
  const fromPath = getDealPathForKind(kind, cleanSlug);
  const deletedAt = new Date().toISOString();

  const deletedEntry: DeletedDealEntry = {
    slug: cleanSlug,
    brand: rec?.brand || meta?.brand || cleanSlug,
    title: rec?.title || meta?.title || meta?.brand || cleanSlug,
    category: normalizedCategory,
    kind,
    fromPath,
    redirectTo,
    logoUrl: rec?.logoUrl,
    deletedAt,
    source: 'cloud',
    snapshot: rec,
  };

  try {
    // 1. Remove any existing row matching this slug/id
    if (cleanSlug) {
      const { error: delBySlugErr } = await supabase
        .from('deals')
        .delete()
        .eq('slug', cleanSlug);
      if (delBySlugErr) {
        return { ok: false, redirectTo, deletedEntry, error: delBySlugErr.message };
      }
    } else if (dealId) {
      const { error: delByIdErr } = await supabase
        .from('deals')
        .delete()
        .eq('id', dealId);
      if (delByIdErr) {
        return { ok: false, redirectTo, deletedEntry, error: delByIdErr.message };
      }
    }

    // 2. Persist a deleted-deal 301 redirect tombstone preserving the full deal snapshot
    //    so the Cloudflare Worker serves HTTP 301 -> category page AND admins can undo anytime.
    if (cleanSlug) {
      const metaPayload: DeletedDealMetaPayload = {
        __swdDeletedMeta: true,
        originalId: rec?.id || dealId || cleanSlug,
        originalType: rec?.type ?? 'code',
        originalUrl: rec?.url ?? fromPath,
        originalCashbackBonus: rec?.cashbackBonus ?? null,
        kind,
        deletedAt,
        wasCustomOrEdited: Boolean(meta?.wasCustomOrEdited),
      };

      const tombstone: DealRow = {
        id: `redirect-${cleanSlug}`,
        slug: cleanSlug,
        brand: (rec?.brand || meta?.brand || cleanSlug).slice(0, 120),
        brand_initials: (rec?.brand || meta?.brand || 'SW').slice(0, 2).toUpperCase(),
        brand_bg: 'bg-slate-600',
        brand_text: 'text-white',
        logo_url: rec?.logoUrl ?? null,
        cover_url: rec?.coverUrl ?? null,
        location: rec?.location ?? null,
        title: (rec?.title || meta?.title || meta?.brand || cleanSlug).slice(0, 200),
        subtitle: rec?.subtitle || `301 Redirect to ${redirectTo}`,
        discount_badge: rec?.discountBadge || '301 Redirect',
        discount_value: Number.isFinite(rec?.discountValue) ? Math.round(rec!.discountValue) : 0,
        cashback_bonus: JSON.stringify(metaPayload),
        category: normalizedCategory,
        type: DELETED_REDIRECT_DEAL_TYPE,
        code: rec?.code ?? null,
        url: redirectTo,
        featured_code: Boolean(rec?.featuredCode),
        featured_local: Boolean(rec?.featuredLocal),
        trending: Boolean(rec?.trending),
        verified_count: Number.isFinite(rec?.verifiedCount) ? Math.round(rec!.verifiedCount) : 0,
        expires_in_days: Number.isFinite(rec?.expiresInDays) ? Math.round(rec!.expiresInDays) : 30,
        requires_verification: Boolean(rec?.requiresVerification),
        terms: Array.isArray(rec?.terms) ? rec!.terms : [],
        highlights: Array.isArray(rec?.highlights) ? rec!.highlights : [],
      };

      const { error: insertErr } = await supabase
        .from('deals')
        .upsert(tombstone, { onConflict: 'slug' });

      if (insertErr) {
        return { ok: false, redirectTo, deletedEntry, error: insertErr.message };
      }
      registerCloudDeletedDeal(deletedEntry);
    }

    dealsCache = null;
    return { ok: true, redirectTo, deletedEntry };
  } catch (err) {
    return {
      ok: false,
      redirectTo,
      deletedEntry,
      error: err instanceof Error ? err.message : 'Unable to delete deal from Supabase Cloud.',
    };
  }
}

export async function restoreDeletedDealInCloud(
  slug: string,
  snapshot?: AdminDealRecord,
): Promise<{ ok: boolean; restoredSnapshot?: AdminDealRecord; error?: string }> {
  const cleanSlug = slug.trim().toLowerCase().replace(/^\/+|\/+$/g, '');
  if (!cleanSlug) return { ok: false, error: 'Invalid deal slug.' };
  try {
    // Read existing tombstone first so we can restore custom/edited deals intact
    let resolvedSnapshot = snapshot;
    let shouldReinsertActive = Boolean(snapshot);
    const { data: existingRow } = await supabase
      .from('deals')
      .select('*')
      .eq('slug', cleanSlug)
      .eq('type', DELETED_REDIRECT_DEAL_TYPE)
      .maybeSingle();

    if (existingRow) {
      const parsedEntry = parseDeletedDealRow(existingRow as DealRow);
      if (!resolvedSnapshot && parsedEntry.snapshot) {
        resolvedSnapshot = parsedEntry.snapshot;
      }
      if ((existingRow as DealRow).cashback_bonus) {
        try {
          const meta = JSON.parse((existingRow as DealRow).cashback_bonus!) as Partial<DeletedDealMetaPayload>;
          shouldReinsertActive = Boolean(meta.wasCustomOrEdited && resolvedSnapshot);
        } catch {
          shouldReinsertActive = false;
        }
      }
    }

    // Delete the 301 redirect tombstone so the deal URL stops returning 301 immediately
    const { error } = await supabase
      .from('deals')
      .delete()
      .eq('slug', cleanSlug)
      .eq('type', DELETED_REDIRECT_DEAL_TYPE);
    if (error) {
      return { ok: false, error: error.message };
    }

    // Re-insert active row if it was a custom deal or had admin edits in Supabase
    if (shouldReinsertActive && resolvedSnapshot) {
      await upsertDealInCloud(adminRecordToDeal(resolvedSnapshot));
    }

    unregisterCloudDeletedRedirect(cleanSlug);
    dealsCache = null;
    return { ok: true, restoredSnapshot: shouldReinsertActive ? resolvedSnapshot : undefined };
  } catch (err) {
    return {
      ok: false,
      error: err instanceof Error ? err.message : 'Unable to restore deleted deal in Supabase Cloud.',
    };
  }
}

interface LeadRow {
  id: string;
  company_name: string;
  contact_name: string | null;
  email: string | null;
  phone: string | null;
  website: string | null;
  source: string;
  source_record_id: string | null;
  stage: string;
  value: number | null;
  currency: string | null;
  last_contacted_at: string | null;
  next_meeting_at: string | null;
  next_meeting_title: string | null;
  notes: string | null;
  created_at: string;
  updated_at: string;
}

interface PartnerEnquiryRow {
  id: string;
  brand_name: string;
  email: string;
  offer_details: string;
  created_at: string;
}

interface ContactMessageRow {
  id: string;
  user_id: string | null;
  email: string;
  subject: string;
  message: string;
  created_at: string;
}

const VALID_LEAD_STAGES = new Set<LeadStage>([
  'new',
  'contacted',
  'meeting_scheduled',
  'proposal',
  'won',
  'lost',
]);

const VALID_LEAD_SOURCES = new Set<LeadSource>([
  'business_enquiry',
  'contact_form',
  'local_listing',
  'manual',
]);

function mapLeadRow(row: LeadRow): LeadRecord {
  const stage: LeadStage = VALID_LEAD_STAGES.has(row.stage as LeadStage)
    ? (row.stage as LeadStage)
    : 'new';
  let source: LeadSource = VALID_LEAD_SOURCES.has(row.source as LeadSource)
    ? (row.source as LeadSource)
    : 'manual';

  let contactName = row.contact_name ?? '';
  let phone = row.phone ?? '';
  let website = row.website ?? '';
  let sourceRecordId = row.source_record_id ?? null;
  let notes = row.notes ?? '';

  // Enrich trigger-synced partner_enquiries rows whose metadata lives in `notes`
  if (notes) {
    const parsed = parsePartnerOfferDetails(notes);
    if (parsed.hasStructuredMeta) {
      if (!contactName && parsed.contactName) contactName = parsed.contactName;
      if (!phone && parsed.phone) phone = parsed.phone;
      if (!website && parsed.website) website = parsed.website;
      if (source === 'business_enquiry' && parsed.source === 'local_listing') {
        source = 'local_listing';
      }
      if (parsed.listingRef) {
        sourceRecordId = parsed.listingRef;
      }
      notes = parsed.notes;
    }
  }

  return {
    id: row.id,
    companyName: row.company_name || 'Untitled Lead',
    contactName,
    email: row.email ?? '',
    phone,
    website,
    source,
    sourceRecordId,
    stage,
    value: typeof row.value === 'number' && Number.isFinite(row.value) ? row.value : 0,
    currency: row.currency || 'AUD',
    lastContactedAt: row.last_contacted_at ?? null,
    nextMeetingAt: row.next_meeting_at ?? null,
    nextMeetingTitle: row.next_meeting_title ?? '',
    notes,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

function parsePartnerOfferDetails(raw: string): {
  contactName: string;
  phone: string;
  website: string;
  source: LeadSource;
  listingRef: string | null;
  hasStructuredMeta: boolean;
  notes: string;
} {
  const lines = (raw || '').split(/\r?\n/);
  let contactName = '';
  let phone = '';
  let website = '';
  let source: LeadSource = 'business_enquiry';
  let listingRef: string | null = null;
  let listingType = '';
  let location = '';
  let listingTitle = '';
  let hasStructuredMeta = false;
  const kept: string[] = [];

  for (const line of lines) {
    if (/^source:\s*local\s*listing/i.test(line)) {
      source = 'local_listing';
      hasStructuredMeta = true;
    } else if (!listingRef && /^listingref:\s*/i.test(line)) {
      listingRef = line.replace(/^listingref:\s*/i, '').trim() || null;
      hasStructuredMeta = true;
    } else if (!listingType && /^listingtype:\s*/i.test(line)) {
      listingType = line.replace(/^listingtype:\s*/i, '').trim();
      hasStructuredMeta = true;
    } else if (!location && /^location:\s*/i.test(line)) {
      location = line.replace(/^location:\s*/i, '').trim();
      hasStructuredMeta = true;
    } else if (!listingTitle && /^listingtitle:\s*/i.test(line)) {
      listingTitle = line.replace(/^listingtitle:\s*/i, '').trim();
      hasStructuredMeta = true;
    } else if (!contactName && /^contact:\s*/i.test(line)) {
      contactName = line.replace(/^contact:\s*/i, '').trim();
      hasStructuredMeta = true;
    } else if (!phone && /^phone:\s*/i.test(line)) {
      phone = line.replace(/^phone:\s*/i, '').trim();
      hasStructuredMeta = true;
    } else if (!website && /^website:\s*/i.test(line)) {
      website = line.replace(/^website:\s*/i, '').trim();
      hasStructuredMeta = true;
    } else {
      kept.push(line);
    }
  }

  const headerParts = [listingType, location].filter(Boolean).join(' — ');
  const prefixLines = [
    headerParts ? `[${headerParts}]` : '',
    listingTitle ? listingTitle : '',
  ].filter(Boolean);
  const body = kept.join('\n').trim();
  const formattedNotes = [...prefixLines, body].filter(Boolean).join('\n\n') || raw;

  return {
    contactName,
    phone,
    website,
    source,
    listingRef,
    hasStructuredMeta,
    notes: formattedNotes,
  };
}

export async function fetchAllLeads(): Promise<{
  leads: LeadRecord[];
  cloudReady: boolean;
  error?: string;
}> {
  let cloudReady = true;
  let primaryError: string | undefined;
  const collected: LeadRecord[] = [];
  const seenIds = new Set<string>();
  const seenSourceKeys = new Set<string>();

  try {
    const { data, error } = await supabase
      .from('leads')
      .select('*')
      .order('created_at', { ascending: false });

    if (error) {
      cloudReady = false;
      primaryError = error.message;
    } else {
      for (const row of (data ?? []) as LeadRow[]) {
        const mapped = mapLeadRow(row);
        collected.push(mapped);
        seenIds.add(mapped.id);
        if (row.source_record_id) {
          seenSourceKeys.add(row.source_record_id);
        }
        if (mapped.sourceRecordId) {
          seenSourceKeys.add(mapped.sourceRecordId);
        }
      }
    }
  } catch (err) {
    cloudReady = false;
    primaryError = err instanceof Error ? err.message : 'Unable to reach Supabase leads table.';
  }

  // Also pull raw partner_enquiries & contact_messages (if admin SELECT policies exist)
  // so any enquiries not yet synced into `leads` appear automatically.
  try {
    const [partnerRes, contactRes] = await Promise.all([
      supabase
        .from('partner_enquiries')
        .select('id, brand_name, email, offer_details, created_at')
        .order('created_at', { ascending: false }),
      supabase
        .from('contact_messages')
        .select('id, user_id, email, subject, message, created_at')
        .order('created_at', { ascending: false }),
    ]);

    if (!partnerRes.error && Array.isArray(partnerRes.data)) {
      for (const row of partnerRes.data as PartnerEnquiryRow[]) {
        const parsed = parsePartnerOfferDetails(row.offer_details);
        const partnerKey = `partner_enquiry:${row.id}`;
        const leadId = `partner-${row.id}`;
        const srcKey = parsed.listingRef || partnerKey;
        if (
          seenIds.has(leadId) ||
          seenSourceKeys.has(partnerKey) ||
          seenSourceKeys.has(srcKey)
        ) {
          continue;
        }
        seenIds.add(leadId);
        seenSourceKeys.add(partnerKey);
        seenSourceKeys.add(srcKey);
        collected.push({
          id: leadId,
          companyName: row.brand_name || 'Business Enquiry',
          contactName: parsed.contactName,
          email: row.email || '',
          phone: parsed.phone,
          website: parsed.website,
          source: parsed.source,
          sourceRecordId: srcKey,
          stage: 'new',
          value: 0,
          currency: 'AUD',
          lastContactedAt: null,
          nextMeetingAt: null,
          nextMeetingTitle: '',
          notes: parsed.notes,
          createdAt: row.created_at,
          updatedAt: row.created_at,
        });
      }
    }

    if (!contactRes.error && Array.isArray(contactRes.data)) {
      for (const row of contactRes.data as ContactMessageRow[]) {
        const srcKey = `contact_message:${row.id}`;
        const leadId = `contact-${row.id}`;
        if (seenIds.has(leadId) || seenSourceKeys.has(srcKey)) continue;
        seenIds.add(leadId);
        seenSourceKeys.add(srcKey);
        collected.push({
          id: leadId,
          companyName: row.subject || 'Contact Form Enquiry',
          contactName: (row.email || '').split('@')[0] || '',
          email: row.email || '',
          phone: '',
          website: '',
          source: 'contact_form',
          sourceRecordId: srcKey,
          stage: 'new',
          value: 0,
          currency: 'AUD',
          lastContactedAt: null,
          nextMeetingAt: null,
          nextMeetingTitle: '',
          notes: `Subject: ${row.subject}\n\n${row.message}`,
          createdAt: row.created_at,
          updatedAt: row.created_at,
        });
      }
    }
  } catch {
    // Ignore if partner_enquiries / contact_messages admin read policies aren't enabled yet
  }

  return {
    leads: collected.sort(
      (a, b) => (Date.parse(b.createdAt) || 0) - (Date.parse(a.createdAt) || 0),
    ),
    cloudReady,
    error: primaryError,
  };
}

export async function upsertLeadInCloud(
  lead: LeadRecord,
): Promise<{ ok: boolean; error?: string }> {
  try {
    const payload = {
      id: lead.id,
      company_name: lead.companyName,
      contact_name: lead.contactName || null,
      email: lead.email || null,
      phone: lead.phone || null,
      website: lead.website || null,
      source: lead.source,
      source_record_id: lead.sourceRecordId ?? null,
      stage: lead.stage,
      value: Number.isFinite(lead.value) ? Math.max(0, Math.round(lead.value)) : 0,
      currency: lead.currency || 'AUD',
      last_contacted_at: lead.lastContactedAt ?? null,
      next_meeting_at: lead.nextMeetingAt ?? null,
      next_meeting_title: lead.nextMeetingTitle || null,
      notes: lead.notes || null,
      updated_at: new Date().toISOString(),
    };

    const { error } = await supabase
      .from('leads')
      .upsert(payload, { onConflict: 'id' });

    if (error) {
      return { ok: false, error: error.message };
    }
    return { ok: true };
  } catch (err) {
    return {
      ok: false,
      error: err instanceof Error ? err.message : 'Unable to save lead to Supabase Cloud.',
    };
  }
}

export async function deleteLeadInCloud(
  leadId: string,
): Promise<{ ok: boolean; error?: string }> {
  try {
    const { error } = await supabase.from('leads').delete().eq('id', leadId);
    if (error) {
      return { ok: false, error: error.message };
    }
    return { ok: true };
  } catch (err) {
    return {
      ok: false,
      error: err instanceof Error ? err.message : 'Unable to delete lead from Supabase Cloud.',
    };
  }
}

export interface RecentJoinerRecord {
  displayName: string;
  country: string;
  joinedAt: string;
}

export async function fetchRecentJoiners(limitCount = 10): Promise<RecentJoinerRecord[]> {
  try {
    const { data, error } = await supabase.rpc('get_recent_join_activity', {
      limit_count: limitCount,
    });
    if (error || !Array.isArray(data)) return [];
    return (data as { display_name?: string; country?: string; joined_at?: string }[])
      .filter((row) => Boolean(row.display_name && row.display_name.trim()))
      .map((row) => ({
        displayName: (row.display_name ?? '').trim(),
        country: (row.country ?? 'Australia').trim() || 'Australia',
        joinedAt: row.joined_at ?? new Date().toISOString(),
      }));
  } catch {
    return [];
  }
}
