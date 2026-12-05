import { COUNTRY_META } from '../components/CountryFlag';
import { getCountryPath } from './routes';
import { findSitemapDeal, type SitemapDealEntry } from '../data/sitemapCatalog';
import { DEALS } from '../data/deals';
import type { Deal } from '../types/deal';

export type DealRegionScope = 'GLOBAL' | readonly string[];

/**
 * Normalizes country codes so UK and GB always compare identically.
 */
export function normalizeCountryCode(code: string | null | undefined): string {
  const upper = (code ?? '').trim().toUpperCase();
  if (!upper) return 'AU';
  if (upper === 'UK') return 'GB';
  return upper;
}

/**
 * Returns a human-friendly country name for any ISO-3166 alpha-2 code (e.g. TH -> Thailand, GB -> United Kingdom).
 */
export function getCountryDisplayName(code: string | null | undefined): string {
  const normalized = normalizeCountryCode(code);
  if (COUNTRY_META[normalized]?.name) return COUNTRY_META[normalized].name;
  try {
    const label = new Intl.DisplayNames(['en'], { type: 'region' }).of(normalized);
    if (label && label !== normalized) return label;
  } catch {
    // Ignore Intl errors
  }
  return normalized;
}

/**
 * Country hub routes that have a dedicated country page on the site.
 */
const DEDICATED_COUNTRY_HUBS = new Set(['AU', 'NZ', 'GB', 'US', 'CA', 'DK', 'ES', 'FR', 'TH', 'PL']);

export function getBestLocalDealsDestination(code: string): string {
  const norm = normalizeCountryCode(code);
  if (DEDICATED_COUNTRY_HUBS.has(norm)) {
    return getCountryPath(norm === 'GB' ? 'uk' : norm.toLowerCase());
  }
  return '/discounts';
}

// Explicit country-locked online deal patterns (brands/retailers that only operate in specific countries)
const AU_ONLY_SLUG_PATTERNS = [
  /australia/i,
  /aussie/i,
  /-com-au\b/i,
  /\bbrisbane\b/i,
  /\bsydney\b/i,
  /\bmelbourne\b/i,
  /\bmaroochydore\b/i,
  /\bsunshine-coast\b/i,
  /\bwoolworths\b/i,
  /\bcoles\b/i,
  /\bjb-hi-fi\b/i,
  /\boptus\b/i,
  /\btelstra\b/i,
  /\bamaysim\b/i,
  /\bgrilld\b/i,
  /\bevent-cinemas\b/i,
  /\bbooktopia\b/i,
  /\bboost-juice\b/i,
  /\bcity-beach\b/i,
  /\bdissh\b/i,
  /\bpriceline\b/i,
  /\bconxion\b/i,
  /\bmr-toys\b/i,
  /\bangus-robertson\b/i,
  /\badairs\b/i,
  /\badore-beauty\b/i,
  /\bsurfstitch\b/i,
  /\bsurf-dive-n-ski\b/i,
  /\bdotti\b/i,
  /\btypo\b/i,
  /\bplatypus\b/i,
  /\bculture-kings\b/i,
  /\bmuscle-nation\b/i,
  /\bmuscle-meals-direct\b/i,
  /\bmarley-spoon\b/i,
  /\bdinnerly\b/i,
  /\byoufoodz\b/i,
  /\bsubway-australia\b/i,
  /\banytime-fitness-maroochydore\b/i,
  /\bace-airport-parking\b/i,
  /\bcamerahouse\b|\bcamera-house\b/i,
  /\breid-cycles\b/i,
  /\bozgameshop\b/i,
  /\bwild-earth\b/i,
  /\bcudo\b/i,
  /\bcover-more\b/i,
  /\bfast-cover\b/i,
  /\bglobalshopdirect\b/i,
  /\bglamco\b/i,
  /\bloreta\b/i,
  /\bpilgrim\b/i,
  /\bbeginning-boutique\b/i,
  /\bblack-swallow\b/i,
  /\bblue-illusion\b/i,
  /\bbillyguyats\b/i,
  /\bbockerspony\b/i,
  /\bbondi-sands\b/i,
  /\bbondi-smile\b/i,
  /\bboniik\b/i,
  /\bcolette-hayman\b/i,
  /\bcue-student\b/i,
  /\bdangerfield\b/i,
  /\bdavidlawrance\b/i,
  /\besther-co\b/i,
  /\bidentity-direct\b/i,
  /\bmeshki\b/i,
  /\bmiz-casa\b/i,
  /\bmodelco\b/i,
  /\bpopcherry\b/i,
  /\bquicklens\b/i,
  /\bry-recreate\b/i,
  /\bthe-trybe\b/i,
  /\bxenia-boutique\b/i,
  /\bcrazy-domains\b/i,
  /\bvodafone\b/i,
  /\baldi-student\b/i,
  /\bfitness-first\b/i,
  /\btarget-student\b/i,
  /\b180-nutrition\b/i,
  /\badrenaline-student\b/i,
  /\badrift-student\b/i,
  /\badultshop\b/i,
  /\bambersceats\b/i,
  /\baquame\b/i,
  /\bairyday\b/i,
  /\bbeautyaffairs\b/i,
  /\bbellabox\b/i,
  /\bbanbe\b/i,
  /\bdopeskin\b/i,
  /\bcurvy-student\b/i,
  /\bola\b/i,
];

