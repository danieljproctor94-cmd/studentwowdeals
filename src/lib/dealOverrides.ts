import { resolveDealCover } from './media';
import { getAffiliateCoupon } from '../data/affiliateCoupons';
import type { SitemapDealEntry, SitemapDealKind } from '../data/sitemapCatalog';
import type { CategoryId, Deal, DealType } from '../types/deal';

export type DealKind = SitemapDealKind;

export interface DealUrlSectionMeta {
  kind: DealKind;
  label: string;
  shortLabel: string;
  prefix: string;
  countryFlagCode?: string;
  countryName?: string;
  countryPath?: string;
  defaultTag: string;
}

export const DEAL_URL_SECTIONS: DealUrlSectionMeta[] = [
  {
    kind: 'online',
    label: 'Online (/discounts/)',
    shortLabel: 'Online Code',
    prefix: '/discounts/',
    defaultTag: 'Online Code',
  },
  {
    kind: 'local',
    label: 'Local (/discount/)',
    shortLabel: 'Local In-Store',
    prefix: '/discount/',
    defaultTag: 'In-Store',
  },
  {
    kind: 'au',
    label: 'Australia (/au/)',
    shortLabel: 'Australia',
    prefix: '/au/',
    countryFlagCode: 'AU',
    countryName: 'Australia',
    countryPath: '/au',
    defaultTag: 'Australia Exclusive',
  },
  {
    kind: 'nz',
    label: 'New Zealand (/nz/)',
    shortLabel: 'New Zealand',
    prefix: '/nz/',
    countryFlagCode: 'NZ',
    countryName: 'New Zealand',
    countryPath: '/nz',
    defaultTag: 'New Zealand Exclusive',
  },
  {
    kind: 'uk',
    label: 'United Kingdom (/uk/)',
    shortLabel: 'United Kingdom',
    prefix: '/uk/',
    countryFlagCode: 'GB',
    countryName: 'United Kingdom',
    countryPath: '/uk',
    defaultTag: 'UK Exclusive',
  },
  {
    kind: 'us',
    label: 'United States (/us/)',
    shortLabel: 'United States',
    prefix: '/us/',
    countryFlagCode: 'US',
    countryName: 'United States',
    countryPath: '/us',
    defaultTag: 'US Exclusive',
  },
  {
    kind: 'ca',
    label: 'Canada (/ca/)',
    shortLabel: 'Canada',
    prefix: '/ca/',
    countryFlagCode: 'CA',
    countryName: 'Canada',
    countryPath: '/ca',
    defaultTag: 'Canada Exclusive',
  },
  {
    kind: 'dk',
    label: 'Denmark (/studierabatter/)',
    shortLabel: 'Denmark',
    prefix: '/studierabatter/',
    countryFlagCode: 'DK',
    countryName: 'Denmark',
    countryPath: '/studierabatter',
    defaultTag: 'Denmark Exclusive',
  },
  {
    kind: 'es',
    label: 'Spain (/descuento-estudiantes/)',
    shortLabel: 'Spain',
    prefix: '/descuento-estudiantes/',
    countryFlagCode: 'ES',
    countryName: 'Spain',
    countryPath: '/descuento-estudiantes',
    defaultTag: 'Spain Exclusive',
  },
  {
    kind: 'fr',
    label: 'France (/fr/)',
    shortLabel: 'France',
    prefix: '/fr/',
    countryFlagCode: 'FR',
    countryName: 'France',
    countryPath: '/fr',
    defaultTag: 'France Exclusive',
  },
  {
    kind: 'th',
    label: 'Thailand (/th/)',
    shortLabel: 'Thailand',
    prefix: '/th/',
    countryFlagCode: 'TH',
    countryName: 'Thailand',
    countryPath: '/th',
    defaultTag: 'Thailand Exclusive',
  },
  {
    kind: 'pl',
    label: 'Poland (/pl/)',
    shortLabel: 'Poland',
    prefix: '/pl/',
    countryFlagCode: 'PL',
    countryName: 'Poland',
    countryPath: '/pl',
    defaultTag: 'Poland Exclusive',
  },
];

const SECTION_BY_KIND = new Map<DealKind, DealUrlSectionMeta>(
  DEAL_URL_SECTIONS.map((s) => [s.kind, s]),
);

export function getDealSectionMeta(kind: DealKind): DealUrlSectionMeta {
  return SECTION_BY_KIND.get(kind) ?? DEAL_URL_SECTIONS[0];
}

