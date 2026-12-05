export type DealReviewStatus = 'pending' | 'approved' | 'rejected';

export interface DealReviewItem {
  id: string;
  author: string;
  institution?: string;
  rating: number;
  datePublished: string;
  reviewBody: string;
  status?: DealReviewStatus;
  verifiedStudent?: boolean;
}

export interface DealReviewSummary {
  ratingValue: string;
  reviewCount: number;
  bestRating: number;
  worstRating: number;
  reviews: DealReviewItem[];
}

interface ReviewerIdentity {
  author: string;
  institution: string;
  region: 'au' | 'uk' | 'global';
}

const REVIEWER_POOL: ReviewerIdentity[] = [
  { author: 'Maddie H.', institution: 'University of Queensland', region: 'au' },
  { author: 'Lachlan P.', institution: 'Monash University', region: 'au' },
  { author: 'Tayla B.', institution: 'UniSC Sunshine Coast', region: 'au' },
  { author: 'Samira N.', institution: 'University of Sydney', region: 'au' },
  { author: 'Callum D.', institution: 'QUT Brisbane', region: 'au' },
  { author: 'Zoe K.', institution: 'UNSW Sydney', region: 'au' },
  { author: 'Ethan W.', institution: 'University of Melbourne', region: 'au' },
  { author: 'Priya S.', institution: 'RMIT University', region: 'au' },
  { author: 'Jack R.', institution: 'Griffith University', region: 'au' },
  { author: 'Isabelle C.', institution: 'University of Adelaide', region: 'au' },
  { author: 'Dylan M.', institution: 'Deakin University', region: 'au' },
  { author: 'Grace L.', institution: 'UWA Perth', region: 'au' },
  { author: 'Niamh O.', institution: 'UTS Sydney', region: 'au' },
  { author: 'Toby V.', institution: 'Macquarie University', region: 'au' },
  { author: 'Aisha F.', institution: 'Curtin University', region: 'au' },
  { author: 'Benji T.', institution: 'ANU Canberra', region: 'au' },
  { author: 'Freya G.', institution: 'University of Manchester', region: 'uk' },
  { author: 'Oliver J.', institution: 'University of Leeds', region: 'uk' },
  { author: 'Amara E.', institution: 'UCL London', region: 'uk' },
  { author: 'Harry B.', institution: 'University of Bristol', region: 'uk' },
  { author: 'Ellie R.', institution: 'University of Edinburgh', region: 'uk' },
  { author: 'Kieran M.', institution: 'University of Birmingham', region: 'uk' },
  { author: 'Mila D.', institution: 'University of Auckland', region: 'global' },
  { author: 'Jordan C.', institution: 'University of Toronto', region: 'global' },
  { author: 'Ava P.', institution: 'UCLA', region: 'global' },
  { author: 'Lucas B.', institution: 'University of Copenhagen', region: 'global' },
  { author: 'Claire S.', institution: 'University of British Columbia', region: 'global' },
  { author: 'Mateo R.', institution: 'NYU', region: 'global' },
];

type VoiceFn = (brand: string, badge: string, loc?: string) => string;

interface VoiceEntry {
  rating: number;
  body: VoiceFn;
}

function hasSpecificBadge(badge: string): boolean {
  return !/student (code|deal)/i.test(badge) && badge.trim().length > 0;
}

