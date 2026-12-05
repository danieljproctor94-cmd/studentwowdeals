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
import { DISCOUNT_FAQS } from '../data/siteData';
import {
  getCategoryTags,
  type SitemapDealEntry,
} from '../data/sitemapCatalog';
import { useCatalogDeals, useCountries } from '../hooks/useCloudData';
import { useApp } from '../context/AppContext';
import { useLocale } from '../hooks/useLocale';
import type { CategoryId, Deal, DealType } from '../types/deal';
import { DealCard } from '../components/DealCard';
import { BrandSearchInput } from '../components/BrandSearchInput';
import { CountryFlag } from '../components/CountryFlag';
import { PartnerLogo, resolveBrandLogo } from '../components/PartnerLogo';
import { ThemedSelect } from '../components/ThemedSelect';
import { getCountryPath, getDealPath } from '../lib/routes';
import { resolveDealCover } from '../lib/media';
import {
  getCountryDisplayName,
  isDealAvailableInCountry,
  isDealCountrySpecific,
} from '../lib/geoDeals';

type SortOption = 'popular' | 'highest' | 'expiring';

const CATEGORY_NAME_BY_ID: Record<string, string> = Object.fromEntries(
  CATEGORIES.map((c) => [c.id, c.name]),
);

const PAGE_SIZE = 36;

const DISCOUNT_FAQS_PL = [
  {
    q: 'Jak odebrać zniżkę studencką na Student Wow Deals?',
    a: 'Wybierz interesującą Cię markę, kliknij przycisk odkrycia kodu lub przejścia do oferty i użyj kodu przy kasie online lub pokaż ważną legitymację studencką na miejscu.',
  },
  {
    q: 'Czy Student Wow Deals jest bezpłatne dla studentów w Polsce?',
    a: 'Tak. Rejestracja, przeglądanie ofert i korzystanie ze zniżek studenckich jest w 100% darmowe dla uczniów i studentów.',
  },
  {
    q: 'Czy muszę mieć uczelniany adres e-mail?',
    a: 'Wiele kodów i ofert otwartych działa bez weryfikacji. W przypadku ofert ekskluzywnych możesz zweryfikować status studenta uczelnianym adresem e-mail lub legitymacją studencką.',
  },
  {
    q: 'Czy mogę zgłosić nową lokalną zniżkę studencką?',
    a: 'Oczywiście! Użyj formularza Dodaj ofertę w menu, a nasz zespół sprawdzi i opublikuje ją w katalogu.',
  },
];

const CATEGORY_DESC_PL: Record<string, string> = {
  fashion: 'Oszczędzaj na ubraniach, butach, okularach i urodzie w popularnych sklepach online.',
  'food-drink': 'Kody rabatowe na jedzenie z dowozem, restauracje, kawiarnie i przekąski dla studentów.',
  entertainment: 'Zniżki studenckie do kina, na streaming, gry, wydarzenia i subskrypcje.',
  'health-fitness': 'Tańsze karnety na siłownię, suplementy, odzież sportowa i zdrowy styl życia.',
  'student-travel': 'Rabaty na loty, pociągi, hotele, hostele i wycieczki dla studentów.',
  tech: 'Zniżki studenckie na laptopy, smartfony, słuchawki i elektronikę użytkową.',
  software: 'Darmowe lub tańsze narzędzia do nauki, projektowania, produktywności i chmury.',
  'student-accommodation': 'Akademiki, pokoje studenckie i mieszkania w najlepszych dzielnicach.',
};