export function inferDealKind(deal: Pick<Deal, 'url' | 'location' | 'type'>): DealKind {
  const url = (deal.url ?? '').toLowerCase();
  for (const section of DEAL_URL_SECTIONS) {
    if (url.startsWith(section.prefix)) return section.kind;
  }
  if (deal.type === 'local') return 'local';
  const loc = (deal.location ?? '').trim().toLowerCase();
  for (const section of DEAL_URL_SECTIONS) {
    if (section.countryName && loc === section.countryName.toLowerCase()) {
      return section.kind;
    }
  }
  return 'online';
}

export interface AdminDealRecord {
  id: string;
  kind: DealKind;
  slug: string;
  brand: string;
  title: string;
  subtitle: string;
  discountBadge: string;
  discountValue: number;
  category: CategoryId;
  type: DealType;
  code?: string;
  url: string;
  location?: string;
  logoUrl?: string;
  coverUrl?: string;
  cashbackBonus?: string;
  tags: string[];
  terms: string[];
  highlights: string[];
  featuredCode: boolean;
  featuredLocal: boolean;
  trending: boolean;
  verifiedCount: number;
  expiresInDays: number;
  requiresVerification: boolean;
  updatedAt?: string;
}

export interface DeletedDealEntry {
  slug: string;
  brand: string;
  title: string;
  category: CategoryId;
  kind: DealKind;
  fromPath: string;
  redirectTo: string;
  logoUrl?: string;
  deletedAt: string;
  source: 'cloud' | 'local';
  snapshot?: AdminDealRecord;
}

interface DealOverrideStore {
  upserts: Record<string, AdminDealRecord>;
  deletedSlugs: string[];
  deletedRedirects: Record<string, string>;
  deletedSnapshots: Record<string, DeletedDealEntry>;
}

const STORAGE_KEY = 'swd-admin-deal-overrides-v1';
export const DEALS_UPDATED_EVENT = 'swd-deals-updated';

// In-memory registry of globally deleted deals (synced from Supabase `deals` tombstone rows)
const cloudDeletedDeals = new Map<string, DeletedDealEntry>();

export function setCloudDeletedDeals(entries: DeletedDealEntry[]): void {
  cloudDeletedDeals.clear();
  for (const entry of entries) {
    const key = entry.slug.trim().toLowerCase();
    if (key && entry.redirectTo) {
      cloudDeletedDeals.set(key, { ...entry, slug: key, source: 'cloud' });
    }
  }
}

export function registerCloudDeletedDeal(entry: DeletedDealEntry): void {
  const key = entry.slug.trim().toLowerCase();
  if (key && entry.redirectTo) {
    cloudDeletedDeals.set(key, { ...entry, slug: key, source: 'cloud' });
  }
}

export function unregisterCloudDeletedRedirect(slug: string): void {
  cloudDeletedDeals.delete(slug.trim().toLowerCase());
}

export function getCloudDeletedRedirects(): Record<string, string> {
  const out: Record<string, string> = {};
  for (const [key, entry] of cloudDeletedDeals.entries()) {
    out[key] = entry.redirectTo;
  }
  return out;
}

export function getAllDeletedDeals(): DeletedDealEntry[] {
  const store = readDealOverrideStore();
  const bySlug = new Map<string, DeletedDealEntry>();

  for (const [key, entry] of cloudDeletedDeals.entries()) {
    bySlug.set(key, entry);
  }

  for (const [slug, snap] of Object.entries(store.deletedSnapshots)) {
    const key = slug.trim().toLowerCase();
    if (!bySlug.has(key)) {
      bySlug.set(key, { ...snap, slug: key, source: 'local' });
    }
  }

  for (const rawSlug of store.deletedSlugs) {
    const key = rawSlug.trim().toLowerCase();
    if (!key || bySlug.has(key)) continue;
    const redirectTo = store.deletedRedirects[key] || '/discounts/';
    bySlug.set(key, {
      slug: key,
      brand: key,
      title: key,
      category: 'fashion',
      kind: 'online',
      fromPath: `/discounts/${key}/`,
      redirectTo,
      deletedAt: new Date().toISOString(),
      source: 'local',
    });
  }

  return Array.from(bySlug.values()).sort(
    (a, b) => (Date.parse(b.deletedAt) || 0) - (Date.parse(a.deletedAt) || 0),
  );
}

