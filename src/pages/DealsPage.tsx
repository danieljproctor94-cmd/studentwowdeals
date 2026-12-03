import { useDeferredValue, useMemo, useState } from 'react';
import { Link, useParams, useSearchParams } from 'react-router-dom';
import { Filter, RotateCcw, Search, SlidersHorizontal } from 'lucide-react';
import { CATEGORIES, DEALS } from '../data/deals';
import type { CategoryId, DealType } from '../types/deal';
import { DealCard } from '../components/DealCard';

type SortOption = 'popular' | 'highest' | 'expiring';

export default function DealsPage() {
  const { category } = useParams<{ category?: string }>();
  const [searchParams, setSearchParams] = useSearchParams();
  const initialQuery = searchParams.get('q') ?? '';

  const [query, setQuery] = useState(initialQuery);
  const [dealType, setDealType] = useState<DealType | 'all'>('all');
  const [sortBy, setSortBy] = useState<SortOption>('popular');

  const deferredQuery = useDeferredValue(query.trim().toLowerCase());

  const activeCategory = CATEGORIES.find((c) => c.id === category);

  const filteredDeals = useMemo(() => {
    const list = DEALS.filter((deal) => {
      if (activeCategory && deal.category !== (activeCategory.id as CategoryId)) {
        return false;
      }
      if (dealType !== 'all' && deal.type !== dealType) {
        return false;
      }
      if (!deferredQuery) return true;
      return (
        deal.brand.toLowerCase().includes(deferredQuery) ||
        deal.title.toLowerCase().includes(deferredQuery) ||
        deal.subtitle.toLowerCase().includes(deferredQuery) ||
        deal.category.toLowerCase().includes(deferredQuery) ||
        (deal.code?.toLowerCase().includes(deferredQuery) ?? false)
      );
    });

    return [...list].sort((a, b) => {
      if (sortBy === 'highest') return b.discountValue - a.discountValue;
      if (sortBy === 'expiring') return a.expiresInDays - b.expiresInDays;
      return b.verifiedCount - a.verifiedCount;
    });
  }, [activeCategory, dealType, deferredQuery, sortBy]);

  const handleQueryChange = (value: string) => {
    setQuery(value);
    if (value.trim()) {
      setSearchParams({ q: value }, { replace: true });
    } else {
      setSearchParams({}, { replace: true });
    }
  };

  const resetFilters = () => {
    setQuery('');
    setDealType('all');
    setSortBy('popular');
    setSearchParams({}, { replace: true });
  };

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
      {/* Header */}
      <div className="flex flex-col gap-4 border-b border-slate-200/80 pb-6 dark:border-purple-900/50 md:flex-row md:items-end md:justify-between">
        <div>
          <p className="text-xs font-bold uppercase tracking-wider text-[#741FA2] dark:text-purple-300">
            Student Wow Deals Directory
          </p>
          <h1 className="mt-1 text-3xl font-bold text-[#020202] dark:text-white">
            {activeCategory ? activeCategory.name : 'All Verified Student Deals'}
          </h1>
          <p className="mt-1 text-sm text-[#3F3F3F] dark:text-slate-300">
            {activeCategory
              ? activeCategory.description
              : 'Filter by brand, offer type, or highest discount — instant zero-lag search.'}
          </p>
        </div>

        <div className="text-sm font-medium text-[#3F3F3F] dark:text-slate-400">
          Showing <span className="font-bold text-[#741FA2] dark:text-purple-300">{filteredDeals.length}</span>{' '}
          {filteredDeals.length === 1 ? 'deal' : 'deals'}
        </div>
      </div>

      {/* Category Pills */}
      <div className="no-scrollbar mt-5 flex items-center gap-2 overflow-x-auto pb-1">
        <Link
          to="/deals"
          className={`shrink-0 rounded-[10px] border px-4 py-2 text-xs font-medium transition ${
            !activeCategory
              ? 'border-[#741FA2] bg-[#741FA2] text-white'
              : 'border-[#A2A2A2]/25 bg-white text-black hover:border-[#741FA2]/40 hover:text-[#741FA2] dark:border-purple-900/60 dark:bg-[#1B1226] dark:text-slate-200'
          }`}
        >
          All Categories
        </Link>
        {CATEGORIES.map((cat) => (
          <Link
            key={cat.id}
            to={`/deals/${cat.id}`}
            className={`shrink-0 rounded-[10px] border px-4 py-2 text-xs font-medium transition ${
              activeCategory?.id === cat.id
                ? 'border-[#741FA2] bg-[#741FA2] text-white'
                : 'border-[#A2A2A2]/25 bg-white text-black hover:border-[#741FA2]/40 hover:text-[#741FA2] dark:border-purple-900/60 dark:bg-[#1B1226] dark:text-slate-200'
            }`}
          >
            {cat.name}
          </Link>
        ))}
      </div>

      {/* Filter Bar */}
      <div className="swd-card-shadow mt-5 grid gap-3 rounded-[9px] bg-white p-4 sm:grid-cols-2 lg:grid-cols-4 dark:border dark:border-purple-900/50 dark:bg-[#1B1226]">
        <div className="relative sm:col-span-2">
          <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#3F3F3F] dark:text-slate-400" />
          <input
            type="search"
            value={query}
            onChange={(e) => handleQueryChange(e.target.value)}
            placeholder="Filter by brand, keyword, or promo code..."
            aria-label="Filter deals"
            className="h-10 w-full rounded-full border border-[#A2A2A2]/35 bg-[#FAFAFA] pl-10 pr-4 text-sm text-[#181818] focus:border-[#741FA2] focus:bg-white focus:outline-none dark:border-purple-900/60 dark:bg-[#120B1A] dark:text-white"
          />
        </div>

        <div className="relative flex items-center">
          <Filter className="pointer-events-none absolute left-3.5 h-4 w-4 text-[#741FA2] dark:text-purple-300" />
          <select
            value={dealType}
            onChange={(e) => setDealType(e.target.value as DealType | 'all')}
            aria-label="Filter by deal type"
            className="h-10 w-full rounded-full border border-[#A2A2A2]/35 bg-[#FAFAFA] pl-10 pr-3 text-sm font-medium text-[#181818] focus:border-[#741FA2] focus:outline-none dark:border-purple-900/60 dark:bg-[#120B1A] dark:text-slate-200"
          >
            <option value="all">All Offer Types</option>
            <option value="code">Student Codes</option>
            <option value="cashback">Cashback Deals</option>
            <option value="free-trial">Free Trials</option>
            <option value="exclusive">Student Exclusives</option>
          </select>
        </div>

        <div className="relative flex items-center">
          <SlidersHorizontal className="pointer-events-none absolute left-3.5 h-4 w-4 text-[#741FA2] dark:text-purple-300" />
          <select
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value as SortOption)}
            aria-label="Sort deals"
            className="h-10 w-full rounded-full border border-[#A2A2A2]/35 bg-[#FAFAFA] pl-10 pr-3 text-sm font-medium text-[#181818] focus:border-[#741FA2] focus:outline-none dark:border-purple-900/60 dark:bg-[#120B1A] dark:text-slate-200"
          >
            <option value="popular">Most Verified</option>
            <option value="highest">Highest Discount</option>
            <option value="expiring">Ending Soonest</option>
          </select>
        </div>
      </div>

      {/* Results Grid */}
      {filteredDeals.length > 0 ? (
        <div className="mt-7 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {filteredDeals.map((deal) => (
            <DealCard key={deal.id} deal={deal} />
          ))}
        </div>
      ) : (
        <div className="swd-card-shadow mt-10 rounded-[9px] bg-white p-12 text-center dark:border dark:border-purple-900/50 dark:bg-[#1B1226]">
          <p className="text-lg font-bold text-[#020202] dark:text-white">
            No matching student deals found
          </p>
          <p className="mt-1 text-sm text-[#3F3F3F] dark:text-slate-300">
            Try clearing your search filter or exploring all categories.
          </p>
          <button
            type="button"
            onClick={resetFilters}
            className="mt-5 inline-flex items-center gap-2 rounded-full bg-[#741FA2] px-6 py-2.5 text-sm font-medium text-white hover:bg-[#54366D] cursor-pointer"
          >
            <RotateCcw className="h-4 w-4" />
            Reset Filters
          </button>
        </div>
      )}
    </div>
  );
}
