import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { ChevronRight, Search } from 'lucide-react';
import { getAllOnlineDeals, getAllUkDeals, type SitemapDealEntry } from '../data/sitemapCatalog';
import { PartnerLogo, resolveBrandLogo } from '../components/PartnerLogo';

const ALPHABET = ['#', ...'ABCDEFGHIJKLMNOPQRSTUVWXYZ'.split('')];

export default function BrandsPage() {
  const [selectedLetter, setSelectedLetter] = useState<string>('A');
  const [search, setSearch] = useState('');

  useEffect(() => {
    document.title = 'Brands A - Z | Student Wow Deals';
  }, []);

  const allBrands = useMemo(() => {
    return [...getAllOnlineDeals(), ...getAllUkDeals()].sort((a, b) =>
      a.brand.localeCompare(b.brand),
    );
  }, []);

  const grouped = useMemo(() => {
    const map: Record<string, SitemapDealEntry[]> = {};
    for (const item of allBrands) {
      const ch = item.brand.trim().charAt(0).toUpperCase();
      const letter = /^[A-Z]$/.test(ch) ? ch : '#';
      if (!map[letter]) map[letter] = [];
      map[letter].push(item);
    }
    return map;
  }, [allBrands]);

  const availableLetters = useMemo(() => new Set(Object.keys(grouped)), [grouped]);

  const displayedBrands = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (q) {
      return allBrands.filter(
        (b) => b.brand.toLowerCase().includes(q) || b.title.toLowerCase().includes(q),
      );
    }
    return grouped[selectedLetter] ?? [];
  }, [allBrands, grouped, selectedLetter, search]);

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
      <div className="flex flex-col gap-4 border-b border-slate-200/80 pb-6 sm:flex-row sm:items-end sm:justify-between dark:border-purple-900/50">
        <div>
          <h1 className="text-3xl font-bold text-[#020202] sm:text-4xl dark:text-white">
            Brands A - Z
          </h1>
          <p className="mt-1 text-sm text-[#3F3F3F] dark:text-slate-300">
            Browse all {allBrands.length.toLocaleString()} verified student discount brand pages alphabetically.
          </p>
        </div>

        <div className="relative w-full sm:w-80">
          <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder={`Search ${allBrands.length} brands...`}
            aria-label="Search brands A to Z"
            className="h-10 w-full rounded-full border border-[#A2A2A2]/35 bg-white pl-10 pr-4 text-sm text-[#181818] focus:border-[#741FA2] focus:outline-none dark:border-purple-900/60 dark:bg-[#1B1226] dark:text-white"
          />
        </div>
      </div>

      {/* A-Z Letter Pill Selector */}
      <div className="mt-6 flex flex-wrap gap-1.5" role="radiogroup" aria-label="Filter by letter">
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
              className={`flex h-10 w-10 items-center justify-center rounded-[8px] border text-sm font-semibold transition ${
                active
                  ? 'border-[#741FA2] bg-[#741FA2] text-white'
                  : hasBrands
                    ? 'border-[#A2A2A2]/30 bg-white text-black hover:border-[#741FA2] hover:text-[#741FA2] cursor-pointer dark:border-purple-900/60 dark:bg-[#1B1226] dark:text-slate-200'
                    : 'border-slate-200/60 bg-slate-100/70 text-slate-400 cursor-not-allowed dark:border-purple-950/40 dark:bg-[#120B1A] dark:text-slate-600'
              }`}
            >
              {letter}
            </button>
          );
        })}
      </div>

      <p className="mt-5 text-xs font-medium text-[#3F3F3F] dark:text-slate-400">
        {search
          ? `Showing ${displayedBrands.length} matching brands`
          : `Showing ${displayedBrands.length} brands starting with "${selectedLetter}"`}
      </p>

      {/* 4-Column White Brand Cards Grid linking to exact /discounts/:slug & /uk/:slug pages */}
      <div className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {displayedBrands.map((brand) => (
          <Link
            key={brand.path}
            to={brand.path}
            className="swd-card-shadow group flex flex-col justify-between rounded-[9px] border border-white bg-white p-5 transition hover:-translate-y-0.5 hover:border-[#741FA2]/40 dark:border-purple-900/50 dark:bg-[#1B1226]"
          >
            <div className="flex items-start gap-3.5">
              <PartnerLogo
                name={brand.brand}
                logoUrl={resolveBrandLogo(brand.brand, brand.logoUrl)}
                sizeClass="h-11 w-11"
                paddingClass="p-1.5"
              />
              <div className="min-w-0 flex-1">
                <span className="inline-block rounded-full bg-[#741FA2]/10 px-2.5 py-0.5 text-[11px] font-semibold text-[#741FA2] dark:text-purple-200">
                  {brand.discountBadge}
                </span>
                <h2 className="mt-1.5 truncate text-base font-bold text-[#020202] group-hover:text-[#741FA2] dark:text-white">
                  {brand.brand}
                </h2>
                <p className="mt-0.5 line-clamp-1 text-xs text-[#3F3F3F] dark:text-slate-400">
                  {brand.title}
                </p>
              </div>
            </div>
            <span className="mt-4 inline-flex items-center gap-1 text-xs font-bold uppercase tracking-wider text-[#741FA2] group-hover:text-[#54366D] dark:text-purple-300">
              View Deal Page
              <ChevronRight className="h-4 w-4" />
            </span>
          </Link>
        ))}
      </div>
    </div>
  );
}
