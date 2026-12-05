export type SiteLocale = 'en' | 'pl';

const NON_LOCALIZED_PREFIXES = [
  '/blog',
  '/admin',
  '/business',
  '/au',
  '/uk',
  '/nz',
  '/us',
  '/ca',
  '/fr',
  '/th',
  '/studierabatter',
  '/descuento-estudiantes',
  '/country/',
  '/api/',
  '/assets/',
  '/images/',
];

export function isPolishPathname(pathname: string): boolean {
  const lower = (pathname || '/').toLowerCase();
  return lower === '/pl' || lower.startsWith('/pl/');
}

export function getLocaleFromPathname(pathname: string): SiteLocale {
  return isPolishPathname(pathname) ? 'pl' : 'en';
}

export function stripLocalePrefix(pathname: string): { locale: SiteLocale; path: string } {
  const clean = pathname || '/';
  const lower = clean.toLowerCase();
  if (lower === '/pl' || lower === '/pl/') {
    return { locale: 'pl', path: '/' };
  }
  if (lower.startsWith('/pl/')) {
    return { locale: 'pl', path: clean.slice(3) || '/' };
  }
  return { locale: 'en', path: clean };
}

/**
 * Prefixes an internal path with `/pl` when browsing the Polish site,
 * while ALWAYS leaving `/blog`, `/admin`, `/business`, other country hubs,
 * external URLs, and static assets untouched.
 */
export function localizePath(rawPath: string, locale: SiteLocale): string {
  if (!rawPath || locale !== 'pl') return rawPath;
  if (/^https?:\/\//i.test(rawPath) || rawPath.startsWith('#') || rawPath.startsWith('mailto:') || rawPath.startsWith('tel:')) {
    return rawPath;
  }

  const hashIdx = rawPath.indexOf('#');
  const hash = hashIdx >= 0 ? rawPath.slice(hashIdx) : '';
  const withoutHash = hashIdx >= 0 ? rawPath.slice(0, hashIdx) : rawPath;
  const queryIdx = withoutHash.indexOf('?');
  const query = queryIdx >= 0 ? withoutHash.slice(queryIdx) : '';
  const pathname = queryIdx >= 0 ? withoutHash.slice(0, queryIdx) : withoutHash;

  const normalized = pathname.startsWith('/') ? pathname : `/${pathname}`;
  const lower = normalized.toLowerCase();

  // Already prefixed with /pl
  if (lower === '/pl' || lower.startsWith('/pl/')) {
    return rawPath;
  }

  // Keep blogs, admin, business portal, and other country pages outside /pl
  for (const prefix of NON_LOCALIZED_PREFIXES) {
    if (prefix.endsWith('/')) {
      if (lower.startsWith(prefix)) return rawPath;
    } else if (lower === prefix || lower.startsWith(`${prefix}/`)) {
      return rawPath;
    }
  }

  if (normalized === '/') {
    return `/pl/${query}${hash}`;
  }
  return `/pl${normalized}${query}${hash}`;
}

const PL_CATEGORIES: Record<string, string> = {
  all: 'Wszystkie kategorie',
  fashion: 'Moda i Uroda',
  'food-drink': 'Jedzenie i Napoje',
  entertainment: 'Rozrywka i Tech',
  'health-fitness': 'Zdrowie i Fitness',
  'student-travel': 'Podróże Studenckie',
  tech: 'Technologia',
  software: 'Oprogramowanie',
  study: 'Nauka',
};

export function translateCategoryName(categoryId: string, locale: SiteLocale, fallback?: string): string {
  if (locale !== 'pl') return fallback ?? categoryId;
  return PL_CATEGORIES[categoryId.toLowerCase()] ?? fallback ?? categoryId;
}

const PL_TAGS: Record<string, string> = {
  'Online Code': 'Kod online',
  'In-Store': 'Stacjonarnie',
  Clothing: 'Odzież',
  Streetwear: 'Streetwear',
  Footwear: 'Obuwie',
  'Accessories & Jewellery': 'Akcesoria i Biżuteria',
  'Fast Food & Dining': 'Jedzenie i Restauracje',
  'Groceries & Meal Kits': 'Zakupy i Zestawy',
  'Bars & Pubs': 'Bary i Puby',
  'Cafes & Coffee': 'Kawiarnie',
  'Tech & Electronics': 'Technologia',
  'Software & Study': 'Oprogramowanie i Nauka',
  'Streaming & Gaming': 'Streaming i Gry',
  'Cinema & Attractions': 'Kino i Atrakcje',
  'Lifestyle & Shopping': 'Lifestyle i Zakupy',
  'Activewear & Sports': 'Sport i Odzież',
  'Beauty & Skincare': 'Uroda i Pielęgnacja',
  'Gyms & Clubs': 'Siłownie i Kluby',
  'Health & Clinics': 'Zdrowie',
  Flights: 'Loty',
  'Hotels & Hostels': 'Hotele i Hostele',
  'Tours & Adventures': 'Wycieczki',
  'Transport & Rides': 'Transport i Przejazdy',
  'Poland Exclusive': 'Tylko w Polsce',
  'UK Exclusive': 'Tylko w UK',
  'Australia Exclusive': 'Tylko w Australii',
};

