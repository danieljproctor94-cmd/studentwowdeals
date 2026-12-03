import { useEffect, useMemo, useRef, useState } from 'react';
import { Search, X, Zap } from 'lucide-react';
import { useBrandsAZ, useDeals } from '../hooks/useCloudData';
import type { Deal } from '../types/deal';

interface PredictedBrand {
  key: string;
  name: string;
  discount: string;
  logoUrl?: string;
  brandInitials: string;
  brandBg: string;
  brandText: string;
  deal?: Deal;
}

const LOCAL_BRAND_LOGOS: Record<string, string> = {
  aliexpress: '/images/logo-aliexpress.jpg',
  zalando: '/images/logo-zalando.jpg',
  canva: '/images/logo-canva.png',
  'h&m': '/images/logo-hm.jpg',
  'uber eats': '/images/logo-ubereats.jpg',
  asos: '/images/logo-asos.jpg',
  'australia zoo': '/images/local-auszoo-logo.jpg',
  decathlon: '/images/local-decathlon-logo.jpg',
  'event cinemas': '/images/local-cinebuzz-logo.jpg',
  asus: '/images/local-asus-logo.jpg',
  "grill'd": '/images/partner-grilld.png',
  'anytime fitness': '/images/partner-anytime.jpg',
  subway: '/images/partner-subway.jpg',
  temu: '/images/card-temu.png',
  uber: '/images/card-uber.png',
  wolt: '/images/card-wolt.png',
};

const BRAND_DOMAINS: Record<string, string> = {
  acer: 'acer.com',
  adrenaline: 'adrenaline.com.au',
  aerie: 'ae.com',
  airbnb: 'airbnb.com',
  amazon: 'amazon.com',
  apple: 'apple.com',
  'armani beauty': 'giorgioarmanibeauty.com',
  athleta: 'athleta.gap.com',
  boohoo: 'boohoo.com',
  'booking.com': 'booking.com',
  'boost juice': 'boostjuice.com.au',
  'city beach': 'citybeach.com',
  'colette hayman': 'colettehayman.com.au',
  'culture kings': 'culturekings.com.au',
  dell: 'dell.com',
  deliveroo: 'deliveroo.com.au',
  echt: 'echt.com.au',
  emirates: 'emirates.com',
  everlane: 'everlane.com',
  grammarly: 'grammarly.com',
  greyhound: 'greyhound.com.au',
  hoka: 'hoka.com',
  'hydro flask': 'hydroflask.com',
  'kate spade': 'katespade.com',
  "mcdonald's": 'mcdonalds.com',
  myprotein: 'myprotein.com',
  nike: 'nike.com',
  'the north face': 'thenorthface.com',
  prettylittlething: 'prettylittlething.com',
  spotify: 'spotify.com',
  'steve madden': 'stevemadden.com',
  vans: 'vans.com',
  "victoria's secret": 'victoriassecret.com',
  'white fox': 'whitefoxboutique.com',
};

function resolveBrandLogo(brandName: string, existingLogo?: string): string | undefined {
  if (existingLogo) return existingLogo;
  const key = brandName.trim().toLowerCase();
  if (LOCAL_BRAND_LOGOS[key]) return LOCAL_BRAND_LOGOS[key];
  if (BRAND_DOMAINS[key]) {
    return `https://www.google.com/s2/favicons?domain=${encodeURIComponent(BRAND_DOMAINS[key])}&sz=64`;
  }
  return undefined;
}