function emptyStore(): DealOverrideStore {
  return { upserts: {}, deletedSlugs: [], deletedRedirects: {}, deletedSnapshots: {} };
}

export function readDealOverrideStore(): DealOverrideStore {
  if (typeof window === 'undefined') return emptyStore();
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return emptyStore();
    const parsed = JSON.parse(raw) as Partial<DealOverrideStore>;
    return {
      upserts: parsed.upserts && typeof parsed.upserts === 'object' ? parsed.upserts : {},
      deletedSlugs: Array.isArray(parsed.deletedSlugs) ? parsed.deletedSlugs : [],
      deletedRedirects:
        parsed.deletedRedirects && typeof parsed.deletedRedirects === 'object'
          ? parsed.deletedRedirects
          : {},
      deletedSnapshots:
        parsed.deletedSnapshots && typeof parsed.deletedSnapshots === 'object'
          ? parsed.deletedSnapshots
          : {},
    };
  } catch {
    return emptyStore();
  }
}

function writeDealOverrideStore(store: DealOverrideStore): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(store));
  } catch {
    // ignore quota errors
  }
  window.dispatchEvent(new CustomEvent(DEALS_UPDATED_EVENT));
}

export function notifyDealsUpdated(): void {
  if (typeof window === 'undefined') return;
  window.dispatchEvent(new CustomEvent(DEALS_UPDATED_EVENT));
}

export function saveLocalDealOverride(record: AdminDealRecord): void {
  const store = readDealOverrideStore();
  const key = record.slug.toLowerCase();
  store.upserts[key] = {
    ...record,
    slug: key,
    updatedAt: new Date().toISOString(),
  };
  store.deletedSlugs = store.deletedSlugs.filter((s) => s !== key);
  delete store.deletedRedirects[key];
  delete store.deletedSnapshots[key];
  cloudDeletedDeals.delete(key);
  writeDealOverrideStore(store);
}

export function deleteLocalDealOverride(
  slug: string,
  redirectTo?: string,
  snapshotEntry?: Omit<DeletedDealEntry, 'source'>,
): void {
  const store = readDealOverrideStore();
  const key = slug.toLowerCase();
  delete store.upserts[key];
  if (!store.deletedSlugs.includes(key)) {
    store.deletedSlugs.push(key);
  }
  if (redirectTo) {
    store.deletedRedirects[key] = redirectTo;
  }
  if (snapshotEntry) {
    store.deletedSnapshots[key] = { ...snapshotEntry, slug: key, source: 'local' };
  }
  writeDealOverrideStore(store);
}

export function revertLocalDealOverride(slug: string, restoreSnapshot?: AdminDealRecord): void {
  const store = readDealOverrideStore();
  const key = slug.toLowerCase();
  delete store.upserts[key];
  store.deletedSlugs = store.deletedSlugs.filter((s) => s !== key);
  delete store.deletedRedirects[key];
  delete store.deletedSnapshots[key];
  cloudDeletedDeals.delete(key);
  if (restoreSnapshot) {
    store.upserts[key] = {
      ...restoreSnapshot,
      slug: key,
      updatedAt: new Date().toISOString(),
    };
  }
  writeDealOverrideStore(store);
}

export function clearAllLocalDealOverrides(): void {
  writeDealOverrideStore(emptyStore());
}

export function getLocalOverrideCounts(): { edited: number; deleted: number } {
  const store = readDealOverrideStore();
  return {
    edited: Object.keys(store.upserts).length,
    deleted: store.deletedSlugs.length,
  };
}

export function buildBrandInitials(brand: string): string {
  const parts = brand
    .trim()
    .split(/\s+/)
    .filter(Boolean);
  if (parts.length === 0) return 'SW';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return (parts[0][0] + parts[1][0]).toUpperCase();
}

export function adminRecordToDeal(record: AdminDealRecord): Deal {
  return {
    id: record.id,
    slug: record.slug.toLowerCase(),
    brand: record.brand,
    brandInitials: buildBrandInitials(record.brand),
    brandBg: 'bg-[#741FA2]',
    brandText: 'text-white',
    logoUrl: record.logoUrl || undefined,
    coverUrl: resolveDealCover({
      slug: record.slug,
      brand: record.brand,
      category: record.category,
      coverUrl: record.coverUrl || undefined,
      tags: record.tags,
    }),
    location: record.location || undefined,
    title: record.title,
    subtitle: record.subtitle,
    discountBadge: record.discountBadge,
    discountValue: Number.isFinite(record.discountValue) ? record.discountValue : 15,
    cashbackBonus: record.cashbackBonus || undefined,
    category: record.category,
    type: record.type,
    code: record.code || undefined,
    url: record.url,
    featuredCode: record.featuredCode,
    featuredLocal: record.featuredLocal,
    trending: record.trending,
    verifiedCount: Number.isFinite(record.verifiedCount) ? record.verifiedCount : 500,
    expiresInDays: Number.isFinite(record.expiresInDays) ? record.expiresInDays : 30,
    requiresVerification: record.requiresVerification,
    terms: record.terms,
    highlights: record.highlights,
  };
}

