import { useEffect, useRef, useState } from 'react';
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
  GraduationCap,
  HeartPulse,
  Kanban,
  LayoutDashboard,
  LogOut,
  Menu,
  Navigation,
  Plane,
  PlusCircle,
  QrCode,
  Settings,
  Shield,
  Shirt,
  Store,
  Ticket,
  User,
  Users,
  Utensils,
  X,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { useLocale } from '../hooks/useLocale';
import { BrandLogo } from './BrandLogo';
import { CountryFlag } from './CountryFlag';
import { BrandSearchInput } from './BrandSearchInput';
import { ThemedSelect } from './ThemedSelect';
import { getDealPath } from '../lib/routes';
import {
  getBestLocalDealsDestination,
  getCountryDisplayName,
} from '../lib/geoDeals';

const DISCOUNT_MENU = [
  { label: 'All Discounts', pl: 'Wszystkie zniżki', to: '/discounts' },
  { label: 'Food & Drink', pl: 'Jedzenie i Napoje', to: '/discounts/food-drink' },
  { label: 'Fashion', pl: 'Moda i Uroda', to: '/discounts/fashion' },
  { label: 'Entertainment', pl: 'Rozrywka i Tech', to: '/discounts/entertainment' },
  { label: 'Health & Fitness', pl: 'Zdrowie i Fitness', to: '/discounts/health-fitness' },
  { label: 'Accommodation', pl: 'Zakwaterowanie', to: '/student-accommodation' },
  { label: 'Student Travel', pl: 'Podróże Studenckie', to: '/discounts/student-travel' },
];

const BLOG_MENU = [
  { label: 'All Blog Guides', to: '/blog' },
  { label: 'Save Money', to: '/blog/category/save-money' },
  { label: 'Make Money', to: '/blog/category/make-money' },
  { label: 'Banking & Budgeting', to: '/blog/category/student-banking' },
  { label: 'Study & Uni Life', to: '/blog/category/study' },
  { label: 'Student Travel', to: '/blog/category/travel' },
  { label: 'Top 10 List', to: '/blog/category/top-10-deals' },
  { label: 'Our Authors', to: '/blog/our-authors' },
];

const MORE_MENU = [
  { label: 'How it works', pl: 'Jak to działa', to: '/how-it-works' },
  { label: 'About Us', pl: 'O nas', to: '/about-us' },
  { label: 'Advertise', pl: 'Reklama dla firm', to: '/advertise' },
  { label: 'Business Partner Login', pl: 'Panel Partnera', to: '/business/login' },
  { label: 'Add a local deal', pl: 'Dodaj ofertę', to: '/add-listing' },
  { label: 'Download the App', pl: 'Pobierz aplikację', to: '/student-wow-deals-app' },
  { label: 'Contact Us', pl: 'Kontakt', to: '/contact' },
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
  { code: 'TH', label: 'Thailand', to: '/th' },
  { code: 'PL', label: 'Polska', to: '/pl' },
];