export function translateTag(tag: string, locale: SiteLocale): string {
  if (locale !== 'pl') return tag;
  return PL_TAGS[tag] ?? tag;
}

export function translateDiscountBadge(badge: string, locale: SiteLocale): string {
  if (locale !== 'pl' || !badge) return badge;
  const trimmed = badge.trim();
  const lower = trimmed.toLowerCase();

  if (lower === 'student code') return 'Kod studencki';
  if (lower === 'student deal') return 'Zniżka studencka';
  if (lower === 'free delivery' || lower === 'free shipping') return 'Darmowa dostawa';
  if (lower === 'free drink') return 'Darmowy napój';
  if (lower === 'free meal') return 'Darmowy posiłek';
  if (lower === 'free trial') return 'Za darmo na próbę';
  if (lower === '2-for-1' || lower === '2 for 1') return '2 w cenie 1';

  const upToPct = trimmed.match(/^up\s+to\s+(\d+%)\s*off$/i);
  if (upToPct) return `Do ${upToPct[1]} taniej`;

  const pct = trimmed.match(/^(\d+%)\s*off$/i);
  if (pct) return `${pct[1]} taniej`;

  const amountOff = trimmed.match(/^([$£€]\d+(?:\.\d+)?)\s*off$/i);
  if (amountOff) return `${amountOff[1]} zniżki`;

  const trialDays = trimmed.match(/^(\d+)-day\s+free\s+trial$/i);
  if (trialDays) return `${trialDays[1]} dni za darmo`;

  const ticket = trimmed.match(/^([$£€]\d+\*?)\s*ticket$/i);
  if (ticket) return `Bilet ${ticket[1]}`;

  return trimmed
    .replace(/\bUp to\b/gi, 'Do')
    .replace(/\bOff\b/gi, 'taniej')
    .replace(/\bFree\b/gi, 'Darmowy')
    .replace(/\bStudent\b/gi, 'Studencka');
}

export function translateDealTitle(title: string, brand: string, locale: SiteLocale): string {
  if (locale !== 'pl' || !title) return title;
  const t = title.trim();

  // Pattern: "20% Off Brand Student Discount Code" / "$10 Off Brand Student Discount"
  const pctOrAmount = t.match(
    /^(up\s+to\s+)?(\d+%|[$£€]\d+(?:\.\d+)?)\s+off\s+(.+?)(?:\s+student\s+discount(?:\s+code)?|\s+discount\s+code|\s+coupon\s+code|\s+promo\s+code)?$/i,
  );
  if (pctOrAmount) {
    const upTo = pctOrAmount[1] ? 'Do ' : '';
    const val = pctOrAmount[2];
    const rest = pctOrAmount[3].trim();
    const isCode = /code/i.test(t);
    if (/^student\s+discount/i.test(rest) || rest.toLowerCase() === brand.toLowerCase()) {
      return isCode
        ? `${upTo}${val} zniżki studenckiej w ${brand} (kod rabatowy)`
        : `${upTo}${val} zniżki studenckiej w ${brand}`;
    }
    return isCode
      ? `${upTo}${val} zniżki studenckiej: ${rest} (kod)`
      : `${upTo}${val} zniżki studenckiej: ${rest}`;
  }

  // Pattern: "Brand Student Discount Code" / "Brand Coupon Code"
  if (/student\s+discount\s+code|coupon\s+code|promo\s+code|discount\s+code/i.test(t)) {
    return `Kod rabatowy ${brand} dla studentów`;
  }
  if (/student\s+discount|student\s+deal/i.test(t)) {
    return `Zniżka studencka ${brand}`;
  }
  if (/^free\s+delivery/i.test(t)) {
    return `Darmowa dostawa studencka w ${brand}`;
  }
  if (/free\s+trial/i.test(t)) {
    return `Darmowy okres próbny ${brand} dla studentów`;
  }

  return t;
}

export function translateDealSubtitle(subtitle: string, brand: string, locale: SiteLocale): string {
  if (locale !== 'pl' || !subtitle) return subtitle;
  const s = subtitle.trim();
  if (/^online\s+at\s+/i.test(s)) {
    return `Online w ${s.replace(/^online\s+at\s+/i, '')}`;
  }
  if (/^in-store\s+at\s+/i.test(s)) {
    return `Stacjonarnie w ${s.replace(/^in-store\s+at\s+/i, '')}`;
  }
  return `Sprawdzona zniżka studencka i kody promocyjne w ${brand}.`;
}
