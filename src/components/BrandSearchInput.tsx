import { useEffect, useMemo, useRef, useState } from 'react';
import { Search, X, Zap } from 'lucide-react';
import { useCatalogDeals } from '../hooks/useCloudData';
import { useApp } from '../context/AppContext';
import { useLocale } from '../hooks/useLocale';
import { getDealPath } from '../lib/routes';
import { isDealAvailableInCountry } from '../lib/geoDeals';
import type { Deal } from '../types/deal';
import { PartnerLogo, resolveBrandLogo } from './PartnerLogo';

interface PredictedBrand {
  key: string;
  name: string;
  searchText: string;
  discount: string;
  subtitle?: string;
  path: string;
  logoUrl?: string;
  brandInitials: string;
  brandBg: string;
  brandText: string;
  deal?: Deal;
  priority: number;
}

function BrandIcon({ item }: { item: PredictedBrand }) {
  return (
    <PartnerLogo
      name={item.name}
      logoUrl={item.logoUrl}
      brandInitials={item.brandInitials}
      brandBg={item.brandBg}
      brandText={item.brandText}
      sizeClass="h-9 w-9"
      paddingClass="p-1"
    />
  );
}

interface BrandSearchInputProps {
  value: string;
  onChange: (value: string) => void;
  onSelectBrand: (brandName: string, matchedDeal?: Deal, targetPath?: string) => void;
  onSubmitSearch?: (query: string) => void;
  placeholder?: string;
  ariaLabel?: string;
  showSubmitButton?: boolean;
  submitLabel?: string;
  inputHeightClass?: string;
  variant?: 'default' | 'header';
}

function HighlightMatch({ text, query }: { text: string; query: string }) {
  const q = query.trim();
  if (!q) return <>{text}</>;
  const idx = text.toLowerCase().indexOf(q.toLowerCase());
  if (idx === -1) return <>{text}</>;
  const before = text.slice(0, idx);
  const match = text.slice(idx, idx + q.length);
  const after = text.slice(idx + q.length);
  return (
    <>
      {before}
      <span className="font-bold text-[#741FA2] dark:text-[#00E5FF]">{match}</span>
      {after}
    </>
  );
}

