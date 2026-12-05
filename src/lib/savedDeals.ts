import { DEALS } from '../data/deals';
import { getAffiliateCoupon } from '../data/affiliateCoupons';
import { getAllCatalogDeals, type SitemapDealEntry } from '../data/sitemapCatalog';
import { resolveBrandLogo } from '../components/PartnerLogo';
import { resolveDealCover } from './media';
import type { Deal } from '../types/deal';

function extractSlugFromSavedId(rawId: string): string {
  const lower = rawId.trim().toLowerCase();
  const stripped = lower.replace(/^(?:cat-)?(?:online|local|uk|jasper)-/, '');
  return stripped || lower;
}

function catalogEntryToSavedDeal(entry: SitemapDealEntry, id: string): Deal {
  const pctMatch = entry.discountBadge.match(/(\d+)%/);
  const isLocal = entry.kind === 'local';
  const affiliate = getAffiliateCoupon(entry.slug);
  return {
    id,
    slug: entry.slug,
    brand: entry.brand,
    brandInitials: entry.brand
      .split(/\s+/)
      .filter(Boolean)
      .slice(0, 2)
      .map((w) => w[0])
      .join('')
      .toUpperCase(),
    brandBg: 'bg-[#741FA2]',
    brandText: 'text-white',
    logoUrl: resolveBrandLogo(entry.brand, entry.logoUrl),
    coverUrl: resolveDealCover({
      slug: entry.slug,
      brand: entry.brand,
      category: entry.category,
      tags: entry.tags,
    }),
    location: entry.location,
    title: entry.title,
    subtitle: isLocal
      ? `Exclusive in-store student deal at ${entry.brand}${entry.location ? ` (${entry.location})` : ''}.`
      : `Verified ${entry.brand} student discount code and offers on Student Wow Deals.`,
    discountBadge: entry.discountBadge,
    discountValue: pctMatch ? Number(pctMatch[1]) : 15,
    category: entry.category,
    type: isLocal ? 'local' : 'code',
    code: affiliate?.noCodeRequired ? undefined : (affiliate?.code ?? (isLocal ? undefined : 'SWDSAVE')),
    url: affiliate?.url ?? entry.path,
    verifiedCount: 650,
    expiresInDays: 30,
    requiresVerification: false,
    terms: [],
    highlights: [],
  };
}

/**
 * Resolves any saved deal ID (featured deal ID, `online-<slug>`, `local-<slug>`,
 * `uk-<slug>`, `cat-online-<slug>`, `cat-local-<slug>`, or raw slug) into a Deal.
 * Deduplicates by slug so navbar count and SavedPage count always match 1:1.
 */
export function resolveSavedDeals(
  savedIds: string[],
  featuredDeals: Deal[] = DEALS,
  catalogEntries: SitemapDealEntry[] = getAllCatalogDeals(),
): Deal[] {
  const featuredById = new Map<string, Deal>();
  const featuredBySlug = new Map<string, Deal>();
  for (const d of featuredDeals) {
    featuredById.set(d.id.toLowerCase(), d);
    featuredBySlug.set(d.slug.toLowerCase(), d);
  }
  for (const d of DEALS) {
    if (!featuredById.has(d.id.toLowerCase())) featuredById.set(d.id.toLowerCase(), d);
    if (!featuredBySlug.has(d.slug.toLowerCase())) featuredBySlug.set(d.slug.toLowerCase(), d);
  }

  const catalogBySlug = new Map<string, SitemapDealEntry>();
  for (const entry of catalogEntries) {
    const key = entry.slug.toLowerCase();
    if (!catalogBySlug.has(key)) {
      catalogBySlug.set(key, entry);
    }
  }

  const seenSlugs = new Set<string>();
  const results: Deal[] = [];

  for (const rawId of savedIds) {
    if (!rawId || typeof rawId !== 'string') continue;
    const lowerId = rawId.trim().toLowerCase();
    const candidateSlug = extractSlugFromSavedId(rawId);

    const directFeatured = featuredById.get(lowerId) ?? featuredBySlug.get(candidateSlug);
    if (directFeatured) {
      const slugKey = directFeatured.slug.toLowerCase();
      if (seenSlugs.has(slugKey)) continue;
      seenSlugs.add(slugKey);
      // Preserve the saved ID so unbookmarking removes the exact entry from savedIds
      results.push({ ...directFeatured, id: rawId });
      continue;
    }

    const catalogMatch = catalogBySlug.get(candidateSlug);
    if (catalogMatch) {
      const slugKey = catalogMatch.slug.toLowerCase();
      if (seenSlugs.has(slugKey)) continue;
      seenSlugs.add(slugKey);
      results.push(catalogEntryToSavedDeal(catalogMatch, rawId));
    }
  }

  return results;
}

/**
 * Filters a raw list of savedIds down to only IDs that resolve to real, unique deals.
 */
export function sanitizeSavedIds(
  rawIds: string[],
  featuredDeals: Deal[] = DEALS,
  catalogEntries: SitemapDealEntry[] = getAllCatalogDeals(),
): string[] {
  return resolveSavedDeals(rawIds, featuredDeals, catalogEntries).map((d) => d.id);
}