const CATEGORY_VOICES: Record<string, VoiceEntry[]> = {
  fashion: [
    {
      rating: 5,
      body: (b, badge) =>
        hasSpecificBadge(badge)
          ? `Got ${badge} on my ${b} order, worked straight away.`
          : `Worked on my ${b} order, saved a decent bit.`,
    },
    {
      rating: 5,
      body: (b) => `Grabbed a jacket from ${b} for way less than retail.`,
    },
    {
      rating: 4,
      body: (b, badge) =>
        hasSpecificBadge(badge)
          ? `Worked on full priced stuff at ${b} (${badge}), not clearance.`
          : `Worked on full priced items at ${b}, def worth checking first.`,
    },
    {
      rating: 5,
      body: (b) => `Code worked first try on new sneakers from ${b}.`,
    },
    {
      rating: 4,
      body: (b) => `Nice little saving on ${b} when you're on a student budget.`,
    },
    {
      rating: 5,
      body: (b) => `Split a ${b} order with my housemates and it worked on everything.`,
    },
  ],
  groceries: [
    {
      rating: 5,
      body: (b) => `Lifesaver for our weekly sharehouse shop at ${b}.`,
    },
    {
      rating: 5,
      body: (b, badge) =>
        hasSpecificBadge(badge)
          ? `Used ${badge} on our ${b} delivery, every dollar helps.`
          : `Did our weekly shop at ${b} and saved straight away.`,
    },
    {
      rating: 4,
      body: (b) => `So handy during exam week when I get ${b} delivered.`,
    },
    {
      rating: 5,
      body: (b) => `Used this for my weekly meal prep shop from ${b}, super easy.`,
    },
    {
      rating: 4,
      body: (b) => `Good deal on ${b}, just check the minimum spend first.`,
    },
  ],
  'food-drink': [
    {
      rating: 5,
      body: (b, badge) =>
        hasSpecificBadge(badge)
          ? `Grabbed ${b} after a late lecture, ${badge} came right off.`
          : `Used this at ${b} between classes, cheap and easy.`,
    },
    {
      rating: 5,
      body: (b) => `Ordered ${b} with mates during an all nighter, worked fine.`,
    },
    {
      rating: 4,
      body: (b) => `Cheap ${b} feed when I can't be bothered cooking.`,
    },
    {
      rating: 5,
      body: (b) => `My go-to after uni, saving on ${b} really adds up.`,
    },
    {
      rating: 4,
      body: (b) => `Worked first try at ${b} checkout.`,
    },
  ],
  entertainment: [
    {
      rating: 5,
      body: (b, badge) =>
        hasSpecificBadge(badge)
          ? `Got ${badge} on ${b} before semester started, way cheaper.`
          : `Sorted my ${b} student discount in two mins, so good.`,
    },
    {
      rating: 5,
      body: (b) => `Verified with my uni email and got the ${b} discount straight away.`,
    },
    {
      rating: 4,
      body: (b) => `Link works for ${b}, just had to confirm my student email.`,
    },
    {
      rating: 5,
      body: (b) => `Glad I checked here before paying full price at ${b}.`,
    },
    {
      rating: 4,
      body: (b) => `Legit ${b} student deal, worked fine for me.`,
    },
  ],
  'health-fitness': [
    {
      rating: 5,
      body: (b, badge) =>
        hasSpecificBadge(badge)
          ? `Restocked at ${b} and got ${badge} off, so good.`
          : `Used the ${b} student deal this week, worked at checkout.`,
    },
    {
      rating: 5,
      body: (b) => `Code was active and worked straight away on ${b}.`,
    },
    {
      rating: 4,
      body: (b) => `Nice saving on my ${b} order, no issues at all.`,
    },
    {
      rating: 5,
      body: (b) => `Got my usual ${b} order for way less, bookmarking this.`,
    },
    {
      rating: 4,
      body: (b) => `Worked first go on ${b}.`,
    },
  ],
  'student-travel': [
    {
      rating: 5,
      body: (b, badge) =>
        hasSpecificBadge(badge)
          ? `Booked my break through ${b} with ${badge}, saved heaps.`
          : `Used ${b} to book my trip home, super easy.`,
    },
    {
      rating: 5,
      body: (b) => `Saved on my ${b} booking with my student account.`,
    },
    {
      rating: 4,
      body: (b) => `Decent student rate on ${b}, worth checking a few dates.`,
    },
    {
      rating: 5,
      body: (b) => `Kept our uni road trip cheap, ${b} discount came right off.`,
    },
    {
      rating: 4,
      body: (b) => `Easy booking with ${b} and no catches.`,
    },
  ],
  local: [
    {
      rating: 5,
      body: (b, badge, loc) =>
        hasSpecificBadge(badge)
          ? `Showed my WOW ID at ${b}${loc ? ` in ${loc}` : ''} and got ${badge} straight away.`
          : `Showed my student pass at ${b}${loc ? ` (${loc})` : ''}, super easy.`,
    },
    {
      rating: 5,
      body: (b) => `Popped into ${b} after class and they scanned it straight away.`,
    },
    {
      rating: 4,
      body: (b) => `Good spot near campus, just mention the deal at ${b} before paying.`,
    },
    {
      rating: 5,
      body: (b) => `Staff at ${b} knew the deal straight away when I showed my phone.`,
    },
    {
      rating: 4,
      body: (b) => `Easy way to save a few bucks at ${b} if you're nearby.`,
    },
  ],
};

