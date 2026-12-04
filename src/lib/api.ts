import { supabase } from './supabase';
import { resolveDealCover } from './media';
import type {
  BlogArticle,
  CategoryId,
  CountryItem,
  Deal,
  DealType,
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

function mapDeal(row: DealRow): Deal {
  const normalizedSlug = LEGACY_DEAL_SLUG_MAP[row.slug] ?? row.slug;
  const normalizedCategory = (LEGACY_CATEGORY_MAP[row.category] ?? row.category) as CategoryId;
  return {
    id: row.id,
    slug: normalizedSlug,
    brand: row.brand,
    brandInitials: row.brand_initials,
    brandBg: row.brand_bg,
    brandText: row.brand_text,
    logoUrl: row.logo_url ?? undefined,
    coverUrl: resolveDealCover({
      slug: normalizedSlug,
      brand: row.brand,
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
    code: row.code ?? undefined,
    url: row.url,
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

export async function fetchDeals(force = false): Promise<Deal[]> {
  if (!force && dealsCache) return dealsCache;
  if (!force && dealsPromise) return dealsPromise;

  dealsPromise = (async () => {
    const { data, error } = await supabase
      .from('deals')
      .select('*')
      .order('verified_count', { ascending: false });
    if (error) throw error;
    dealsCache = (data as DealRow[]).map(mapDeal);
    return dealsCache;
  })();

  try {
    return await dealsPromise;
  } finally {
    dealsPromise = null;
  }
}

export function getCachedLocalListings() {
  return listingsCache;
}

export async function fetchLocalListings(force = false): Promise<LocalListing[]> {
  if (!force && listingsCache) return listingsCache;
  if (!force && listingsPromise) return listingsPromise;

  listingsPromise = (async () => {
    const { data, error } = await supabase
      .from('local_listings')
      .select('*')
      .order('created_at', { ascending: false });
    if (error) throw error;
    listingsCache = (data as LocalListingRow[]).map(mapLocalListing);
    return listingsCache;
  })();

  try {
    return await listingsPromise;
  } finally {
    listingsPromise = null;
  }
}

export function getCachedBlogArticles() {
  return blogCache;
}

export async function fetchBlogArticles(force = false): Promise<BlogArticle[]> {
  if (!force && blogCache) return blogCache;
  if (!force && blogPromise) return blogPromise;

  blogPromise = (async () => {
    const { data, error } = await supabase
      .from('blog_articles')
      .select('*')
      .order('featured', { ascending: false });
    if (error) throw error;
    blogCache = (data as BlogArticleRow[]).map(mapBlogArticle);
    return blogCache;
  })();

  try {
    return await blogPromise;
  } finally {
    blogPromise = null;
  }
}

export function getCachedBrandsAZ() {
  return brandsCache;
}

export async function fetchBrandsAZ(
  force = false,
): Promise<Record<string, { name: string; discount: string; slug: string }[]>> {
  if (!force && brandsCache) return brandsCache;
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
    brandsCache = grouped;
    return grouped;
  })();

  try {
    return await brandsPromise;
  } finally {
    brandsPromise = null;
  }
}

export function getCachedCountries() {
  return countriesCache;
}

export async function fetchCountries(force = false): Promise<CountryItem[]> {
  if (!force && countriesCache) return countriesCache;
  if (!force && countriesPromise) return countriesPromise;

  countriesPromise = (async () => {
    const { data, error } = await supabase
      .from('countries')
      .select('*')
      .order('sort_order', { ascending: true });
    if (error) throw error;
    countriesCache = (data as CountryRow[]).map(mapCountry);
    return countriesCache;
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

  const { error } = await supabase.from('profiles').upsert(payload, { onConflict: 'id' });
  if (error && profile.role && (error.code === '42703' || /role/i.test(error.message ?? ''))) {
    // Graceful fallback if the role column migration hasn't been run yet
    delete payload.role;
    const retry = await supabase.from('profiles').upsert(payload, { onConflict: 'id' });
    if (retry.error) throw retry.error;
    return;
  }
  if (error) throw error;
}

export async function submitLocalListing(input: {
  listingType: 'deals' | 'events' | 'rent';
  title: string;
  brand: string;
  category: string;
  location: string;
  details: string;
}) {
  const id = `user-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
  const { error } = await supabase.from('local_listings').insert({
    id,
    listing_type: input.listingType,
    title: input.title,
    brand: input.brand,
    category: input.category,
    location: input.location,
    country: 'Australia',
    badge:
      input.listingType === 'events'
        ? 'Student Event'
        : input.listingType === 'rent'
          ? 'Student Living'
          : 'Community Deal',
    excerpt: input.details,
    cover_url: '/images/why-wow-deals.jpg',
    url: '/local-deals',
    status: 'published',
  });
  if (error) throw error;
  listingsCache = null;
}

export async function submitPartnerEnquiry(input: {
  brandName: string;
  email: string;
  offerDetails: string;
}) {
  const { error } = await supabase.from('partner_enquiries').insert({
    brand_name: input.brandName,
    email: input.email,
    offer_details: input.offerDetails,
  });
  if (error) throw error;
}

export async function submitContactMessage(input: {
  userId?: string | null;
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
      .select('id, first_name, last_name, email, country, role, is_admin, created_at, updated_at')
      .order('created_at', { ascending: false });

    if (error) {
      // Graceful fallback if `role` column hasn't been added yet
      if (error.code === '42703' || /role/i.test(error.message ?? '')) {
        const legacy = await supabase
          .from('profiles')
          .select('id, first_name, last_name, email, country, is_admin, created_at, updated_at')
          .order('created_at', { ascending: false });
        if (legacy.error) {
          return { users: [], roleColumnReady: false, error: legacy.error.message };
        }
        const mapped = ((legacy.data ?? []) as ProfileRow[]).map((r) => {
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
        return { users: mapped, roleColumnReady: false };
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
): Promise<{ ok: boolean; error?: string }> {
  try {
    const query = slug
      ? supabase.from('deals').delete().eq('slug', slug.toLowerCase())
      : supabase.from('deals').delete().eq('id', dealId);

    const { error } = await query;
    if (error) {
      return { ok: false, error: error.message };
    }

    dealsCache = null;
    return { ok: true };
  } catch (err) {
    return {
      ok: false,
      error: err instanceof Error ? err.message : 'Unable to delete deal from Supabase Cloud.',
    };
  }
}
