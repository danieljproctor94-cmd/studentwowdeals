import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ChevronRight,
  Compass,
  Globe,
  Loader2,
  LocateFixed,
  MapPin,
  Navigation,
  Phone,
  RotateCcw,
  Search,
  SlidersHorizontal,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { useLocale } from '../hooks/useLocale';
import { useCatalogDeals, useLocalListings } from '../hooks/useCloudData';
import { getAllLocalDeals } from '../data/sitemapCatalog';
import { CountryFlag } from '../components/CountryFlag';
import { PartnerLogo, resolveBrandLogo } from '../components/PartnerLogo';
import {
  getBestLocalDealsDestination,
  getCountryDisplayName,
  isDealAvailableInCountry,
  isDealCountrySpecific,
  normalizeCountryCode,
} from '../lib/geoDeals';
import { resolveDealCover } from '../lib/media';
import type { LocalListing } from '../types/deal';

const LOCAL_CATEGORIES = [
  'Fast Food',
  'Fun & Leisure',
  'Restaurants',
  "Cafe's & Treats",
  'Gyms',
  'Travel & Tours',
  'Medical',
  'Bars & Nightlife',
  'Student Accommodation',
];

const COUNTRY_NAME_TO_ISO: Record<string, string> = {
  australia: 'AU',
  'united kingdom': 'GB',
  uk: 'GB',
  'united states': 'US',
  usa: 'US',
  'new zealand': 'NZ',
  canada: 'CA',
  spain: 'ES',
  denmark: 'DK',
  france: 'FR',
  thailand: 'TH',
  poland: 'PL',
};

const COUNTRY_DEFAULT_COORDS: Record<string, { lat: number; lng: number; zoom: number }> = {
  AU: { lat: -27.4698, lng: 153.0251, zoom: 6 },
  GB: { lat: 52.4862, lng: -1.8904, zoom: 6 },
  US: { lat: 39.8283, lng: -98.5795, zoom: 4 },
  NZ: { lat: -40.9006, lng: 174.886, zoom: 6 },
  CA: { lat: 45.4215, lng: -75.6972, zoom: 4 },
  ES: { lat: 40.4168, lng: -3.7038, zoom: 6 },
  DK: { lat: 55.6761, lng: 12.5683, zoom: 7 },
  FR: { lat: 46.6034, lng: 1.8883, zoom: 6 },
  TH: { lat: 13.7563, lng: 100.5018, zoom: 6 },
  PL: { lat: 52.2297, lng: 21.0122, zoom: 6 },
};

function listingCountryIso(country: string): string {
  const key = country.trim().toLowerCase();
  return COUNTRY_NAME_TO_ISO[key] ?? normalizeCountryCode(country);
}

function haversineKm(lat1: number, lng1: number, lat2: number, lng2: number): number {
  const toRad = (deg: number) => (deg * Math.PI) / 180;
  const dLat = toRad(lat2 - lat1);
  const dLng = toRad(lng2 - lng1);
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLng / 2) ** 2;
  return 6371 * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

function formatDistance(km: number): string {
  if (km < 1) return `${Math.round(km * 1000)} m away`;
  if (km < 50) return `${km.toFixed(1)} km away`;
  return `${Math.round(km).toLocaleString()} km away`;
}

function mapCategoryToLocalFilter(category: string): string {
  switch (category) {
    case 'food-drink':
      return 'Fast Food';
    case 'health-fitness':
      return 'Gyms';
    case 'student-travel':
      return 'Travel & Tours';
    default:
      return 'Fun & Leisure';
  }
}

const LOCAL_CATEGORY_PL: Record<string, string> = {
  'Fast Food': 'Fast Food',
  'Fun & Leisure': 'Rozrywka i czas wolny',
  Restaurants: 'Restauracje',
  "Cafe's & Treats": 'Kawiarnie i słodkości',
  Gyms: 'Siłownie i fitness',
  'Travel & Tours': 'Podróże i wycieczki',
  Medical: 'Zdrowie',
  'Bars & Nightlife': 'Bary i życie nocne',
  'Student Accommodation': 'Zakwaterowanie studenckie',
};