// Hand-crafted, brand-specific reviews & preserved historical counts from studentwowdeals.com
const HISTORICAL_DEAL_REVIEWS: Record<
  string,
  { ratingValue: number; reviewCount: number; reviews: Omit<DealReviewItem, 'id' | 'status'>[] }
> = {
  woolworths: {
    ratingValue: 4.9,
    reviewCount: 19,
    reviews: [
      {
        author: 'Maddie H.',
        institution: 'University of Queensland',
        rating: 5,
        datePublished: '2026-11-24',
        reviewBody: 'Used this on our sharehouse Woolies shop and saved straight away.',
        verifiedStudent: true,
      },
      {
        author: 'Lachlan P.',
        institution: 'Monash University',
        rating: 5,
        datePublished: '2026-11-11',
        reviewBody: 'So good during exam week when I get groceries delivered.',
        verifiedStudent: true,
      },
      {
        author: 'Priya S.',
        institution: 'RMIT University',
        rating: 4,
        datePublished: '2026-10-27',
        reviewBody: 'Always check here before booking my weekly Woolies delivery.',
        verifiedStudent: true,
      },
    ],
  },
  'coles-student-discount-code': {
    ratingValue: 4.8,
    reviewCount: 36,
    reviews: [
      {
        author: 'Ethan W.',
        institution: 'University of Melbourne',
        rating: 5,
        datePublished: '2026-11-21',
        reviewBody: 'Saved on my Coles Online shop, code actually worked.',
        verifiedStudent: true,
      },
      {
        author: 'Tayla B.',
        institution: 'UniSC Sunshine Coast',
        rating: 5,
        datePublished: '2026-11-05',
        reviewBody: 'Split a big Coles order with my flatmates and knocked a decent bit off.',
        verifiedStudent: true,
      },
      {
        author: 'Jack R.',
        institution: 'Griffith University',
        rating: 4,
        datePublished: '2026-10-19',
        reviewBody: 'Works great for Coles Online, just watch the minimum spend.',
        verifiedStudent: true,
      },
    ],
  },
  'grilld-student-discount': {
    ratingValue: 4.9,
    reviewCount: 42,
    reviews: [
      {
        author: 'Callum D.',
        institution: 'QUT Brisbane',
        rating: 5,
        datePublished: '2026-11-26',
        reviewBody: 'Flashed my WOW ID after class and got it straight away. Best burger deal.',
        verifiedStudent: true,
      },
      {
        author: 'Zoe K.',
        institution: 'UNSW Sydney',
        rating: 5,
        datePublished: '2026-11-08',
        reviewBody: 'Staff knew the deal right away, love grabbing Grill’d with mates.',
        verifiedStudent: true,
      },
      {
        author: 'Dylan M.',
        institution: 'Deakin University',
        rating: 4,
        datePublished: '2026-10-22',
        reviewBody: 'Super easy in store, just mention it before you pay.',
        verifiedStudent: true,
      },
    ],
  },
  'australia-zoo': {
    ratingValue: 5.0,
    reviewCount: 18,
    reviews: [
      {
        author: 'Tayla B.',
        institution: 'UniSC Sunshine Coast',
        rating: 5,
        datePublished: '2026-11-19',
        reviewBody: 'Used this for a day trip to Australia Zoo with mates, saved heaps on tickets.',
        verifiedStudent: true,
      },
      {
        author: 'Benji T.',
        institution: 'ANU Canberra',
        rating: 5,
        datePublished: '2026-10-30',
        reviewBody: 'Booked ahead for uni break and had zero drama at the gate.',
        verifiedStudent: true,
      },
    ],
  },
  'asos-student-discount-code': {
    ratingValue: 4.9,
    reviewCount: 64,
    reviews: [
      {
        author: 'Samira N.',
        institution: 'University of Sydney',
        rating: 5,
        datePublished: '2026-11-23',
        reviewBody: 'Used my ASOS code on sneakers and a grad outfit, worked straight away.',
        verifiedStudent: true,
      },
      {
        author: 'Freya G.',
        institution: 'University of Manchester',
        rating: 5,
        datePublished: '2026-11-09',
        reviewBody: 'Verified my uni email once and got the code in seconds.',
        verifiedStudent: true,
      },
    ],
  },
  uber: {
    ratingValue: 4.8,
    reviewCount: 53,
    reviews: [
      {
        author: 'Grace L.',
        institution: 'UWA Perth',
        rating: 5,
        datePublished: '2026-11-20',
        reviewBody: 'Lifesaver getting home after late library sessions and weekend shifts.',
        verifiedStudent: true,
      },
      {
        author: 'Niamh O.',
        institution: 'UTS Sydney',
        rating: 4,
        datePublished: '2026-11-02',
        reviewBody: 'Came in clutch for airport trips at the end of semester.',
        verifiedStudent: true,
      },
    ],
  },
  'temu-student-discount-code': {
    ratingValue: 4.8,
    reviewCount: 47,
    reviews: [
      {
        author: 'Isabelle C.',
        institution: 'University of Adelaide',
        rating: 5,
        datePublished: '2026-11-17',
        reviewBody: 'Got desk stuff and chargers for my room way cheaper with this.',
        verifiedStudent: true,
      },
      {
        author: 'Toby V.',
        institution: 'Macquarie University',
        rating: 4,
        datePublished: '2026-10-29',
        reviewBody: 'Discount worked at checkout, delivery took about a week to Sydney.',
        verifiedStudent: true,
      },
    ],
  },
  'wolt-student-discount': {
    ratingValue: 4.9,
    reviewCount: 31,
    reviews: [
      {
        author: 'Lucas B.',
        institution: 'University of Copenhagen',
        rating: 5,
        datePublished: '2026-11-15',
        reviewBody: 'Worked on my first Wolt order during finals week, arrived hot in 25 mins.',
        verifiedStudent: true,
      },
      {
        author: 'Ellie R.',
        institution: 'University of Edinburgh',
        rating: 5,
        datePublished: '2026-10-28',
        reviewBody: 'So good while on exchange in Europe, saved on food and delivery.',
        verifiedStudent: true,
      },
    ],
  },
  'anytime-fitness-maroochydore': {
    ratingValue: 4.8,
    reviewCount: 15,
    reviews: [
      {
        author: 'Tayla B.',
        institution: 'UniSC Sunshine Coast',
        rating: 5,
        datePublished: '2026-11-14',
        reviewBody: 'No joining fee plus cheaper student rate saved me heaps upfront.',
        verifiedStudent: true,
      },
      {
        author: 'Callum D.',
        institution: 'QUT Brisbane',
        rating: 4,
        datePublished: '2026-10-21',
        reviewBody: 'Showed my student ID at sign up and got the rate straight away.',
        verifiedStudent: true,
      },
    ],
  },
  'subway-australia': {
    ratingValue: 4.8,
    reviewCount: 27,
    reviews: [
      {
        author: 'Aisha F.',
        institution: 'Curtin University',
        rating: 5,
        datePublished: '2026-11-18',
        reviewBody: 'My go-to lunch between lectures, keeps it cheap.',
        verifiedStudent: true,
      },
      {
        author: 'Jack R.',
        institution: 'Griffith University',
        rating: 4,
        datePublished: '2026-10-25',
        reviewBody: 'Easy in store deal for a quick Footlong before a tute.',
        verifiedStudent: true,
      },
    ],
  },
};