function BrandIcon({ item }: { item: PredictedBrand }) {
  const [imgFailed, setImgFailed] = useState(false);

  if (item.logoUrl && !imgFailed) {
    return (
      <div className="flex h-9 w-9 shrink-0 items-center justify-center overflow-hidden rounded-[8px] border border-slate-200/80 bg-white p-1 shadow-2xs">
        <img
          src={item.logoUrl}
          alt={`${item.name} logo`}
          loading="lazy"
          decoding="async"
          onError={() => setImgFailed(true)}
          className="h-full w-full object-contain"
        />
      </div>
    );
  }

  return (
    <span
      className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-[8px] text-xs font-bold shadow-2xs ${item.brandBg} ${item.brandText}`}
    >
      {item.brandInitials}
    </span>
  );
}

interface BrandSearchInputProps {
  value: string;
  onChange: (value: string) => void;
  onSelectBrand: (brandName: string, matchedDeal?: Deal) => void;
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
  placeholder = 'Search brands (e.g. ASOS, Apple, Uber Eats, Canva...)',
  ariaLabel = 'Search brands',
  showSubmitButton = false,
  submitLabel = 'Search Deals',
  inputHeightClass = 'h-12',
  variant = 'default',
}: BrandSearchInputProps) {
  const { deals } = useDeals();
  const { brands } = useBrandsAZ();
  const [open, setOpen] = useState(false);
  const [activeIndex, setActiveIndex] = useState(-1);
  const containerRef = useRef<HTMLDivElement>(null);

  // Merge all deals + A-Z directory brands with real image icons for every brand
  const allBrands = useMemo<PredictedBrand[]>(() => {
    const byName = new Map<string, PredictedBrand>();

    for (const d of deals) {
      const cleanName = d.brand.trim();
      const key = cleanName.toLowerCase();
      if (!byName.has(key)) {
        byName.set(key, {
          key,
          name: cleanName,
          discount: d.discountBadge,
          logoUrl: resolveBrandLogo(cleanName, d.logoUrl),
          brandInitials: d.brandInitials,
          brandBg: d.brandBg,
          brandText: d.brandText,
          deal: d,
        });
      }
    }

    for (const list of Object.values(brands)) {
      for (const item of list) {
        const cleanName = item.name
          .replace(/\s+Student Discount Code$/i, '')
          .replace(/\s+Student Discount$/i, '')
          .replace(/\s+Student Deal$/i, '')
          .replace(/\s+Student Offer$/i, '')
          .replace(/\s+CineBuzz Student$/i, '')
          .trim();
        const key = cleanName.toLowerCase();
        if (!byName.has(key)) {
          const matchedDeal = deals.find((d) => d.slug === item.slug);
          byName.set(key, {
            key,
            name: cleanName,
            discount: item.discount,
            logoUrl: resolveBrandLogo(cleanName),
            brandInitials: cleanName.slice(0, 2).toUpperCase(),
            brandBg: 'bg-[#741FA2]',
            brandText: 'text-white',
            deal: matchedDeal,
          });
        }
      }
    }

    return Array.from(byName.values());
  }, [deals, brands]);

  // Predict brand names starting from the very first typed letter (prefix matches first)
  const predictions = useMemo(() => {
    const q = value.trim().toLowerCase();
    if (!q) return [];

    const startsWith: PredictedBrand[] = [];
    const contains: PredictedBrand[] = [];

    for (const brand of allBrands) {
      if (brand.key.startsWith(q)) {
        startsWith.push(brand);
      } else if (brand.key.includes(q)) {
        contains.push(brand);
      }
    }

    startsWith.sort((a, b) => a.name.localeCompare(b.name));
    contains.sort((a, b) => a.name.localeCompare(b.name));

    return [...startsWith, ...contains].slice(0, 8);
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
    onSelectBrand(item.name, item.deal);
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
            aria-label={ariaLabel}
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
            placeholder={placeholder}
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
              aria-label="Clear search"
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
            {submitLabel}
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
                  <li key={item.key} role="option" aria-selected={isActive}>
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
                        <span className="truncate text-[15px] font-medium text-[#020202] dark:text-white">
                          <HighlightMatch text={item.name} query={value} />
                        </span>
                      </div>

                      <span className="inline-flex shrink-0 items-center gap-1 rounded-full bg-[#741FA2]/10 px-2.5 py-0.5 text-xs font-semibold text-[#741FA2] dark:bg-purple-500/20 dark:text-purple-200">
                        <Zap className="h-3 w-3 fill-current" />
                        {item.discount}
                      </span>
                    </button>
                  </li>
                );
              })}
            </ul>
          ) : (
            <div className="px-4 py-3 text-sm text-[#3F3F3F] dark:text-slate-300">
              No brands starting with &ldquo;<strong>{value}</strong>&rdquo; — press Enter to search all deals.
            </div>
          )}
        </div>
      )}
    </div>
  );
}
