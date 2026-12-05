import { useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { ChevronRight, RotateCcw, Search } from 'lucide-react';
import { CATEGORIES } from '../data/deals';
import type { SitemapDealEntry } from '../data/sitemapCatalog';
import { useCatalogDeals } from '../hooks/useCloudData';
import { useApp } from '../context/AppContext';
import { useLocale } from '../hooks/useLocale';
import { PartnerLogo, resolveBrandLogo } from '../components/PartnerLogo';
import { CountryFlag } from '../components/CountryFlag';
import { getCountryDisplayName, isDealAvailableInCountry } from '../lib/geoDeals';

const ALPHABET = ['ALL', '#', ...'ABCDEFGHIJKLMNOPQRSTUVWXYZ'.split('')];
const CATEGORY_NAME_BY_ID: Record<string, string> = Object.fromEntries(
  CATEGORIES.map((c) => [c.id, c.name]),
);

export default function BrandsPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const [selectedCategory, setSelectedCategory] = useState<string>(
    searchParams.get('category') ?? 'all',
  );
  const [selectedLetter, setSelectedLetter] = useState<string>(
    searchParams.get('category') ? 'ALL' : 'A',
  );
  const [search, setSearch] = useState(searchParams.get('q') ?? '');

  const { entries: catalogEntries } = useCatalogDeals();
  const { countryCode } = useApp();
  const { isPl, l, t, tCategory, tBadge } = useLocale();
  const activeCountryName = isPl && countryCode === 'PL' ? 'Polska' : getCountryDisplayName(countryCode);

  const allBrands = useMemo<SitemapDealEntry[]>(() => {
    return catalogEntries
      .filter((entry) => isDealAvailableInCountry(entry, countryCode))
      .sort((a, b) => a.brand.localeCompare(b.brand));
  }, [catalogEntries, countryCode]);

  const categoryCounts = useMemo(() => {
    const counts: Record<string, number> = { all: allBrands.length };
    for (const item of allBrands) {
      counts[item.category] = (counts[item.category] ?? 0) + 1;
    }
    return counts;
  }, [allBrands]);

  // Filter by category and search first
  const categoryFiltered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return allBrands.filter((b) => {
      if (selectedCategory !== 'all' && b.category !== selectedCategory) return false;
      if (!q) return true;
      return (
        b.brand.toLowerCase().includes(q) ||
        b.title.toLowerCase().includes(q) ||
        (b.location?.toLowerCase().includes(q) ?? false)
      );
    });
  }, [allBrands, selectedCategory, search]);

  const availableLetters = useMemo(() => {
    const set = new Set<string>(['ALL']);
    for (const item of categoryFiltered) {
      const ch = item.brand.trim().charAt(0).toUpperCase();
      set.add(/^[A-Z]$/.test(ch) ? ch : '#');
    }
    return set;
  }, [categoryFiltered]);

  const displayedBrands = useMemo(() => {
    if (search.trim() || selectedLetter === 'ALL') {
      return categoryFiltered;
    }
    return categoryFiltered.filter((item) => {
      const ch = item.brand.trim().charAt(0).toUpperCase();
      const letter = /^[A-Z]$/.test(ch) ? ch : '#';
      return letter === selectedLetter;
    });
  }, [categoryFiltered, selectedLetter, search]);

  const syncParams = (cat: string, q: string) => {
    const next: Record<string, string> = {};
    if (cat !== 'all') next.category = cat;
    if (q.trim()) next.q = q;
    setSearchParams(next, { replace: true });
  };

  const handleCategoryChange = (cat: string) => {
    setSelectedCategory(cat);
    setSelectedLetter('ALL');
    syncParams(cat, search);
  };

  const resetAll = () => {
    setSelectedCategory('all');
    setSelectedLetter('A');
    setSearch('');
    setSearchParams({}, { replace: true });
  };

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
      <div className="flex flex-col gap-4 border-b border-slate-200/80 pb-6 sm:flex-row sm:items-end sm:justify-between dark:border-purple-900/50">
        <div>
          <div className="flex flex-wrap items-center gap-2.5">
            <h1 className="text-3xl font-bold text-[#020202] sm:text-4xl dark:text-white">
              {t('Brands A - Z', 'Marki A - Z')}
            </h1>
            <Link
              to={l('/country-list')}
              className="inline-flex items-center gap-1.5 rounded-full border border-[#741FA2]/25 bg-[#741FA2]/[0.06] px-3 py-1 text-xs font-semibold text-[#741FA2] transition hover:bg-[#741FA2]/12 dark:border-purple-500/35 dark:bg-purple-500/15 dark:text-purple-200"
            >
              <CountryFlag code={countryCode} className="h-4 w-4" />
              <span>{isPl ? `${activeCountryName} i świat` : `${activeCountryName} & Global`}</span>
            </Link>
          </div>
          <p className="mt-1 text-sm text-[#3F3F3F] dark:text-slate-300">
            {isPl
              ? `Przeglądaj i filtruj wszystkie ${allBrands.length.toLocaleString()} marek ze zniżkami studenckimi dostępnych w Polsce i online według kategorii lub litery.`
              : `Browse and filter all ${allBrands.length.toLocaleString()} student discount brands available in ${activeCountryName} & globally by category or letter.`}
          </p>
        </div>

        <div className="relative w-full sm:w-80">
          <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input
            type="search"
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              syncParams(selectedCategory, e.target.value);
            }}
            placeholder={
              isPl
                ? `Szukaj wśród ${allBrands.length} marek...`
                : `Search ${allBrands.length} brands...`
            }
            aria-label={t('Search brands A to Z', 'Szukaj marek od A do Z')}
            className="h-10 w-full rounded-full border border-[#A2A2A2]/35 bg-white pl-10 pr-4 text-sm text-[#181818] focus:border-[#741FA2] focus:outline-none dark:border-purple-900/60 dark:bg-[#1B1226] dark:text-white"
          />
        </div>
      </div>

      {/* Category Filter Pills */}
      <div className="mt-5 flex flex-wrap items-center gap-2">
        <button
          type="button"
          onClick={() => handleCategoryChange('all')}
          className={`inline-flex items-center gap-1.5 rounded-full px-4 py-1.5 text-xs font-semibold transition cursor-pointer ${
            selectedCategory === 'all'
              ? 'bg-[#741FA2] text-white shadow-xs'
              : 'border border-slate-200 bg-white text-[#181818] hover:border-[#741FA2] hover:text-[#741FA2] dark:border-purple-900/60 dark:bg-[#1B1226] dark:text-slate-200'
          }`}
        >
          {t('All Categories', 'Wszystkie kategorie')}
          <span className={selectedCategory === 'all' ? 'text-white/80' : 'text-slate-400'}>
            ({categoryCounts.all})
          </span>
        </button>
        {CATEGORIES.map((cat) => {
          const active = selectedCategory === cat.id;
          return (
            <button
              key={cat.id}
              type="button"
              onClick={() => handleCategoryChange(cat.id)}
              className={`inline-flex items-center gap-1.5 rounded-full px-4 py-1.5 text-xs font-semibold transition cursor-pointer ${
                active
                  ? 'bg-[#741FA2] text-white shadow-xs'
                  : 'border border-slate-200 bg-white text-[#181818] hover:border-[#741FA2] hover:text-[#741FA2] dark:border-purple-900/60 dark:bg-[#1B1226] dark:text-slate-200'
              }`}
            >
              {tCategory(cat.id, cat.name)}
              <span className={active ? 'text-white/80' : 'text-slate-400'}>
                ({categoryCounts[cat.id] ?? 0})
              </span>
            </button>
          );
        })}
        {(selectedCategory !== 'all' || search) && (
          <button
            type="button"
            onClick={resetAll}
            className="inline-flex items-center gap-1 text-xs font-semibold text-[#741FA2] hover:underline cursor-pointer dark:text-purple-300"
          >
            <RotateCcw className="h-3 w-3" />
            {t('Reset', 'Wyczyść')}
          </button>
        )}
      </div>

      {/* A-Z Letter Pill Selector */}
      <div className="mt-5 flex flex-wrap gap-1.5" role="radiogroup" aria-label={t('Filter by letter', 'Filtruj po literze')}>
        {ALPHABET.map((letter) => {
          const hasBrands = availableLetters.has(letter);
          const active = !search && selectedLetter === letter;
          return (
            <button
              key={letter}
              type="button"
              disabled={!hasBrands}
              onClick={() => {
                setSearch('');
                setSelectedLetter(letter);
              }}
              className={`flex h-9 min-w-9 items-center justify-center rounded-[8px] border px-2 text-xs font-semibold transition ${
                active
                  ? 'border-[#741FA2] bg-[#741FA2] text-white'
                  : hasBrands
                    ? 'border-[#A2A2A2]/30 bg-white text-black hover:border-[#741FA2] hover:text-[#741FA2] cursor-pointer dark:border-purple-900/60 dark:bg-[#1B1226] dark:text-slate-200'
                    : 'border-slate-200/60 bg-slate-100/70 text-slate-400 cursor-not-allowed dark:border-purple-950/40 dark:bg-[#120B1A] dark:text-slate-600'
              }`}
            >
              {letter === 'ALL' && isPl ? 'WSZ' : letter}
            </button>
          );
        })}
      </div>

      <p className="mt-5 text-xs font-medium text-[#3F3F3F] dark:text-slate-400">
        {isPl ? (
          <>
            Wyświetlono <strong>{displayedBrands.length}</strong> marek
            {selectedCategory !== 'all'
              ? ` w kategorii ${tCategory(selectedCategory, CATEGORY_NAME_BY_ID[selectedCategory])}`
              : ''}
            {!search && selectedLetter !== 'ALL' ? ` na literę „${selectedLetter}”` : ''}
          </>
        ) : (
          <>
            Showing <strong>{displayedBrands.length}</strong> brand
            {displayedBrands.length === 1 ? '' : 's'}
            {selectedCategory !== 'all' ? ` in ${CATEGORY_NAME_BY_ID[selectedCategory]}` : ''}
            {!search && selectedLetter !== 'ALL' ? ` starting with "${selectedLetter}"` : ''}
          </>
        )}
      </p>

      {/* 4-Column White Brand Cards Grid */}
      <div className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {displayedBrands.map((brand) => (
          <Link
            key={brand.path}
            to={l(brand.path)}
            className="swd-card-shadow group flex min-w-0 max-w-full flex-col justify-between overflow-hidden rounded-[9px] border border-white bg-white p-5 transition hover:-translate-y-0.5 hover:border-[#741FA2]/40 dark:border-purple-900/50 dark:bg-[#1B1226]"
          >
            <div className="flex items-start gap-3.5">
              <PartnerLogo
                name={brand.brand}
                logoUrl={resolveBrandLogo(brand.brand, brand.logoUrl)}
                sizeClass="h-11 w-11"
                paddingClass="p-1.5"
              />
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-1.5">
                  <span className="inline-block rounded-full bg-[#741FA2]/10 px-2 py-0.5 text-[10px] font-semibold text-[#741FA2] dark:text-purple-200">
                    {tBadge(brand.discountBadge)}
                  </span>
                  <span className="text-[10px] font-medium text-slate-500 dark:text-slate-400">
                    {tCategory(brand.category, CATEGORY_NAME_BY_ID[brand.category])}
                  </span>
                </div>
                <h2 className="mt-1.5 truncate text-base font-bold text-[#020202] group-hover:text-[#741FA2] dark:text-white">
                  {brand.brand}
                </h2>
                <p className="mt-0.5 line-clamp-1 text-xs text-[#3F3F3F] dark:text-slate-400">
                  {brand.location ?? brand.title}
                </p>
              </div>
            </div>

            <div className="mt-4 flex items-center justify-end border-t border-slate-100 pt-3 dark:border-purple-900/40">
              <span className="inline-flex items-center gap-0.5 text-xs font-bold uppercase tracking-wider text-[#741FA2] group-hover:text-[#54366D] dark:text-purple-300">
                {t('View', 'Zobacz')}
                <ChevronRight className="h-3.5 w-3.5" />
              </span>
            </div>
          </Link>
        ))}
      </div>
    </div>
  );
}