const UK_ONLY_SLUG_PATTERNS = [
  /-uk\b/i,
  /\blondon\b/i,
  /\bbirmingham\b/i,
  /\bmanchester\b/i,
  /\bedinburgh\b/i,
  /\bscholas?tic-uk\b/i,
  /\bboots-student\b/i,
  /\bdebenhams\b/i,
  /\briver-island\b/i,
  /\bdorothyperkins\b/i,
  /\bbouxavenue\b/i,
  /\bbonsoir-london\b/i,
  /\bcotswold-outdoor\b/i,
  /\bcrew-clothing\b/i,
  /\bjust-eat\b/i,
  /\bdeliveroo\b/i,
  /\bmadame-tussauds\b/i,
  /\bmoonpig\b/i,
  /\bbrand-alley\b/i,
  /\bbluevanilla\b/i,
  /\bcoggles\b/i,
  /\ballsole\b/i,
  /\blovell-rugby\b/i,
  /\bstuarts-london\b/i,
  /\bmetrofone\b/i,
  /\bweird-fish\b/i,
  /\bmandco\b/i,
  /\bcloset-london\b/i,
  /\bdare2b\b|\bdare-2b\b/i,
  /\bboden-student\b/i,
  /\bcraghoppers\b/i,
  /\bsimply-scuba\b/i,
  /\bliberty-flights\b/i,
  /\bnovatech\b/i,
  /\bsnapfish\b/i,
  /\bg-adventures\b/i,
  /\bbelle-lingerie\b/i,
  /\bastley-clarke\b/i,
  /\bdermatica\b/i,
];

const US_ONLY_SLUG_PATTERNS = [
  /-usa?\b/i,
  /\batandt\b/i,
  /\bbest-buy\b/i,
  /\bnordstrom\b/i,
  /\bbloomingdales\b/i,
  /\bbanana-republic\b/i,
  /\bann-taylor\b/i,
  /\bloft-outlet\b/i,
  /\bashley-stewart\b/i,
  /\blyft\b/i,
  /\bdoordash\b/i,
  /\bexpress-factory-outlet\b/i,
  /\bjtv-student\b/i,
  /\binhabit-student\b/i,
  /\bamerican-trench\b/i,
  /\baerie-student\b/i,
  /\bathleta-student\b/i,
  /\bbrooks-brothers\b/i,
  /\bcalyx-flowers\b/i,
  /\bcoffee-org\b/i,
  /\bcredo-beauty\b/i,
  /\bdonald-pliner\b/i,
  /\b500-level\b/i,
];

const NZ_ONLY_SLUG_PATTERNS = [
  /-nz\b/i,
  /\bnew-zealand\b/i,
  /\bhealthpost\b/i,
  /\bbendon-lingerie\b/i,
  /\bcomvita\b/i,
];

