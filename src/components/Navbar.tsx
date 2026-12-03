import { useState } from 'react';
import { Link, NavLink, useLocation, useNavigate } from 'react-router-dom';
import {
  Bookmark,
  Globe,
  Menu,
  Moon,
  Search,
  ShieldCheck,
  Sun,
  X,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { CATEGORIES } from '../data/deals';
import { BrandLogo } from './BrandLogo';
import { CategoryIcon } from './CategoryIcon';

export function Navbar() {
  const { savedIds, verifiedEmail, theme, toggleTheme } = useApp();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [quickQuery, setQuickQuery] = useState('');
  const navigate = useNavigate();
  const location = useLocation();

  const handleQuickSearch = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = quickQuery.trim();
    navigate(trimmed ? `/deals?q=${encodeURIComponent(trimmed)}` : '/deals');
    setMobileOpen(false);
  };

  const navLinkClass = ({ isActive }: { isActive: boolean }) =>
    `rounded-full px-3.5 py-1.5 text-sm font-medium transition ${
      isActive
        ? 'bg-white/20 text-white'
        : 'text-white/90 hover:bg-white/15 hover:text-white'
    }`;

  return (
    <header className="sticky top-0 z-40">
      {/* Primary Royal Purple Bar (#741FA2) */}
      <div className="bg-[#741FA2] text-white">
        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-4 px-4 sm:px-6 lg:px-8">
          {/* Logo */}
          <Link to="/" className="flex items-center shrink-0 text-white hover:opacity-95 transition">
            <BrandLogo />
          </Link>

          {/* Desktop Nav */}
          <nav className="hidden items-center gap-1 md:flex" aria-label="Main navigation">
            <NavLink to="/" end className={navLinkClass}>
              Home
            </NavLink>
            <NavLink to="/deals" className={navLinkClass}>
              Discounts
            </NavLink>
            <NavLink to="/deals/tech" className={navLinkClass}>
              Student Codes
            </NavLink>
            <NavLink to="/saved" className={navLinkClass}>
              Saved
            </NavLink>
          </nav>

          {/* Desktop Quick Search & Actions */}
          <div className="hidden items-center gap-2.5 md:flex">
            <form onSubmit={handleQuickSearch} className="relative">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-white/75" />
              <input
                type="search"
                value={quickQuery}
                onChange={(e) => setQuickQuery(e.target.value)}
                placeholder="Search brands..."
                aria-label="Search student deals"
                className="w-44 rounded-full border border-white/30 bg-white/15 py-1.5 pl-9 pr-3 text-sm text-white placeholder:text-white/75 transition focus:w-56 focus:border-white focus:bg-white/20 focus:outline-none"
              />
            </form>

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

            <button
              type="button"
              onClick={toggleTheme}
              aria-label={`Switch to ${theme === 'dark' ? 'light' : 'dark'} mode`}
              className="flex h-9 w-9 items-center justify-center rounded-full border border-white/30 bg-white/10 text-white transition hover:bg-white/20 cursor-pointer"
            >
              {theme === 'dark' ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
            </button>

            <Link
              to="/verify"
              className={`inline-flex items-center gap-1.5 rounded-full px-4 py-1.5 text-sm font-medium transition ${
                verifiedEmail
                  ? 'bg-white text-[#741FA2] hover:bg-white/90'
                  : 'border-2 border-white bg-transparent text-white hover:bg-white hover:text-[#741FA2]'
              }`}
            >
              {verifiedEmail && <ShieldCheck className="h-4 w-4" />}
              {verifiedEmail ? 'Verified' : 'Join now'}
            </Link>
          </div>

          {/* Mobile Actions */}
          <div className="flex items-center gap-2 md:hidden">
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
            <button
              type="button"
              onClick={toggleTheme}
              aria-label="Toggle theme"
              className="flex h-9 w-9 items-center justify-center rounded-full border border-white/30 bg-white/10 text-white cursor-pointer"
            >
              {theme === 'dark' ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
            </button>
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

      {/* Secondary White Category Pill Bar */}
      <nav
        aria-label="Deal categories"
        className="swd-subbar-shadow border-b border-slate-200/80 bg-white dark:border-purple-950/60 dark:bg-[#1B1226]"
      >
        <div className="no-scrollbar mx-auto flex max-w-7xl items-center gap-2.5 overflow-x-auto px-4 py-3.5 sm:gap-3 sm:px-6 lg:justify-between lg:px-8">
          <Link
            to="/deals"
            className={`inline-flex shrink-0 items-center justify-center gap-2 rounded-[10px] border px-4 py-2.5 text-sm font-medium shadow-2xs transition xl:flex-1 ${
              location.pathname === '/deals'
                ? 'border-[#741FA2] bg-[#741FA2]/10 text-[#741FA2] dark:border-purple-400 dark:bg-purple-500/20 dark:text-purple-200'
                : 'border-[#A2A2A2]/30 bg-white text-[#181818] hover:border-[#741FA2]/50 hover:text-[#741FA2] dark:border-purple-900/60 dark:bg-[#231833] dark:text-slate-100 dark:hover:text-purple-300'
            }`}
          >
            <Globe className="h-[18px] w-[18px] shrink-0 text-[#741FA2] dark:text-purple-300" />
            <span>All Deals</span>
          </Link>
          {CATEGORIES.map((cat) => {
            const active = location.pathname === `/deals/${cat.id}`;
            return (
              <Link
                key={cat.id}
                to={`/deals/${cat.id}`}
                className={`inline-flex shrink-0 items-center justify-center gap-2 rounded-[10px] border px-4 py-2.5 text-sm font-medium shadow-2xs transition xl:flex-1 ${
                  active
                    ? 'border-[#741FA2] bg-[#741FA2]/10 text-[#741FA2] dark:border-purple-400 dark:bg-purple-500/20 dark:text-purple-200'
                    : 'border-[#A2A2A2]/30 bg-white text-[#181818] hover:border-[#741FA2]/50 hover:text-[#741FA2] dark:border-purple-900/60 dark:bg-[#231833] dark:text-slate-100 dark:hover:text-purple-300'
                }`}
              >
                <CategoryIcon
                  name={cat.iconName}
                  className="h-[18px] w-[18px] shrink-0 text-[#741FA2] dark:text-purple-300"
                />
                <span>{cat.shortName}</span>
              </Link>
            );
          })}
        </div>
      </nav>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div className="border-b border-purple-900/40 bg-[#54366D] px-4 py-4 text-white shadow-lg md:hidden">
          <form onSubmit={handleQuickSearch} className="relative mb-3">
            <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-white/75" />
            <input
              type="search"
              value={quickQuery}
              onChange={(e) => setQuickQuery(e.target.value)}
              placeholder="Search brands, codes, categories..."
              className="w-full rounded-full border border-white/30 bg-white/15 py-2 pl-10 pr-4 text-sm text-white placeholder:text-white/75 focus:outline-none"
            />
          </form>
          <div className="flex flex-col gap-1">
            <NavLink to="/" end className={navLinkClass} onClick={() => setMobileOpen(false)}>
              Home
            </NavLink>
            <NavLink to="/deals" className={navLinkClass} onClick={() => setMobileOpen(false)}>
              All Discounts
            </NavLink>
            <NavLink to="/deals/tech" className={navLinkClass} onClick={() => setMobileOpen(false)}>
              Tech &amp; Laptops
            </NavLink>
            <NavLink to="/deals/food" className={navLinkClass} onClick={() => setMobileOpen(false)}>
              Food &amp; Drink
            </NavLink>
            <NavLink to="/saved" className={navLinkClass} onClick={() => setMobileOpen(false)}>
              Saved Deals ({savedIds.length})
            </NavLink>
            <Link
              to="/verify"
              onClick={() => setMobileOpen(false)}
              className="mt-2 inline-flex items-center justify-center gap-2 rounded-full bg-white px-5 py-2.5 text-sm font-semibold text-[#741FA2]"
            >
              <ShieldCheck className="h-4 w-4" />
              {verifiedEmail ? `Verified (${verifiedEmail})` : 'Join Now, It’s Free!'}
            </Link>
          </div>
        </div>
      )}
    </header>
  );
}
