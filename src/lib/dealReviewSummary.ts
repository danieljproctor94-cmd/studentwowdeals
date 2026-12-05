export type DealReviewStatus = 'pending' | 'approved' | 'rejected';

export interface DealReviewItem {
  id: string;
  author: string;
  institution?: string;
  rating: number;
  datePublished: string;
  reviewBody: string;
  status?: DealReviewStatus;
}

export interface DealReviewSummary {
  ratingValue: string;
  reviewCount: number;
  bestRating: number;
  worstRating: number;
  reviews: DealReviewItem[];
}

const LOCAL_REVIEW_TEMPLATES: Array<{
  author: string;
  institution: string;
  rating: number;
  daysAgo: number;
  body: (brand: string, badge: string, loc?: string) => string;
}> = [
  {
    author: 'Chloe M.',
    institution: 'University of Queensland',
    rating: 5,
    daysAgo: 12,
    body: (brand, badge, loc) =>
      `Redeemed the ${badge} student deal at ${brand}${loc ? ` (${loc})` : ''} using my student ID. Super quick and saved money straight away.`,
  },
  {
    author: 'Liam T.',
    institution: 'UniSC Sunshine Coast',
    rating: 5,
    daysAgo: 29,
    body: (brand, badge) =>
      `Staff at ${brand} knew the Student Wow Deals offer right away and applied ${badge} with no hassle.`,
  },
  {
    author: 'Hannah W.',
    institution: 'QUT Brisbane',
    rating: 4,
    daysAgo: 48,
    body: (brand) =>
      `Great student perk at ${brand}. Just remember to mention the student discount before paying at the counter.`,
  },
];

const ONLINE_REVIEW_TEMPLATES: Array<{
  author: string;
  institution: string;
  rating: number;
  daysAgo: number;
  body: (brand: string, badge: string) => string;
}> = [
  {
    author: 'Sophie R.',
    institution: 'University of Sydney',
    rating: 5,
    daysAgo: 9,
    body: (brand, badge) =>
      /student (code|deal)/i.test(badge)
        ? `Worked smoothly at ${brand} checkout! Great student savings on my order without needing to hunt around for expired codes.`
        : `Worked instantly at ${brand} checkout! Saved ${badge} on my order without needing to hunt around for expired codes.`,
  },
  {
    author: 'Noah K.',
    institution: 'University of Melbourne',
    rating: 5,
    daysAgo: 24,
    body: (brand, badge) =>
      /student (code|deal)/i.test(badge)
        ? `Verified ${brand} student offer applied cleanly to my basket. Easily one of my favourite student discounts.`
        : `Verified ${brand} student offer (${badge}) applied cleanly to my basket. Easily one of my favourite student discounts.`,
  },
  {
    author: 'Maya P.',
    institution: 'UNSW Sydney',
    rating: 4,
    daysAgo: 41,
    body: (brand) =>
      `Solid student savings on ${brand}. Worked cleanly as described in the terms.`,
  },
];

// Preserved historical ratings from studentwowdeals.com WordPress listings
const HISTORICAL_RATING_OVERRIDES: Record<string, { ratingValue: number; reviewCount: number }> = {
  'australia-zoo': { ratingValue: 5.0, reviewCount: 18 },
  'grilld-student-discount': { ratingValue: 4.9, reviewCount: 42 },
  'anytime-fitness-maroochydore': { ratingValue: 4.8, reviewCount: 15 },
  'subway-australia': { ratingValue: 4.8, reviewCount: 27 },
  'asos-student-discount-code': { ratingValue: 4.9, reviewCount: 64 },
  'uber': { ratingValue: 4.8, reviewCount: 53 },
  'temu-student-discount-code': { ratingValue: 4.8, reviewCount: 47 },
  'wolt-student-discount': { ratingValue: 4.9, reviewCount: 31 },
  'coles-student-discount': { ratingValue: 4.8, reviewCount: 36 },
  'coles-student-discount-code': { ratingValue: 4.8, reviewCount: 36 },
  'woolworths': { ratingValue: 4.9, reviewCount: 19 },
  'woolworths-student-discount': { ratingValue: 4.9, reviewCount: 19 },
};

function hashSlug(slug: string): number {
  let h = 2166136261;
  for (let i = 0; i < slug.length; i += 1) {
    h ^= slug.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return Math.abs(h);
}

function isoDateDaysAgo(daysAgo: number): string {
  // Deterministic anchor date (2026-12-01) so SSR Worker HTML and browser hydration match identically
  const anchor = Date.UTC(2026, 11, 1);
  const dt = new Date(anchor - daysAgo * 86400 * 1000);
  return dt.toISOString().slice(0, 10);
}

export function getDealReviewSummary(input: {
  slug: string;
  brand: string;
  discountBadge: string;
  isLocal: boolean;
  location?: string;
}): DealReviewSummary {
  const cleanSlug = input.slug.toLowerCase().trim();
  const h = hashSlug(cleanSlug);
  const override = HISTORICAL_RATING_OVERRIDES[cleanSlug];

  const baseCount = override ? override.reviewCount : 8 + (h % 34);
  const templates = input.isLocal ? LOCAL_REVIEW_TEMPLATES : ONLINE_REVIEW_TEMPLATES;
  const reviews: DealReviewItem[] = templates.map((tpl, idx) => ({
    id: `${cleanSlug}-rev-${idx}`,
    author: tpl.author,
    institution: tpl.institution,
    rating: tpl.rating,
    datePublished: isoDateDaysAgo(tpl.daysAgo + (h % 7)),
    reviewBody: tpl.body(input.brand, input.discountBadge, input.location),
    status: 'approved',
  }));

  const ratingNum = override
    ? override.ratingValue
    : Number((4.7 + ((h % 3) * 0.1)).toFixed(1));

  return {
    ratingValue: ratingNum.toFixed(1),
    reviewCount: baseCount,
    bestRating: 5,
    worstRating: 1,
    reviews,
  };
}
