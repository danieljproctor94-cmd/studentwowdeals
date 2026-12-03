import { useState } from 'react';
import { Link, NavLink, useLocation, useNavigate } from 'react-router-dom';
import {
  ArrowDownAZ,
  Bookmark,
  ChevronDown,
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
  { code: 'AU', label: 'Australia', to: '/country/au' },
  { code: 'NZ', label: 'New Zealand', to: '/country/nz' },
  { code: 'GB', label: 'United Kingdom', to: '/country/uk' },
  { code: 'US', label: 'United States', to: '/country/us' },
  { code: 'CA', label: 'Canada', to: '/country/ca' },
  { code: 'DK', label: 'Denmark', to: '/country/dk' },
  { code: 'ES', label: 'Spain', to: '/country/es' },
  { code: 'FR', label: 'France', to: '/country/fr' },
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
  const { savedIds, verifiedEmail, countryCode, setCountryCode, openDealModal } = useApp();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [countryMenuOpen, setCountryMenuOpen] = useState(false);
  const [headerQuery, setHeaderQuery] = useState('');
  const location = useLocation();
  const navigate = useNavigate();

  const currentCountryName = COUNTRY_META[countryCode]?.name ?? countryCode;
  const hideCategoriesBar =
    location.pathname === '/login' ||
    location.pathname === '/join-now' ||
    location.pathname === '/verify';

  const handleSelectCountry = (code: string, to: string) => {
    setCountryCode(code);
    setCountryMenuOpen(false);
    navigate(to);
  };

  return (
    <header className="sticky top-0 z-40">
      {/* Primary Royal Purple Bar (#741FA2) */}
      <div className="bg-[#741FA2] text-white">
        <div className="mx-auto flex h-[68px] max-w-7xl items-center justify-between gap-4 px-4 sm:px-6 lg:px-8">
          {/* Left-aligned Logo + Primary Navigation */}
          <div className="flex items-center gap-5 xl:gap-6">
            <Link
              to="/"
              aria-label="Student Wow Deals Home"
              className="flex shrink-0 items-center transition hover:opacity-95"
            >
              <BrandLogo className="h-9 w-auto" />
            </Link>

            <nav className="hidden items-center gap-1 lg:flex" aria-label="Main navigation">
              <NavLink
                to="/local-deals"
                className={({ isActive }) =>
                  `inline-flex items-center gap-1.5 rounded-full px-3.5 py-2 text-[15px] font-medium transition ${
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
          </div>

          {/* Desktop Right Actions: Search, Saved, Current Country Flag, Login, Join now */}
          <div className="hidden items-center gap-2.5 lg:flex">
            <div className="w-48 xl:w-56">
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
                    openDealModal(matchedDeal);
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

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div className="max-h-[75vh] overflow-y-auto border-b border-purple-900/40 bg-[#54366D] px-5 py-5 text-white shadow-xl lg:hidden">
          <div className="mb-4">
            <BrandSearchInput
              variant="header"
              inputHeightClass="h-10"
              value={headerQuery}
              onChange={setHeaderQuery}
              placeholder="Search brands..."
              ariaLabel="Search student discount brands"
              onSubmitSearch={(q) => {
                setMobileOpen(false);
                navigate(q ? `/discounts?q=${encodeURIComponent(q)}` : '/discounts');
              }}
              onSelectBrand={(brandName, matchedDeal) => {
                setHeaderQuery('');
                setMobileOpen(false);
                if (matchedDeal) {
                  openDealModal(matchedDeal);
                } else {
                  navigate(`/discounts?q=${encodeURIComponent(brandName)}`);
                }
              }}
            />
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <p className="text-xs font-bold uppercase tracking-wider text-[#00E5FF]">Explore</p>
              <div className="mt-2 flex flex-col gap-1.5 text-sm">
                <Link to="/local-deals" onClick={() => setMobileOpen(false)} className="py-1 hover:underline">
                  Map / Local Deals
                </Link>
                {DISCOUNT_MENU.map((item) => (
                  <Link key={item.label} to={item.to} onClick={() => setMobileOpen(false)} className="py-1 hover:underline">
                    {item.label}
                  </Link>
                ))}
                <Link to="/brands" onClick={() => setMobileOpen(false)} className="py-1 hover:underline">
                  Brands A–Z
                </Link>
              </div>
            </div>

            <div>
              <p className="text-xs font-bold uppercase tracking-wider text-[#00E5FF]">Blog &amp; More</p>
              <div className="mt-2 flex flex-col gap-1.5 text-sm">
                <Link to="/blog" onClick={() => setMobileOpen(false)} className="py-1 hover:underline">
                  Student Blog
                </Link>
                {MORE_MENU.map((item) => (
                  <Link key={item.label} to={item.to} onClick={() => setMobileOpen(false)} className="py-1 hover:underline">
                    {item.label}
                  </Link>
                ))}
              </div>
            </div>
          </div>

          <div className="mt-5 flex flex-col gap-2.5 border-t border-white/20 pt-4 sm:flex-row">
            <Link
              to="/login"
              onClick={() => setMobileOpen(false)}
              className="inline-flex flex-1 items-center justify-center gap-2 rounded-full border-2 border-white px-5 py-2.5 text-sm font-medium text-white"
            >
              <User className="h-4 w-4" />
              Login
            </Link>
            <Link
              to="/join-now"
              onClick={() => setMobileOpen(false)}
              className="inline-flex flex-1 items-center justify-center gap-2 rounded-full bg-white px-5 py-2.5 text-sm font-semibold text-[#741FA2]"
            >
              {verifiedEmail ? 'Verified Member' : "Join Now, It's Free!"}
            </Link>
          </div>
        </div>
      )}
    </header>
  );
}