function catalogEntryToDeal(entry: SitemapDealEntry, usedCovers: Set<string>): Deal {
  let hash = 0;
  for (let i = 0; i < entry.slug.length; i++) {
    hash = (hash * 31 + entry.slug.charCodeAt(i)) % 2800;
  }
  const pctMatch = entry.discountBadge.match(/(\d+)%/);
  return {
    id: `${entry.kind}-${entry.slug}`,
    slug: entry.slug,
    brand: entry.brand,
    brandInitials: entry.brand
      .split(/\s+/)
      .filter(Boolean)
      .slice(0, 2)
      .map((w) => w[0])
      .join('')
      .toUpperCase(),
    brandBg: 'bg-[#741FA2]',
    brandText: 'text-white',
    logoUrl: resolveBrandLogo(entry.brand, entry.logoUrl),
    coverUrl: resolveDealCover({
      slug: entry.slug,
      brand: entry.brand,
      title: entry.title,
      category: entry.category,
      tags: entry.tags,
      usedCovers,
    }),
    location: entry.location,
    title: entry.title,
    subtitle:
      entry.kind === 'local'
        ? `Exclusive in-store student deal at ${entry.brand}${entry.location ? ` (${entry.location})` : ''}.`
        : `Verified ${entry.brand} student discount code and offers on Student Wow Deals.`,
    discountBadge: entry.discountBadge,
    discountValue: pctMatch ? Number(pctMatch[1]) : 15,
    category: entry.category,
    type: entry.kind === 'local' ? 'local' : 'code',
    code: entry.kind === 'local' ? undefined : 'SWDSAVE',
    url: entry.path,
    verifiedCount: 650 + hash,
    expiresInDays: 21,
    requiresVerification: false,
    terms: [],
    highlights: [],
  };
}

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

  const { entries: allCatalog, deals } = useCatalogDeals();
  const { countries } = useCountries();
  const { countryCode } = useApp();
  const { isPl, l, t, tCategory, tTag, tBadge } = useLocale();
  const activeCountryName = isPl && countryCode === 'PL' ? 'Polska' : getCountryDisplayName(countryCode);
  const deferredQuery = useDeferredValue(query.trim().toLowerCase());
  const activeCategory = CATEGORIES.find((c) => c.id === category);
  const activeCategoryName = activeCategory ? tCategory(activeCategory.id, activeCategory.name) : '';
  const faqsToRender = isPl ? DISCOUNT_FAQS_PL : DISCOUNT_FAQS;
  const topCountries = countries.filter((c) => c.image).slice(0, 4);

  // Sync tag & reset pagination when switching categories or URL query params
  useEffect(() => {
    setSelectedTag(searchParams.get('tag') ?? '');
    setQuery(searchParams.get('q') ?? '');
    setVisibleCount(PAGE_SIZE);
  }, [category, searchParams]);

  const availableTags = useMemo(
    () => getCategoryTags(activeCategory?.id),
    [activeCategory?.id],
  );

  // Featured highlight deals (only selected country + global online deals, never other countries)
  const filteredDeals = useMemo(() => {
    const list = deals.filter((deal) => {
      if (!isDealAvailableInCountry(deal, countryCode)) return false;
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
  }, [deals, allCatalog, countryCode, activeCategory, dealType, selectedTag, deferredQuery, sortBy]);

  // All categorized & tagged brands available in this country + global online deals
  const filteredCatalog = useMemo<SitemapDealEntry[]>(() => {
    const matched = allCatalog.filter((item) => {
      if (!isDealAvailableInCountry(item, countryCode)) return false;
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
    return matched.sort((a, b) => {
      const aSpec = isDealCountrySpecific(a, countryCode) ? 1 : 0;
      const bSpec = isDealCountrySpecific(b, countryCode) ? 1 : 0;
      return bSpec - aSpec;
    });
  }, [allCatalog, countryCode, activeCategory, dealType, selectedTag, deferredQuery]);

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

  // Always show 6 featured brands for every category, each with a unique relevant feature image
  const featuredDeals = useMemo<Deal[]>(() => {
    const picked: Deal[] = [];
    const seenSlugs = new Set<string>();
    const seenBrands = new Set<string>();
    const usedCovers = new Set<string>();

    for (const d of filteredDeals) {
      const slugKey = d.slug.toLowerCase();
      const brandKey = d.brand.trim().toLowerCase();
      if (seenSlugs.has(slugKey) || seenBrands.has(brandKey)) continue;
      seenSlugs.add(slugKey);
      seenBrands.add(brandKey);
      const coverUrl = resolveDealCover({
        slug: d.slug,
        brand: d.brand,
        title: d.title,
        category: d.category,
        coverUrl: d.coverUrl,
        usedCovers,
      });
      picked.push({ ...d, coverUrl });
      if (picked.length >= 6) return picked;
    }

    const candidates = [...filteredCatalog].sort((a, b) => {
      const aScore = (a.logoUrl ? 2 : 0) + (a.kind === 'online' ? 1 : 0);
      const bScore = (b.logoUrl ? 2 : 0) + (b.kind === 'online' ? 1 : 0);
      return bScore - aScore;
    });

    for (const item of candidates) {
      const slugKey = item.slug.toLowerCase();
      const brandKey = item.brand.trim().toLowerCase();
      if (seenSlugs.has(slugKey) || seenBrands.has(brandKey)) continue;
      seenSlugs.add(slugKey);
      seenBrands.add(brandKey);
      picked.push(catalogEntryToDeal(item, usedCovers));
      if (picked.length >= 6) break;
    }

    return picked;
  }, [filteredDeals, filteredCatalog]);

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
      {/* Header matching studentwowdeals.com/discounts */}
      <div className="border-b border-slate-200/80 pb-6 dark:border-purple-900/50">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h1 className="text-3xl font-bold text-[#020202] sm:text-4xl dark:text-white">
            {activeCategory
              ? isPl
                ? `Zniżki studenckie: ${activeCategoryName}`
                : `${activeCategory.name} Student Discounts`
              : t('Search All Student Discounts', 'Przeszukaj wszystkie zniżki studenckie')}
          </h1>
          <Link
            to={l('/country-list')}
            className="inline-flex items-center gap-2 rounded-full border border-[#741FA2]/25 bg-[#741FA2]/[0.06] px-3.5 py-1.5 text-xs font-semibold text-[#741FA2] transition hover:bg-[#741FA2]/12 dark:border-purple-500/35 dark:bg-purple-500/15 dark:text-purple-200"
          >
            <CountryFlag code={countryCode} className="h-4 w-4" />
            <span>
              {isPl
                ? `Oferty: ${activeCountryName} i świat`
                : `Showing ${activeCountryName} & Global Deals`}
            </span>
            <span className="underline">{t('Change', 'Zmień')}</span>
          </Link>
        </div>
        <p className="mt-2 text-[15px] text-[#3F3F3F] dark:text-slate-300">
          {activeCategory
            ? isPl
              ? (CATEGORY_DESC_PL[activeCategory.id] ?? activeCategory.description)
              : activeCategory.description
            : t(
                'Discover hundreds of verified student discounts categorized and tagged across fashion, food, entertainment, health, and travel.',
                'Odkryj setki zweryfikowanych zniżek studenckich z kategorii moda, jedzenie, rozrywka, zdrowie, technologia i podróże.',
              )}
        </p>

        {/* Tag Filter Chips */}
        {availableTags.length > 0 && (
          <div className="mt-5 flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center gap-1 text-xs font-semibold text-[#3F3F3F] dark:text-slate-400">
              <Tag className="h-3.5 w-3.5 text-[#741FA2]" />
              {t('Tags:', 'Tagi:')}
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
                  {tTag(tag)}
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
                {t('Clear tag', 'Wyczyść tag')}
              </button>
            )}
          </div>
        )}
      </div>

      {/* Top Countries Section (shown on main /discounts view when unfiltered) */}
      {!activeCategory && !deferredQuery && !selectedTag && (
        <section className="mt-8">
          <div className="flex items-center justify-between">
            <h2 className="text-xl font-bold text-black dark:text-white">
              {t('Top Countries 📌', 'Popularne kraje 📌')}
            </h2>
            <Link
              to={l('/country-list')}
              className="inline-flex items-center gap-0.5 text-sm font-medium text-[#741FA2] hover:underline dark:text-purple-300"
            >
              {t('All Countries', 'Wszystkie kraje')}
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
            placeholder={t(
              'Filter by brand, keyword, or tag (e.g. ASOS, Footwear, Pizza...)',
              'Filtruj po marce, słowie kluczowym lub tagu (np. ASOS, Buty, Pizza...)',
            )}
            ariaLabel={t('Filter deals by brand', 'Filtruj oferty po marce')}
            onSubmitSearch={handleQueryChange}
            onSelectBrand={(brandName, matchedDeal, targetPath) => {
              if (targetPath) {
                navigate(l(targetPath));
              } else if (matchedDeal) {
                navigate(l(getDealPath(matchedDeal)));
              } else {
                handleQueryChange(brandName);
              }
            }}
          />
        </div>

        <ThemedSelect
          value={dealType}
          onChange={(val) => {
            setDealType(val as DealType | 'all');
            setVisibleCount(PAGE_SIZE);
          }}
          ariaLabel={t('Filter by deal type', 'Filtruj po typie oferty')}
          variant="pill"
          leftIcon={<Filter className="h-4 w-4" />}
          options={[
            { value: 'all', label: t('All Offer Types', 'Wszystkie typy ofert') },
            { value: 'code', label: t('Online Student Codes', 'Kody rabatowe online') },
            { value: 'local', label: t('Local In-Store Deals', 'Zniżki stacjonarne') },
          ]}
        />

        <ThemedSelect
          value={sortBy}
          onChange={(val) => setSortBy(val as SortOption)}
          ariaLabel={t('Sort deals', 'Sortuj oferty')}
          variant="pill"
          menuAlign="right"
          leftIcon={<SlidersHorizontal className="h-4 w-4" />}
          options={[
            { value: 'popular', label: t('Most Verified', 'Najczęściej wybierane') },
            { value: 'highest', label: t('Highest Discount', 'Najwyższy rabat') },
            { value: 'expiring', label: t('Ending Soonest', 'Wkrótce wygasają') },
          ]}
        />
      </div>

      {/* Featured Brands Section (always 6 per category, no count label) */}
      {featuredDeals.length > 0 && (
        <section className="mt-8">
          <div className="flex items-center justify-between gap-4">
            <h2 className="inline-flex items-center gap-1.5 text-xl font-bold text-black dark:text-white">
              <Flame className="h-5 w-5 text-[#741FA2]" />
              {isPl
                ? `Polecane marki${activeCategory ? `: ${activeCategoryName}` : ''}`
                : `Featured ${activeCategory ? `${activeCategory.name} ` : ''}Brands`}
            </h2>
            <Link
              to={l('/local-deals')}
              className="inline-flex items-center gap-1 text-sm font-medium text-[#741FA2] hover:underline dark:text-purple-300"
            >
              <MapPin className="h-4 w-4" />
              {t('Open Map View', 'Otwórz mapę')}
            </Link>
          </div>
          <div className="mt-5 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {featuredDeals.map((deal) => (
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
              {isPl
                ? `Wszystkie marki${activeCategory ? ` (${activeCategoryName})` : ''}`
                : `All ${activeCategory ? `${activeCategory.name} ` : ''}Brands`}
              {selectedTag ? ` · ${tTag(selectedTag)}` : ''} ({filteredCatalog.length})
            </h2>
            <p className="mt-0.5 text-xs text-[#3F3F3F] dark:text-slate-400">
              {t(
                "Click any tag to refine or open a brand's dedicated student discount page.",
                'Kliknij dowolny tag, aby zawęzić wyniki lub przejdź do wybranej marki.',
              )}
            </p>
          </div>
          {(query || selectedTag || dealType !== 'all') && (
            <button
              type="button"
              onClick={resetFilters}
              className="inline-flex items-center gap-1.5 rounded-full border border-[#741FA2]/30 px-4 py-1.5 text-xs font-semibold text-[#741FA2] transition hover:bg-[#741FA2]/5 cursor-pointer dark:text-purple-300"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              {t('Reset Filters', 'Wyczyść filtry')}
            </button>
          )}
        </div>

        {visibleCatalog.length > 0 ? (
          <>
            <div className="mt-5 grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
              {visibleCatalog.map((item) => (
                <div
                  key={item.path}
                  className="swd-card-shadow group flex min-w-0 max-w-full flex-col justify-between overflow-hidden rounded-[9px] border border-white bg-white p-4 transition hover:-translate-y-0.5 hover:border-[#741FA2]/40 dark:border-purple-900/50 dark:bg-[#1B1226]"
                >
                  <Link to={l(item.path)} className="flex items-start gap-3.5">
                    <PartnerLogo
                      name={item.brand}
                      logoUrl={resolveBrandLogo(item.brand, item.logoUrl)}
                      sizeClass="h-12 w-12"
                      paddingClass="p-1.5"
                    />
                    <div className="min-w-0 flex-1">
                      <span className="inline-block rounded-full bg-[#741FA2]/10 px-2.5 py-0.5 text-[11px] font-semibold text-[#741FA2] dark:text-purple-200">
                        {tBadge(item.discountBadge)}
                      </span>
                      <h3 className="mt-1 truncate text-sm font-bold text-[#020202] group-hover:text-[#741FA2] dark:text-white">
                        {item.brand}
                      </h3>
                      <p className="mt-0.5 line-clamp-1 text-xs text-[#3F3F3F] dark:text-slate-400">
                        {item.location ??
                          tCategory(item.category, CATEGORY_NAME_BY_ID[item.category] ?? item.title)}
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
                          {tTag(tag)}
                        </button>
                      ))}
                    </div>
                    <Link
                      to={l(item.path)}
                      className="inline-flex items-center gap-0.5 text-xs font-bold text-[#741FA2] hover:underline dark:text-purple-300"
                    >
                      {t('View', 'Zobacz')}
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
                  {isPl
                    ? `Pokaż więcej marek (pozostało ${filteredCatalog.length - visibleCount})`
                    : `Show More Brands (${filteredCatalog.length - visibleCount} remaining)`}
                </button>
              </div>
            )}
          </>
        ) : (
          <div className="swd-card-shadow mt-6 rounded-[9px] bg-white p-12 text-center dark:border dark:border-purple-900/50 dark:bg-[#1B1226]">
            <p className="text-lg font-bold text-[#020202] dark:text-white">
              {t('No matching student deals found', 'Nie znaleziono pasujących zniżek studenckich')}
            </p>
            <button
              type="button"
              onClick={resetFilters}
              className="mt-5 inline-flex items-center gap-2 rounded-full bg-[#741FA2] px-6 py-2.5 text-sm font-medium text-white hover:bg-[#54366D] cursor-pointer"
            >
              <RotateCcw className="h-4 w-4" />
              {t('Reset Filters', 'Wyczyść filtry')}
            </button>
          </div>
        )}
      </section>

      {/* Student Discount FAQs */}
      <section className="mt-16 py-2">
        <div className="swd-card-shadow rounded-[9px] bg-white p-6 sm:p-8 dark:border dark:border-purple-900/50 dark:bg-[#1B1226]">
          <h2 className="text-2xl font-bold text-black dark:text-white">
            {t('Student Discount FAQs', 'Najczęściej zadawane pytania (FAQ)')}
          </h2>
          <div className="mt-5 divide-y divide-slate-200/80 dark:divide-purple-900/50">
            {faqsToRender.map((faq, idx) => {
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