const CA_ONLY_SLUG_PATTERNS = [/-ca\b/i, /\bcanada\b/i, /\bclubmonaco\b/i];

const REGIONAL_MULTI_COUNTRY: { pattern: RegExp; countries: readonly string[] }[] = [
  { pattern: /\bwolt\b/i, countries: ['DK', 'DE', 'SE', 'NO', 'ES', 'FI', 'PL', 'CZ', 'HU', 'GR', 'JP'] },
  { pattern: /\bzalando\b/i, countries: ['GB', 'DK', 'ES', 'FR', 'DE', 'IT', 'NO', 'SE', 'NL', 'BE', 'AT', 'CH', 'IE', 'PL'] },
  { pattern: /\bdesigual\b/i, countries: ['ES', 'FR', 'GB', 'DE', 'IT', 'US'] },
  { pattern: /\bclaudiepierlot\b/i, countries: ['FR', 'GB', 'ES', 'DE', 'IT'] },
  { pattern: /\bderby-hotels\b/i, countries: ['ES', 'GB', 'FR'] },
  { pattern: /\bclink-hostels\b/i, countries: ['GB', 'NL', 'IE'] },
  { pattern: /\bmicrosoft-china\b/i, countries: ['CN'] },
];

export interface CountryScopedItem {
  slug: string;
  kind?: string;
  title?: string;
  brand?: string;
  location?: string;
  tags?: readonly string[];
  type?: string;
  url?: string;
}

function inferCountryFromLocationText(location: string): string | null {
  const loc = location.toLowerCase();
  if (
    /\b(australia|qld|queensland|nsw|vic|victoria|wa|sa|tas|act|nt|brisbane|sydney|melbourne|perth|adelaide|canberra|sunshine coast|gold coast|maroochydore|mooloolaba|beerwah|buderim|nambour|noosa|sippy downs|caloundra|kawana|toowoomba|cairns|townsville)\b/.test(
      loc,
    )
  ) {
    return 'AU';
  }
  if (/\b(united kingdom|uk|london|manchester|edinburgh|birmingham|glasgow|bristol|leeds|liverpool)\b/.test(loc)) {
    return 'GB';
  }
  if (/\b(new zealand|auckland|wellington|christchurch|dunedin)\b/.test(loc)) {
    return 'NZ';
  }
  if (/\b(united states|usa|new york|los angeles|chicago|california|texas|florida)\b/.test(loc)) {
    return 'US';
  }
  if (/\b(canada|toronto|vancouver|montreal|calgary|ottawa)\b/.test(loc)) {
    return 'CA';
  }
  if (/\b(denmark|copenhagen|aarhus|odense)\b/.test(loc)) {
    return 'DK';
  }
  if (/\b(spain|madrid|barcelona|valencia|seville)\b/.test(loc)) {
    return 'ES';
  }
  if (/\b(france|paris|lyon|marseille|toulouse)\b/.test(loc)) {
    return 'FR';
  }
  if (/\b(thailand|bangkok|chiang mai|phuket|pattaya)\b/.test(loc)) {
    return 'TH';
  }
  if (/\b(poland|warsaw|krakow|kraków|wroclaw|wrocław|gdansk|gdańsk|poznan|poznań|lodz|łódź)\b/.test(loc)) {
    return 'PL';
  }
  if (/\b(singapore)\b/.test(loc)) {
    return 'SG';
  }
  if (/\b(germany|berlin|munich|hamburg|frankfurt)\b/.test(loc)) {
    return 'DE';
  }
  if (/\b(indonesia|jakarta|bali)\b/.test(loc)) {
    return 'ID';
  }
  return null;
}

/**
 * Determines whether a deal is available globally ('GLOBAL') or restricted to specific country code(s).
 */
