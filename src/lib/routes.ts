import type { Deal } from '../types/deal';

export const CANONICAL_COUNTRY_PATHS: Record<string, string> = {
  au: '/au',
  uk: '/uk',
  gb: '/uk',
  es: '/descuento-estudiantes',
  dk: '/studierabatter',
  nz: '/nz',
  us: '/us',
  ca: '/ca',
  fr: '/fr',
};

export function getCountryPath(code: string): string {
  return CANONICAL_COUNTRY_PATHS[code.toLowerCase()] ?? '/country-list';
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
    return deal.url;
  }
  const slug = deal.slug.replace(/^\/+|\/+$/g, '');
  if (LOCAL_DEAL_SLUGS.has(slug)) {
    return `/discount/${slug}`;
  }
  return `/discounts/${slug}`;
}

export const CATEGORY_ROUTE_SLUGS = new Set([
  'fashion',
  'food-drink',
  'entertainment',
  'health-fitness',
  'student-travel',
]);

export const LEGACY_CATEGORY_REDIRECTS: Record<string, string> = {
  food: '/discounts/food-drink',
  health: '/discounts/health-fitness',
  travel: '/discounts/student-travel',
  tech: '/discounts/entertainment?tag=Tech+%26+Electronics',
  software: '/discounts/entertainment?tag=Software+%26+Study',
  study: '/discounts/entertainment?tag=Software+%26+Study',
};
