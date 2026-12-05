import { useState } from 'react';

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
};

export const BRAND_DOMAINS: Record<string, string> = {
  acer: 'acer.com',
  adrenaline: 'adrenaline.com.au',
  aerie: 'ae.com',
  airbnb: 'airbnb.com',
  amazon: 'amazon.com',
  apple: 'apple.com',
  'armani beauty': 'giorgioarmanibeauty.com',
  athleta: 'athleta.gap.com',
  boohoo: 'boohoo.com',
  'booking.com': 'booking.com',
  'boost juice': 'boostjuice.com.au',
  'city beach': 'citybeach.com',
  'colette hayman': 'colettehayman.com.au',
  'culture kings': 'culturekings.com.au',
  dell: 'dell.com',
  deliveroo: 'deliveroo.com.au',
  echt: 'echt.com.au',
  emirates: 'emirates.com',
  ettika: 'ettika.com',
  everlane: 'everlane.com',
  grammarly: 'grammarly.com',
  greyhound: 'greyhound.com',
  hoka: 'hoka.com',
  'home depot': 'homedepot.com',
  'hydro flask': 'hydroflask.com',
  instacart: 'instacart.com',
  'kate spade': 'katespade.com',
  "mcdonald's": 'mcdonalds.com',
  myprotein: 'myprotein.com',
  nike: 'nike.com',
  'the north face': 'thenorthface.com',
  prettylittlething: 'prettylittlething.com',
  'rally house': 'rallyhouse.com',
  'rosetta stone': 'rosettastone.com',
  shefit: 'shefit.com',
  spotify: 'spotify.com',
  'steve madden': 'stevemadden.com',
  vans: 'vans.com',
  "victoria's secret": 'victoriassecret.com',
  'white fox': 'whitefoxboutique.com',
  'yours clothing': 'yoursclothing.co.uk',
};

export function resolveBrandLogo(brandName: string, existingLogo?: string): string | undefined {
  const key = brandName.trim().toLowerCase();
  if (LOCAL_BRAND_LOGOS[key]) return LOCAL_BRAND_LOGOS[key];
  if (
    existingLogo &&
    existingLogo !== '/images/card-uber.png' &&
    existingLogo !== '/images/card-temu.png' &&
    existingLogo !== '/images/card-wolt.png' &&
    !existingLogo.includes('studentwowdeals.com/wp-content/')
  ) {
    return existingLogo;
  }
  if (BRAND_DOMAINS[key]) {
    return `https://www.google.com/s2/favicons?domain=${encodeURIComponent(BRAND_DOMAINS[key])}&sz=128`;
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
  const [imgFailed, setImgFailed] = useState(false);
  const resolved = resolveBrandLogo(name, logoUrl);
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
          onError={() => setImgFailed(true)}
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