export function BrandSearchInput({
  value,
  onChange,
  onSelectBrand,
  onSubmitSearch,
  placeholder,
  ariaLabel,
  showSubmitButton = false,
  submitLabel,
  inputHeightClass = 'h-12',
  variant = 'default',
}: BrandSearchInputProps) {
  const { entries: catalogEntries, deals } = useCatalogDeals();
  const { countryCode } = useApp();
  const { t, tBadge } = useLocale();
  const resolvedPlaceholder =
    placeholder ??
    t(
      'Search brands (e.g. ASOS, Apple, Uber Eats, Canva...)',
      'Szukaj marek (np. ASOS, Apple, Uber Eats, Canva...)',
    );
  const resolvedAriaLabel = ariaLabel ?? t('Search brands', 'Szukaj marek');
  const resolvedSubmitLabel = submitLabel ?? t('Search Deals', 'Szukaj zniżek');
  const [open, setOpen] = useState(false);
  const [activeIndex, setActiveIndex] = useState(-1);
  const containerRef = useRef<HTMLDivElement>(null);

  // Build exact 1:1 search index across deals available in the active country + global online deals
  const allBrands = useMemo<PredictedBrand[]>(() => {
    const bySlug = new Map<string, PredictedBrand>();
    const dealsBySlug = new Map<string, Deal>(deals.map((d) => [d.slug.toLowerCase(), d]));

    // 1. Add featured / cloud deals first (highest priority, exact canonical path)
    for (const d of deals) {
      if (!isDealAvailableInCountry(d, countryCode)) continue;
      const slugKey = d.slug.toLowerCase();
      const cleanName = d.brand.trim();
      if (!bySlug.has(slugKey)) {
        bySlug.set(slugKey, {
          key: cleanName.toLowerCase(),
          name: cleanName,
          searchText: `${cleanName} ${d.title} ${d.location ?? ''}`.toLowerCase(),
          discount: d.discountBadge,
          subtitle: d.location,
          path: getDealPath(d),
          logoUrl: resolveBrandLogo(cleanName, d.logoUrl),
          brandInitials: d.brandInitials,
          brandBg: d.brandBg,
          brandText: d.brandText,
          deal: d,
          priority: d.featuredCode || d.featuredLocal ? 2 : 1,
        });
      }
    }

    // 2. Add every real brand/deal from the catalog available in this country + global online
    for (const entry of catalogEntries) {
      if (!isDealAvailableInCountry(entry, countryCode)) continue;
      const slugKey = entry.slug.toLowerCase();
      if (bySlug.has(slugKey)) continue;
      const cleanName = entry.brand.trim();
      const initials =
        cleanName
          .split(/\s+/)
          .filter(Boolean)
          .slice(0, 2)
          .map((w) => w[0])
          .join('')
          .toUpperCase() || cleanName.slice(0, 2).toUpperCase();

      bySlug.set(slugKey, {
        key: cleanName.toLowerCase(),
        name: cleanName,
        searchText: `${cleanName} ${entry.title} ${entry.location ?? ''} ${entry.tags.join(' ')}`.toLowerCase(),
        discount: entry.discountBadge,
        subtitle: entry.kind === 'local' ? entry.location : entry.kind === 'uk' ? 'United Kingdom' : undefined,
        path: entry.path,
        logoUrl: resolveBrandLogo(cleanName, entry.logoUrl),
        brandInitials: initials,
        brandBg: 'bg-[#741FA2]',
        brandText: 'text-white',
        deal: dealsBySlug.get(slugKey),
        priority: 0,
      });
    }

    return Array.from(bySlug.values());
  }, [deals, catalogEntries, countryCode]);

  // Predict matching brands/deals from the first typed letter (exact/prefix brand matches first)
  const predictions = useMemo(() => {
    const q = value.trim().toLowerCase();
    if (!q) return [];

    const exactOrStarts: PredictedBrand[] = [];
    const nameContains: PredictedBrand[] = [];
    const textContains: PredictedBrand[] = [];

    for (const brand of allBrands) {
      if (brand.key === q || brand.key.startsWith(q)) {
        exactOrStarts.push(brand);
      } else if (brand.key.includes(q)) {
        nameContains.push(brand);
      } else if (brand.searchText.includes(q)) {
        textContains.push(brand);
      }
    }

    const byRank = (a: PredictedBrand, b: PredictedBrand) => {
      if (a.key === q && b.key !== q) return -1;
      if (b.key === q && a.key !== q) return 1;
      if (a.priority !== b.priority) return b.priority - a.priority;
      return a.name.localeCompare(b.name);
    };

    exactOrStarts.sort(byRank);
    nameContains.sort(byRank);
    textContains.sort(byRank);

    return [...exactOrStarts, ...nameContains, ...textContains].slice(0, 8);
  }, [allBrands, value]);

  // Close dropdown on outside click
  useEffect(() => {
    const handleOutsideClick = (event: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(event.target as Node)) {
        setOpen(false);
      }
    };
    document.addEventListener('mousedown', handleOutsideClick);
    return () => document.removeEventListener('mousedown', handleOutsideClick);
  }, []);

  const showDropdown = open && value.trim().length > 0;

  const handleChoose = (item: PredictedBrand) => {
    onChange(item.name);
    setOpen(false);
    setActiveIndex(-1);
    onSelectBrand(item.name, item.deal, item.path);
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (!showDropdown || predictions.length === 0) return;
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      setActiveIndex((prev) => (prev + 1) % predictions.length);
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setActiveIndex((prev) => (prev <= 0 ? predictions.length - 1 : prev - 1));
    } else if (e.key === 'Enter' && activeIndex >= 0 && predictions[activeIndex]) {
      e.preventDefault();
      handleChoose(predictions[activeIndex]);
    } else if (e.key === 'Escape') {
      setOpen(false);
      setActiveIndex(-1);
    }
  };

  const handleFormSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (activeIndex >= 0 && predictions[activeIndex]) {
      handleChoose(predictions[activeIndex]);
      return;
    }
    setOpen(false);
    onSubmitSearch?.(value.trim());
  };

  return (
    <div ref={containerRef} className="relative w-full">
      <form
        onSubmit={handleFormSubmit}
        className={showSubmitButton ? 'flex flex-col gap-2.5 sm:flex-row' : 'block'}
      >
        <div className="relative flex-1">
          <Search
            className={`pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 ${
              variant === 'header' ? 'text-white/80' : 'text-[#3F3F3F] dark:text-slate-400'
            }`}
          />
          <input
            type="text"
            role="combobox"
            aria-label={resolvedAriaLabel}
            aria-expanded={showDropdown}
            aria-autocomplete="list"
            aria-controls="brand-search-listbox"
            autoComplete="off"
            value={value}
            onFocus={() => setOpen(true)}
            onChange={(e) => {
              onChange(e.target.value);
              setOpen(true);
              setActiveIndex(-1);
            }}
            onKeyDown={handleKeyDown}
            placeholder={resolvedPlaceholder}
            className={
              variant === 'header'
                ? `${inputHeightClass} w-full rounded-full border border-white/30 bg-white/15 pl-10 pr-8 text-sm text-white placeholder:text-white/80 transition focus:border-white focus:bg-white/25 focus:outline-none`
                : `${inputHeightClass} w-full rounded-full border border-[#A2A2A2]/35 bg-[#FAFAFA] pl-11 pr-9 text-sm text-[#181818] placeholder:text-slate-500 transition focus:border-[#741FA2] focus:bg-white focus:outline-none dark:border-purple-900/60 dark:bg-[#120B1A] dark:text-white`
            }
          />
          {value && (
            <button
              type="button"
              onClick={() => {
                onChange('');
                setActiveIndex(-1);
                setOpen(false);
              }}
              aria-label={t('Clear search', 'Wyczyść wyszukiwanie')}
              className={`absolute right-2.5 top-1/2 -translate-y-1/2 rounded-full p-1 cursor-pointer ${
                variant === 'header'
                  ? 'text-white/80 hover:bg-white/20 hover:text-white'
                  : 'text-slate-400 hover:bg-slate-200/70 hover:text-[#181818] dark:hover:bg-purple-900/50 dark:hover:text-white'
              }`}
            >
              <X className="h-3.5 w-3.5" />
            </button>
          )}
        </div>

        {showSubmitButton && (
          <button
            type="submit"
            className="inline-flex h-12 shrink-0 items-center justify-center rounded-full bg-[#741FA2] px-7 text-[15px] font-medium text-white transition hover:bg-[#54366D] cursor-pointer"
          >
            {resolvedSubmitLabel}
          </button>
        )}
      </form>

      {/* Instant Predicted Brands Dropdown with Brand Image Icons */}
      {showDropdown && (
        <div
          id="brand-search-listbox"
          role="listbox"
          className={`swd-hero-shadow absolute top-full z-50 mt-2 overflow-hidden rounded-[12px] border border-slate-200/80 bg-white dark:border-purple-900/60 dark:bg-[#1B1226] ${
            variant === 'header' ? 'right-0 w-80 max-w-[90vw]' : 'left-0 right-0'
          }`}
        >
          {predictions.length > 0 ? (
            <ul className="divide-y divide-slate-100 py-1 dark:divide-purple-900/40">
              {predictions.map((item, idx) => {
                const isActive = idx === activeIndex;
                return (
                  <li key={item.path} role="option" aria-selected={isActive}>
                    <button
                      type="button"
                      onMouseDown={(e) => e.preventDefault()}
                      onClick={() => handleChoose(item)}
                      onMouseEnter={() => setActiveIndex(idx)}
                      className={`flex w-full items-center justify-between gap-3 px-4 py-2.5 text-left transition cursor-pointer ${
                        isActive
                          ? 'bg-[#741FA2]/10 dark:bg-purple-500/20'
                          : 'hover:bg-[#741FA2]/5 dark:hover:bg-purple-500/10'
                      }`}
                    >
                      <div className="flex min-w-0 items-center gap-3">
                        <BrandIcon item={item} />
                        <div className="min-w-0">
                          <span className="block truncate text-[15px] font-medium text-[#020202] dark:text-white">
                            <HighlightMatch text={item.name} query={value} />
                          </span>
                          {item.subtitle && (
                            <span className="block truncate text-[11px] text-slate-500 dark:text-slate-400">
                              {item.subtitle}
                            </span>
                          )}
                        </div>
                      </div>

                      <span className="inline-flex shrink-0 items-center gap-1 rounded-full bg-[#741FA2]/10 px-2.5 py-0.5 text-xs font-semibold text-[#741FA2] dark:bg-purple-500/20 dark:text-purple-200">
                        <Zap className="h-3 w-3 fill-current" />
                        {tBadge(item.discount)}
                      </span>
                    </button>
                  </li>
                );
              })}
            </ul>
          ) : (
            <div className="px-4 py-3 text-sm text-[#3F3F3F] dark:text-slate-300">
              {t('No brands starting with', 'Brak marek zaczynających się od')} &ldquo;<strong>{value}</strong>&rdquo;.{' '}
              {t('Press Enter to search all deals.', 'Naciśnij Enter, aby przeszukać wszystkie zniżki.')}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
