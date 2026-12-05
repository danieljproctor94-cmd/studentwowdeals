import { Globe } from 'lucide-react';

interface CountryFlagProps {
  code: string;
  className?: string;
}

export const COUNTRY_META: Record<string, { name: string; routeCode: string }> = {
  AU: { name: 'Australia', routeCode: 'au' },
  NZ: { name: 'New Zealand', routeCode: 'nz' },
  GB: { name: 'United Kingdom', routeCode: 'uk' },
  UK: { name: 'United Kingdom', routeCode: 'uk' },
  US: { name: 'United States', routeCode: 'us' },
  CA: { name: 'Canada', routeCode: 'ca' },
  DK: { name: 'Denmark', routeCode: 'dk' },
  ES: { name: 'Spain', routeCode: 'es' },
  FR: { name: 'France', routeCode: 'fr' },
  TH: { name: 'Thailand', routeCode: 'th' },
  PL: { name: 'Poland', routeCode: 'pl' },
  DE: { name: 'Germany', routeCode: 'uk' },
  SG: { name: 'Singapore', routeCode: 'au' },
  ID: { name: 'Indonesia', routeCode: 'au' },
  IT: { name: 'Italy', routeCode: 'es' },
  NO: { name: 'Norway', routeCode: 'dk' },
  SE: { name: 'Sweden', routeCode: 'dk' },
};

export function CountryFlag({ code, className = 'h-5 w-5' }: CountryFlagProps) {
  const c = code.toUpperCase();

  switch (c) {
    case 'AU':
      return (
        <svg viewBox="0 0 32 32" className={`rounded-full shrink-0 ${className}`} aria-hidden="true">
          <rect width="32" height="32" fill="#012169" />
          <path d="M0 0h16v16H0z" fill="#012169" />
          <path d="M0 0l16 16M16 0L0 16" stroke="#fff" strokeWidth="2.8" />
          <path d="M0 0l16 16M16 0L0 16" stroke="#C8102E" strokeWidth="1.2" />
          <path d="M8 0v16M0 8h16" stroke="#fff" strokeWidth="4.2" />
          <path d="M8 0v16M0 8h16" stroke="#C8102E" strokeWidth="2.4" />
          <circle cx="8" cy="23.5" r="2.2" fill="#fff" />
          <circle cx="24" cy="9" r="1.4" fill="#fff" />
          <circle cx="27" cy="14" r="1.3" fill="#fff" />
          <circle cx="22" cy="16" r="1.3" fill="#fff" />
          <circle cx="24.5" cy="22.5" r="1.5" fill="#fff" />
        </svg>
      );
    case 'NZ':
      return (
        <svg viewBox="0 0 32 32" className={`rounded-full shrink-0 ${className}`} aria-hidden="true">
          <rect width="32" height="32" fill="#012169" />
          <path d="M0 0l16 16M16 0L0 16" stroke="#fff" strokeWidth="2.6" />
          <path d="M8 0v16M0 8h16" stroke="#fff" strokeWidth="4" />
          <path d="M8 0v16M0 8h16" stroke="#C8102E" strokeWidth="2.2" />
          <circle cx="24" cy="9" r="1.7" fill="#C8102E" stroke="#fff" strokeWidth="0.7" />
          <circle cx="27" cy="15" r="1.5" fill="#C8102E" stroke="#fff" strokeWidth="0.7" />
          <circle cx="21" cy="15.5" r="1.5" fill="#C8102E" stroke="#fff" strokeWidth="0.7" />
          <circle cx="24" cy="23" r="1.8" fill="#C8102E" stroke="#fff" strokeWidth="0.7" />
        </svg>
      );
    case 'GB':
    case 'UK':
      return (
        <svg viewBox="0 0 32 32" className={`rounded-full shrink-0 ${className}`} aria-hidden="true">
          <rect width="32" height="32" fill="#012169" />
          <path d="M0 0l32 32M32 0L0 32" stroke="#fff" strokeWidth="6" />
          <path d="M0 0l32 32M32 0L0 32" stroke="#C8102E" strokeWidth="2.6" />
          <path d="M16 0v32M0 16h32" stroke="#fff" strokeWidth="9" />
          <path d="M16 0v32M0 16h32" stroke="#C8102E" strokeWidth="5.2" />
        </svg>
      );
    case 'US':
      return (
        <svg viewBox="0 0 32 32" className={`rounded-full shrink-0 ${className}`} aria-hidden="true">
          <rect width="32" height="32" fill="#fff" />
          <path d="M0 2.5h32M0 7.5h32M0 12.5h32M0 17.5h32M0 22.5h32M0 27.5h32" stroke="#B22234" strokeWidth="2.5" />
          <rect width="16" height="17" fill="#3C3B6E" />
          <circle cx="4" cy="4.5" r="1" fill="#fff" />
          <circle cx="8" cy="4.5" r="1" fill="#fff" />
          <circle cx="12" cy="4.5" r="1" fill="#fff" />
          <circle cx="6" cy="8.5" r="1" fill="#fff" />
          <circle cx="10" cy="8.5" r="1" fill="#fff" />
          <circle cx="4" cy="12.5" r="1" fill="#fff" />
          <circle cx="8" cy="12.5" r="1" fill="#fff" />
          <circle cx="12" cy="12.5" r="1" fill="#fff" />
        </svg>
      );
    case 'CA':
      return (
        <svg viewBox="0 0 32 32" className={`rounded-full shrink-0 ${className}`} aria-hidden="true">
          <rect width="32" height="32" fill="#fff" />
          <rect width="8" height="32" fill="#D80621" />
          <rect x="24" width="8" height="32" fill="#D80621" />
          <path d="M16 7l1.8 4.2 3.2-1.2-1.2 4.5 2.7 1.3-4.5 2.2.5 2.2-2.5-.5v4.3h-0.01v-4.3l-2.5.5.5-2.2-4.5-2.2 2.7-1.3-1.2-4.5 3.2 1.2z" fill="#D80621" />
        </svg>
      );
    case 'DK':
      return (
        <svg viewBox="0 0 32 32" className={`rounded-full shrink-0 ${className}`} aria-hidden="true">
          <rect width="32" height="32" fill="#C8102E" />
          <path d="M12 0v32M0 16h32" stroke="#fff" strokeWidth="5" />
        </svg>
      );
    case 'ES':
      return (
        <svg viewBox="0 0 32 32" className={`rounded-full shrink-0 ${className}`} aria-hidden="true">
          <rect width="32" height="8" fill="#AA151B" />
          <rect y="8" width="32" height="16" fill="#F1BF00" />
          <rect y="24" width="32" height="8" fill="#AA151B" />
        </svg>
      );
    case 'FR':
      return (
        <svg viewBox="0 0 32 32" className={`rounded-full shrink-0 ${className}`} aria-hidden="true">
          <rect width="10.7" height="32" fill="#002395" />
          <rect x="10.7" width="10.7" height="32" fill="#fff" />
          <rect x="21.3" width="10.7" height="32" fill="#ED2939" />
        </svg>
      );
    case 'TH':
      return (
        <svg viewBox="0 0 32 32" className={`rounded-full shrink-0 ${className}`} aria-hidden="true">
          <rect width="32" height="5.5" fill="#A51931" />
          <rect y="5.5" width="32" height="5.2" fill="#F4F5F8" />
          <rect y="10.7" width="32" height="10.6" fill="#2D2A4A" />
          <rect y="21.3" width="32" height="5.2" fill="#F4F5F8" />
          <rect y="26.5" width="32" height="5.5" fill="#A51931" />
        </svg>
      );
    case 'PL':
      return (
        <svg viewBox="0 0 32 32" className={`rounded-full shrink-0 ${className}`} aria-hidden="true">
          <rect width="32" height="16" fill="#FFFFFF" />
          <rect y="16" width="32" height="16" fill="#DC143C" />
        </svg>
      );
    case 'DE':
      return (
        <svg viewBox="0 0 32 32" className={`rounded-full shrink-0 ${className}`} aria-hidden="true">
          <rect width="32" height="10.7" fill="#000" />
          <rect y="10.7" width="32" height="10.7" fill="#DD0000" />
          <rect y="21.3" width="32" height="10.7" fill="#FFCE00" />
        </svg>
      );
    case 'SG':
    case 'ID':
      return (
        <svg viewBox="0 0 32 32" className={`rounded-full shrink-0 ${className}`} aria-hidden="true">
          <rect width="32" height="16" fill="#EF3340" />
          <rect y="16" width="32" height="16" fill="#fff" />
        </svg>
      );
    case 'IT':
      return (
        <svg viewBox="0 0 32 32" className={`rounded-full shrink-0 ${className}`} aria-hidden="true">
          <rect width="10.7" height="32" fill="#009246" />
          <rect x="10.7" width="10.7" height="32" fill="#fff" />
          <rect x="21.3" width="10.7" height="32" fill="#CE2B37" />
        </svg>
      );
    case 'NO':
      return (
        <svg viewBox="0 0 32 32" className={`rounded-full shrink-0 ${className}`} aria-hidden="true">
          <rect width="32" height="32" fill="#BA0C2F" />
          <path d="M12 0v32M0 16h32" stroke="#fff" strokeWidth="7" />
          <path d="M12 0v32M0 16h32" stroke="#00205B" strokeWidth="3.5" />
        </svg>
      );
    case 'SE':
      return (
        <svg viewBox="0 0 32 32" className={`rounded-full shrink-0 ${className}`} aria-hidden="true">
          <rect width="32" height="32" fill="#006AA7" />
          <path d="M12 0v32M0 16h32" stroke="#FECC00" strokeWidth="5.5" />
        </svg>
      );
    default:
      return <Globe className={className} aria-hidden="true" />;
  }
}

