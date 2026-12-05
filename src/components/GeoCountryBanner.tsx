import { useEffect, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { ArrowRight, MapPin, X } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { useLocale } from '../hooks/useLocale';
import { CountryFlag } from './CountryFlag';
import {
  getBestLocalDealsDestination,
  getCountryDisplayName,
  getRouteCountryScope,
  normalizeCountryCode,
} from '../lib/geoDeals';

const DISMISS_STORAGE_KEY = 'swd-geo-banner-dismissed-v1';

function readDismissedKeys(): string[] {
  try {
    const raw = sessionStorage.getItem(DISMISS_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed.filter((x): x is string => typeof x === 'string') : [];
  } catch {
    return [];
  }
}

export function GeoCountryBanner() {
  const {
    countryCode,
    detectedCountryCode,
    hasManualCountry,
    resetCountryToDetected,
  } = useApp();
  const location = useLocation();
  const navigate = useNavigate();
  const { isPl, t } = useLocale();
  const [dismissedKeys, setDismissedKeys] = useState<string[]>(() => readDismissedKeys());

  const routeCountries = getRouteCountryScope(location.pathname);
  const detectedNorm = normalizeCountryCode(detectedCountryCode);
  const activeNorm = normalizeCountryCode(countryCode);

  const pagePrimaryCountry = routeCountries?.[0] ?? null;
  const dismissKey = pagePrimaryCountry ? `${detectedNorm}:${pagePrimaryCountry}` : '';

  useEffect(() => {
    setDismissedKeys(readDismissedKeys());
  }, [location.pathname]);

  // Only show when:
  // 1. Visitor is on a country-specific page or deal (e.g. arrived via Google link)
  // 2. The page's country does NOT match the visitor's detected country
  // 3. The visitor did NOT intentionally switch to this page's country manually
  // 4. The visitor hasn't dismissed this notice in the current session
  if (!routeCountries || !pagePrimaryCountry) return null;
  if (routeCountries.includes(detectedNorm)) return null;
  if (hasManualCountry && routeCountries.includes(activeNorm)) return null;
  if (dismissedKeys.includes(dismissKey)) return null;

  const detectedName = getCountryDisplayName(detectedNorm);
  const pageCountryName = getCountryDisplayName(pagePrimaryCountry);

  const handleDismiss = () => {
    const next = Array.from(new Set([...dismissedKeys, dismissKey]));
    setDismissedKeys(next);
    try {
      sessionStorage.setItem(DISMISS_STORAGE_KEY, JSON.stringify(next));
    } catch {
      // Ignore storage errors
    }
  };

  const handleSwitchToLocal = () => {
    resetCountryToDetected();
    handleDismiss();
    navigate(getBestLocalDealsDestination(detectedNorm));
  };

  return (
    <div
      role="status"
      aria-live="polite"
      className="border-b border-[#741FA2]/20 bg-gradient-to-r from-[#FAF5FF] via-white to-[#F0FDFA] dark:border-purple-800/60 dark:from-[#1F1230] dark:via-[#1B1226] dark:to-[#121F2A]"
    >
      <div className="mx-auto flex max-w-7xl flex-col gap-3 px-4 py-3 sm:flex-row sm:items-center sm:justify-between sm:px-6 lg:px-8">
        <div className="flex items-start gap-3 sm:items-center">
          <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[#741FA2]/10 ring-2 ring-[#741FA2]/15 dark:bg-purple-500/20">
            <CountryFlag code={detectedNorm} className="h-6 w-6" />
          </span>
          <div className="min-w-0 text-xs sm:text-sm">
            <p className="font-bold text-[#020202] dark:text-white">
              {isPl ? (
                <>
                  Hej! Wygląda na to, że przebywasz obecnie w kraju:{' '}
                  <span className="text-[#741FA2] dark:text-[#00E5FF]">{detectedName}</span>.
                </>
              ) : (
                <>
                  Hey! It looks like you&apos;re in{' '}
                  <span className="text-[#741FA2] dark:text-[#00E5FF]">{detectedName}</span> currently.
                </>
              )}
            </p>
            <p className="mt-0.5 text-[#3F3F3F] dark:text-slate-300">
              {isPl ? (
                <>
                  Przeglądasz polską wersję strony — chcesz zobaczyć oferty dostępne w{' '}
                  <strong>{detectedName}</strong>?
                </>
              ) : (
                <>
                  You&apos;re viewing a <strong>{pageCountryName}</strong> deal page — want to see local
                  &amp; global deals available in <strong>{detectedName}</strong>?
                </>
              )}
            </p>
          </div>
        </div>

        <div className="flex shrink-0 flex-wrap items-center gap-2 pl-12 sm:pl-0">
          <button
            type="button"
            onClick={handleSwitchToLocal}
            className="inline-flex items-center gap-1.5 rounded-full bg-[#741FA2] px-4 py-2 text-xs font-bold text-white shadow-xs transition hover:bg-[#54366D] cursor-pointer"
          >
            <MapPin className="h-3.5 w-3.5 text-[#00E5FF]" />
            {isPl ? `Zobacz oferty (${detectedName})` : `See ${detectedName} Deals`}
            <ArrowRight className="h-3.5 w-3.5" />
          </button>
          <button
            type="button"
            onClick={handleDismiss}
            className="rounded-full border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-[#3F3F3F] transition hover:border-[#741FA2]/40 hover:text-[#741FA2] cursor-pointer dark:border-purple-900/60 dark:bg-[#231833] dark:text-slate-300"
          >
            {t('Stay here', 'Zostań tutaj')}
          </button>
          <button
            type="button"
            onClick={handleDismiss}
            aria-label="Dismiss location notice"
            className="flex h-8 w-8 items-center justify-center rounded-full text-slate-400 transition hover:bg-slate-200/60 hover:text-slate-700 cursor-pointer dark:hover:bg-purple-900/50 dark:hover:text-white"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
      </div>
    </div>
  );
}
