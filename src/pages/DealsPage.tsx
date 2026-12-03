import { useDeferredValue, useEffect, useMemo, useState } from 'react';
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom';
import {
  ChevronDown,
  ChevronRight,
  Filter,
  Flame,
  MapPin,
  RotateCcw,
  SlidersHorizontal,
  Tag,
  X,
} from 'lucide-react';
import { CATEGORIES } from '../data/deals';
import { DISCOUNT_FAQS, MORE_BRANDS } from '../data/siteData';
import {
  getAllCatalogDeals,
  getCategoryTags,
  type SitemapDealEntry,
} from '../data/sitemapCatalog';
import { useCountries, useDeals } from '../hooks/useCloudData';
import type { CategoryId, DealType } from '../types/deal';
import { DealCard } from '../components/DealCard';
import { BrandSearchInput } from '../components/BrandSearchInput';
import { PartnerLogo, resolveBrandLogo } from '../components/PartnerLogo';
import { getCountryPath, getDealPath } from '../lib/routes';

type SortOption = 'popular' | 'highest' | 'expiring';

const MORE_BRAND_PATHS: Record<string, string> = {
  Emirates: '/discounts/emirates-student-discount',
  Ettika: '/discounts/ettika-student-discount-code',
  ASUS: '/discounts/asus-student-discount',
  Athleta: '/discounts/athleta-student-discount',
  'Rosetta Stone': '/discounts/rosetta-stone-student-discount',
  Grammarly: '/discounts/grammarly-student-discount',
  PrettyLittleThing: '/discounts/prettylittlething',
  Vans: '/discounts/vans-student-discount-code',
  'Culture Kings': '/discounts/culture-kings-student-discount',
  Shefit: '/discounts/shefit-student-discount',
  Myprotein: '/discounts/myprotein',
  "Victoria's Secret": '/discounts/victorias-secret-student-discount',
  Greyhound: '/discounts/greyhound-student-discount',
  'White Fox': '/discounts/white-fox-student-discount',
  'Hydro Flask': '/discounts/hydro-flask-student-discount',
  'Yours Clothing': '/discounts/yours-clothing-student-discount',
  'Home Depot': '/discounts/the-home-depot-student-discount',
  Instacart: '/discounts/instacart-student-discount',
  'Steve Madden': '/discounts/steve-madden-student-discount',
  'Rally House': '/discounts/rally-house-student-discount',
  boohoo: '/discounts/boohooman-student-discount-code',
  'The North Face': '/discounts/the-north-face-student-discount',
  HOKA: '/discounts/hoka-student-discount-code',
  Everlane: '/discounts/everlane-student-discount',
};

const CATEGORY_NAME_BY_ID: Record<string, string> = Object.fromEntries(
  CATEGORIES.map((c) => [c.id, c.name]),
);

const PAGE_SIZE = 36;

interface DealsPageProps {
  forcedCategory?: string;
}