export default function LocalDealsPage() {
  const { countryCode } = useApp();
  const { isPl, l, t, tBadge, tDealTitle, tDealSubtitle } = useLocale();
  const { listings } = useLocalListings();
  const { entries: catalogEntries, deals } = useCatalogDeals();

  const normalizedCountry = normalizeCountryCode(countryCode);
  const countryName =
    isPl && normalizedCountry === 'PL' ? 'Polska' : getCountryDisplayName(normalizedCountry);
  const countryHubPath = getBestLocalDealsDestination(normalizedCountry);

  const [tab, setTab] = useState<'deals' | 'events' | 'rent'>('deals');
  const [locationScope, setLocationScope] = useState<'local' | 'all'>('local');
  const [locationQuery, setLocationQuery] = useState('');
  const [keyword, setKeyword] = useState('');
  const [selectedCategories, setSelectedCategories] = useState<string[]>([]);
  const [activePinId, setActivePinId] = useState<string>('');
  const [showAuDirectory, setShowAuDirectory] = useState(false);

  // Optional browser GPS coordinates for real "Near Me" distance sorting & map centering
  const [userCoords, setUserCoords] = useState<{ lat: number; lng: number } | null>(null);
  const [locatingGps, setLocatingGps] = useState(false);
  const [gpsError, setGpsError] = useState<string | null>(null);

  // Reset active pin & AU directory toggle when the user switches country
  useEffect(() => {
    setActivePinId('');
    setShowAuDirectory(normalizedCountry === 'AU');
  }, [normalizedCountry]);

  const handleUseMyLocation = () => {
    if (!('geolocation' in navigator)) {
      setGpsError('Geolocation is not supported in your browser.');
      return;
    }
    setLocatingGps(true);
    setGpsError(null);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setUserCoords({ lat: pos.coords.latitude, lng: pos.coords.longitude });
        setLocatingGps(false);
      },
      () => {
        setGpsError('Could not access GPS location — showing deals for ' + countryName + ' instead.');
        setLocatingGps(false);
      },
      { enableHighAccuracy: false, timeout: 8000, maximumAge: 300_000 },
    );
  };

  const toggleCategory = (cat: string) => {
    setSelectedCategories((prev) =>
      prev.includes(cat) ? prev.filter((c) => c !== cat) : [...prev, cat],
    );
  };

  const resetFilters = () => {
    setLocationQuery('');
    setKeyword('');
    setSelectedCategories([]);
    setLocationScope('local');
  };

  // Listings for the viewer's current country; if a country has no curated street listings yet,
  // build location-relevant student deal cards from global/regional deals available in that country.
  const countryListings = useMemo<LocalListing[]>(() => {
    if (locationScope === 'all') return listings;

    const matched = listings.filter(
      (item) => listingCountryIso(item.country) === normalizedCountry,
    );
    if (matched.length > 0) return matched;

    // Fallback for countries without dedicated local street pins yet (e.g. Germany, Singapore, Ireland):
    // synthesize clean location-relevant listings from deals actually available in that country
    const center = COUNTRY_DEFAULT_COORDS[normalizedCountry] ?? { lat: 0, lng: 0, zoom: 5 };
    const availableDeals = deals
      .filter((d) => isDealAvailableInCountry(d, normalizedCountry))
      .sort((a, b) => {
        const aSpec = isDealCountrySpecific(a, normalizedCountry) ? 1 : 0;
        const bSpec = isDealCountrySpecific(b, normalizedCountry) ? 1 : 0;
        if (aSpec !== bSpec) return bSpec - aSpec;
        return b.verifiedCount - a.verifiedCount;
      })
      .slice(0, 8);

    return availableDeals.map((d, idx) => ({
      id: `regional-${normalizedCountry.toLowerCase()}-${d.slug}`,
      listingType: d.category === 'student-travel' && idx % 3 === 2 ? 'events' : 'deals',
      title: d.title,
      brand: d.brand,
      category: mapCategoryToLocalFilter(d.category),
      location: `${countryName} & Online`,
      country: countryName,
      badge: d.discountBadge,
      excerpt: d.subtitle,
      coverUrl: resolveDealCover({
        slug: d.slug,
        brand: d.brand,
        title: d.title,
        category: d.category,
        coverUrl: d.coverUrl,
      }),
      logoUrl: resolveBrandLogo(d.brand, d.logoUrl),
      lat: center.lat,
      lng: center.lng,
      url: d.type === 'local' ? `/discount/${d.slug}/` : `/discounts/${d.slug}/`,
    }));
  }, [listings, locationScope, normalizedCountry, countryName, deals]);

  const tabCounts = useMemo(() => {
    return {
      deals: countryListings.filter((i) => i.listingType === 'deals').length,
      events: countryListings.filter((i) => i.listingType === 'events').length,
      rent: countryListings.filter((i) => i.listingType === 'rent').length,
    };
  }, [countryListings]);

  const filtered = useMemo(() => {
    const loc = locationQuery.trim().toLowerCase();
    const q = keyword.trim().toLowerCase();
    const matched = countryListings.filter((item) => {
      if (item.listingType !== tab) return false;
      if (selectedCategories.length > 0 && !selectedCategories.includes(item.category)) {
        return false;
      }
      if (
        loc &&
        !item.location.toLowerCase().includes(loc) &&
        !item.country.toLowerCase().includes(loc)
      ) {
        return false;
      }
      if (
        q &&
        !item.title.toLowerCase().includes(q) &&
        !item.brand.toLowerCase().includes(q) &&
        !item.excerpt.toLowerCase().includes(q)
      ) {
        return false;
      }
      return true;
    });

    if (userCoords) {
      return [...matched].sort((a, b) => {
        const da =
          a.lat != null && a.lng != null
            ? haversineKm(userCoords.lat, userCoords.lng, a.lat, a.lng)
            : Number.POSITIVE_INFINITY;
        const db =
          b.lat != null && b.lng != null
            ? haversineKm(userCoords.lat, userCoords.lng, b.lat, b.lng)
            : Number.POSITIVE_INFINITY;
        return da - db;
      });
    }

    return matched;
  }, [countryListings, tab, locationQuery, keyword, selectedCategories, userCoords]);

  const activeListing =
    filtered.find((item) => item.id === activePinId) ?? filtered[0] ?? null;

  // Build live Google Maps embed URL centered on the selected listing, user's GPS, or viewing country
  const mapEmbedUrl = useMemo(() => {
    if (activeListing && activeListing.lat && activeListing.lng && (activeListing.lat !== 0 || activeListing.lng !== 0)) {
      const q = encodeURIComponent(`${activeListing.brand}, ${activeListing.location}`);
      return `https://maps.google.com/maps?q=${q}&ll=${activeListing.lat},${activeListing.lng}&z=12&output=embed`;
    }
    if (userCoords) {
      return `https://maps.google.com/maps?q=${userCoords.lat},${userCoords.lng}&z=11&output=embed`;
    }
    const regionQuery = encodeURIComponent(
      locationScope === 'all' ? 'Student discounts worldwide' : countryName,
    );
    const zoom = COUNTRY_DEFAULT_COORDS[normalizedCountry]?.zoom ?? 5;
    return `https://maps.google.com/maps?q=${regionQuery}&z=${zoom}&output=embed`;
  }, [activeListing, userCoords, locationScope, countryName, normalizedCountry]);

  // Bottom directory: Australia gets all 137 AU in-store pages; other countries get their
  // country-specific + locally available student deal pages (with optional toggle to view AU directory)
  const directoryDeals = useMemo(() => {
    const q = keyword.trim().toLowerCase();
    const loc = locationQuery.trim().toLowerCase();

    if (normalizedCountry === 'AU' || showAuDirectory) {
      return getAllLocalDeals().filter((item) => {
        const matchQ =
          !q ||
          item.title.toLowerCase().includes(q) ||
          item.brand.toLowerCase().includes(q) ||
          (item.location?.toLowerCase().includes(q) ?? false);
        const matchLoc = !loc || (item.location?.toLowerCase().includes(loc) ?? false);
        return matchQ && matchLoc;
      });
    }

    return catalogEntries
      .filter((entry) => {
        if (entry.kind === 'local') return false;
        if (!isDealAvailableInCountry(entry, normalizedCountry)) return false;
        const matchQ =
          !q ||
          entry.title.toLowerCase().includes(q) ||
          entry.brand.toLowerCase().includes(q);
        return matchQ;
      })
      .sort((a, b) => {
        const aSpec = isDealCountrySpecific(a, normalizedCountry) ? 1 : 0;
        const bSpec = isDealCountrySpecific(b, normalizedCountry) ? 1 : 0;
        if (aSpec !== bSpec) return bSpec - aSpec;
        return a.brand.localeCompare(b.brand);
      })
      .slice(0, 48);
  }, [normalizedCountry, showAuDirectory, catalogEntries, keyword, locationQuery]);

  const locationPlaceholder =
    normalizedCountry === 'AU'
      ? 'Brisbane, Sydney, Sunshine Coast...'
      : normalizedCountry === 'GB'
        ? 'London, Manchester, Edinburgh...'
        : normalizedCountry === 'US'
          ? 'New York, Austin, Los Angeles...'
          : normalizedCountry === 'CA'
            ? 'Toronto, Vancouver, Montreal...'
            : normalizedCountry === 'NZ'
              ? 'Auckland, Wellington, Dunedin...'
              : normalizedCountry === 'ES'
                ? 'Madrid, Barcelona, Valencia...'
                : normalizedCountry === 'DK'
                  ? 'Copenhagen, Aarhus, Odense...'
                  : normalizedCountry === 'FR'
                    ? 'Paris, Lyon, Bordeaux...'
                    : normalizedCountry === 'TH'
                      ? 'Bangkok, Chiang Mai, Phuket...'
                      : normalizedCountry === 'PL'
                        ? 'Warszawa, Kraków, Wrocław, Gdańsk...'
                        : isPl
                          ? `Miasto lub uczelnia (${countryName})...`
                          : `City or campus in ${countryName}...`;

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
      {/* Sub-header tabs: Location context + Deals / Events / Rent */}
      <div className="swd-card-shadow flex flex-col gap-4 rounded-[9px] bg-white p-5 sm:flex-row sm:items-center sm:justify-between dark:border dark:border-purple-900/50 dark:bg-[#1B1226]">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-[#741FA2]/10 px-3 py-1 text-xs font-bold text-[#741FA2] dark:bg-purple-500/20 dark:text-purple-200">
              <CountryFlag code={normalizedCountry} className="h-4 w-4" />
              {locationScope === 'all'
                ? t('Showing All Global Locations', 'Wszystkie lokalizacje na świecie')
                : isPl
                  ? `Mapa okazji · ${countryName}`
                  : `Local Deal Finder · ${countryName}`}
            </span>
            <button
              type="button"
              onClick={() =>
                setLocationScope((prev) => (prev === 'local' ? 'all' : 'local'))
              }
              className="inline-flex items-center gap-1 rounded-full border border-slate-200 bg-white px-2.5 py-1 text-xs font-semibold text-[#3F3F3F] transition hover:border-[#741FA2] hover:text-[#741FA2] cursor-pointer dark:border-purple-900/60 dark:bg-[#231833] dark:text-slate-300"
            >
              <Globe className="h-3 w-3" />
              {locationScope === 'local'
                ? t('Show All Countries', 'Pokaż wszystkie kraje')
                : isPl
                  ? `Tylko ${countryName}`
                  : `Only ${countryName}`}
            </button>
            <Link
              to={l('/country-list/')}
              className="text-xs font-semibold text-[#741FA2] hover:underline dark:text-purple-300"
            >
              {t('Change Country', 'Zmień kraj')}
            </Link>
          </div>
          <h1 className="mt-2 text-2xl font-bold text-[#020202] dark:text-white">
            {locationScope === 'all'
              ? t('Local Student Deals & Map Worldwide', 'Lokalne zniżki studenckie na świecie')
              : isPl
                ? `Lokalne zniżki studenckie: ${countryName}`
                : `Local Student Deals in ${countryName}`}
          </h1>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {(
            [
              { id: 'deals', label: t('Deals', 'Zniżki'), count: tabCounts.deals },
              { id: 'events', label: t('Events', 'Wydarzenia'), count: tabCounts.events },
              { id: 'rent', label: t('Rent', 'Pokoje'), count: tabCounts.rent },
            ] as const
          ).map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => setTab(item.id)}
              className={`inline-flex items-center gap-1.5 rounded-full px-4 py-2 text-sm font-medium transition cursor-pointer ${
                tab === item.id
                  ? 'bg-[#741FA2] text-white shadow-xs'
                  : 'border border-[#A2A2A2]/30 bg-white text-[#181818] hover:border-[#741FA2] hover:text-[#741FA2] dark:border-purple-900/60 dark:bg-[#231833] dark:text-slate-200'
              }`}
            >
              <span>{item.label}</span>
              <span
                className={`rounded-full px-1.5 py-0.5 text-[10px] font-bold ${
                  tab === item.id
                    ? 'bg-white/20 text-white'
                    : 'bg-slate-100 text-slate-600 dark:bg-purple-950 dark:text-purple-200'
                }`}
              >
                {item.count}
              </span>
            </button>
          ))}
        </div>
      </div>

      {/* 3-Column Split Layout: Filters | Results Feed | Interactive Map */}
      <div className="mt-6 grid gap-6 lg:grid-cols-12">
        {/* Left Filter Sidebar */}
        <aside className="min-w-0 lg:col-span-3">
          <div className="swd-card-shadow rounded-[9px] bg-white p-5 dark:border dark:border-purple-900/50 dark:bg-[#1B1226]">
            <div className="flex items-center justify-between border-b border-slate-200/80 pb-3 dark:border-purple-900/50">
              <span className="inline-flex items-center gap-1.5 text-sm font-bold text-[#020202] dark:text-white">
                <SlidersHorizontal className="h-4 w-4 text-[#741FA2]" />
                {t('Filters', 'Filtry')}
              </span>
              <button
                type="button"
                onClick={resetFilters}
                className="inline-flex items-center gap-1 text-xs font-medium text-[#741FA2] hover:underline cursor-pointer dark:text-purple-300"
              >
                <RotateCcw className="h-3.5 w-3.5" />
                {t('Reset Filters', 'Wyczyść')}
              </button>
            </div>

            <div className="mt-4 space-y-4">
              <div>
                <label className="block text-xs font-semibold text-[#181818] dark:text-slate-200">
                  {t('Your current location', 'Twoja lokalizacja')}
                </label>
                <div className="relative mt-1.5">
                  <Navigation className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#741FA2]" />
                  <input
                    type="text"
                    value={locationQuery}
                    onChange={(e) => setLocationQuery(e.target.value)}
                    placeholder={locationPlaceholder}
                    className="h-10 w-full rounded-[8px] border border-[#A2A2A2]/35 bg-[#FAFAFA] pl-9 pr-3 text-sm text-[#181818] focus:border-[#741FA2] focus:bg-white focus:outline-none dark:border-purple-900/60 dark:bg-[#120B1A] dark:text-white"
                  />
                </div>
                <button
                  type="button"
                  onClick={handleUseMyLocation}
                  disabled={locatingGps}
                  className="mt-2 inline-flex w-full items-center justify-center gap-1.5 rounded-[8px] border border-[#741FA2]/30 bg-[#741FA2]/5 px-3 py-2 text-xs font-semibold text-[#741FA2] transition hover:bg-[#741FA2] hover:text-white disabled:opacity-60 cursor-pointer dark:border-purple-500/40 dark:bg-purple-500/15 dark:text-purple-200"
                >
                  {locatingGps ? (
                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  ) : (
                    <LocateFixed className="h-3.5 w-3.5" />
                  )}
                  {userCoords
                    ? t('GPS Active — Sorting Nearest First', 'GPS aktywny: od najbliższych')
                    : t('Use My Exact Location (GPS)', 'Użyj mojej lokalizacji (GPS)')}
                </button>
                {gpsError && (
                  <p className="mt-1.5 text-[11px] text-amber-700 dark:text-amber-300">{gpsError}</p>
                )}
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#181818] dark:text-slate-200">
                  {t('Searching for a specific deal?', 'Szukasz konkretnej oferty?')}
                </label>
                <div className="relative mt-1.5">
                  <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                  <input
                    type="search"
                    value={keyword}
                    onChange={(e) => setKeyword(e.target.value)}
                    placeholder={t('Burgers, cinema, gym...', 'Burgery, kino, siłownia...')}
                    className="h-10 w-full rounded-[8px] border border-[#A2A2A2]/35 bg-[#FAFAFA] pl-9 pr-3 text-sm text-[#181818] focus:border-[#741FA2] focus:bg-white focus:outline-none dark:border-purple-900/60 dark:bg-[#120B1A] dark:text-white"
                  />
                </div>
              </div>

              <div>
                <p className="text-xs font-semibold text-[#181818] dark:text-slate-200">
                  {t('Categories', 'Kategorie')}
                </p>
                <div className="mt-2 space-y-2">
                  {LOCAL_CATEGORIES.map((cat) => (
                    <label
                      key={cat}
                      className="flex cursor-pointer items-center gap-2 text-sm text-[#3F3F3F] dark:text-slate-300"
                    >
                      <input
                        type="checkbox"
                        checked={selectedCategories.includes(cat)}
                        onChange={() => toggleCategory(cat)}
                        className="h-4 w-4 rounded border-slate-300 accent-[#741FA2]"
                      />
                      <span>{isPl ? (LOCAL_CATEGORY_PL[cat] ?? cat) : cat}</span>
                    </label>
                  ))}
                </div>
              </div>

              <Link
                to={l('/add-listing/')}
                className="block w-full rounded-full bg-[#741FA2] px-4 py-2.5 text-center text-sm font-medium text-white transition hover:bg-[#54366D]"
              >
                {t('+ Add a local deal', '+ Dodaj lokalną zniżkę')}
              </Link>
            </div>
          </div>
        </aside>

        {/* Center Results Feed */}
        <div className="min-w-0 space-y-4 lg:col-span-5">
          <div className="flex items-center justify-between text-sm text-[#3F3F3F] dark:text-slate-300">
            <span>
              {isPl ? (
                <>
                  Wyniki: <strong className="text-[#020202] dark:text-white">{filtered.length}</strong>{' '}
                  {locationScope === 'local' ? `(${countryName})` : '(cały świat)'}
                </>
              ) : (
                <>
                  Showing <strong className="text-[#020202] dark:text-white">{filtered.length}</strong>{' '}
                  local {tab}{' '}
                  {locationScope === 'local' ? `in ${countryName}` : 'worldwide'}
                </>
              )}
            </span>
            <span className="text-xs font-medium text-[#741FA2] dark:text-purple-300">
              {userCoords
                ? t('Order by: Nearest', 'Sortowanie: najbliżej')
                : `Region: ${countryName}`}
            </span>
          </div>

          {filtered.length > 0 ? (
            filtered.map((item) => {
              const selected = activeListing?.id === item.id;
              const distanceKm =
                userCoords && item.lat != null && item.lng != null && (item.lat !== 0 || item.lng !== 0)
                  ? haversineKm(userCoords.lat, userCoords.lng, item.lat, item.lng)
                  : null;
              return (
                <article
                  key={item.id}
                  onClick={() => setActivePinId(item.id)}
                  className={`swd-card-shadow cursor-pointer overflow-hidden rounded-[9px] border bg-white transition dark:bg-[#1B1226] ${
                    selected
                      ? 'border-[#741FA2] ring-2 ring-[#741FA2]/20'
                      : 'border-white hover:border-[#741FA2]/40 dark:border-purple-900/50'
                  }`}
                >
                  <div className="relative h-40 w-full overflow-hidden bg-slate-100">
                    <img
                      src={item.coverUrl}
                      alt={tDealTitle(item.title, item.brand)}
                      loading="lazy"
                      decoding="async"
                      className="h-full w-full object-cover"
                    />
                    <span className="absolute left-3 top-3 rounded-full bg-[#741FA2] px-3 py-1 text-xs font-semibold text-white">
                      {tBadge(item.badge)}
                    </span>
                    <span className="absolute right-3 top-3 rounded-full bg-white/95 px-2.5 py-0.5 text-xs font-medium text-[#181818]">
                      {isPl ? (LOCAL_CATEGORY_PL[item.category] ?? item.category) : item.category}
                    </span>
                  </div>
                  <div className="p-4">
                    <div className="flex items-center justify-between gap-2">
                      <p className="text-xs font-semibold text-[#741FA2] dark:text-purple-300">
                        {item.brand}
                      </p>
                      {distanceKm !== null && (
                        <span className="rounded-full bg-emerald-50 px-2 py-0.5 text-[11px] font-semibold text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300">
                          {formatDistance(distanceKm)}
                        </span>
                      )}
                    </div>
                    <h2 className="mt-0.5 text-lg font-bold text-[#040C06] dark:text-white">
                      {tDealTitle(item.title, item.brand)}
                    </h2>
                    <p className="mt-1.5 text-sm leading-relaxed text-[#3F3F3F] dark:text-slate-300">
                      {tDealSubtitle(item.excerpt, item.brand)}
                    </p>
                    <div className="mt-3 flex flex-wrap items-center gap-3 text-xs text-[#3F3F3F] dark:text-slate-400">
                      <span className="inline-flex items-center gap-1">
                        <MapPin className="h-3.5 w-3.5 text-[#741FA2]" />
                        {item.location}
                      </span>
                      {item.phone && (
                        <span className="inline-flex items-center gap-1">
                          <Phone className="h-3.5 w-3.5 text-[#741FA2]" />
                          {item.phone}
                        </span>
                      )}
                    </div>
                  </div>
                </article>
              );
            })
          ) : (
            <div className="swd-card-shadow rounded-[9px] bg-white p-10 text-center dark:bg-[#1B1226]">
              <p className="font-bold text-[#020202] dark:text-white">
                {isPl
                  ? `Brak pasujących wyników w: ${locationScope === 'local' ? countryName : 'wszystkie kraje'}`
                  : `No local ${tab} matched in ${locationScope === 'local' ? countryName : 'all countries'}`}
              </p>
              <p className="mt-1 text-xs text-[#3F3F3F] dark:text-slate-400">
                {t(
                  'Try clearing filters or switching to all global locations.',
                  'Spróbuj wyczyścić filtry lub przełączyć widok na wszystkie kraje.',
                )}
              </p>
              <div className="mt-4 flex flex-wrap items-center justify-center gap-2">
                <button
                  type="button"
                  onClick={resetFilters}
                  className="rounded-full bg-[#741FA2] px-5 py-2 text-sm font-medium text-white cursor-pointer"
                >
                  {t('Reset Filters', 'Wyczyść filtry')}
                </button>
                {locationScope === 'local' && (
                  <button
                    type="button"
                    onClick={() => setLocationScope('all')}
                    className="rounded-full border border-[#741FA2]/30 px-5 py-2 text-sm font-medium text-[#741FA2] hover:bg-[#741FA2]/5 cursor-pointer dark:text-purple-200"
                  >
                    {t('Show All Countries', 'Pokaż wszystkie kraje')}
                  </button>
                )}
              </div>
            </div>
          )}
        </div>

        {/* Right Interactive Live Map Panel */}
        <div className="min-w-0 lg:col-span-4">
          <div className="swd-card-shadow sticky top-36 overflow-hidden rounded-[9px] border border-white bg-white dark:border-purple-900/50 dark:bg-[#1B1226]">
            <div className="flex items-center justify-between border-b border-slate-200/80 px-4 py-3 dark:border-purple-900/50">
              <span className="inline-flex items-center gap-1.5 text-sm font-bold text-[#020202] dark:text-white">
                <MapPin className="h-4 w-4 text-[#741FA2]" />
                {locationScope === 'all'
                  ? t('Global Deal Map', 'Mapa zniżek na świecie')
                  : isPl
                    ? `Mapa zniżek: ${countryName}`
                    : `${countryName} Deal Map`}
              </span>
              <span className="rounded-full bg-[#741FA2]/10 px-2.5 py-0.5 text-xs font-semibold text-[#741FA2] dark:text-purple-200">
                {filtered.length}{' '}
                {isPl ? (filtered.length === 1 ? 'punkt' : 'punktów') : filtered.length === 1 ? 'pin' : 'pins'}
              </span>
            </div>

            {/* Live embedded Google Map centered on active deal / viewing location */}
            <div className="relative h-72 w-full overflow-hidden bg-slate-100 dark:bg-[#120B1A]">
              <iframe
                title={`Map of ${activeListing ? activeListing.location : countryName}`}
                src={mapEmbedUrl}
                loading="lazy"
                referrerPolicy="no-referrer-when-downgrade"
                className="h-full w-full border-0"
              />
            </div>

            {/* Quick-jump clickable pins for the filtered location results */}
            {filtered.length > 0 && (
              <div className="flex flex-wrap gap-1.5 border-b border-slate-100 bg-[#FAF7FC] px-3 py-2.5 dark:border-purple-900/40 dark:bg-[#150E20]">
                {filtered.slice(0, 8).map((item) => {
                  const isSelected = activeListing?.id === item.id;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => setActivePinId(item.id)}
                      className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[11px] font-semibold transition cursor-pointer ${
                        isSelected
                          ? 'bg-[#741FA2] text-white shadow-xs'
                          : 'bg-white text-[#181818] ring-1 ring-slate-200 hover:ring-[#741FA2] dark:bg-[#231833] dark:text-slate-200 dark:ring-purple-900/60'
                      }`}
                    >
                      <MapPin className="h-3 w-3 shrink-0" />
                      <span className="max-w-[120px] truncate">{item.brand}</span>
                    </button>
                  );
                })}
              </div>
            )}

            {activeListing && (
              <div className="p-4">
                <p className="text-xs font-semibold text-[#741FA2] dark:text-purple-300">
                  {t('Selected Location', 'Wybrana lokalizacja')} · {activeListing.country}
                </p>
                <h3 className="mt-0.5 text-base font-bold text-[#020202] dark:text-white">
                  {tDealTitle(activeListing.title, activeListing.brand)}
                </h3>
                <p className="mt-1 text-xs text-[#3F3F3F] dark:text-slate-300">
                  {activeListing.location}
                </p>
                {activeListing.url.startsWith('http') ? (
                  <a
                    href={activeListing.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="mt-3 inline-flex w-full items-center justify-center rounded-full bg-[#741FA2] px-4 py-2 text-sm font-medium text-white transition hover:bg-[#54366D]"
                  >
                    {t('View Offer Details', 'Zobacz szczegóły oferty')}
                  </a>
                ) : (
                  <Link
                    to={l(activeListing.url)}
                    className="mt-3 inline-flex w-full items-center justify-center rounded-full bg-[#741FA2] px-4 py-2 text-sm font-medium text-white transition hover:bg-[#54366D]"
                  >
                    {t('Explore Offer', 'Przejdź do oferty')}
                  </Link>
                )}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Location-Aware Directory Section */}
      <section className="mt-14 border-t border-slate-200/80 pt-10 dark:border-purple-900/50">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-2xl font-bold text-[#020202] dark:text-white">
              {normalizedCountry === 'AU' || showAuDirectory
                ? isPl
                  ? `Lokalne oferty stacjonarne w Australii (${directoryDeals.length})`
                  : `Australian Local Student Deal Pages (${directoryDeals.length})`
                : isPl
                  ? `Zweryfikowane zniżki studenckie w: ${countryName} (${directoryDeals.length})`
                  : `Verified Student Deals Available in ${countryName} (${directoryDeals.length})`}
            </h2>
            <p className="mt-1 text-sm text-[#3F3F3F] dark:text-slate-300">
              {normalizedCountry === 'AU' || showAuDirectory
                ? t(
                    'Browse every verified local in-store offer across Sunshine Coast, Brisbane, Sydney, Melbourne & Australia.',
                    'Przeglądaj zweryfikowane oferty stacjonarne w Australii.',
                  )
                : isPl
                  ? `Wyświetlamy zniżki studenckie i kody online dostępne z Polski.`
                  : `Showing student discounts and online codes available when browsing from ${countryName}.`}
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            {normalizedCountry !== 'AU' && (
              <button
                type="button"
                onClick={() => setShowAuDirectory((prev) => !prev)}
                className="inline-flex items-center gap-1 rounded-full border border-slate-200 bg-white px-4 py-2 text-xs font-semibold text-[#181818] transition hover:border-[#741FA2] hover:text-[#741FA2] cursor-pointer dark:border-purple-900/60 dark:bg-[#231833] dark:text-slate-200"
              >
                <Compass className="h-3.5 w-3.5" />
                {showAuDirectory
                  ? isPl
                    ? `Wróć do ofert: ${countryName}`
                    : `Back to ${countryName} Deals`
                  : t(
                      'Browse Australian In-Store Directory (137)',
                      'Zobacz katalog zniżek w Australii (137)',
                    )}
              </button>
            )}
            <Link
              to={normalizedCountry === 'AU' ? '/brisbane-student-discounts/' : countryHubPath}
              className="inline-flex items-center gap-1 rounded-full border border-[#741FA2]/30 px-4 py-2 text-xs font-semibold text-[#741FA2] transition hover:bg-[#741FA2]/5 dark:text-purple-200"
            >
              {normalizedCountry === 'AU'
                ? 'Brisbane Student Discounts'
                : isPl
                  ? `Strona główna: ${countryName}`
                  : `Explore ${countryName} Hub`}
              <ChevronRight className="h-3.5 w-3.5" />
            </Link>
          </div>
        </div>
        <div className="mt-5 grid gap-3.5 sm:grid-cols-2 lg:grid-cols-3">
          {directoryDeals.map((item) => (
            <Link
              key={item.path}
              to={l(item.path)}
              className="swd-card-shadow group flex min-w-0 max-w-full items-center gap-3.5 overflow-hidden rounded-[9px] border border-white bg-white p-3.5 transition hover:-translate-y-0.5 hover:border-[#741FA2]/40 dark:border-purple-900/50 dark:bg-[#1B1226]"
            >
              <PartnerLogo
                name={item.brand}
                logoUrl={resolveBrandLogo(item.brand, item.logoUrl)}
                sizeClass="h-11 w-11"
                paddingClass="p-1.5"
              />
              <div className="min-w-0 flex-1">
                <span className="inline-block rounded-full bg-[#741FA2]/10 px-2 py-0.5 text-[10px] font-semibold text-[#741FA2] dark:bg-purple-500/20 dark:text-purple-200">
                  {tBadge(item.discountBadge)}
                </span>
                <h3 className="mt-0.5 truncate text-sm font-bold text-[#020202] group-hover:text-[#741FA2] dark:text-white">
                  {tDealTitle(item.title, item.brand)}
                </h3>
                <p className="truncate text-xs text-[#3F3F3F] dark:text-slate-400">
                  {item.location || (isPl ? `${countryName} i online` : `${countryName} & Online`)}
                </p>
              </div>
              <ChevronRight className="h-4 w-4 shrink-0 text-slate-400 group-hover:text-[#741FA2]" />
            </Link>
          ))}
        </div>
      </section>
    </div>
  );
}
