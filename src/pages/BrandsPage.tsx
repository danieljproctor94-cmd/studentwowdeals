import { useMemo, useState } from 'react';
import { ChevronRight, Search } from 'lucide-react';
import { useBrandsAZ, useDeals } from '../hooks/useCloudData';
import { useApp } from '../context/AppContext';

const ALPHABET = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ'.split('');

export default function BrandsPage() {
  const { openDealModal } = useApp();
  const { brands } = useBrandsAZ();
  const { deals } = useDeals();
  const [selectedLetter, setSelectedLetter] = useState<string>('A');
  const [search, setSearch] = useState('');

  const availableLetters = useMemo(() => new Set(Object.keys(brands)), [brands]);

  const displayedBrands = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (q) {
      return Object.values(brands)
        .flat()
        .filter((b) => b.name.toLowerCase().includes(q));
    }
    return brands[selectedLetter] ?? [];
  }, [brands, selectedLetter, search]);

  const handleOpenBrand = (slug: string) => {
    const matched = deals.find((d) => d.slug === slug) ?? deals[0];
    if (matched) openDealModal(matched);
  };

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
      <div className="flex flex-col gap-4 border-b border-slate-200/80 pb-6 sm:flex-row sm:items-end sm:justify-between dark:border-purple-900/50">
        <div>
          <h1 className="text-3xl font-bold text-[#020202] sm:text-4xl dark:text-white">
            Brands A - Z
          </h1>
          <p className="mt-1 text-sm text-[#3F3F3F] dark:text-slate-300">
            Browse verified student discounts alphabetically across hundreds of global and local brands.
          </p>
        </div>

        <div className="relative w-full sm:w-72">
          <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Find a brand..."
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

      {/* 4-Column White Brand Cards Grid */}
      <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {displayedBrands.map((brand) => (
          <div
            key={brand.name}
            className="swd-card-shadow flex flex-col justify-between rounded-[9px] border border-white bg-white p-5 transition hover:-translate-y-0.5 hover:border-[#741FA2]/40 dark:border-purple-900/50 dark:bg-[#1B1226]"
          >
            <div>
              <span className="inline-block rounded-full bg-[#741FA2]/10 px-2.5 py-0.5 text-xs font-semibold text-[#741FA2] dark:text-purple-200">
                {brand.discount}
              </span>
              <h2 className="mt-2.5 text-base font-bold text-[#020202] dark:text-white">
                {brand.name}
              </h2>
            </div>
            <button
              type="button"
              onClick={() => handleOpenBrand(brand.slug)}
              className="mt-4 inline-flex items-center gap-1 text-xs font-bold uppercase tracking-wider text-[#741FA2] hover:text-[#54366D] cursor-pointer dark:text-purple-300"
            >
              View Deal
              <ChevronRight className="h-4 w-4" />
            </button>
          </div>
        ))}
      </div>
    </div>
  );
}