const SUBBAR_ITEMS = [
  { label: 'Global', pl: 'Kraje', to: '/country-list', icon: Globe, hasChevron: true },
  { label: 'All Deals', pl: 'Wszystkie', to: '/discounts', icon: Flame },
  { label: 'Fashion', pl: 'Moda', to: '/discounts/fashion', icon: Shirt },
  { label: 'Food & Drink', pl: 'Jedzenie', to: '/discounts/food-drink', icon: Utensils },
  { label: 'Entertainment', pl: 'Rozrywka', to: '/discounts/entertainment', icon: Ticket },
  { label: 'Health & Fitness', pl: 'Fitness', to: '/discounts/health-fitness', icon: HeartPulse },
  { label: 'Travel', pl: 'Podróże', to: '/discounts/student-travel', icon: Plane },
  { label: 'Brands A-Z', pl: 'Marki A-Z', to: '/brands', icon: ArrowDownAZ },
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
  const {
    user,
    userRole,
    isAdmin,
    isStudentVerified,
    wowId,
    pendingBusinessEditsCount,
    savedIds,
    verifiedEmail,
    clearVerification,
    countryCode,
    detectedCountryCode,
    hasManualCountry,
    setCountryCode,
    resetCountryToDetected,
  } = useApp();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [mobileSection, setMobileSection] = useState<'blog' | 'more' | null>(null);
  const [countryMenuOpen, setCountryMenuOpen] = useState(false);
  const [accountMenuOpen, setAccountMenuOpen] = useState(false);
  const [mobileAccountOpen, setMobileAccountOpen] = useState(false);
  const [headerQuery, setHeaderQuery] = useState('');
  const desktopAccountRef = useRef<HTMLDivElement>(null);
  const mobileAccountRef = useRef<HTMLDivElement>(null);
  const location = useLocation();
  const navigate = useNavigate();
  const { isPl, l, t, unprefixedPath } = useLocale();

  const currentCountryName = getCountryDisplayName(countryCode);
  const detectedCountryName = getCountryDisplayName(detectedCountryCode);
  const normalizedPathname =
    unprefixedPath === '/' ? '/' : unprefixedPath.replace(/\/+$/, '');
  const hideCategoriesBar =
    normalizedPathname === '/login' ||
    normalizedPathname === '/join-now' ||
    normalizedPathname === '/verify' ||
    normalizedPathname === '/verify-student-email' ||
    normalizedPathname.startsWith('/admin') ||
    normalizedPathname.startsWith('/business');

  const localizedDiscountMenu = DISCOUNT_MENU.map((item) => ({
    label: isPl ? item.pl : item.label,
    to: l(item.to),
  }));
  const localizedMoreMenu = MORE_MENU.map((item) => ({
    label: isPl ? item.pl : item.label,
    to: l(item.to),
  }));

  const metaFirst = (user?.user_metadata as { first_name?: string } | undefined)?.first_name?.trim();
  const metaLast = (user?.user_metadata as { last_name?: string } | undefined)?.last_name?.trim();
  const emailPrefix = (verifiedEmail ?? '').split('@')[0] || 'Account';
  const displayName = metaFirst
    ? metaLast
      ? `${metaFirst} ${metaLast}`
      : metaFirst
    : isAdmin
      ? 'Admin'
      : emailPrefix;
  const roleLabel =
    isAdmin || userRole === 'admin'
      ? 'Admin'
      : userRole === 'business'
        ? 'Business'
        : isStudentVerified
          ? 'Verified'
          : 'Not Verified';
  const roleBadgeClass =
    isAdmin || userRole === 'admin'
      ? 'bg-[#741FA2] text-white'
      : userRole === 'business'
        ? 'bg-sky-100 text-sky-800 dark:bg-sky-950/60 dark:text-sky-300'
        : isStudentVerified
          ? 'bg-emerald-100 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300'
          : 'bg-amber-100 text-amber-800 dark:bg-amber-950/60 dark:text-amber-300';
  const shortLabel = metaFirst || (isAdmin ? 'Admin' : emailPrefix);
  const avatarInitials = (() => {
    if (metaFirst && metaLast) return `${metaFirst[0]}${metaLast[0]}`.toUpperCase();
    if (metaFirst) return metaFirst.slice(0, 2).toUpperCase();
    if (isAdmin && !verifiedEmail) return 'AD';
    const cleaned = emailPrefix.replace(/[^a-zA-Z0-9]/g, '');
    return (cleaned.slice(0, 2) || 'SW').toUpperCase();
  })();

  // Close menus on route change
  useEffect(() => {
    setMobileOpen(false);
    setAccountMenuOpen(false);
    setMobileAccountOpen(false);
  }, [location.pathname]);

  // Close account dropdowns on outside click or Escape
  useEffect(() => {
    if (!accountMenuOpen && !mobileAccountOpen) return;
    const onPointerDown = (e: MouseEvent) => {
      const target = e.target as Node;
      if (
        desktopAccountRef.current &&
        !desktopAccountRef.current.contains(target) &&
        accountMenuOpen
      ) {
        setAccountMenuOpen(false);
      }
      if (
        mobileAccountRef.current &&
        !mobileAccountRef.current.contains(target) &&
        mobileAccountOpen
      ) {
        setMobileAccountOpen(false);
      }
    };
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setAccountMenuOpen(false);
        setMobileAccountOpen(false);
      }
    };
    document.addEventListener('mousedown', onPointerDown);
    window.addEventListener('keydown', onKeyDown);
    return () => {
      document.removeEventListener('mousedown', onPointerDown);
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [accountMenuOpen, mobileAccountOpen]);

  const handleSignOut = async () => {
    setAccountMenuOpen(false);
    setMobileAccountOpen(false);
    setMobileOpen(false);
    await clearVerification();
    if (location.pathname.startsWith('/admin')) {
      navigate('/admin/login');
    }
  };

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
            to={l('/')}
            aria-label="Student Wow Deals Home"
            className="flex shrink-0 items-center transition hover:opacity-95"
          >
            <BrandLogo className="h-9 w-auto" />
          </Link>

          {/* All Desktop Menu Items & Actions Right-Aligned */}
          <div className="ml-auto hidden items-center gap-2.5 lg:flex">
            <nav className="flex items-center gap-0.5" aria-label="Main navigation">
              <NavLink
                to={l('/local-deals')}
                className={({ isActive }) =>
                  `inline-flex items-center gap-1.5 rounded-full px-3 py-2 text-[15px] font-medium transition ${
                    isActive
                      ? 'bg-white/20 text-white'
                      : 'text-white/95 hover:bg-white/15 hover:text-white'
                  }`
                }
              >
                <Navigation className="h-4 w-4" />
                <span>{t('Map', 'Mapa')}</span>
              </NavLink>

              <DesktopDropdown
                label={t('Discounts', 'Zniżki')}
                to={l('/discounts')}
                items={localizedDiscountMenu}
              />
              <DesktopDropdown label="Blog" to="/blog" items={BLOG_MENU} />
              <DesktopDropdown label={t('More', 'Więcej')} items={localizedMoreMenu} />
            </nav>

            <div className="w-44 xl:w-52">
              <BrandSearchInput
                variant="header"
                inputHeightClass="h-9"
                value={headerQuery}
                onChange={setHeaderQuery}
                placeholder={t('Search brands...', 'Szukaj marek...')}
                ariaLabel={t('Search student discount brands', 'Szukaj zniżek studenckich')}
                onSubmitSearch={(q) => {
                  navigate(l(q ? `/discounts?q=${encodeURIComponent(q)}` : '/discounts'));
                }}
                onSelectBrand={(brandName, matchedDeal, targetPath) => {
                  setHeaderQuery('');
                  if (targetPath) {
                    navigate(l(targetPath));
                  } else if (matchedDeal) {
                    navigate(l(getDealPath(matchedDeal)));
                  } else {
                    navigate(l(`/discounts?q=${encodeURIComponent(brandName)}`));
                  }
                }}
              />
            </div>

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
                      {hasManualCountry
                        ? t('Selected country', 'Wybrany kraj')
                        : t('Detected location', 'Wykryta lokalizacja')}
                    </p>
                    <div className="mt-1 flex items-center gap-2 text-sm font-semibold">
                      <CountryFlag code={countryCode} className="h-4 w-4" />
                      <span className="truncate">{currentCountryName}</span>
                    </div>
                    {hasManualCountry && countryCode !== detectedCountryCode && (
                      <button
                        type="button"
                        onClick={() => {
                          resetCountryToDetected();
                          setCountryMenuOpen(false);
                          navigate(getBestLocalDealsDestination(detectedCountryCode));
                        }}
                        className="mt-1.5 text-[11px] font-semibold text-[#741FA2] hover:underline cursor-pointer dark:text-[#00E5FF]"
                      >
                        {t(
                          `Reset to ${detectedCountryName} (detected)`,
                          `Przywróć ${detectedCountryName} (wykryto)`,
                        )}
                      </button>
                    )}
                  </div>
                  <div className="py-1">
                    {!QUICK_COUNTRIES.some((c) => c.code === detectedCountryCode) && (
                      <button
                        key={detectedCountryCode}
                        type="button"
                        onClick={() => {
                          resetCountryToDetected();
                          setCountryMenuOpen(false);
                          navigate(getBestLocalDealsDestination(detectedCountryCode));
                        }}
                        className={`flex w-full items-center gap-2.5 px-4 py-2 text-left text-sm font-medium transition hover:bg-[#741FA2]/8 hover:text-[#741FA2] cursor-pointer ${
                          countryCode === detectedCountryCode ? 'bg-[#741FA2]/8 text-[#741FA2]' : ''
                        }`}
                      >
                        <CountryFlag code={detectedCountryCode} className="h-4 w-4" />
                        <span className="truncate">{detectedCountryName} (Local)</span>
                      </button>
                    )}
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
                      to={l('/country-list')}
                      onClick={() => setCountryMenuOpen(false)}
                      className="block px-4 py-2 text-xs font-bold text-[#741FA2] hover:underline dark:text-purple-300"
                    >
                      {t('View All Countries', 'Zobacz wszystkie kraje')} &rarr;
                    </Link>
                  </div>
                </div>
              </div>
            </div>

            {verifiedEmail ? (
              <div ref={desktopAccountRef} className="relative">
                <button
                  type="button"
                  onClick={() => setAccountMenuOpen((prev) => !prev)}
                  aria-expanded={accountMenuOpen}
                  aria-haspopup="menu"
                  aria-label="Open account menu"
                  className="inline-flex items-center gap-2 rounded-full border border-white/30 bg-white/15 py-1 pl-1.5 pr-3 text-sm font-semibold text-white transition hover:bg-white/25 cursor-pointer"
                >
                  <span className="relative flex h-7 w-7 items-center justify-center rounded-full bg-white text-xs font-bold text-[#741FA2] shadow-2xs">
                    {avatarInitials}
                    <span
                      className={`absolute -bottom-0.5 -right-0.5 h-2.5 w-2.5 rounded-full ring-2 ring-[#741FA2] ${
                        isAdmin
                          ? 'bg-[#00E5FF]'
                          : isStudentVerified
                            ? 'bg-emerald-400'
                            : 'bg-amber-400'
                      }`}
                    />
                  </span>
                  <span className="max-w-[96px] truncate">{shortLabel}</span>
                  {isAdmin && pendingBusinessEditsCount > 0 && (
                    <span
                      title={`${pendingBusinessEditsCount} pending business deal edit request(s)`}
                      className="inline-flex h-4.5 min-w-[18px] items-center justify-center rounded-full bg-amber-400 px-1 text-[10px] font-extrabold text-amber-950"
                    >
                      {pendingBusinessEditsCount}
                    </span>
                  )}
                  <ChevronDown
                    className={`h-3.5 w-3.5 transition-transform duration-200 ${
                      accountMenuOpen ? 'rotate-180' : ''
                    }`}
                  />
                </button>

                {accountMenuOpen && (
                  <div
                    role="menu"
                    className="swd-hero-shadow absolute right-0 top-full z-50 mt-2.5 w-64 overflow-hidden rounded-[12px] border border-[#741FA2]/15 bg-white text-[#181818] dark:border-purple-900/60 dark:bg-[#1B1226] dark:text-slate-100"
                  >
                    {/* User Identity Header */}
                    <div className="flex items-center gap-3 border-b border-slate-100 bg-[#FAF7FC] px-4 py-3.5 dark:border-purple-900/50 dark:bg-[#150E20]">
                      <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[#741FA2] text-sm font-bold text-white shadow-xs">
                        {avatarInitials}
                      </span>
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center gap-1.5">
                          <p className="truncate text-sm font-bold text-[#020202] dark:text-white">
                            {displayName}
                          </p>
                          <span
                            className={`inline-flex shrink-0 items-center gap-0.5 rounded-full px-1.5 py-0.5 text-[10px] font-bold ${roleBadgeClass}`}
                          >
                            {isAdmin && <Shield className="h-2.5 w-2.5" />}
                            {roleLabel}
                          </span>
                        </div>
                        <p className="truncate text-xs text-slate-500 dark:text-slate-400">
                          {verifiedEmail}
                        </p>
                      </div>
                    </div>

                    {/* Menu Items */}
                    <div className="p-1.5">
                      <Link
                        to={l('/student-portal')}
                        role="menuitem"
                        onClick={() => setAccountMenuOpen(false)}
                        className="mb-1 flex items-center gap-2.5 rounded-[9px] bg-[#741FA2] px-3 py-2.5 text-sm font-semibold text-white shadow-2xs transition hover:bg-[#54366D]"
                      >
                        <GraduationCap className="h-4 w-4 shrink-0 text-[#00E5FF]" />
                        <div className="min-w-0 flex-1">
                          <span className="block leading-tight">
                            {isStudentVerified
                              ? t('Student Portal', 'Panel Studenta')
                              : t('Verify Student Account', 'Zweryfikuj konto studenta')}
                          </span>
                          <span className="block text-[11px] font-medium text-white/80">
                            {isStudentVerified
                              ? t('Exclusive login deals & pass', 'Ekskluzywne kody i karta WOW ID')
                              : t('Not verified — try 2-step verify', 'Niezweryfikowane — weryfikacja w 2 krokach')}
                          </span>
                        </div>
                      </Link>

                      {isStudentVerified && wowId && (
                        <Link
                          to={l('/student-portal?tab=wow-id')}
                          role="menuitem"
                          onClick={() => setAccountMenuOpen(false)}
                          className="mb-1 flex items-center justify-between gap-2 rounded-[9px] bg-emerald-50 px-3 py-2 text-xs font-bold text-emerald-800 transition hover:bg-emerald-100 dark:bg-emerald-950/40 dark:text-emerald-300"
                        >
                          <span className="inline-flex items-center gap-2">
                            <QrCode className="h-4 w-4 shrink-0 text-[#23A455]" />
                            <span>{t('My WOW ID QR Pass', 'Moja karta QR WOW ID')}</span>
                          </span>
                          <span className="font-mono text-[10px]">{wowId}</span>
                        </Link>
                      )}

                      {(userRole === 'business' || isAdmin) && (
                        <Link
                          to="/business"
                          role="menuitem"
                          onClick={() => setAccountMenuOpen(false)}
                          className="mb-1 flex items-center gap-2.5 rounded-[9px] bg-sky-50 px-3 py-2.5 text-sm font-semibold text-sky-800 transition hover:bg-sky-100 dark:bg-sky-950/40 dark:text-sky-200 dark:hover:bg-sky-950/70"
                        >
                          <Store className="h-4 w-4 shrink-0" />
                          <div className="min-w-0 flex-1">
                            <span className="block leading-tight">Business Portal</span>
                            <span className="block text-[11px] font-medium text-sky-700/80 dark:text-sky-300/80">
                              Scan WOW ID QR &amp; deal stats
                            </span>
                          </div>
                        </Link>
                      )}

                      {isAdmin && (
                        <>
                          <Link
                            to="/admin"
                            role="menuitem"
                            onClick={() => setAccountMenuOpen(false)}
                            className="flex items-center gap-2.5 rounded-[9px] bg-[#741FA2]/8 px-3 py-2.5 text-sm font-semibold text-[#741FA2] transition hover:bg-[#741FA2]/15 dark:bg-purple-500/20 dark:text-purple-200 dark:hover:bg-purple-500/30"
                          >
                            <LayoutDashboard className="h-4 w-4 shrink-0" />
                            <div className="min-w-0 flex-1">
                              <span className="flex items-center justify-between gap-2 leading-tight">
                                <span>Edit Deals</span>
                                {pendingBusinessEditsCount > 0 && (
                                  <span className="rounded-full bg-amber-400 px-1.5 py-0.5 text-[10px] font-extrabold text-amber-950">
                                    {pendingBusinessEditsCount} pending
                                  </span>
                                )}
                              </span>
                              <span className="block text-[11px] font-medium text-[#741FA2]/75 dark:text-purple-300/80">
                                Admin dashboard
                              </span>
                            </div>
                          </Link>
                          <Link
                            to="/admin/leads"
                            role="menuitem"
                            onClick={() => setAccountMenuOpen(false)}
                            className="mt-1 flex items-center gap-2.5 rounded-[9px] bg-[#741FA2]/8 px-3 py-2.5 text-sm font-semibold text-[#741FA2] transition hover:bg-[#741FA2]/15 dark:bg-purple-500/20 dark:text-purple-200 dark:hover:bg-purple-500/30"
                          >
                            <Kanban className="h-4 w-4 shrink-0" />
                            <div className="min-w-0 flex-1">
                              <span className="block leading-tight">Lead Dashboard</span>
                              <span className="block text-[11px] font-medium text-[#741FA2]/75 dark:text-purple-300/80">
                                Sales pipeline &amp; enquiries
                              </span>
                            </div>
                          </Link>
                          <Link
                            to="/admin/users"
                            role="menuitem"
                            onClick={() => setAccountMenuOpen(false)}
                            className="mt-1 flex items-center gap-2.5 rounded-[9px] bg-[#741FA2]/8 px-3 py-2.5 text-sm font-semibold text-[#741FA2] transition hover:bg-[#741FA2]/15 dark:bg-purple-500/20 dark:text-purple-200 dark:hover:bg-purple-500/30"
                          >
                            <Users className="h-4 w-4 shrink-0" />
                            <div className="min-w-0 flex-1">
                              <span className="block leading-tight">Users &amp; Roles</span>
                              <span className="block text-[11px] font-medium text-[#741FA2]/75 dark:text-purple-300/80">
                                Admin, Business &amp; Student
                              </span>
                            </div>
                          </Link>
                        </>
                      )}

                      <Link
                        to={l('/my-account')}
                        role="menuitem"
                        onClick={() => setAccountMenuOpen(false)}
                        className="mt-0.5 flex items-center gap-2.5 rounded-[9px] px-3 py-2 text-sm font-medium text-[#181818] transition hover:bg-[#741FA2]/8 hover:text-[#741FA2] dark:text-slate-200 dark:hover:bg-purple-500/15 dark:hover:text-purple-200"
                      >
                        <Settings className="h-4 w-4 shrink-0 text-[#741FA2] dark:text-purple-300" />
                        <span>{t('Profile & Settings', 'Profil i ustawienia')}</span>
                      </Link>

                      <Link
                        to={l('/saved')}
                        role="menuitem"
                        onClick={() => setAccountMenuOpen(false)}
                        className="flex items-center justify-between rounded-[9px] px-3 py-2 text-sm font-medium text-[#181818] transition hover:bg-[#741FA2]/8 hover:text-[#741FA2] dark:text-slate-200 dark:hover:bg-purple-500/15 dark:hover:text-purple-200"
                      >
                        <span className="flex items-center gap-2.5">
                          <Bookmark className="h-4 w-4 shrink-0 text-[#741FA2] dark:text-purple-300" />
                          <span>{t('Saved Deals', 'Zapisane okazje')}</span>
                        </span>
                        {savedIds.length > 0 && (
                          <span className="rounded-full bg-[#741FA2]/12 px-2 py-0.5 text-[11px] font-bold text-[#741FA2] dark:bg-purple-500/25 dark:text-purple-200">
                            {savedIds.length}
                          </span>
                        )}
                      </Link>

                      <Link
                        to={l('/add-listing')}
                        role="menuitem"
                        onClick={() => setAccountMenuOpen(false)}
                        className="flex items-center gap-2.5 rounded-[9px] px-3 py-2 text-sm font-medium text-[#181818] transition hover:bg-[#741FA2]/8 hover:text-[#741FA2] dark:text-slate-200 dark:hover:bg-purple-500/15 dark:hover:text-purple-200"
                      >
                        <PlusCircle className="h-4 w-4 shrink-0 text-[#741FA2] dark:text-purple-300" />
                        <span>{t('Add Local Deal', 'Dodaj lokalną zniżkę')}</span>
                      </Link>
                    </div>

                    {/* Sign Out Footer */}
                    <div className="border-t border-slate-100 p-1.5 dark:border-purple-900/50">
                      <button
                        type="button"
                        role="menuitem"
                        onClick={() => void handleSignOut()}
                        className="flex w-full items-center gap-2.5 rounded-[9px] px-3 py-2 text-sm font-semibold text-rose-600 transition hover:bg-rose-50 cursor-pointer dark:text-rose-400 dark:hover:bg-rose-950/40"
                      >
                        <LogOut className="h-4 w-4 shrink-0" />
                        <span>{t('Sign Out', 'Wyloguj się')}</span>
                      </button>
                    </div>
                  </div>
                )}
              </div>
            ) : (
              <>
                <Link
                  to={l('/login')}
                  className="inline-flex items-center gap-1.5 rounded-full px-3.5 py-2 text-[15px] font-medium text-white/95 transition hover:bg-white/15 hover:text-white"
                >
                  <User className="h-4 w-4" />
                  <span>{t('Login', 'Zaloguj się')}</span>
                </Link>

                <Link
                  to={l('/join-now')}
                  className="inline-flex items-center gap-1.5 rounded-full border-2 border-white bg-transparent px-5 py-2 text-[15px] font-medium text-white transition hover:bg-white hover:text-[#741FA2]"
                >
                  <span>{t('Join now', 'Dołącz za darmo')}</span>
                </Link>
              </>
            )}
          </div>

          {/* Mobile Actions: User Avatar (when logged in), Saved, Current Country Flag, Menu */}
          <div className="flex items-center gap-2 lg:hidden">
            {verifiedEmail && (
              <div ref={mobileAccountRef} className="relative">
                <button
                  type="button"
                  onClick={() => setMobileAccountOpen((prev) => !prev)}
                  aria-expanded={mobileAccountOpen}
                  aria-haspopup="menu"
                  aria-label="Open account menu"
                  className="relative flex h-9 w-9 items-center justify-center rounded-full bg-white text-xs font-bold text-[#741FA2] ring-2 ring-white/40 cursor-pointer"
                >
                  {avatarInitials}
                  <span
                    className={`absolute -bottom-0.5 -right-0.5 h-2.5 w-2.5 rounded-full ring-2 ring-[#741FA2] ${
                      isAdmin ? 'bg-[#00E5FF]' : 'bg-emerald-400'
                    }`}
                  />
                </button>

                {mobileAccountOpen && (
                  <div
                    role="menu"
                    className="swd-hero-shadow absolute right-0 top-full z-50 mt-2.5 w-60 overflow-hidden rounded-[12px] border border-[#741FA2]/15 bg-white text-[#181818] dark:border-purple-900/60 dark:bg-[#1B1226] dark:text-slate-100"
                  >
                    <div className="border-b border-slate-100 bg-[#FAF7FC] px-3.5 py-3 dark:border-purple-900/50 dark:bg-[#150E20]">
                      <div className="flex items-center gap-1.5">
                        <p className="truncate text-sm font-bold text-[#020202] dark:text-white">
                          {displayName}
                        </p>
                        <span
                          className={`inline-flex shrink-0 items-center gap-0.5 rounded-full px-1.5 py-0.5 text-[10px] font-bold ${roleBadgeClass}`}
                        >
                          {isAdmin && <Shield className="h-2.5 w-2.5" />}
                          {roleLabel}
                        </span>
                      </div>
                      <p className="truncate text-xs text-slate-500 dark:text-slate-400">
                        {verifiedEmail}
                      </p>
                    </div>
                    <div className="p-1.5">
                      <Link
                        to={l('/student-portal')}
                        role="menuitem"
                        onClick={() => setMobileAccountOpen(false)}
                        className="mb-1 flex items-center gap-2.5 rounded-[9px] bg-[#741FA2] px-3 py-2.5 text-sm font-semibold text-white shadow-2xs transition hover:bg-[#54366D]"
                      >
                        <GraduationCap className="h-4 w-4 shrink-0 text-[#00E5FF]" />
                        <div className="min-w-0 flex-1">
                          <span className="block leading-tight">
                            {isStudentVerified
                              ? t('Student Portal', 'Panel Studenta')
                              : t('Verify Student Account', 'Zweryfikuj konto studenta')}
                          </span>
                          <span className="block text-[11px] font-medium text-white/80">
                            {isStudentVerified
                              ? t('Exclusive login deals & pass', 'Ekskluzywne kody i karta WOW ID')
                              : t('Not verified — try 2-step verify', 'Niezweryfikowane — weryfikacja w 2 krokach')}
                          </span>
                        </div>
                      </Link>

                      {isStudentVerified && wowId && (
                        <Link
                          to={l('/student-portal?tab=wow-id')}
                          role="menuitem"
                          onClick={() => setMobileAccountOpen(false)}
                          className="mb-1 flex items-center justify-between gap-2 rounded-[9px] bg-emerald-50 px-3 py-2 text-xs font-bold text-emerald-800 dark:bg-emerald-950/40 dark:text-emerald-300"
                        >
                          <span className="inline-flex items-center gap-2">
                            <QrCode className="h-4 w-4 shrink-0 text-[#23A455]" />
                            <span>{t('My WOW ID QR', 'Moja karta WOW ID')}</span>
                          </span>
                          <span className="font-mono text-[10px]">{wowId}</span>
                        </Link>
                      )}

                      {(userRole === 'business' || isAdmin) && (
                        <Link
                          to="/business"
                          role="menuitem"
                          onClick={() => setMobileAccountOpen(false)}
                          className="mb-1 flex items-center gap-2.5 rounded-[9px] bg-sky-50 px-3 py-2 text-sm font-semibold text-sky-800 dark:bg-sky-950/40 dark:text-sky-200"
                        >
                          <Store className="h-4 w-4 shrink-0" />
                          <span>Business Portal</span>
                        </Link>
                      )}

                      {isAdmin && (
                        <>
                          <Link
                            to="/admin"
                            role="menuitem"
                            onClick={() => setMobileAccountOpen(false)}
                            className="flex items-center justify-between gap-2 rounded-[9px] bg-[#741FA2]/8 px-3 py-2 text-sm font-semibold text-[#741FA2] dark:bg-purple-500/20 dark:text-purple-200"
                          >
                            <span className="inline-flex items-center gap-2.5">
                              <LayoutDashboard className="h-4 w-4 shrink-0" />
                              <span>Edit Deals</span>
                            </span>
                            {pendingBusinessEditsCount > 0 && (
                              <span className="rounded-full bg-amber-400 px-1.5 py-0.5 text-[10px] font-extrabold text-amber-950">
                                {pendingBusinessEditsCount}
                              </span>
                            )}
                          </Link>
                          <Link
                            to="/admin/leads"
                            role="menuitem"
                            onClick={() => setMobileAccountOpen(false)}
                            className="mt-1 flex items-center gap-2.5 rounded-[9px] bg-[#741FA2]/8 px-3 py-2 text-sm font-semibold text-[#741FA2] dark:bg-purple-500/20 dark:text-purple-200"
                          >
                            <Kanban className="h-4 w-4 shrink-0" />
                            <span>Lead Dashboard</span>
                          </Link>
                          <Link
                            to="/admin/users"
                            role="menuitem"
                            onClick={() => setMobileAccountOpen(false)}
                            className="mt-1 flex items-center gap-2.5 rounded-[9px] bg-[#741FA2]/8 px-3 py-2 text-sm font-semibold text-[#741FA2] dark:bg-purple-500/20 dark:text-purple-200"
                          >
                            <Users className="h-4 w-4 shrink-0" />
                            <span>Users &amp; Roles</span>
                          </Link>
                        </>
                      )}
                      <Link
                        to={l('/my-account')}
                        role="menuitem"
                        onClick={() => setMobileAccountOpen(false)}
                        className="mt-0.5 flex items-center gap-2.5 rounded-[9px] px-3 py-2 text-sm font-medium text-[#181818] hover:bg-[#741FA2]/8 dark:text-slate-200"
                      >
                        <Settings className="h-4 w-4 shrink-0 text-[#741FA2] dark:text-purple-300" />
                        <span>{t('Profile & Settings', 'Profil i ustawienia')}</span>
                      </Link>
                      <Link
                        to={l('/saved')}
                        role="menuitem"
                        onClick={() => setMobileAccountOpen(false)}
                        className="flex items-center gap-2.5 rounded-[9px] px-3 py-2 text-sm font-medium text-[#181818] hover:bg-[#741FA2]/8 dark:text-slate-200"
                      >
                        <Bookmark className="h-4 w-4 shrink-0 text-[#741FA2] dark:text-purple-300" />
                        <span>{t('Saved Deals', 'Zapisane okazje')} ({savedIds.length})</span>
                      </Link>
                    </div>
                    <div className="border-t border-slate-100 p-1.5 dark:border-purple-900/50">
                      <button
                        type="button"
                        role="menuitem"
                        onClick={() => void handleSignOut()}
                        className="flex w-full items-center gap-2.5 rounded-[9px] px-3 py-2 text-sm font-semibold text-rose-600 hover:bg-rose-50 cursor-pointer dark:text-rose-400"
                      >
                        <LogOut className="h-4 w-4 shrink-0" />
                        <span>{t('Sign Out', 'Wyloguj się')}</span>
                      </button>
                    </div>
                  </div>
                )}
              </div>
            )}

            <Link
              to={l('/country-list')}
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
            {SUBBAR_ITEMS.map(({ label, pl, to, icon: Icon, hasChevron }) => {
              const active =
                to === '/discounts'
                  ? normalizedPathname === '/discounts'
                  : normalizedPathname.startsWith(to);
              return (
                <Link
                  key={label}
                  to={l(to)}
                  className={`inline-flex shrink-0 items-center justify-center gap-2 whitespace-nowrap rounded-[10px] border px-4 py-2.5 text-sm font-medium shadow-2xs transition ${
                    active
                      ? 'border-[#741FA2] bg-[#741FA2]/10 text-[#741FA2] dark:border-purple-400 dark:bg-purple-500/20 dark:text-purple-200'
                      : 'border-[#A2A2A2]/30 bg-white text-black hover:border-[#741FA2]/50 hover:text-[#741FA2] dark:border-purple-900/60 dark:bg-[#231833] dark:text-slate-100 dark:hover:text-purple-300'
                  }`}
                >
                  <Icon className="h-[18px] w-[18px] shrink-0 text-[#741FA2] dark:text-purple-300" />
                  <span>{isPl ? pl : label}</span>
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
                placeholder={t('Search 800+ student brands...', 'Szukaj wśród 800+ marek...')}
                ariaLabel={t('Search student discount brands', 'Szukaj zniżek studenckich')}
                onSubmitSearch={(q) => {
                  setMobileOpen(false);
                  navigate(l(q ? `/discounts?q=${encodeURIComponent(q)}` : '/discounts'));
                }}
                onSelectBrand={(brandName, matchedDeal, targetPath) => {
                  setHeaderQuery('');
                  setMobileOpen(false);
                  if (targetPath) {
                    navigate(l(targetPath));
                  } else if (matchedDeal) {
                    navigate(l(getDealPath(matchedDeal)));
                  } else {
                    navigate(l(`/discounts?q=${encodeURIComponent(brandName)}`));
                  }
                }}
              />
            </div>

            {/* Quick Access 2x2 Tiles */}
            <div className="grid grid-cols-2 gap-2.5">
              <Link
                to={l('/discounts')}
                onClick={() => setMobileOpen(false)}
                className="flex items-center gap-2.5 rounded-[12px] border border-slate-100 bg-[#FAFAFA] px-3.5 py-3 text-xs font-semibold text-[#020202] transition hover:border-[#741FA2]/35 hover:bg-[#741FA2]/5 hover:text-[#741FA2]"
              >
                <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-[9px] bg-[#741FA2]/10 text-[#741FA2]">
                  <Flame className="h-4 w-4" />
                </span>
                <span>{t('All Deals', 'Wszystkie')}</span>
              </Link>
              <Link
                to={l('/local-deals')}
                onClick={() => setMobileOpen(false)}
                className="flex items-center gap-2.5 rounded-[12px] border border-slate-100 bg-[#FAFAFA] px-3.5 py-3 text-xs font-semibold text-[#020202] transition hover:border-[#741FA2]/35 hover:bg-[#741FA2]/5 hover:text-[#741FA2]"
              >
                <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-[9px] bg-[#741FA2]/10 text-[#741FA2]">
                  <Navigation className="h-4 w-4" />
                </span>
                <span>{t('Local Map', 'Mapa zniżek')}</span>
              </Link>
              <Link
                to={l('/brands')}
                onClick={() => setMobileOpen(false)}
                className="flex items-center gap-2.5 rounded-[12px] border border-slate-100 bg-[#FAFAFA] px-3.5 py-3 text-xs font-semibold text-[#020202] transition hover:border-[#741FA2]/35 hover:bg-[#741FA2]/5 hover:text-[#741FA2]"
              >
                <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-[9px] bg-[#741FA2]/10 text-[#741FA2]">
                  <ArrowDownAZ className="h-4 w-4" />
                </span>
                <span>{t('Brands A–Z', 'Marki A–Z')}</span>
              </Link>
              <Link
                to={l('/saved')}
                onClick={() => setMobileOpen(false)}
                className="flex items-center gap-2.5 rounded-[12px] border border-slate-100 bg-[#FAFAFA] px-3.5 py-3 text-xs font-semibold text-[#020202] transition hover:border-[#741FA2]/35 hover:bg-[#741FA2]/5 hover:text-[#741FA2]"
              >
                <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-[9px] bg-[#741FA2]/10 text-[#741FA2]">
                  <Bookmark className="h-4 w-4" />
                </span>
                <span className="flex items-center gap-1.5">
                  {t('Saved', 'Zapisane')}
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
                {t('Categories', 'Kategorie')}
              </p>
              <div className="mt-2 space-y-1">
                {MOBILE_CATEGORIES.map(({ label, to, icon: Icon }) => {
                  const localizedTo = l(to);
                  const active = normalizedPathname.startsWith(to);
                  const plLabel =
                    DISCOUNT_MENU.find((d) => d.to === to)?.pl ?? label;
                  return (
                    <Link
                      key={label}
                      to={localizedTo}
                      onClick={() => setMobileOpen(false)}
                      className={`flex items-center justify-between rounded-[10px] px-3 py-2.5 text-sm font-medium transition ${
                        active
                          ? 'bg-[#741FA2]/10 font-semibold text-[#741FA2]'
                          : 'text-[#181818] hover:bg-slate-50 hover:text-[#741FA2]'
                      }`}
                    >
                      <span className="flex items-center gap-3">
                        <Icon className="h-4 w-4 text-[#741FA2]" />
                        <span>{isPl ? plLabel : label}</span>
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
                    <span>{t('More & Support', 'Więcej i wsparcie')}</span>
                  </span>
                  <ChevronDown
                    className={`h-4 w-4 text-slate-400 transition-transform ${
                      mobileSection === 'more' ? 'rotate-180 text-[#741FA2]' : ''
                    }`}
                  />
                </button>
                {mobileSection === 'more' && (
                  <div className="mt-1 space-y-0.5 pl-10 pr-2 pb-2">
                    {localizedMoreMenu.map((item) => (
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

            {/* Quick Country Switcher Dropdown */}
            <div className="mt-4 rounded-[12px] border border-slate-100 bg-[#FAFAFA] p-3.5">
              <div className="flex items-center justify-between">
                <p className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
                  {t('Switch Country', 'Zmień kraj')}
                </p>
                <Link
                  to={l('/country-list')}
                  onClick={() => setMobileOpen(false)}
                  className="text-[11px] font-semibold text-[#741FA2] hover:underline"
                >
                  {t('View all', 'Zobacz wszystkie')}
                </Link>
              </div>
              <div className="mt-2.5">
                <ThemedSelect
                  ariaLabel="Switch browsing country"
                  value={
                    QUICK_COUNTRIES.some((c) => c.code === countryCode)
                      ? countryCode
                      : QUICK_COUNTRIES[0].code
                  }
                  onChange={(selectedCode) => {
                    const match = QUICK_COUNTRIES.find((c) => c.code === selectedCode);
                    if (match) handleSelectCountry(match.code, match.to);
                  }}
                  variant="field"
                  size="sm"
                  menuDirection="up"
                  buttonClassName="bg-white"
                  leftIcon={<CountryFlag code={countryCode} className="h-4 w-4" />}
                  options={QUICK_COUNTRIES.map((item) => ({
                    value: item.code,
                    label: item.label,
                    icon: <CountryFlag code={item.code} className="h-4 w-4" />,
                  }))}
                />
              </div>
            </div>
          </div>

          {/* Clean Sticky White Bottom CTA Footer */}
          <div className="border-t border-slate-100 bg-white px-5 py-4">
            {verifiedEmail ? (
              <div className="space-y-3">
                <div className="flex items-center gap-2.5">
                  <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[#741FA2] text-xs font-bold text-white">
                    {avatarInitials}
                  </span>
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-1.5">
                      <p className="truncate text-sm font-bold text-[#020202]">{displayName}</p>
                      <span className={`rounded-full px-1.5 py-0.5 text-[10px] font-bold ${roleBadgeClass}`}>
                        {roleLabel}
                      </span>
                    </div>
                    <p className="truncate text-xs text-slate-500">{verifiedEmail}</p>
                  </div>
                  <button
                    type="button"
                    onClick={() => void handleSignOut()}
                    aria-label="Sign out"
                    className="flex h-8 w-8 items-center justify-center rounded-full text-slate-400 hover:bg-rose-50 hover:text-rose-600 cursor-pointer"
                  >
                    <LogOut className="h-4 w-4" />
                  </button>
                </div>
                <div className="grid grid-cols-2 gap-2.5">
                  {isAdmin ? (
                    <Link
                      to="/admin"
                      onClick={() => setMobileOpen(false)}
                      className="inline-flex items-center justify-center gap-1.5 rounded-full bg-[#741FA2] px-4 py-2.5 text-sm font-semibold text-white shadow-xs transition hover:bg-[#54366D]"
                    >
                      <LayoutDashboard className="h-4 w-4" />
                      <span>Edit Deals</span>
                    </Link>
                  ) : (
                    <Link
                      to={l('/student-portal')}
                      onClick={() => setMobileOpen(false)}
                      className="inline-flex items-center justify-center gap-1.5 rounded-full bg-[#741FA2] px-4 py-2.5 text-sm font-semibold text-white shadow-xs transition hover:bg-[#54366D]"
                    >
                      <GraduationCap className="h-4 w-4" />
                      <span>{t('Student Portal', 'Panel Studenta')}</span>
                    </Link>
                  )}
                  {isAdmin ? (
                    <Link
                      to="/admin/leads"
                      onClick={() => setMobileOpen(false)}
                      className="inline-flex items-center justify-center gap-1.5 rounded-full border border-[#741FA2]/30 bg-white px-4 py-2.5 text-sm font-semibold text-[#741FA2] transition hover:bg-[#741FA2]/5"
                    >
                      <Kanban className="h-4 w-4" />
                      <span>Leads CRM</span>
                    </Link>
                  ) : (
                    <Link
                      to={l('/my-account')}
                      onClick={() => setMobileOpen(false)}
                      className="inline-flex items-center justify-center gap-1.5 rounded-full border border-[#741FA2]/30 bg-white px-4 py-2.5 text-sm font-semibold text-[#741FA2] transition hover:bg-[#741FA2]/5"
                    >
                      <Settings className="h-4 w-4" />
                      <span>{t('Profile', 'Profil')}</span>
                    </Link>
                  )}
                </div>
              </div>
            ) : (
              <div className="grid grid-cols-2 gap-2.5">
                <Link
                  to={l('/login')}
                  onClick={() => setMobileOpen(false)}
                  className="inline-flex items-center justify-center gap-1.5 rounded-full border border-[#741FA2]/30 bg-white px-4 py-2.5 text-sm font-semibold text-[#741FA2] transition hover:bg-[#741FA2]/5"
                >
                  <User className="h-4 w-4" />
                  <span>{t('Login', 'Zaloguj się')}</span>
                </Link>
                <Link
                  to={l('/join-now')}
                  onClick={() => setMobileOpen(false)}
                  className="inline-flex items-center justify-center gap-1.5 rounded-full bg-[#741FA2] px-4 py-2.5 text-sm font-semibold text-white shadow-xs transition hover:bg-[#54366D]"
                >
                  <span>{t('Join Free', 'Dołącz za darmo')}</span>
                </Link>
              </div>
            )}
          </div>
        </aside>
      </div>
    </>
  );
}