export default function DealsPage({ forcedCategory }: DealsPageProps = {}) {
  const { category: paramCategory } = useParams<{ category?: string }>();
  const category = forcedCategory ?? paramCategory;
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const initialQuery = searchParams.get('q') ?? '';
  const initialTag = searchParams.get('tag') ?? '';

  const [query, setQuery] = useState(initialQuery);
  const [selectedTag, setSelectedTag] = useState(initialTag);
  const [dealType, setDealType] = useState<DealType | 'all'>('all');
  const [sortBy, setSortBy] = useState<SortOption>('popular');
  const [visibleCount, setVisibleCount] = useState(PAGE_SIZE);
  const [openFaq, setOpenFaq] = useState<number | null>(0);

  const { deals } = useDeals();
  const { countries } = useCountries();
  const deferredQuery = useDeferredValue(query.trim().toLowerCase());
  const activeCategory = CATEGORIES.find((c) => c.id === category);
  const topCountries = countries.filter((c) => c.image).slice(0, 4);

  const allCatalog = useMemo(() => getAllCatalogDeals(), []);

  // Sync tag & reset pagination when switching categories or URL query params
  useEffect(() => {
    setSelectedTag(searchParams.get('tag') ?? '');
    setQuery(searchParams.get('q') ?? '');
    setVisibleCount(PAGE_SIZE);
  }, [category, searchParams]);

  const categoryCounts = useMemo(() => {
    const counts: Record<string, number> = { all: allCatalog.length };
    for (const item of allCatalog) {
      counts[item.category] = (counts[item.category] ?? 0) + 1;
    }
    return counts;
  }, [allCatalog]);

  const availableTags = useMemo(
    () => getCategoryTags(activeCategory?.id),
    [activeCategory?.id],
  );

  // Featured highlight deals
  const filteredDeals = useMemo(() => {
    const list = deals.filter((deal) => {
      if (activeCategory && deal.category !== (activeCategory.id as CategoryId)) {
        return false;
      }
      if (dealType !== 'all' && deal.type !== dealType) {
        return false;
      }
      if (selectedTag) {
        const tagLower = selectedTag.toLowerCase();
        const catalogMatch = allCatalog.find((c) => c.slug === deal.slug);
        const hasTag = catalogMatch?.tags.some((t) => t.toLowerCase() === tagLower) ?? false;
        if (!hasTag) return false;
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
  }, [deals, allCatalog, activeCategory, dealType, selectedTag, deferredQuery, sortBy]);

  // All categorized & tagged brands from the full 958-brand catalog
  const filteredCatalog = useMemo<SitemapDealEntry[]>(() => {
    return allCatalog.filter((item) => {
      if (activeCategory && item.category !== activeCategory.id) return false;
      if (dealType === 'code' && item.kind === 'local') return false;
      if (dealType === 'local' && item.kind !== 'local') return false;
      if (selectedTag && !item.tags.includes(selectedTag)) return false;
      if (!deferredQuery) return true;
      return (
        item.brand.toLowerCase().includes(deferredQuery) ||
        item.title.toLowerCase().includes(deferredQuery) ||
        item.tags.some((t) => t.toLowerCase().includes(deferredQuery)) ||
        (item.location?.toLowerCase().includes(deferredQuery) ?? false)
      );
    });
  }, [allCatalog, activeCategory, dealType, selectedTag, deferredQuery]);

  const updateUrlParams = (nextQ: string, nextTag: string) => {
    const params: Record<string, string> = {};
    if (nextQ.trim()) params.q = nextQ;
    if (nextTag) params.tag = nextTag;
    setSearchParams(params, { replace: true });
  };

  const handleQueryChange = (value: string) => {
    setQuery(value);
    setVisibleCount(PAGE_SIZE);
    updateUrlParams(value, selectedTag);
  };

  const handleTagSelect = (tag: string) => {
    const nextTag = selectedTag === tag ? '' : tag;
    setSelectedTag(nextTag);
    setVisibleCount(PAGE_SIZE);
    updateUrlParams(query, nextTag);
  };

  const resetFilters = () => {
    setQuery('');
    setSelectedTag('');
    setDealType('all');
    setSortBy('popular');
    setVisibleCount(PAGE_SIZE);
    setSearchParams({}, { replace: true });
  };

  const visibleCatalog = filteredCatalog.slice(0, visibleCount);
  const hasMoreCatalog = filteredCatalog.length > visibleCount;

  // Match "More Brands" cards strictly to the active category on category pages
  const moreBrandsItems = useMemo(() => {
    if (!activeCategory) {
      return MORE_BRANDS.map((name) => {
        const path = MORE_BRAND_PATHS[name];
        const catalogEntry = path ? allCatalog.find((c) => c.path === path) : undefined;
        return {
          key: name,
          name,
          path,
          logoUrl: resolveBrandLogo(name, catalogEntry?.logoUrl),
        };
      });
    }

    const featuredSlugs = new Set(filteredDeals.map((d) => d.slug));
    const categoryPool = allCatalog.filter(
      (item) => item.category === activeCategory.id && !featuredSlugs.has(item.slug),
    );

    // Prefer online brands with official logos first, then remaining category brands, deduplicated by brand name
    const sorted = [...categoryPool].sort((a, b) => {
      const aScore = (a.logoUrl ? 2 : 0) + (a.kind === 'online' ? 1 : 0);
      const bScore = (b.logoUrl ? 2 : 0) + (b.kind === 'online' ? 1 : 0);
      return bScore - aScore;
    });

    const seenNames = new Set<string>();
    const picked: { key: string; name: string; path: string; logoUrl?: string }[] = [];
    for (const item of sorted) {
      const norm = item.brand.trim().toLowerCase();
      if (seenNames.has(norm)) continue;
      seenNames.add(norm);
      picked.push({
        key: item.path,
        name: item.brand,
        path: item.path,
        logoUrl: resolveBrandLogo(item.brand, item.logoUrl),
      });
      if (picked.length >= 18) break;
    }
    return picked;
  }, [activeCategory, allCatalog, filteredDeals]);

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
      {/* Header matching studentwowdeals.com/discounts */}
      <div className="border-b border-slate-200/80 pb-6 dark:border-purple-900/50">
        <h1 className="text-3xl font-bold text-[#020202] sm:text-4xl dark:text-white">
          {activeCategory ? `${activeCategory.name} Student Discounts` : 'Search All Student Discounts'}
        </h1>
        <p className="mt-2 text-[15px] text-[#3F3F3F] dark:text-slate-300">
          {activeCategory
            ? activeCategory.description
            : 'Discover hundreds of verified student discounts categorized and tagged across fashion, food, entertainment, health, and travel.'}
        </p>

        {/* Category Filter Tabs */}
        <div className="mt-5 flex flex-wrap items-center gap-2" role="navigation" aria-label="Filter by category">
          <Link
            to="/discounts"
            className={`inline-flex items-center gap-1.5 rounded-full px-4 py-1.5 text-xs font-semibold transition ${
              !activeCategory
                ? 'bg-[#741FA2] text-white shadow-xs'
                : 'border border-slate-200 bg-white text-[#181818] hover:border-[#741FA2] hover:text-[#741FA2] dark:border-purple-900/60 dark:bg-[#1B1226] dark:text-slate-200'
            }`}
          >
            All Categories
            <span className={!activeCategory ? 'text-white/80' : 'text-slate-400'}>
              ({categoryCounts.all})
            </span>
          </Link>
          {CATEGORIES.map((cat) => {
            const isActive = activeCategory?.id === cat.id;
            return (
              <Link
                key={cat.id}
                to={`/discounts/${cat.id}`}
                className={`inline-flex items-center gap-1.5 rounded-full px-4 py-1.5 text-xs font-semibold transition ${
                  isActive
                    ? 'bg-[#741FA2] text-white shadow-xs'
                    : 'border border-slate-200 bg-white text-[#181818] hover:border-[#741FA2] hover:text-[#741FA2] dark:border-purple-900/60 dark:bg-[#1B1226] dark:text-slate-200'
                }`}
              >
                {cat.name}
                <span className={isActive ? 'text-white/80' : 'text-slate-400'}>
                  ({categoryCounts[cat.id] ?? 0})
                </span>
              </Link>
            );
          })}
        </div>

        {/* Tag Filter Chips */}
        {availableTags.length > 0 && (
          <div className="mt-3.5 flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center gap-1 text-xs font-semibold text-[#3F3F3F] dark:text-slate-400">
              <Tag className="h-3.5 w-3.5 text-[#741FA2]" />
              Tags:
            </span>
            {availableTags.slice(0, 12).map((tag) => {
              const isSelected = selectedTag === tag;
              return (
                <button
                  key={tag}
                  type="button"
                  onClick={() => handleTagSelect(tag)}
                  className={`inline-flex items-center gap-1 rounded-full px-3 py-1 text-xs font-medium transition cursor-pointer ${
                    isSelected
                      ? 'bg-[#54366D] text-white shadow-xs'
                      : 'bg-[#741FA2]/8 text-[#54366D] hover:bg-[#741FA2]/15 dark:bg-purple-500/15 dark:text-purple-200 dark:hover:bg-purple-500/25'
                  }`}
                >
                  {tag}
                  {isSelected && <X className="h-3 w-3" />}
                </button>
              );
            })}
            {selectedTag && (
              <button
                type="button"
                onClick={() => handleTagSelect(selectedTag)}
                className="text-xs font-semibold text-[#741FA2] hover:underline cursor-pointer dark:text-purple-300"
              >
                Clear tag
              </button>
            )}
          </div>
        )}
      </div>

      {/* Top Countries Section (shown on main /discounts view when unfiltered) */}
      {!activeCategory && !deferredQuery && !selectedTag && (
        <section className="mt-8">
          <div className="flex items-center justify-between">
            <h2 className="text-xl font-bold text-black dark:text-white">Top Countries 📌</h2>
            <Link
              to="/country-list"
              className="inline-flex items-center gap-0.5 text-sm font-medium text-[#741FA2] hover:underline dark:text-purple-300"
            >
              All Countries
              <ChevronRight className="h-4 w-4" />
            </Link>
          </div>
          <div className="mt-4 grid grid-cols-2 gap-4 lg:grid-cols-4">
            {topCountries.map((country) => (
              <Link
                key={country.code}
                to={getCountryPath(country.code)}
                className="swd-card-shadow group overflow-hidden rounded-[9px] border border-white bg-white transition hover:-translate-y-0.5 dark:border-purple-900/50 dark:bg-[#1B1226]"
              >
                {country.image && (
                  <img
                    src={country.image}
                    alt={`${country.name} student discounts`}
                    loading="lazy"
                    decoding="async"
                    className="h-32 w-full object-cover transition duration-300 group-hover:scale-105"
                  />
                )}
                <div className="flex items-center justify-between p-3.5">
                  <span className="font-bold text-[#020202] group-hover:text-[#741FA2] dark:text-white">
                    {country.name}
                  </span>
                  <span className="rounded-full bg-[#741FA2]/10 px-2.5 py-0.5 text-xs font-semibold text-[#741FA2] dark:text-purple-200">
                    {country.dealsCount}
                  </span>
                </div>
              </Link>
            ))}
          </div>
        </section>
      )}

      {/* Filter Bar */}
      <div className="swd-card-shadow mt-8 grid gap-3 rounded-[9px] bg-white p-4 sm:grid-cols-2 lg:grid-cols-4 dark:border dark:border-purple-900/50 dark:bg-[#1B1226]">
        <div className="sm:col-span-2">
          <BrandSearchInput
            value={query}
            onChange={handleQueryChange}
            inputHeightClass="h-11"
            placeholder="Filter by brand, keyword, or tag (e.g. ASOS, Footwear, Pizza...)"
            ariaLabel="Filter deals by brand"
            onSubmitSearch={handleQueryChange}
            onSelectBrand={(brandName, matchedDeal) => {
              if (matchedDeal) {
                navigate(getDealPath(matchedDeal));
              } else {
                handleQueryChange(brandName);
              }
            }}
          />
        </div>

        <div className="relative flex items-center">
          <Filter className="pointer-events-none absolute left-3.5 h-4 w-4 text-[#741FA2] dark:text-purple-300" />
          <select
            value={dealType}
            onChange={(e) => {
              setDealType(e.target.value as DealType | 'all');
              setVisibleCount(PAGE_SIZE);
            }}
            aria-label="Filter by deal type"
            className="h-11 w-full rounded-full border border-[#A2A2A2]/35 bg-[#FAFAFA] pl-10 pr-3 text-sm font-medium text-[#181818] focus:border-[#741FA2] focus:outline-none dark:border-purple-900/60 dark:bg-[#120B1A] dark:text-slate-200"
          >
            <option value="all">All Offer Types</option>
            <option value="code">Online Student Codes</option>
            <option value="local">Local In-Store Deals</option>
          </select>
        </div>

        <div className="relative flex items-center">
          <SlidersHorizontal className="pointer-events-none absolute left-3.5 h-4 w-4 text-[#741FA2] dark:text-purple-300" />
          <select
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value as SortOption)}
            aria-label="Sort deals"
            className="h-11 w-full rounded-full border border-[#A2A2A2]/35 bg-[#FAFAFA] pl-10 pr-3 text-sm font-medium text-[#181818] focus:border-[#741FA2] focus:outline-none dark:border-purple-900/60 dark:bg-[#120B1A] dark:text-slate-200"
          >
            <option value="popular">Most Verified</option>
            <option value="highest">Highest Discount</option>
            <option value="expiring">Ending Soonest</option>
          </select>
        </div>
      </div>

      {/* Featured Deals Section */}
      {filteredDeals.length > 0 && (
        <section className="mt-8">
          <div className="flex items-center justify-between gap-4">
            <h2 className="inline-flex items-center gap-1.5 text-xl font-bold text-black dark:text-white">
              <Flame className="h-5 w-5 text-[#741FA2]" />
              Featured {activeCategory ? `${activeCategory.name} ` : ''}Deals ({filteredDeals.length})
            </h2>
            <Link
              to="/local-deals"
              className="inline-flex items-center gap-1 text-sm font-medium text-[#741FA2] hover:underline dark:text-purple-300"
            >
              <MapPin className="h-4 w-4" />
              Open Map View
            </Link>
          </div>
          <div className="mt-5 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {filteredDeals.map((deal) => (
              <DealCard key={deal.id} deal={deal} />
            ))}
          </div>
        </section>
      )}

      {/* Full Categorized & Tagged Brands Directory for this Category */}
      <section className="mt-12">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-xl font-bold text-black dark:text-white">
              All {activeCategory ? `${activeCategory.name} ` : ''}Brands
              {selectedTag ? ` · ${selectedTag}` : ''} ({filteredCatalog.length})
            </h2>
            <p className="mt-0.5 text-xs text-[#3F3F3F] dark:text-slate-400">
              Click any tag to refine or open a brand&apos;s dedicated student discount page.
            </p>
          </div>
          {(query || selectedTag || dealType !== 'all') && (
            <button
              type="button"
              onClick={resetFilters}
              className="inline-flex items-center gap-1.5 rounded-full border border-[#741FA2]/30 px-4 py-1.5 text-xs font-semibold text-[#741FA2] transition hover:bg-[#741FA2]/5 cursor-pointer dark:text-purple-300"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              Reset Filters
            </button>
          )}
        </div>

        {visibleCatalog.length > 0 ? (
          <>
            <div className="mt-5 grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
              {visibleCatalog.map((item) => (
                <div
                  key={item.path}
                  className="swd-card-shadow group flex flex-col justify-between rounded-[9px] border border-white bg-white p-4 transition hover:-translate-y-0.5 hover:border-[#741FA2]/40 dark:border-purple-900/50 dark:bg-[#1B1226]"
                >
                  <Link to={item.path} className="flex items-start gap-3.5">
                    <PartnerLogo
                      name={item.brand}
                      logoUrl={resolveBrandLogo(item.brand, item.logoUrl)}
                      sizeClass="h-12 w-12"
                      paddingClass="p-1.5"
                    />
                    <div className="min-w-0 flex-1">
                      <span className="inline-block rounded-full bg-[#741FA2]/10 px-2.5 py-0.5 text-[11px] font-semibold text-[#741FA2] dark:text-purple-200">
                        {item.discountBadge}
                      </span>
                      <h3 className="mt-1 truncate text-sm font-bold text-[#020202] group-hover:text-[#741FA2] dark:text-white">
                        {item.brand}
                      </h3>
                      <p className="mt-0.5 line-clamp-1 text-xs text-[#3F3F3F] dark:text-slate-400">
                        {item.location ?? CATEGORY_NAME_BY_ID[item.category] ?? item.title}
                      </p>
                    </div>
                  </Link>

                  <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 pt-3 dark:border-purple-900/40">
                    <div className="flex flex-wrap gap-1.5">
                      {item.tags.slice(0, 2).map((tag) => (
                        <button
                          key={tag}
                          type="button"
                          onClick={() => {
                            if (tag === 'Online Code') setDealType('code');
                            else if (tag === 'In-Store') setDealType('local');
                            else handleTagSelect(tag);
                          }}
                          className="rounded-full bg-slate-100 px-2 py-0.5 text-[10px] font-medium text-[#3F3F3F] transition hover:bg-[#741FA2]/15 hover:text-[#741FA2] cursor-pointer dark:bg-purple-950/60 dark:text-slate-300"
                        >
                          {tag}
                        </button>
                      ))}
                    </div>
                    <Link
                      to={item.path}
                      className="inline-flex items-center gap-0.5 text-xs font-bold text-[#741FA2] hover:underline dark:text-purple-300"
                    >
                      View
                      <ChevronRight className="h-3.5 w-3.5" />
                    </Link>
                  </div>
                </div>
              ))}
            </div>

            {hasMoreCatalog && (
              <div className="mt-8 text-center">
                <button
                  type="button"
                  onClick={() => setVisibleCount((prev) => prev + PAGE_SIZE)}
                  className="inline-flex items-center gap-2 rounded-full bg-[#741FA2] px-7 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-[#54366D] cursor-pointer"
                >
                  Show More Brands ({filteredCatalog.length - visibleCount} remaining)
                </button>
              </div>
            )}
          </>
        ) : (
          <div className="swd-card-shadow mt-6 rounded-[9px] bg-white p-12 text-center dark:border dark:border-purple-900/50 dark:bg-[#1B1226]">
            <p className="text-lg font-bold text-[#020202] dark:text-white">
              No matching student deals found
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
      </section>

      {/* More Brands Section — strictly matched to the active category */}
      {moreBrandsItems.length > 0 && (
        <section className="mt-16 py-2">
          <div className="flex items-center justify-between gap-4">
            <h2 className="text-xl font-bold text-black dark:text-white">
              {activeCategory ? `More ${activeCategory.name} Brands` : 'More Brands'}
            </h2>
            <Link
              to={activeCategory ? `/brands?category=${activeCategory.id}` : '/brands'}
              className="inline-flex items-center gap-0.5 text-sm font-medium text-[#741FA2] hover:underline dark:text-purple-300"
            >
              {activeCategory ? `View All ${activeCategory.name}` : 'View Brands A–Z'}
              <ChevronRight className="h-4 w-4" />
            </Link>
          </div>
          <div className="mt-6 grid grid-cols-2 gap-4 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6">
            {moreBrandsItems.map((brand) =>
              brand.path ? (
                <Link
                  key={brand.key}
                  to={brand.path}
                  className="swd-card-shadow group flex flex-col items-center justify-center gap-3 rounded-[9px] border border-white bg-white px-4 py-5 text-center transition hover:-translate-y-0.5 hover:border-[#741FA2]/40 dark:border-purple-900/50 dark:bg-[#1B1226]"
                >
                  <PartnerLogo
                    name={brand.name}
                    logoUrl={brand.logoUrl}
                    sizeClass="h-12 w-12"
                    paddingClass="p-1.5"
                  />
                  <span className="line-clamp-2 text-sm font-semibold leading-tight text-[#181818] group-hover:text-[#741FA2] dark:text-slate-200 dark:group-hover:text-purple-300">
                    {brand.name}
                  </span>
                </Link>
              ) : (
                <button
                  key={brand.key}
                  type="button"
                  onClick={() => {
                    handleQueryChange(brand.name);
                    window.scrollTo({ top: 0, behavior: 'smooth' });
                  }}
                  className="swd-card-shadow group flex flex-col items-center justify-center gap-3 rounded-[9px] border border-white bg-white px-4 py-5 text-center transition hover:-translate-y-0.5 hover:border-[#741FA2]/40 cursor-pointer dark:border-purple-900/50 dark:bg-[#1B1226]"
                >
                  <PartnerLogo
                    name={brand.name}
                    logoUrl={brand.logoUrl}
                    sizeClass="h-12 w-12"
                    paddingClass="p-1.5"
                  />
                  <span className="line-clamp-2 text-sm font-semibold leading-tight text-[#181818] group-hover:text-[#741FA2] dark:text-slate-200 dark:group-hover:text-purple-300">
                    {brand.name}
                  </span>
                </button>
              ),
            )}
          </div>
        </section>
      )}

      {/* Student Discount FAQs */}
      <section className="mt-16 py-2">
        <div className="swd-card-shadow rounded-[9px] bg-white p-6 sm:p-8 dark:border dark:border-purple-900/50 dark:bg-[#1B1226]">
          <h2 className="text-2xl font-bold text-black dark:text-white">Student Discount FAQs</h2>
          <div className="mt-5 divide-y divide-slate-200/80 dark:divide-purple-900/50">
            {DISCOUNT_FAQS.map((faq, idx) => {
              const isOpen = openFaq === idx;
              return (
                <div key={faq.q} className="py-4">
                  <button
                    type="button"
                    onClick={() => setOpenFaq(isOpen ? null : idx)}
                    className="flex w-full items-center justify-between gap-4 text-left text-base font-semibold text-[#020202] cursor-pointer dark:text-white"
                  >
                    <span>{faq.q}</span>
                    <ChevronDown
                      className={`h-5 w-5 shrink-0 text-[#741FA2] transition-transform ${
                        isOpen ? 'rotate-180' : ''
                      }`}
                    />
                  </button>
                  {isOpen && (
                    <p className="mt-2.5 text-sm leading-relaxed text-[#3F3F3F] dark:text-slate-300">
                      {faq.a}
                    </p>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      </section>
    </div>
  );
}
