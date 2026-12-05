import type { CategoryId } from '../types/deal';

export const BRAND_FEATURE_COVERS: Record<string, string> = {
  'aliexpress-student-discount-code': '/images/blog-christmas.avif',
  zalando: '/images/feat-fashion-boutique.jpg',
  'canva-student-discount-code': '/images/feat-creative-tech.jpg',
  'hm-student-discount-code': '/images/blog-clothing.avif',
  'uber-eats': '/images/feat-food-delivery.jpg',
  'asos-student-discount-code': '/images/feat-fashion-streetwear.jpg',
  'australia-zoo': '/images/local-auszoo-cover.jpg',
  'decathlon-student-discount': '/images/local-decathlon-cover.jpg',
  'event-cinemas-student-discount': '/images/local-cinebuzz-cover.jpg',
  'asus-student-discount': '/images/local-asus-cover.png',
  'temu-student-discount-code': '/images/feat-temu-shopping.jpg',
  uber: '/images/feat-uber-rides.jpg',
  'wolt-student-discount': '/images/feat-wolt-delivery.jpg',
  'coles-student-discount-code': '/images/feat-coles-groceries.jpg',
  woolworths: '/images/feat-woolworths-groceries.jpg',
  'woolworths-student-discount': '/images/feat-woolworths-groceries.jpg',
  'grilld-student-discount': '/images/hero-grilld.jpg',
  'anytime-fitness-maroochydore': '/images/blog-gym.avif',
  'subway-australia': '/images/feat-food-cafe.jpg',
  'grammarly-student-discount': '/images/blog-earn.avif',
  'emirates-student-discount': '/images/feat-travel-flights.jpg',
};

const CATEGORY_COVER_POOLS: Record<string, string[]> = {
  fashion: [
    '/images/feat-fashion-streetwear.jpg',
    '/images/feat-fashion-boutique.jpg',
    '/images/blog-clothing.avif',
    '/images/feat-temu-shopping.jpg',
    '/images/why-wow-deals.jpg',
    '/images/feat-health-beauty.jpg',
  ],
  'food-drink': [
    '/images/feat-food-delivery.jpg',
    '/images/hero-grilld.jpg',
    '/images/feat-food-cafe.jpg',
    '/images/feat-wolt-delivery.jpg',
    '/images/blog-grocery.avif',
    '/images/blog-budget.avif',
  ],
  entertainment: [
    '/images/local-cinebuzz-cover.jpg',
    '/images/local-auszoo-cover.jpg',
    '/images/local-asus-cover.png',
    '/images/feat-creative-tech.jpg',
    '/images/blog-events.avif',
    '/images/blog-earn.avif',
    '/images/blog-asus.avif',
    '/images/blog-christmas.avif',
  ],
  'health-fitness': [
    '/images/local-decathlon-cover.jpg',
    '/images/blog-gym.avif',
    '/images/feat-health-fitness.jpg',
    '/images/feat-health-beauty.jpg',
    '/images/feat-food-cafe.jpg',
    '/images/why-wow-deals.jpg',
  ],
  'student-travel': [
    '/images/feat-travel-flights.jpg',
    '/images/feat-uber-rides.jpg',
    '/images/blog-europe.avif',
    '/images/country-au.jpg',
    '/images/country-nz.jpg',
    '/images/country-fr.jpg',
    '/images/country-uk.jpg',
    '/images/country-ca.jpg',
  ],
};

