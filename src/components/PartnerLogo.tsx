import { useState } from 'react';
import { BRAND_DOMAINS } from '../data/brandDomains';

export { BRAND_DOMAINS };

export const LOCAL_BRAND_LOGOS: Record<string, string> = {
  aliexpress: '/images/logo-aliexpress.jpg',
  zalando: '/images/logo-zalando.jpg',
  canva: '/images/logo-canva.png',
  'h&m': '/images/logo-hm.jpg',
  'uber eats': '/images/logo-ubereats.jpg',
  asos: '/images/logo-asos.jpg',
  'australia zoo': '/images/local-auszoo-logo.jpg',
  decathlon: '/images/local-decathlon-logo.jpg',
  'event cinemas': '/images/local-cinebuzz-logo.jpg',
  asus: '/images/local-asus-logo.jpg',
  "grill'd": '/images/partner-grilld.png',
  'anytime fitness': '/images/partner-anytime.jpg',
  subway: '/images/partner-subway.jpg',
  temu: '/images/logo-temu.svg',
  uber: '/images/logo-uber.svg',
  wolt: '/images/logo-wolt.svg',
  woolworths: '/images/logo-woolworths.svg',
  conxion: '/images/logo-conxion.png',
  'con-x-ion': '/images/logo-conxion.png',
  'conxion airport transfers': '/images/logo-conxion.png',
  'conxion airport transfers gold coast': '/images/logo-conxion.png',
  'conxion airport transfers wow': '/images/logo-conxion.png',
};

function normalizeBrandLookupKey(brandName: string): string {
  return brandName
    .trim()
    .toLowerCase()
    .replace(/^\d+%\s*(?:off\s+)?/, '')
    .replace(/^\$\d+(?:\.\d+)?\s*(?:off\s+)?/, '')
    .replace(/\s+(?:student\s+discount(?:\s+code)?|student\s+code|student\s+deal|discount\s+code|coupon\s+code|promo\s+code).*$/, '')
    .trim();
}

export function resolveBrandLogo(brandName: string, existingLogo?: string): string | undefined {
  const key = brandName.trim().toLowerCase();
  const cleanKey = normalizeBrandLookupKey(brandName);

  if (LOCAL_BRAND_LOGOS[key]) return LOCAL_BRAND_LOGOS[key];
  if (cleanKey && LOCAL_BRAND_LOGOS[cleanKey]) return LOCAL_BRAND_LOGOS[cleanKey];

  if (
    existingLogo &&
    existingLogo !== '/images/card-uber.png' &&
    existingLogo !== '/images/card-temu.png' &&
    existingLogo !== '/images/card-wolt.png' &&
    !existingLogo.includes('studentwowdeals.com/wp-content/')
  ) {
    return existingLogo;
  }

  const domain = BRAND_DOMAINS[key] ?? (cleanKey ? BRAND_DOMAINS[cleanKey] : undefined);
  if (domain) {
    return `https://t2.gstatic.com/faviconV2?client=SOCIAL&type=FAVICON&fallback_opts=TYPE,SIZE,URL&url=https://${encodeURIComponent(domain)}&size=128`;
  }
  return undefined;
}

interface PartnerLogoProps {
  name: string;
  logoUrl?: string;
  brandInitials?: string;
  brandBg?: string;
  brandText?: string;
  sizeClass?: string;
  paddingClass?: string;
}

export function PartnerLogo({
  name,
  logoUrl,
  brandInitials,
  brandBg = 'bg-[#741FA2]',
  brandText = 'text-white',
  sizeClass = 'h-9 w-9',
  paddingClass = 'p-1',
}: PartnerLogoProps) {
  const [failedSrc, setFailedSrc] = useState<string | null>(null);
  const resolved = resolveBrandLogo(name, logoUrl);
  const imgFailed = Boolean(resolved && failedSrc === resolved);
  const initials =
    brandInitials ??
    name
      .split(/\s+/)
      .filter(Boolean)
      .slice(0, 2)
      .map((w) => w[0])
      .join('')
      .toUpperCase();

  if (resolved && !imgFailed) {
    return (
      <div
        className={`flex shrink-0 items-center justify-center overflow-hidden rounded-[8px] border border-slate-200/80 bg-white shadow-2xs ${sizeClass} ${paddingClass}`}
      >
        <img
          src={resolved}
          alt={`${name} logo`}
          loading="lazy"
          decoding="async"
          onError={() => setFailedSrc(resolved)}
          className="h-full w-full object-contain"
        />
      </div>
    );
  }

  return (
    <span
      className={`flex shrink-0 items-center justify-center rounded-[8px] text-xs font-bold shadow-2xs ${sizeClass} ${brandBg} ${brandText}`}
    >
      {initials}
    </span>
  );
}
