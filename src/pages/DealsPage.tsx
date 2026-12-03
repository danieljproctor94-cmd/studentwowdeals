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
      <div className="flex flex-col gap-4 border-b border-slate-200 pb-6 dark:border-slate-800 md:flex-row md:items-end md:justify-between">
        <div>
          <p className="text-xs font-bold uppercase tracking-wider text-indigo-600 dark:text-indigo-400">
            Student Deals Directory
          </p>
          <h1 className="mt-1 text-3xl font-extrabold text-slate-900 dark:text-white">
            {activeCategory ? activeCategory.name : 'All Verified Student Deals'}
          </h1>
          <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
            {activeCategory
              ? activeCategory.description
              : 'Filter by brand, offer type, or highest discount — instant zero-lag search.'}
          </p>
        </div>

        <div className="text-sm font-semibold text-slate-500 dark:text-slate-400">
          Showing <span className="text-slate-900 dark:text-white">{filteredDeals.length}</span>{' '}
          {filteredDeals.length === 1 ? 'deal' : 'deals'}
        </div>
      </div>

      {/* Category Pills */}
      <div className="no-scrollbar mt-5 flex items-center gap-2 overflow-x-auto pb-1">
        <Link
          to="/deals"
          className={`shrink-0 rounded-full px-4 py-2 text-xs font-semibold transition ${
            !activeCategory
              ? 'bg-indigo-600 text-white shadow-xs'
              : 'border border-slate-200 bg-white text-slate-700 hover:border-indigo-300 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-300'
          }`}
        >
          All Categories
        </Link>
        {CATEGORIES.map((cat) => (
          <Link
            key={cat.id}
            to={`/deals/${cat.id}`}
            className={`shrink-0 rounded-full px-4 py-2 text-xs font-semibold transition ${
              activeCategory?.id === cat.id
                ? 'bg-indigo-600 text-white shadow-xs'
                : 'border border-slate-200 bg-white text-slate-700 hover:border-indigo-300 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-300'
            }`}
          >
            {cat.name}
          </Link>
        ))}
      </div>

      {/* Filter Bar */}
      <div className="mt-5 grid gap-3 rounded-2xl border border-slate-200 bg-white p-4 shadow-xs sm:grid-cols-2 lg:grid-cols-4 dark:border-slate-800 dark:bg-slate-900">
        <div className="relative sm:col-span-2">
          <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input
            type="search"
            value={query}
            onChange={(e) => handleQueryChange(e.target.value)}
            placeholder="Filter by brand, keyword, or promo code..."
            aria-label="Filter deals"
            className="h-10 w-full rounded-xl border border-slate-200 bg-slate-50 pl-10 pr-3 text-sm text-slate-900 focus:border-indigo-400 focus:bg-white focus:outline-none dark:border-slate-800 dark:bg-slate-950 dark:text-white"
          />
        </div>

        <div className="relative flex items-center">
          <Filter className="pointer-events-none absolute left-3 h-4 w-4 text-slate-400" />
          <select
            value={dealType}
            onChange={(e) => setDealType(e.target.value as DealType | 'all')}
            aria-label="Filter by deal type"
            className="h-10 w-full rounded-xl border border-slate-200 bg-slate-50 pl-9 pr-3 text-sm font-medium text-slate-800 focus:border-indigo-400 focus:outline-none dark:border-slate-800 dark:bg-slate-950 dark:text-slate-200"
          >
            <option value="all">All Offer Types</option>
            <option value="code">Promo Codes</option>
            <option value="cashback">Cashback Stack</option>
            <option value="free-trial">Free Trials</option>
            <option value="exclusive">Student Exclusives</option>
          </select>
        </div>

        <div className="relative flex items-center">
          <SlidersHorizontal className="pointer-events-none absolute left-3 h-4 w-4 text-slate-400" />
          <select
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value as SortOption)}
            aria-label="Sort deals"
            className="h-10 w-full rounded-xl border border-slate-200 bg-slate-50 pl-9 pr-3 text-sm font-medium text-slate-800 focus:border-indigo-400 focus:outline-none dark:border-slate-800 dark:bg-slate-950 dark:text-slate-200"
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
        <div className="mt-10 rounded-3xl border border-dashed border-slate-300 bg-white p-12 text-center dark:border-slate-700 dark:bg-slate-900">
          <p className="text-lg font-bold text-slate-900 dark:text-white">
            No matching student deals found
          </p>
          <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
            Try clearing your search filter or exploring all categories.
          </p>
          <button
            type="button"
            onClick={resetFilters}
            className="mt-5 inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-indigo-500 cursor-pointer"
          >
            <RotateCcw className="h-4 w-4" />
            Reset Filters
          </button>
        </div>
      )}
    </div>
  );
}
