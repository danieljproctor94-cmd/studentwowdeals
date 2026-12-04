import { resolveDealCover } from './media';
import type { SitemapDealEntry } from '../data/sitemapCatalog';
import type { CategoryId, Deal, DealType } from '../types/deal';

export type DealKind = 'online' | 'local' | 'uk';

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

interface DealOverrideStore {
  upserts: Record<string, AdminDealRecord>;
  deletedSlugs: string[];
}

const STORAGE_KEY = 'swd-admin-deal-overrides-v1';
export const DEALS_UPDATED_EVENT = 'swd-deals-updated';

function emptyStore(): DealOverrideStore {
  return { upserts: {}, deletedSlugs: [] };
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
  writeDealOverrideStore(store);
}

export function deleteLocalDealOverride(slug: string): void {
  const store = readDealOverrideStore();
  const key = slug.toLowerCase();
  delete store.upserts[key];
  if (!store.deletedSlugs.includes(key)) {
    store.deletedSlugs.push(key);
  }
  writeDealOverrideStore(store);
}

export function revertLocalDealOverride(slug: string): void {
  const store = readDealOverrideStore();
  const key = slug.toLowerCase();
  delete store.upserts[key];
  store.deletedSlugs = store.deletedSlugs.filter((s) => s !== key);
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
  const kind: DealKind =
    catalog?.kind ??
    (deal.type === 'local' ? 'local' : deal.location === 'United Kingdom' ? 'uk' : 'online');
  const defaultTags =
    catalog?.tags ??
    (kind === 'local' ? ['In-Store'] : kind === 'uk' ? ['UK Exclusive'] : ['Online Code']);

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
    code: isLocal ? undefined : undefined,
    url:
      entry.kind === 'local'
        ? `/discount/${entry.slug}`
        : entry.kind === 'uk'
          ? `/uk/${entry.slug}`
          : `/discounts/${entry.slug}`,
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
  const clean = slug.toLowerCase();
  if (kind === 'local') return `/discount/${clean}`;
  if (kind === 'uk') return `/uk/${clean}`;
  return `/discounts/${clean}`;
}

export function applyOverridesToDeals(baseDeals: Deal[]): Deal[] {
  const store = readDealOverrideStore();
  const deleted = new Set(store.deletedSlugs.map((s) => s.toLowerCase()));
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
  const deleted = new Set(store.deletedSlugs.map((s) => s.toLowerCase()));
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
          : record.kind === 'local'
            ? ['In-Store']
            : record.kind === 'uk'
              ? ['UK Exclusive']
              : ['Online Code'],
    });
  }

  for (const deal of cloudDeals) {
    const key = deal.slug.toLowerCase();
    if (deleted.has(key) || existingSlugs.has(key)) continue;
    existingSlugs.add(key);
    const kind: DealKind = deal.type === 'local' ? 'local' : 'online';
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
      tags: kind === 'local' ? ['In-Store'] : ['Online Code'],
    });
  }

  return Array.from(byKey.values());
}

export function getLocalOverrideBySlug(slug: string): AdminDealRecord | undefined {
  const store = readDealOverrideStore();
  return store.upserts[slug.toLowerCase()];
}

export function isSlugDeletedLocally(slug: string): boolean {
  const store = readDealOverrideStore();
  return store.deletedSlugs.includes(slug.toLowerCase());
}