function pickTagCover(tags?: string[], brand?: string): string | undefined {
  const s = `${(tags ?? []).join(' ')} ${brand ?? ''}`.toLowerCase();
  if (/(beauty|skincare|skin|cosmetic|adore|lookfantastic|sephora|hair|ry-recreate)/.test(s)) {
    return '/images/feat-health-beauty.jpg';
  }
  if (/(gym|fitness-first|anytime|snap-fitness|goodlife|workout)/.test(s)) {
    return '/images/blog-gym.avif';
  }
  if (/(nutrition|protein|supplement|activewear|sport|reebok|athleta|hoka|bike|probikekit)/.test(s)) {
    return '/images/feat-health-fitness.jpg';
  }
  if (/(flight|airline|emirates|expedia|trip|airport)/.test(s)) {
    return '/images/feat-travel-flights.jpg';
  }
  if (/(hotel|booking|airbnb|hostel)/.test(s)) {
    return '/images/country-fr.jpg';
  }
  if (/(tour|reef|island|adventure|klook|g-adventures|topdeck)/.test(s)) {
    return '/images/country-nz.jpg';
  }
  if (/(grocer|meal|marley|dinnerly|hellofresh|coles|woolworths|instacart)/.test(s)) {
    return '/images/blog-grocery.avif';
  }
  if (/(coffee|cafe|donut|baker|subway|boost|smoothie|juice)/.test(s)) {
    return '/images/feat-food-cafe.jpg';
  }
  if (/(delivery|uber-eats|deliveroo|doordash|just-eat|grubhub|burger|pizza|kfc|mcdonald)/.test(s)) {
    return '/images/feat-food-delivery.jpg';
  }
  if (/(tech|laptop|asus|apple|samsung|lenovo|jb-hi-fi|optus|telstra|vodafone)/.test(s)) {
    return '/images/blog-asus.avif';
  }
  if (/(software|study|canva|grammarly|fiverr|booktopia|namecheap|siteground|ai)/.test(s)) {
    return '/images/feat-creative-tech.jpg';
  }
  if (/(cinema|movie|event|ticket|aussie-world|tussauds|skydive|netflix|spotify|game)/.test(s)) {
    return '/images/blog-events.avif';
  }
  if (/(streetwear|culture-kings|billabong|vans|nike|sneaker|footwear)/.test(s)) {
    return '/images/feat-fashion-streetwear.jpg';
  }
  return undefined;
}

export function resolveDealCover(input: {
  slug: string;
  brand?: string;
  category?: CategoryId | string;
  coverUrl?: string;
  tags?: string[];
  usedCovers?: Set<string>;
}): string {
  const used = input.usedCovers;
  const isAvailable = (url: string) => !used || !used.has(url);

  const slugKey = input.slug.toLowerCase();
  const explicit = BRAND_FEATURE_COVERS[slugKey];
  if (
    explicit &&
    (!input.coverUrl ||
      input.coverUrl === '/images/card-uber.png' ||
      input.coverUrl === '/images/card-temu.png' ||
      input.coverUrl === '/images/card-wolt.png' ||
      input.coverUrl === '/images/blog-grocery.avif') &&
    isAvailable(explicit)
  ) {
    used?.add(explicit);
    return explicit;
  }

  const normalizedCoverUrl =
    input.coverUrl === '/images/card-uber.png'
      ? '/images/feat-uber-rides.jpg'
      : input.coverUrl === '/images/card-temu.png'
        ? '/images/feat-temu-shopping.jpg'
        : input.coverUrl === '/images/card-wolt.png'
          ? '/images/feat-wolt-delivery.jpg'
          : input.coverUrl;

  if (normalizedCoverUrl && isAvailable(normalizedCoverUrl)) {
    used?.add(normalizedCoverUrl);
    return normalizedCoverUrl;
  }

  if (explicit && isAvailable(explicit)) {
    used?.add(explicit);
    return explicit;
  }

  const tagMatch = pickTagCover(input.tags, input.brand);
  if (tagMatch && isAvailable(tagMatch)) {
    used?.add(tagMatch);
    return tagMatch;
  }

  const pool = CATEGORY_COVER_POOLS[input.category ?? 'fashion'] ?? CATEGORY_COVER_POOLS.fashion;
  let hash = 0;
  for (let i = 0; i < slugKey.length; i++) {
    hash = (hash * 31 + slugKey.charCodeAt(i)) >>> 0;
  }

  for (let offset = 0; offset < pool.length; offset++) {
    const candidate = pool[(hash + offset) % pool.length];
    if (isAvailable(candidate)) {
      used?.add(candidate);
      return candidate;
    }
  }

  const fallback = normalizedCoverUrl ?? explicit ?? pool[hash % pool.length];
  used?.add(fallback);
  return fallback;
}