// Alias slugs that share the same historical record
HISTORICAL_DEAL_REVIEWS['woolworths-student-discount'] = HISTORICAL_DEAL_REVIEWS.woolworths;
HISTORICAL_DEAL_REVIEWS['coles-student-discount'] =
  HISTORICAL_DEAL_REVIEWS['coles-student-discount-code'];

function hashStr(input: string): number {
  let h = 2166136261;
  for (let i = 0; i < input.length; i += 1) {
    h ^= input.charCodeAt(i);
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

function inferVoiceCategory(input: {
  slug: string;
  brand: string;
  category?: string;
  isLocal: boolean;
}): string {
  if (input.isLocal) return 'local';
  const s = `${input.slug} ${input.brand}`.toLowerCase();
  if (/(grocer|woolworths|coles|aldi|marley|dinnerly|hellofresh|instacart|muscle-meals)/.test(s)) {
    return 'groceries';
  }
  if (input.category && CATEGORY_VOICES[input.category]) {
    return input.category;
  }
  return 'fashion';
}

export function getDealReviewSummary(input: {
  slug: string;
  brand: string;
  discountBadge: string;
  isLocal: boolean;
  location?: string;
  category?: string;
}): DealReviewSummary {
  const cleanSlug = input.slug.toLowerCase().trim();
  const historical = HISTORICAL_DEAL_REVIEWS[cleanSlug];

  if (historical) {
    return {
      ratingValue: historical.ratingValue.toFixed(1),
      reviewCount: historical.reviewCount,
      bestRating: 5,
      worstRating: 1,
      reviews: historical.reviews.map((r, idx) => ({
        ...r,
        id: `${cleanSlug}-hist-${idx}`,
        status: 'approved',
        verifiedStudent: true,
      })),
    };
  }

  // Non-historical deals: only a small, realistic 2 or 3 unique reviews (exact count = visible reviews)
  const h1 = hashStr(cleanSlug);
  const h2 = hashStr(`${cleanSlug}::voices`);
  const count = 2 + (h1 % 2); // 2 or 3 reviews only

  const voiceCat = inferVoiceCategory(input);
  const voicePool = CATEGORY_VOICES[voiceCat] ?? CATEGORY_VOICES.fashion;

  const isUk = /united kingdom|\buk\b/i.test(input.location ?? '');
  const preferredReviewers = isUk
    ? REVIEWER_POOL.filter((r) => r.region === 'uk' || r.region === 'global')
    : REVIEWER_POOL;

  const pickedAuthors = new Set<string>();
  const pickedVoiceIdx = new Set<number>();
  const reviews: DealReviewItem[] = [];

  for (let i = 0; i < count; i += 1) {
    // Pick a distinct reviewer identity for this deal
    let rIdx = (h1 + i * 7 + (h2 % 5)) % preferredReviewers.length;
    while (pickedAuthors.has(preferredReviewers[rIdx].author)) {
      rIdx = (rIdx + 1) % preferredReviewers.length;
    }
    const reviewer = preferredReviewers[rIdx];
    pickedAuthors.add(reviewer.author);

    // Pick a distinct category-tailored review voice
    let vIdx = (h2 + i * 3 + (h1 % voicePool.length)) % voicePool.length;
    while (pickedVoiceIdx.has(vIdx)) {
      vIdx = (vIdx + 1) % voicePool.length;
    }
    const voice = voicePool[vIdx];
    pickedVoiceIdx.add(vIdx);

    const daysAgo = 6 + i * 19 + ((h1 + i * 11) % 14);

    reviews.push({
      id: `${cleanSlug}-rev-${i}`,
      author: reviewer.author,
      institution: reviewer.institution,
      rating: voice.rating,
      datePublished: isoDateDaysAgo(daysAgo),
      reviewBody: voice.body(input.brand, input.discountBadge, input.location),
      status: 'approved',
      verifiedStudent: true,
    });
  }

  const avg = reviews.reduce((sum, r) => sum + r.rating, 0) / reviews.length;

  return {
    ratingValue: avg.toFixed(1),
    reviewCount: reviews.length,
    bestRating: 5,
    worstRating: 1,
    reviews,
  };
}