export function dealToAdminRecord(deal: Deal, catalog?: SitemapDealEntry): AdminDealRecord {
  const kind: DealKind = catalog?.kind ?? inferDealKind(deal);
  const section = getDealSectionMeta(kind);
  const defaultTags = catalog?.tags ?? [section.defaultTag];

  return {
    id: deal.id,
    kind,
    slug: deal.slug.toLowerCase(),
    brand: deal.brand,
    title: deal.title,
    subtitle: deal.subtitle,
    discountBadge: deal.discountBadge,
    discountValue: deal.discountValue,
    category: deal.category,
    type: deal.type,
    code: deal.code,
    url: deal.url,
    location: deal.location ?? catalog?.location,
    logoUrl: deal.logoUrl ?? catalog?.logoUrl,
    coverUrl: deal.coverUrl,
    cashbackBonus: deal.cashbackBonus,
    tags: defaultTags,
    terms: deal.terms ?? [],
    highlights: deal.highlights ?? [],
    featuredCode: Boolean(deal.featuredCode),
    featuredLocal: Boolean(deal.featuredLocal),
    trending: Boolean(deal.trending),
    verifiedCount: deal.verifiedCount ?? 500,
    expiresInDays: deal.expiresInDays ?? 30,
    requiresVerification: Boolean(deal.requiresVerification),
  };
}

export function catalogEntryToAdminRecord(entry: SitemapDealEntry): AdminDealRecord {
  const pctMatch = entry.discountBadge.match(/(\d+)%/);
  const isLocal = entry.kind === 'local';
  const affiliate = getAffiliateCoupon(entry.slug);
  return {
    id: `cat-${entry.kind}-${entry.slug}`,
    kind: entry.kind,
    slug: entry.slug.toLowerCase(),
    brand: entry.brand,
    title: entry.title,
    subtitle: isLocal
      ? `Exclusive in-store student deal at ${entry.brand}${entry.location ? ` (${entry.location})` : ''}.`
      : `Verified ${entry.brand} student discount code and offers on Student Wow Deals.`,
    discountBadge: entry.discountBadge,
    discountValue: pctMatch ? Number(pctMatch[1]) : 15,
    category: entry.category,
    type: isLocal ? 'local' : 'code',
    code: affiliate?.noCodeRequired ? undefined : affiliate?.code,
    url: affiliate?.url ?? getDealPathForKind(entry.kind, entry.slug),
    location: entry.location,
    logoUrl: entry.logoUrl,
    coverUrl: resolveDealCover({
      slug: entry.slug,
      brand: entry.brand,
      category: entry.category,
      tags: entry.tags,
    }),
    tags: [...entry.tags],
    terms: [],
    highlights: [],
    featuredCode: false,
    featuredLocal: false,
    trending: false,
    verifiedCount: 500,
    expiresInDays: 30,
    requiresVerification: false,
  };
}

export function getDealPathForKind(kind: DealKind, slug: string): string {
  const clean = slug.toLowerCase().replace(/^\/+|\/+$/g, '');
  const section = getDealSectionMeta(kind);
  return `${section.prefix}${clean}/`;
}

export function applyOverridesToDeals(baseDeals: Deal[]): Deal[] {
  const store = readDealOverrideStore();
  const deleted = new Set([
    ...store.deletedSlugs.map((s) => s.toLowerCase()),
    ...cloudDeletedDeals.keys(),
  ]);
  const merged = new Map<string, Deal>();

  for (const deal of baseDeals) {
    const key = deal.slug.toLowerCase();
    if (deleted.has(key)) continue;
    merged.set(key, deal);
  }

  for (const [slug, record] of Object.entries(store.upserts)) {
    const key = slug.toLowerCase();
    if (deleted.has(key)) continue;
    merged.set(key, adminRecordToDeal(record));
  }

  return Array.from(merged.values());
}