export function getDealRegionScope(item: CountryScopedItem): DealRegionScope {
  const kind = (item.kind ?? '').toLowerCase();
  const slug = (item.slug ?? '').toLowerCase();
  const title = (item.title ?? '').toLowerCase();
  const location = (item.location ?? '').trim();
  const tags = item.tags ?? [];

  // 1. Explicit country kinds from sitemapCatalog or admin overrides
  if (kind === 'au') return ['AU'];
  if (kind === 'nz') return ['NZ'];
  if (kind === 'uk') return ['GB'];
  if (kind === 'us') return ['US'];
  if (kind === 'ca') return ['CA'];
  if (kind === 'dk') return ['DK'];
  if (kind === 'es') return ['ES'];
  if (kind === 'fr') return ['FR'];
  if (kind === 'th') return ['TH'];
  if (kind === 'pl') return ['PL'];

  // 2. Explicit country tags
  if (tags.includes('UK Exclusive')) return ['GB'];
  if (tags.includes('Australia Exclusive')) return ['AU'];
  if (tags.includes('New Zealand Exclusive')) return ['NZ'];
  if (tags.includes('US Exclusive')) return ['US'];
  if (tags.includes('Canada Exclusive')) return ['CA'];
  if (tags.includes('Denmark Exclusive')) return ['DK'];
  if (tags.includes('Spain Exclusive')) return ['ES'];
  if (tags.includes('France Exclusive')) return ['FR'];
  if (tags.includes('Thailand Exclusive')) return ['TH'];
  if (tags.includes('Poland Exclusive')) return ['PL'];

  // 3. Local in-store deals: inspect location text first, defaulting legacy /discount/ listings to AU
  if (kind === 'local' || item.type === 'local') {
    if (location && !/^online\b/i.test(location)) {
      const locCountry = inferCountryFromLocationText(location);
      if (locCountry) return [locCountry];
    }
    // Online-store deals that happen to have featuredLocal: true (like ASUS Education Store)
    if (location && /^online\b/i.test(location) && !/australia/i.test(location)) {
      return 'GLOBAL';
    }
    if (slug === 'decathlon-student-discount') {
      // Decathlon operates globally across AU, UK, Europe, Asia, Canada, etc.
      return 'GLOBAL';
    }
    return ['AU'];
  }

  // 4. Location text on online/featured deals
  if (location && !/^online\b/i.test(location)) {
    const locCountry = inferCountryFromLocationText(location);
    if (locCountry) return [locCountry];
  }

  // 5. Regional multi-country brands (e.g. Wolt, Zalando)
  for (const rule of REGIONAL_MULTI_COUNTRY) {
    if (rule.pattern.test(slug) || rule.pattern.test(title)) {
      return rule.countries;
    }
  }

  // 6. Country-specific online retailers & chains
  if (UK_ONLY_SLUG_PATTERNS.some((p) => p.test(slug) || p.test(title))) return ['GB'];
  if (AU_ONLY_SLUG_PATTERNS.some((p) => p.test(slug) || p.test(title))) return ['AU'];
  if (US_ONLY_SLUG_PATTERNS.some((p) => p.test(slug) || p.test(title))) return ['US'];
  if (NZ_ONLY_SLUG_PATTERNS.some((p) => p.test(slug) || p.test(title))) return ['NZ'];
  if (CA_ONLY_SLUG_PATTERNS.some((p) => p.test(slug) || p.test(title))) return ['CA'];

  // 7. Everything else is a Global Online Student Deal
  return 'GLOBAL';
}

/**
 * Returns true if the deal should be shown for the given country selector:
 * - Always true for Global Online Deals
 * - True if the deal belongs to that specific country
 * - False if the deal belongs exclusively to OTHER countries
 */
export function isDealAvailableInCountry(
  item: CountryScopedItem,
  activeCountryCode: string,
): boolean {
  const scope = getDealRegionScope(item);
  if (scope === 'GLOBAL') return true;
  const target = normalizeCountryCode(activeCountryCode);
  return scope.includes(target);
}

/**
 * Returns true if the deal is specifically local/exclusive to the given country (not just global).
 */
export function isDealCountrySpecific(
  item: CountryScopedItem,
  activeCountryCode: string,
): boolean {
  const scope = getDealRegionScope(item);
  if (scope === 'GLOBAL') return false;
  return scope.includes(normalizeCountryCode(activeCountryCode));
}