export function detectFallbackCountryFromBrowser(): string {
  try {
    const tz = Intl.DateTimeFormat().resolvedOptions().timeZone || '';
    if (tz.startsWith('Australia/')) return 'AU';
    if (tz.startsWith('Pacific/Auckland')) return 'NZ';
    if (tz === 'Europe/London') return 'GB';
    if (tz === 'Europe/Copenhagen') return 'DK';
    if (tz === 'Europe/Madrid') return 'ES';
    if (tz === 'Europe/Paris') return 'FR';
    if (tz === 'Europe/Berlin') return 'DE';
    if (tz === 'Europe/Warsaw') return 'PL';
    if (tz === 'Europe/Rome') return 'IT';
    if (tz === 'Europe/Oslo') return 'NO';
    if (tz === 'Europe/Stockholm') return 'SE';
    if (tz === 'Asia/Bangkok') return 'TH';
    if (tz === 'Asia/Singapore') return 'SG';
    if (tz.startsWith('Asia/Jakarta')) return 'ID';
    if (tz.startsWith('America/Toronto') || tz.startsWith('America/Vancouver')) return 'CA';
    if (tz.startsWith('America/')) return 'US';

    const lang = (navigator.language || '').toUpperCase();
    const parts = lang.split('-');
    if (parts.length > 1 && COUNTRY_META[parts[1]]) return parts[1];
  } catch {
    // Ignore browser API errors
  }
  return 'AU';
}
