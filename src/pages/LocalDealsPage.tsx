import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ChevronRight,
  MapPin,
  Navigation,
  Phone,
  RotateCcw,
  Search,
  SlidersHorizontal,
} from 'lucide-react';
import { useLocalListings } from '../hooks/useCloudData';
import { getAllLocalDeals } from '../data/sitemapCatalog';
import { PartnerLogo } from '../components/PartnerLogo';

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

export default function LocalDealsPage() {
  const { listings } = useLocalListings();
  const [tab, setTab] = useState<'deals' | 'events' | 'rent'>('deals');
  const [locationQuery, setLocationQuery] = useState('');
  const [keyword, setKeyword] = useState('');
  const [selectedCategories, setSelectedCategories] = useState<string[]>([]);
  const [activePinId, setActivePinId] = useState<string>('loc-auszoo');

  const toggleCategory = (cat: string) => {
    setSelectedCategories((prev) =>
      prev.includes(cat) ? prev.filter((c) => c !== cat) : [...prev, cat],
    );
  };

  const resetFilters = () => {
    setLocationQuery('');
    setKeyword('');
    setSelectedCategories([]);
  };

  const filtered = useMemo(() => {
    const loc = locationQuery.trim().toLowerCase();
    const q = keyword.trim().toLowerCase();
    return listings.filter((item) => {
      if (item.listingType !== tab) return false;
      if (selectedCategories.length > 0 && !selectedCategories.includes(item.category)) {
        return false;
      }
      if (loc && !item.location.toLowerCase().includes(loc) && !item.country.toLowerCase().includes(loc)) {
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
  }, [listings, tab, locationQuery, keyword, selectedCategories]);

  const activeListing =
    filtered.find((item) => item.id === activePinId) ?? filtered[0] ?? null;

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
      {/* Sub-header tabs: Deals / Events / Rent */}
      <div className="swd-card-shadow flex flex-col gap-4 rounded-[9px] bg-white p-5 sm:flex-row sm:items-center sm:justify-between dark:border dark:border-purple-900/50 dark:bg-[#1B1226]">
        <div>
          <p className="text-xs font-bold uppercase tracking-wider text-[#741FA2] dark:text-purple-300">
            Local Deal Finder
          </p>
          <h1 className="mt-0.5 text-2xl font-bold text-[#020202] dark:text-white">
            What are you looking for?
          </h1>
        </div>

        <div className="flex items-center gap-2">
          {(
            [
              { id: 'deals', label: 'Deals' },
              { id: 'events', label: 'Events' },
              { id: 'rent', label: 'Rent' },
            ] as const
          ).map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => setTab(item.id)}
              className={`rounded-full px-5 py-2 text-sm font-medium transition cursor-pointer ${
                tab === item.id
                  ? 'bg-[#741FA2] text-white shadow-xs'
                  : 'border border-[#A2A2A2]/30 bg-white text-[#181818] hover:border-[#741FA2] hover:text-[#741FA2] dark:border-purple-900/60 dark:bg-[#231833] dark:text-slate-200'
              }`}
            >
              {item.label}
            </button>
          ))}
        </div>
      </div>

      {/* 3-Column Split Layout: Filters | Results Feed | Interactive Map */}
      <div className="mt-6 grid gap-6 lg:grid-cols-12">
        {/* Left Filter Sidebar */}
        <aside className="lg:col-span-3">
          <div className="swd-card-shadow rounded-[9px] bg-white p-5 dark:border dark:border-purple-900/50 dark:bg-[#1B1226]">
            <div className="flex items-center justify-between border-b border-slate-200/80 pb-3 dark:border-purple-900/50">
              <span className="inline-flex items-center gap-1.5 text-sm font-bold text-[#020202] dark:text-white">
                <SlidersHorizontal className="h-4 w-4 text-[#741FA2]" />
                Filters
              </span>
              <button
                type="button"
                onClick={resetFilters}
                className="inline-flex items-center gap-1 text-xs font-medium text-[#741FA2] hover:underline cursor-pointer dark:text-purple-300"
              >
                <RotateCcw className="h-3.5 w-3.5" />
                Reset Filters
              </button>
            </div>

            <div className="mt-4 space-y-4">
              <div>
                <label className="block text-xs font-semibold text-[#181818] dark:text-slate-200">
                  Your current location
                </label>
                <div className="relative mt-1.5">
                  <Navigation className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#741FA2]" />
                  <input
                    type="text"
                    value={locationQuery}
                    onChange={(e) => setLocationQuery(e.target.value)}
                    placeholder="Brisbane, Sydney, Sippy Downs..."
                    className="h-10 w-full rounded-[8px] border border-[#A2A2A2]/35 bg-[#FAFAFA] pl-9 pr-3 text-sm text-[#181818] focus:border-[#741FA2] focus:bg-white focus:outline-none dark:border-purple-900/60 dark:bg-[#120B1A] dark:text-white"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#181818] dark:text-slate-200">
                  Searching for a specific deal?
                </label>
                <div className="relative mt-1.5">
                  <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                  <input
                    type="search"
                    value={keyword}
                    onChange={(e) => setKeyword(e.target.value)}
                    placeholder="Burgers, cinema, gym..."
                    className="h-10 w-full rounded-[8px] border border-[#A2A2A2]/35 bg-[#FAFAFA] pl-9 pr-3 text-sm text-[#181818] focus:border-[#741FA2] focus:bg-white focus:outline-none dark:border-purple-900/60 dark:bg-[#120B1A] dark:text-white"
                  />
                </div>
              </div>

              <div>
                <p className="text-xs font-semibold text-[#181818] dark:text-slate-200">Categories</p>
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
                      <span>{cat}</span>
                    </label>
                  ))}
                </div>
              </div>

              <Link
                to="/add-listing"
                className="block w-full rounded-full bg-[#741FA2] px-4 py-2.5 text-center text-sm font-medium text-white transition hover:bg-[#54366D]"
              >
                + Add a local deal
              </Link>
            </div>
          </div>
        </aside>

        {/* Center Results Feed */}
        <div className="space-y-4 lg:col-span-5">
          <div className="flex items-center justify-between text-sm text-[#3F3F3F] dark:text-slate-300">
            <span>
              Showing <strong className="text-[#020202] dark:text-white">{filtered.length}</strong>{' '}
              local {tab}
            </span>
            <span className="text-xs font-medium text-[#741FA2] dark:text-purple-300">
              Order by: Latest
            </span>
          </div>

          {filtered.length > 0 ? (
            filtered.map((item) => {
              const selected = activeListing?.id === item.id;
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
                      alt={item.title}
                      loading="lazy"
                      decoding="async"
                      className="h-full w-full object-cover"
                    />
                    <span className="absolute left-3 top-3 rounded-full bg-[#741FA2] px-3 py-1 text-xs font-semibold text-white">
                      {item.badge}
                    </span>
                    <span className="absolute right-3 top-3 rounded-full bg-white/95 px-2.5 py-0.5 text-xs font-medium text-[#181818]">
                      {item.category}
                    </span>
                  </div>
                  <div className="p-4">
                    <p className="text-xs font-semibold text-[#741FA2] dark:text-purple-300">
                      {item.brand}
                    </p>
                    <h2 className="mt-0.5 text-lg font-bold text-[#040C06] dark:text-white">
                      {item.title}
                    </h2>
                    <p className="mt-1.5 text-sm leading-relaxed text-[#3F3F3F] dark:text-slate-300">
                      {item.excerpt}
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
              <p className="font-bold text-[#020202] dark:text-white">No local listings matched</p>
              <button
                type="button"
                onClick={resetFilters}
                className="mt-4 rounded-full bg-[#741FA2] px-5 py-2 text-sm font-medium text-white cursor-pointer"
              >
                Reset Filters
              </button>
            </div>
          )}
        </div>

        {/* Right Interactive Pin Map Panel */}
        <div className="lg:col-span-4">
          <div className="swd-card-shadow sticky top-36 overflow-hidden rounded-[9px] border border-white bg-white dark:border-purple-900/50 dark:bg-[#1B1226]">
            <div className="flex items-center justify-between border-b border-slate-200/80 px-4 py-3 dark:border-purple-900/50">
              <span className="inline-flex items-center gap-1.5 text-sm font-bold text-[#020202] dark:text-white">
                <MapPin className="h-4 w-4 text-[#741FA2]" />
                Interactive Local Map
              </span>
              <span className="rounded-full bg-[#741FA2]/10 px-2.5 py-0.5 text-xs font-semibold text-[#741FA2] dark:text-purple-200">
                {filtered.length} pins
              </span>
            </div>

            {/* Clean interactive stylized map canvas with clickable purple pins */}
            <div className="relative h-80 w-full overflow-hidden bg-gradient-to-br from-[#F3E8FF] via-[#FAFAFA] to-[#E0F7FA] dark:from-[#231833] dark:via-[#1B1226] dark:to-[#120B1A]">
              <svg
                className="pointer-events-none absolute inset-0 h-full w-full opacity-35"
                xmlns="http://www.w3.org/2000/svg"
              >
                <defs>
                  <pattern id="map-grid" width="32" height="32" patternUnits="userSpaceOnUse">
                    <path d="M 32 0 L 0 0 0 32" fill="none" stroke="#741FA2" strokeWidth="0.6" />
                  </pattern>
                </defs>
                <rect width="100%" height="100%" fill="url(#map-grid)" />
              </svg>

              {filtered.map((item, idx) => {
                const isSelected = activeListing?.id === item.id;
                const top = `${18 + ((idx * 19) % 62)}%`;
                const left = `${16 + ((idx * 27) % 66)}%`;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => setActivePinId(item.id)}
                    style={{ top, left }}
                    className={`absolute -translate-x-1/2 -translate-y-1/2 rounded-full px-3 py-1 text-xs font-bold shadow-md transition cursor-pointer ${
                      isSelected
                        ? 'z-20 scale-110 bg-[#741FA2] text-white ring-4 ring-[#00E5FF]/50'
                        : 'z-10 bg-white text-[#741FA2] hover:bg-[#741FA2] hover:text-white'
                    }`}
                  >
                    {item.badge}
                  </button>
                );
              })}
            </div>

            {activeListing && (
              <div className="p-4">
                <p className="text-xs font-semibold text-[#741FA2] dark:text-purple-300">
                  Selected Location
                </p>
                <h3 className="mt-0.5 text-base font-bold text-[#020202] dark:text-white">
                  {activeListing.title}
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
                    View Offer Details
                  </a>
                ) : (
                  <Link
                    to={activeListing.url}
                    className="mt-3 inline-flex w-full items-center justify-center rounded-full bg-[#741FA2] px-4 py-2 text-sm font-medium text-white transition hover:bg-[#54366D]"
                  >
                    Explore Offer
                  </Link>
                )}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Complete Directory of All 137 Local In-Store Deal Pages (/discount/:slug) */}
      <section className="mt-14 border-t border-slate-200/80 pt-10 dark:border-purple-900/50">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-2xl font-bold text-[#020202] dark:text-white">
              All Local Student Deal Pages ({getAllLocalDeals().length})
            </h2>
            <p className="mt-1 text-sm text-[#3F3F3F] dark:text-slate-300">
              Browse every verified local in-store offer across Sunshine Coast, Brisbane, Australia &amp; global student hubs.
            </p>
          </div>
          <Link
            to="/brisbane-student-discounts"
            className="inline-flex items-center gap-1 rounded-full border border-[#741FA2]/30 px-4 py-2 text-xs font-semibold text-[#741FA2] transition hover:bg-[#741FA2]/5 dark:text-purple-200"
          >
            Brisbane Student Discounts
            <ChevronRight className="h-3.5 w-3.5" />
          </Link>
        </div>
        <div className="mt-5 grid gap-3.5 sm:grid-cols-2 lg:grid-cols-3">
          {getAllLocalDeals()
            .filter((item) => {
              const q = keyword.trim().toLowerCase();
              const loc = locationQuery.trim().toLowerCase();
              const matchQ =
                !q ||
                item.title.toLowerCase().includes(q) ||
                item.brand.toLowerCase().includes(q) ||
                (item.location?.toLowerCase().includes(q) ?? false);
              const matchLoc = !loc || (item.location?.toLowerCase().includes(loc) ?? false);
              return matchQ && matchLoc;
            })
            .map((item) => (
              <Link
                key={item.path}
                to={item.path}
                className="swd-card-shadow group flex items-center gap-3.5 rounded-[9px] border border-white bg-white p-3.5 transition hover:-translate-y-0.5 hover:border-[#741FA2]/40 dark:border-purple-900/50 dark:bg-[#1B1226]"
              >
                <PartnerLogo name={item.brand} sizeClass="h-11 w-11" paddingClass="p-1.5" />
                <div className="min-w-0 flex-1">
                  <span className="inline-block rounded-full bg-[#741FA2]/10 px-2 py-0.5 text-[10px] font-semibold text-[#741FA2] dark:text-purple-200">
                    {item.discountBadge}
                  </span>
                  <h3 className="mt-0.5 truncate text-sm font-bold text-[#020202] group-hover:text-[#741FA2] dark:text-white">
                    {item.title}
                  </h3>
                  {item.location && (
                    <p className="truncate text-xs text-[#3F3F3F] dark:text-slate-400">
                      {item.location}
                    </p>
                  )}
                </div>
                <ChevronRight className="h-4 w-4 shrink-0 text-slate-400 group-hover:text-[#741FA2]" />
              </Link>
            ))}
        </div>
      </section>
    </div>
  );
}
