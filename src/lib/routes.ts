import type { Deal } from '../types/deal';

const FILE_EXT_RE = /\.[a-z0-9]{1,8}$/i;

/**
 * Ensures any internal page path ends with a trailing slash (preserving query/hash),
 * while leaving root "/", external URLs, and static file paths (.png, .xml, .svg, etc.) untouched.
 */
export function ensureTrailingSlash(path: string): string {
  if (!path || /^https?:\/\//i.test(path)) return path;
  const hashIdx = path.indexOf('#');
  const hash = hashIdx >= 0 ? path.slice(hashIdx) : '';
  const withoutHash = hashIdx >= 0 ? path.slice(0, hashIdx) : path;
  const queryIdx = withoutHash.indexOf('?');
  const query = queryIdx >= 0 ? withoutHash.slice(queryIdx) : '';
  const pathname = queryIdx >= 0 ? withoutHash.slice(0, queryIdx) : withoutHash;

  if (!pathname || pathname === '/') return `/${query}${hash}`;
  if (FILE_EXT_RE.test(pathname)) return `${pathname}${query}${hash}`;
  const withLeading = pathname.startsWith('/') ? pathname : `/${pathname}`;
  const withTrailing = withLeading.endsWith('/') ? withLeading : `${withLeading}/`;
  return `${withTrailing}${query}${hash}`;
}

export const CANONICAL_COUNTRY_PATHS: Record<string, string> = {
  au: '/au/',
  uk: '/uk/',
  gb: '/uk/',
  es: '/descuento-estudiantes/',
  dk: '/studierabatter/',
  nz: '/nz/',
  us: '/us/',
  ca: '/ca/',
  fr: '/fr/',
};

export function getCountryPath(code: string): string {
  return CANONICAL_COUNTRY_PATHS[code.toLowerCase()] ?? '/country-list/';
}

const LOCAL_DEAL_SLUGS = new Set([
  'australia-zoo',
  'grilld-student-discount',
  'anytime-fitness-maroochydore',
  'anytime-fitness-buderim',
  'anytime-fitness-nambour',
  'subway-australia',
]);

const DEAL_PATH_PREFIXES = [
  '/discounts/',
  '/discount/',
  '/au/',
  '/nz/',
  '/uk/',
  '/us/',
  '/ca/',
  '/studierabatter/',
  '/descuento-estudiantes/',
  '/fr/',
];

export function getDealPath(deal: Pick<Deal, 'slug' | 'type'> & { url?: string }): string {
  if (deal.url && DEAL_PATH_PREFIXES.some((prefix) => deal.url!.startsWith(prefix))) {
    return ensureTrailingSlash(deal.url);
  }
  const slug = deal.slug.replace(/^\/+|\/+$/g, '');
  if (LOCAL_DEAL_SLUGS.has(slug)) {
    return `/discount/${slug}/`;
  }
  return `/discounts/${slug}/`;
}

export const CATEGORY_ROUTE_SLUGS = new Set([
  'fashion',
  'food-drink',
  'entertainment',
  'health-fitness',
  'student-travel',
]);

export const LEGACY_CATEGORY_REDIRECTS: Record<string, string> = {
  food: '/discounts/food-drink/',
  health: '/discounts/health-fitness/',
  travel: '/discounts/student-travel/',
  tech: '/discounts/entertainment/?tag=Tech+%26+Electronics',
  software: '/discounts/entertainment/?tag=Software+%26+Study',
  study: '/discounts/entertainment/?tag=Software+%26+Study',
};