export function mergeCatalogEntriesWithOverrides(
  baseEntries: SitemapDealEntry[],
  cloudDeals: Deal[] = [],
): SitemapDealEntry[] {
  const store = readDealOverrideStore();
  const deleted = new Set([
    ...store.deletedSlugs.map((s) => s.toLowerCase()),
    ...cloudDeletedDeals.keys(),
  ]);
  const cloudBySlug = new Map<string, Deal>(
    cloudDeals.map((d) => [d.slug.toLowerCase(), d]),
  );

  const byKey = new Map<string, SitemapDealEntry>();

  for (const entry of baseEntries) {
    const slug = entry.slug.toLowerCase();
    if (deleted.has(slug)) continue;

    const localOverride = store.upserts[slug];
    const cloudDeal = cloudBySlug.get(slug);

    if (localOverride) {
      byKey.set(`${localOverride.kind}:${slug}`, {
        kind: localOverride.kind,
        slug,
        path: getDealPathForKind(localOverride.kind, slug),
        title: localOverride.title,
        brand: localOverride.brand,
        category: localOverride.category,
        logoUrl: localOverride.logoUrl || entry.logoUrl,
        location: localOverride.location ?? entry.location,
        discountBadge: localOverride.discountBadge,
        tags: localOverride.tags.length > 0 ? localOverride.tags : entry.tags,
      });
    } else if (cloudDeal) {
      byKey.set(`${entry.kind}:${slug}`, {
        ...entry,
        title: cloudDeal.title || entry.title,
        brand: cloudDeal.brand || entry.brand,
        category: cloudDeal.category || entry.category,
        logoUrl: cloudDeal.logoUrl || entry.logoUrl,
        location: cloudDeal.location ?? entry.location,
        discountBadge: cloudDeal.discountBadge || entry.discountBadge,
      });
    } else {
      byKey.set(`${entry.kind}:${slug}`, entry);
    }
  }

  // Append newly created custom deals from local overrides or Supabase cloud that aren't in static catalog
  const existingSlugs = new Set(Array.from(byKey.values()).map((e) => e.slug.toLowerCase()));

  for (const [slug, record] of Object.entries(store.upserts)) {
    const key = slug.toLowerCase();
    if (deleted.has(key) || existingSlugs.has(key)) continue;
    existingSlugs.add(key);
    byKey.set(`${record.kind}:${key}`, {
      kind: record.kind,
      slug: key,
      path: getDealPathForKind(record.kind, key),
      title: record.title,
      brand: record.brand,
      category: record.category,
      logoUrl: record.logoUrl,
      location: record.location,
      discountBadge: record.discountBadge,
      tags:
        record.tags.length > 0
          ? record.tags
          : [getDealSectionMeta(record.kind).defaultTag],
    });
  }

  for (const deal of cloudDeals) {
    const key = deal.slug.toLowerCase();
    if (deleted.has(key) || existingSlugs.has(key)) continue;
    existingSlugs.add(key);
    const kind: DealKind = inferDealKind(deal);
    byKey.set(`${kind}:${key}`, {
      kind,
      slug: key,
      path: getDealPathForKind(kind, key),
      title: deal.title,
      brand: deal.brand,
      category: deal.category,
      logoUrl: deal.logoUrl,
      location: deal.location,
      discountBadge: deal.discountBadge,
      tags: [getDealSectionMeta(kind).defaultTag],
    });
  }

  return Array.from(byKey.values());
}

export function getLocalOverrideBySlug(slug: string): AdminDealRecord | undefined {
  const store = readDealOverrideStore();
  return store.upserts[slug.toLowerCase()];
}

export function isSlugDeletedLocally(slug: string): boolean {
  const key = slug.toLowerCase();
  if (cloudDeletedDeals.has(key)) return true;
  const store = readDealOverrideStore();
  return store.deletedSlugs.includes(key);
}

export function getDeletedDealRedirect(slug: string): string | null {
  const key = slug.trim().toLowerCase();
  if (!key) return null;
  const cloudEntry = cloudDeletedDeals.get(key);
  if (cloudEntry?.redirectTo) return cloudEntry.redirectTo;
  const store = readDealOverrideStore();
  if (store.deletedRedirects[key]) return store.deletedRedirects[key];
  if (store.deletedSlugs.includes(key)) return '/discounts/';
  return null;
}
