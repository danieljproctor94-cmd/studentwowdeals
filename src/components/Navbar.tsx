import { useEffect, useState } from 'react';
import { Link, NavLink, useLocation, useNavigate } from 'react-router-dom';
import {
  ArrowDownAZ,
  BookOpen,
  Bookmark,
  Building2,
  ChevronDown,
  ChevronRight,
  Flame,
  Globe,
  HeartPulse,
  Menu,
  Navigation,
  Plane,
  ShieldCheck,
  Shirt,
  Ticket,
  User,
  Utensils,
  X,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { BrandLogo } from './BrandLogo';
import { COUNTRY_META, CountryFlag } from './CountryFlag';
import { BrandSearchInput } from './BrandSearchInput';
import { getDealPath } from '../lib/routes';

const DISCOUNT_MENU = [
  { label: 'All Discounts', to: '/discounts' },
  { label: 'Food & Drink', to: '/discounts/food-drink' },
  { label: 'Fashion', to: '/discounts/fashion' },
  { label: 'Entertainment', to: '/discounts/entertainment' },
  { label: 'Health & Fitness', to: '/discounts/health-fitness' },
  { label: 'Accommodation', to: '/student-accommodation' },
  { label: 'Student Travel', to: '/discounts/student-travel' },
];

const BLOG_MENU = [
  { label: 'All Blog Guides', to: '/blog' },
  { label: 'Save Money', to: '/blog/category/save-money' },
  { label: 'Make Money', to: '/blog/category/make-money' },
  { label: 'Banking & Budgeting', to: '/blog/category/budgeting' },
  { label: 'Top 10 List', to: '/blog/category/top-10-deals' },
  { label: 'Write For Us', to: '/contact' },
];

const MORE_MENU = [
  { label: 'How it works', to: '/how-it-works' },
  { label: 'About Us', to: '/about-us' },
  { label: 'Advertise', to: '/advertise' },
  { label: 'Add a local deal', to: '/add-listing' },
  { label: 'Download the App', to: '/student-wow-deals-app' },
  { label: 'Contact Us', to: '/contact' },
];

const QUICK_COUNTRIES = [
  { code: 'AU', label: 'Australia', to: '/au' },
  { code: 'NZ', label: 'New Zealand', to: '/nz' },
  { code: 'GB', label: 'United Kingdom', to: '/uk' },
  { code: 'US', label: 'United States', to: '/us' },
  { code: 'CA', label: 'Canada', to: '/ca' },
  { code: 'DK', label: 'Denmark', to: '/studierabatter' },
  { code: 'ES', label: 'Spain', to: '/descuento-estudiantes' },
  { code: 'FR', label: 'France', to: '/fr' },
];

const SUBBAR_ITEMS = [
  { label: 'Global', to: '/country-list', icon: Globe, hasChevron: true },
  { label: 'All Deals', to: '/discounts', icon: Flame },
  { label: 'Fashion', to: '/discounts/fashion', icon: Shirt },
  { label: 'Food & Drink', to: '/discounts/food-drink', icon: Utensils },
  { label: 'Entertainment', to: '/discounts/entertainment', icon: Ticket },
  { label: 'Health & Fitness', to: '/discounts/health-fitness', icon: HeartPulse },
  { label: 'Travel', to: '/discounts/student-travel', icon: Plane },
  { label: 'Brands A-Z', to: '/brands', icon: ArrowDownAZ },
];

function DesktopDropdown({
  label,
  to,
  items,
}: {
  label: string;
  to?: string;
  items: { label: string; to: string }[];
}) {
  return (
    <div className="group relative">
      {to ? (
        <NavLink
          to={to}
          className={({ isActive }) =>
            `inline-flex items-center gap-1 rounded-full px-3.5 py-2 text-[15px] font-medium transition ${
              isActive
                ? 'bg-white/20 text-white'
                : 'text-white/95 hover:bg-white/15 hover:text-white'
            }`
          }
        >
          <span>{label}</span>
          <ChevronDown className="h-4 w-4 transition-transform group-hover:rotate-180" />
        </NavLink>
      ) : (
        <button
          type="button"
          className="inline-flex items-center gap-1 rounded-full px-3.5 py-2 text-[15px] font-medium text-white/95 transition hover:bg-white/15 hover:text-white cursor-pointer"
        >
          <span>{label}</span>
          <ChevronDown className="h-4 w-4 transition-transform group-hover:rotate-180" />
        </button>
      )}

      <div className="pointer-events-none invisible absolute left-0 top-full z-50 pt-2 opacity-0 transition duration-150 group-hover:pointer-events-auto group-hover:visible group-hover:opacity-100 group-focus-within:pointer-events-auto group-focus-within:visible group-focus-within:opacity-100">
        <div className="swd-card-shadow w-56 rounded-[10px] border border-slate-100 bg-white py-2 dark:border-purple-900/60 dark:bg-[#1B1226]">
          {items.map((item) => (
            <Link
              key={item.label}
              to={item.to}
              className="block px-4 py-2 text-sm font-medium text-[#181818] transition hover:bg-[#741FA2]/8 hover:text-[#741FA2] dark:text-slate-200 dark:hover:bg-purple-500/15 dark:hover:text-purple-200"
            >
              {item.label}
            </Link>
          ))}
        </div>
      </div>
    </div>
  );
}

export function Navbar() {
  const { savedIds, verifiedEmail, countryCode, setCountryCode } = useApp();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [mobileSection, setMobileSection] = useState<'blog' | 'more' | null>(null);
  const [countryMenuOpen, setCountryMenuOpen] = useState(false);
  const [headerQuery, setHeaderQuery] = useState('');
  const location = useLocation();
  const navigate = useNavigate();

  const currentCountryName = COUNTRY_META[countryCode]?.name ?? countryCode;
  const hideCategoriesBar =
    location.pathname === '/login' ||
    location.pathname === '/join-now' ||
    location.pathname === '/verify' ||
    location.pathname.startsWith('/admin');

  // Close mobile drawer on route change, Escape key, and lock body scroll while open
  useEffect(() => {
    setMobileOpen(false);
  }, [location.pathname]);

  useEffect(() => {
    if (!mobileOpen) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setMobileOpen(false);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [mobileOpen]);

  const handleSelectCountry = (code: string, to: string) => {
    setCountryCode(code);
    setCountryMenuOpen(false);
    setMobileOpen(false);
    navigate(to);
  };

  const MOBILE_CATEGORIES = [
    { label: 'Fashion', to: '/discounts/fashion', icon: Shirt },
    { label: 'Food & Drink', to: '/discounts/food-drink', icon: Utensils },
    { label: 'Entertainment', to: '/discounts/entertainment', icon: Ticket },
    { label: 'Health & Fitness', to: '/discounts/health-fitness', icon: HeartPulse },
    { label: 'Travel', to: '/discounts/student-travel', icon: Plane },
    { label: 'Accommodation', to: '/student-accommodation', icon: Building2 },
  ];

  return (
    <>
    <header className="sticky top-0 z-40">
      {/* Primary Royal Purple Bar (#741FA2) */}
      <div className="bg-[#741FA2] text-white">
        <div className="mx-auto flex h-[68px] max-w-7xl items-center justify-between gap-4 px-4 sm:px-6 lg:px-8">
          {/* Official Logo (Left) */}
          <Link
            to="/"
            aria-label="Student Wow Deals Home"
            className="flex shrink-0 items-center transition hover:opacity-95"
          >
            <BrandLogo className="h-9 w-auto" />
          </Link>

          {/* All Desktop Menu Items & Actions Right-Aligned */}
          <div className="ml-auto hidden items-center gap-2.5 lg:flex">
            <nav className="flex items-center gap-0.5" aria-label="Main navigation">
              <NavLink
                to="/local-deals"
                className={({ isActive }) =>
                  `inline-flex items-center gap-1.5 rounded-full px-3 py-2 text-[15px] font-medium transition ${
                    isActive
                      ? 'bg-white/20 text-white'
                      : 'text-white/95 hover:bg-white/15 hover:text-white'
                  }`
                }
              >
                <Navigation className="h-4 w-4" />
                <span>Map</span>
              </NavLink>

              <DesktopDropdown label="Discounts" to="/discounts" items={DISCOUNT_MENU} />
              <DesktopDropdown label="Blog" to="/blog" items={BLOG_MENU} />
              <DesktopDropdown label="More" items={MORE_MENU} />
            </nav>

            <div className="w-44 xl:w-52">
              <BrandSearchInput
                variant="header"
                inputHeightClass="h-9"
                value={headerQuery}
                onChange={setHeaderQuery}
                placeholder="Search brands..."
                ariaLabel="Search student discount brands"
                onSubmitSearch={(q) => {
                  navigate(q ? `/discounts?q=${encodeURIComponent(q)}` : '/discounts');
                }}
                onSelectBrand={(brandName, matchedDeal) => {
                  setHeaderQuery('');
                  if (matchedDeal) {
                    navigate(getDealPath(matchedDeal));
                  } else {
                    navigate(`/discounts?q=${encodeURIComponent(brandName)}`);
                  }
                }}
              />
            </div>

            <Link
              to="/saved"
              aria-label={`Saved deals (${savedIds.length})`}
              className="relative flex h-9 w-9 items-center justify-center rounded-full border border-white/30 bg-white/10 text-white transition hover:bg-white/20"
            >
              <Bookmark className="h-4 w-4" />
              {savedIds.length > 0 && (
                <span className="absolute -right-1 -top-1 flex h-4 min-w-4 items-center justify-center rounded-full bg-[#00E5FF] px-1 text-[10px] font-bold text-[#020202]">
                  {savedIds.length}
                </span>
              )}
            </Link>

            {/* Current Browsing Country Flag Button + Switcher Dropdown */}
            <div className="group relative">
              <button
                type="button"
                onClick={() => setCountryMenuOpen((prev) => !prev)}
                title={`Browsing from ${currentCountryName}`}
                aria-label={`Current country: ${currentCountryName}. Click to change country`}
                aria-expanded={countryMenuOpen}
                className="flex h-9 w-9 items-center justify-center rounded-full border border-white/40 bg-white/15 p-1 transition hover:bg-white/25 cursor-pointer"
              >
                <CountryFlag code={countryCode} className="h-6 w-6 shadow-xs" />
              </button>

              <div
                className={`absolute right-0 top-full z-50 pt-2 transition duration-150 ${
                  countryMenuOpen
                    ? 'pointer-events-auto visible opacity-100'
                    : 'pointer-events-none invisible opacity-0 group-hover:pointer-events-auto group-hover:visible group-hover:opacity-100'
                }`}
              >
                <div className="swd-card-shadow w-56 rounded-[10px] border border-slate-100 bg-white py-2 text-[#181818] dark:border-purple-900/60 dark:bg-[#1B1226] dark:text-slate-100">
                  <div className="border-b border-slate-100 px-4 py-2 dark:border-purple-900/50">
                    <p className="text-[11px] font-bold uppercase tracking-wider text-[#741FA2] dark:text-purple-300">
                      Browsing from
                    </p>
                    <div className="mt-1 flex items-center gap-2 text-sm font-semibold">
                      <CountryFlag code={countryCode} className="h-4 w-4" />
                      <span>{currentCountryName}</span>
                    </div>
                  </div>
                  <div className="py-1">
                    {QUICK_COUNTRIES.map((item) => (
                      <button
                        key={item.code}
                        type="button"
                        onClick={() => handleSelectCountry(item.code, item.to)}
                        className={`flex w-full items-center gap-2.5 px-4 py-2 text-left text-sm font-medium transition hover:bg-[#741FA2]/8 hover:text-[#741FA2] cursor-pointer ${
                          countryCode === item.code ? 'bg-[#741FA2]/8 text-[#741FA2]' : ''
                        }`}
                      >
                        <CountryFlag code={item.code} className="h-4 w-4" />
                        <span>{item.label}</span>
                      </button>
                    ))}
                  </div>
                  <div className="border-t border-slate-100 pt-1 dark:border-purple-900/50">
                    <Link
                      to="/country-list"
                      onClick={() => setCountryMenuOpen(false)}
                      className="block px-4 py-2 text-xs font-bold text-[#741FA2] hover:underline dark:text-purple-300"
                    >
                      View All Countries &rarr;
                    </Link>
                  </div>
                </div>
              </div>
            </div>

            <Link
              to="/login"
              className="inline-flex items-center gap-1.5 rounded-full px-3.5 py-2 text-[15px] font-medium text-white/95 transition hover:bg-white/15 hover:text-white"
            >
              <User className="h-4 w-4" />
              <span>{verifiedEmail ? 'Account' : 'Login'}</span>
            </Link>

            <Link
              to="/join-now"
              className={`inline-flex items-center gap-1.5 rounded-full px-5 py-2 text-[15px] font-medium transition ${
                verifiedEmail
                  ? 'bg-white text-[#741FA2] hover:bg-white/90'
                  : 'border-2 border-white bg-transparent text-white hover:bg-white hover:text-[#741FA2]'
              }`}
            >
              {verifiedEmail && <ShieldCheck className="h-4 w-4" />}
              <span>{verifiedEmail ? 'Verified' : 'Join now'}</span>
            </Link>
          </div>

          {/* Mobile Actions: Saved, Current Country Flag, Menu */}
          <div className="flex items-center gap-2 lg:hidden">
            <Link
              to="/saved"
              aria-label={`Saved deals (${savedIds.length})`}
              className="relative flex h-9 w-9 items-center justify-center rounded-full border border-white/30 bg-white/10 text-white"
            >
              <Bookmark className="h-4 w-4" />
              {savedIds.length > 0 && (
                <span className="absolute -right-1 -top-1 flex h-4 min-w-4 items-center justify-center rounded-full bg-[#00E5FF] px-1 text-[10px] font-bold text-[#020202]">
                  {savedIds.length}
                </span>
              )}
            </Link>

            <Link
              to="/country-list"
              title={`Browsing from ${currentCountryName}`}
              aria-label={`Current country: ${currentCountryName}`}
              className="flex h-9 w-9 items-center justify-center rounded-full border border-white/40 bg-white/15 p-1"
            >
              <CountryFlag code={countryCode} className="h-6 w-6" />
            </Link>

            <button
              type="button"
              onClick={() => setMobileOpen((prev) => !prev)}
              aria-label="Toggle menu"
              aria-expanded={mobileOpen}
              className="flex h-9 w-9 items-center justify-center rounded-full border border-white/30 bg-white/10 text-white cursor-pointer"
            >
              {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
            </button>
          </div>
        </div>
      </div>

      {/* Secondary White Category Pill Bar — hidden on auth pages */}
      {!hideCategoriesBar && (
        <nav
          aria-label="Deal categories"
          className="swd-subbar-shadow border-b border-slate-200/80 bg-white dark:border-purple-950/60 dark:bg-[#1B1226]"
        >
          <div className="no-scrollbar mx-auto flex max-w-7xl items-center gap-3 overflow-x-auto px-4 py-3.5 sm:px-6 lg:justify-between lg:px-8">
            {SUBBAR_ITEMS.map(({ label, to, icon: Icon, hasChevron }) => {
              const active =
                to === '/discounts'
                  ? location.pathname === '/discounts'
                  : location.pathname.startsWith(to);
              return (
                <Link
                  key={label}
                  to={to}
                  className={`inline-flex shrink-0 items-center justify-center gap-2 whitespace-nowrap rounded-[10px] border px-4 py-2.5 text-sm font-medium shadow-2xs transition ${
                    active
                      ? 'border-[#741FA2] bg-[#741FA2]/10 text-[#741FA2] dark:border-purple-400 dark:bg-purple-500/20 dark:text-purple-200'
                      : 'border-[#A2A2A2]/30 bg-white text-black hover:border-[#741FA2]/50 hover:text-[#741FA2] dark:border-purple-900/60 dark:bg-[#231833] dark:text-slate-100 dark:hover:text-purple-300'
                  }`}
                >
                  <Icon className="h-[18px] w-[18px] shrink-0 text-[#741FA2] dark:text-purple-300" />
                  <span>{label}</span>
                  {hasChevron && <ChevronDown className="h-3.5 w-3.5 shrink-0 opacity-70" />}
                </Link>
              );
            })}
          </div>
        </nav>
      )}

      </header>

      {/* Modern White Slide-Over Mobile Side Menu */}
      <div
        className={`fixed inset-0 z-50 lg:hidden transition-opacity duration-300 ${
          mobileOpen ? 'pointer-events-auto opacity-100' : 'pointer-events-none opacity-0'
        }`}
        aria-hidden={!mobileOpen}
      >
        {/* Frosted Backdrop */}
        <div
          onClick={() => setMobileOpen(false)}
          className="absolute inset-0 bg-slate-950/45 backdrop-blur-xs"
        />

        {/* Pure White Slide-Over Side Drawer */}
        <aside
          role="dialog"
          aria-modal="true"
          aria-label="Mobile navigation menu"
          className={`absolute inset-y-0 right-0 flex w-[88vw] max-w-[360px] flex-col bg-white text-[#181818] shadow-2xl transition-transform duration-300 ease-out ${
            mobileOpen ? 'translate-x-0' : 'translate-x-full'
          }`}
        >
          {/* Crisp Drawer Header */}
          <div className="flex items-center justify-between border-b border-slate-100 px-5 py-4">
            <div className="flex items-center gap-2.5">
              <div className="flex h-8 w-8 items-center justify-center rounded-[10px] bg-[#741FA2] text-xs font-extrabold tracking-tight text-white shadow-xs">
                SWD
              </div>
              <div>
                <p className="text-sm font-bold leading-none text-[#020202]">
                  Student Wow Deals
                </p>
                <p className="mt-1 flex items-center gap-1.5 text-[11px] font-medium text-slate-500">
                  <CountryFlag code={countryCode} className="h-3.5 w-3.5" />
                  <span>{currentCountryName}</span>
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => setMobileOpen(false)}
              aria-label="Close menu"
              className="flex h-9 w-9 items-center justify-center rounded-full border border-slate-200 bg-slate-50 text-[#181818] transition hover:border-[#741FA2]/40 hover:bg-[#741FA2]/8 hover:text-[#741FA2] cursor-pointer"
            >
              <X className="h-4.5 w-4.5" />
            </button>
          </div>

          {/* Scrollable Body */}
          <div className="flex-1 overflow-y-auto px-5 py-4">
            {/* Clean Light Predictive Search */}
            <div className="mb-5">
              <BrandSearchInput
                variant="default"
                inputHeightClass="h-10"
                value={headerQuery}
                onChange={setHeaderQuery}
                placeholder="Search 800+ student brands..."
                ariaLabel="Search student discount brands"
                onSubmitSearch={(q) => {
                  setMobileOpen(false);
                  navigate(q ? `/discounts?q=${encodeURIComponent(q)}` : '/discounts');
                }}
                onSelectBrand={(brandName, matchedDeal) => {
                  setHeaderQuery('');
                  setMobileOpen(false);
                  if (matchedDeal) {
                    navigate(getDealPath(matchedDeal));
                  } else {
                    navigate(`/discounts?q=${encodeURIComponent(brandName)}`);
                  }
                }}
              />
            </div>

            {/* Quick Access 2x2 Tiles */}
            <div className="grid grid-cols-2 gap-2.5">
              <Link
                to="/discounts"
                onClick={() => setMobileOpen(false)}
                className="flex items-center gap-2.5 rounded-[12px] border border-slate-100 bg-[#FAFAFA] px-3.5 py-3 text-xs font-semibold text-[#020202] transition hover:border-[#741FA2]/35 hover:bg-[#741FA2]/5 hover:text-[#741FA2]"
              >
                <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-[9px] bg-[#741FA2]/10 text-[#741FA2]">
                  <Flame className="h-4 w-4" />
                </span>
                <span>All Deals</span>
              </Link>
              <Link
                to="/local-deals"
                onClick={() => setMobileOpen(false)}
                className="flex items-center gap-2.5 rounded-[12px] border border-slate-100 bg-[#FAFAFA] px-3.5 py-3 text-xs font-semibold text-[#020202] transition hover:border-[#741FA2]/35 hover:bg-[#741FA2]/5 hover:text-[#741FA2]"
              >
                <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-[9px] bg-[#741FA2]/10 text-[#741FA2]">
                  <Navigation className="h-4 w-4" />
                </span>
                <span>Local Map</span>
              </Link>
              <Link
                to="/brands"
                onClick={() => setMobileOpen(false)}
                className="flex items-center gap-2.5 rounded-[12px] border border-slate-100 bg-[#FAFAFA] px-3.5 py-3 text-xs font-semibold text-[#020202] transition hover:border-[#741FA2]/35 hover:bg-[#741FA2]/5 hover:text-[#741FA2]"
              >
                <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-[9px] bg-[#741FA2]/10 text-[#741FA2]">
                  <ArrowDownAZ className="h-4 w-4" />
                </span>
                <span>Brands A–Z</span>
              </Link>
              <Link
                to="/saved"
                onClick={() => setMobileOpen(false)}
                className="flex items-center gap-2.5 rounded-[12px] border border-slate-100 bg-[#FAFAFA] px-3.5 py-3 text-xs font-semibold text-[#020202] transition hover:border-[#741FA2]/35 hover:bg-[#741FA2]/5 hover:text-[#741FA2]"
              >
                <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-[9px] bg-[#741FA2]/10 text-[#741FA2]">
                  <Bookmark className="h-4 w-4" />
                </span>
                <span className="flex items-center gap-1.5">
                  Saved
                  {savedIds.length > 0 && (
                    <span className="rounded-full bg-[#741FA2] px-1.5 py-0.5 text-[10px] font-bold text-white">
                      {savedIds.length}
                    </span>
                  )}
                </span>
              </Link>
            </div>

            {/* Categories List */}
            <div className="mt-6">
              <p className="px-1 text-[11px] font-bold uppercase tracking-wider text-slate-400">
                Categories
              </p>
              <div className="mt-2 space-y-1">
                {MOBILE_CATEGORIES.map(({ label, to, icon: Icon }) => {
                  const active = location.pathname.startsWith(to);
                  return (
                    <Link
                      key={label}
                      to={to}
                      onClick={() => setMobileOpen(false)}
                      className={`flex items-center justify-between rounded-[10px] px-3 py-2.5 text-sm font-medium transition ${
                        active
                          ? 'bg-[#741FA2]/10 font-semibold text-[#741FA2]'
                          : 'text-[#181818] hover:bg-slate-50 hover:text-[#741FA2]'
                      }`}
                    >
                      <span className="flex items-center gap-3">
                        <Icon className="h-4 w-4 text-[#741FA2]" />
                        <span>{label}</span>
                      </span>
                      <ChevronRight className="h-4 w-4 text-slate-300" />
                    </Link>
                  );
                })}
              </div>
            </div>

            {/* Collapsible Blog & More Accordions */}
            <div className="mt-5 divide-y divide-slate-100 border-t border-slate-100 pt-2">
              <div className="py-1.5">
                <button
                  type="button"
                  onClick={() =>
                    setMobileSection((prev) => (prev === 'blog' ? null : 'blog'))
                  }
                  className="flex w-full items-center justify-between rounded-[10px] px-3 py-2.5 text-sm font-semibold text-[#020202] transition hover:bg-slate-50 cursor-pointer"
                >
                  <span className="flex items-center gap-3">
                    <BookOpen className="h-4 w-4 text-[#741FA2]" />
                    <span>Student Blog</span>
                  </span>
                  <ChevronDown
                    className={`h-4 w-4 text-slate-400 transition-transform ${
                      mobileSection === 'blog' ? 'rotate-180 text-[#741FA2]' : ''
                    }`}
                  />
                </button>
                {mobileSection === 'blog' && (
                  <div className="mt-1 space-y-0.5 pl-10 pr-2 pb-2">
                    {BLOG_MENU.map((item) => (
                      <Link
                        key={item.label}
                        to={item.to}
                        onClick={() => setMobileOpen(false)}
                        className="block rounded-[8px] px-2.5 py-2 text-sm text-[#3F3F3F] transition hover:bg-[#741FA2]/8 hover:text-[#741FA2]"
                      >
                        {item.label}
                      </Link>
                    ))}
                  </div>
                )}
              </div>

              <div className="py-1.5">
                <button
                  type="button"
                  onClick={() =>
                    setMobileSection((prev) => (prev === 'more' ? null : 'more'))
                  }
                  className="flex w-full items-center justify-between rounded-[10px] px-3 py-2.5 text-sm font-semibold text-[#020202] transition hover:bg-slate-50 cursor-pointer"
                >
                  <span className="flex items-center gap-3">
                    <Globe className="h-4 w-4 text-[#741FA2]" />
                    <span>More &amp; Support</span>
                  </span>
                  <ChevronDown
                    className={`h-4 w-4 text-slate-400 transition-transform ${
                      mobileSection === 'more' ? 'rotate-180 text-[#741FA2]' : ''
                    }`}
                  />
                </button>
                {mobileSection === 'more' && (
                  <div className="mt-1 space-y-0.5 pl-10 pr-2 pb-2">
                    {MORE_MENU.map((item) => (
                      <Link
                        key={item.label}
                        to={item.to}
                        onClick={() => setMobileOpen(false)}
                        className="block rounded-[8px] px-2.5 py-2 text-sm text-[#3F3F3F] transition hover:bg-[#741FA2]/8 hover:text-[#741FA2]"
                      >
                        {item.label}
                      </Link>
                    ))}
                  </div>
                )}
              </div>
            </div>

            {/* Quick Country Switcher Strip */}
            <div className="mt-4 rounded-[12px] border border-slate-100 bg-[#FAFAFA] p-3.5">
              <div className="flex items-center justify-between">
                <p className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
                  Switch Country
                </p>
                <Link
                  to="/country-list"
                  onClick={() => setMobileOpen(false)}
                  className="text-[11px] font-semibold text-[#741FA2] hover:underline"
                >
                  View all
                </Link>
              </div>
              <div className="mt-2.5 flex flex-wrap gap-2">
                {QUICK_COUNTRIES.map((item) => {
                  const active = countryCode === item.code;
                  return (
                    <button
                      key={item.code}
                      type="button"
                      onClick={() => handleSelectCountry(item.code, item.to)}
                      title={item.label}
                      className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-xs font-medium transition cursor-pointer ${
                        active
                          ? 'border-[#741FA2] bg-[#741FA2]/10 text-[#741FA2]'
                          : 'border-slate-200 bg-white text-[#3F3F3F] hover:border-[#741FA2]/40'
                      }`}
                    >
                      <CountryFlag code={item.code} className="h-4 w-4" />
                      <span>{item.code}</span>
                    </button>
                  );
                })}
              </div>
            </div>
          </div>

          {/* Clean Sticky White Bottom CTA Footer */}
          <div className="border-t border-slate-100 bg-white px-5 py-4">
            <div className="grid grid-cols-2 gap-2.5">
              <Link
                to="/login"
                onClick={() => setMobileOpen(false)}
                className="inline-flex items-center justify-center gap-1.5 rounded-full border border-[#741FA2]/30 bg-white px-4 py-2.5 text-sm font-semibold text-[#741FA2] transition hover:bg-[#741FA2]/5"
              >
                <User className="h-4 w-4" />
                <span>Login</span>
              </Link>
              <Link
                to="/join-now"
                onClick={() => setMobileOpen(false)}
                className="inline-flex items-center justify-center gap-1.5 rounded-full bg-[#741FA2] px-4 py-2.5 text-sm font-semibold text-white shadow-xs transition hover:bg-[#54366D]"
              >
                {verifiedEmail && <ShieldCheck className="h-4 w-4" />}
                <span>{verifiedEmail ? 'Verified' : 'Join Free'}</span>
              </Link>
            </div>
          </div>
        </aside>
      </div>
    </>
  );
}