/**
 * Detects if the current URL path represents a country-specific page or deal (e.g. a Google landing
 * on /au, /uk, /discount/australia-zoo, /discounts/woolworths, /brisbane-student-discounts, etc.).
 * Returns the page's target country code(s) or null if the page is global/neutral.
 */
export function getRouteCountryScope(pathname: string): readonly string[] | null {
  const clean = pathname.replace(/\/+$/, '').toLowerCase() || '/';

  // Dedicated country hub pages and their child deal routes
  if (clean === '/au' || clean.startsWith('/au/')) return ['AU'];
  if (clean === '/nz' || clean.startsWith('/nz/')) return ['NZ'];
  if (clean === '/uk' || clean.startsWith('/uk/')) return ['GB'];
  if (clean === '/us' || clean.startsWith('/us/')) return ['US'];
  if (clean === '/ca' || clean.startsWith('/ca/')) return ['CA'];
  if (clean === '/studierabatter' || clean.startsWith('/studierabatter/')) return ['DK'];
  if (clean === '/descuento-estudiantes' || clean.startsWith('/descuento-estudiantes/')) return ['ES'];
  if (clean === '/fr' || clean.startsWith('/fr/')) return ['FR'];
  if (clean === '/th' || clean.startsWith('/th/')) return ['TH'];
  if (clean === '/pl' || clean.startsWith('/pl/')) return ['PL'];

  // Australia-specific city & travel hubs
  if (
    clean === '/brisbane-student-discounts' ||
    clean === '/student-travel-tours' ||
    clean === '/great-barrier-reef-tour' ||
    clean === '/moreton-island-2-day-tour' ||
    clean === '/fraser-island-tour'
  ) {
    return ['AU'];
  }

  // Local in-store deal detail pages (/discount/:slug)
  if (clean.startsWith('/discount/')) {
    const slug = clean.slice('/discount/'.length);
    const catalogHit = findSitemapDeal('local', slug);
    const featuredHit = DEALS.find((d) => d.slug.toLowerCase() === slug);
    const scope = getDealRegionScope({
      slug,
      kind: 'local',
      title: catalogHit?.title ?? featuredHit?.title,
      location: catalogHit?.location ?? featuredHit?.location,
      tags: catalogHit?.tags,
      type: 'local',
    });
    return scope === 'GLOBAL' ? null : scope;
  }

  // Online deal detail pages (/discounts/:slug — skip category pages)
  if (clean.startsWith('/discounts/')) {
    const slug = clean.slice('/discounts/'.length);
    if (
      ['fashion', 'food-drink', 'entertainment', 'health-fitness', 'student-travel'].includes(slug)
    ) {
      return null;
    }
    const catalogHit = findSitemapDeal('online', slug);
    const featuredHit = DEALS.find((d) => d.slug.toLowerCase() === slug);
    const scope = getDealRegionScope({
      slug,
      kind: catalogHit?.kind ?? 'online',
      title: catalogHit?.title ?? featuredHit?.title,
      location: catalogHit?.location ?? featuredHit?.location,
      tags: catalogHit?.tags,
      type: featuredHit?.type,
    });
    return scope === 'GLOBAL' ? null : scope;
  }

  return null;
}

export function sortCountryDealsFirst<T extends CountryScopedItem>(
  items: T[],
  activeCountryCode: string,
): T[] {
  return [...items].sort((a, b) => {
    const aSpec = isDealCountrySpecific(a, activeCountryCode) ? 1 : 0;
    const bSpec = isDealCountrySpecific(b, activeCountryCode) ? 1 : 0;
    return bSpec - aSpec;
  });
}

export function filterDealsForCountry(deals: Deal[], activeCountryCode: string): Deal[] {
  return deals.filter((d) => isDealAvailableInCountry(d, activeCountryCode));
}

export function filterCatalogForCountry(
  entries: SitemapDealEntry[],
  activeCountryCode: string,
): SitemapDealEntry[] {
  return entries.filter((e) => isDealAvailableInCountry(e, activeCountryCode));
}
