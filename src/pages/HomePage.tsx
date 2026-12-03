import { useDeferredValue, useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  BadgePercent,
  CheckCircle2,
  ChevronRight,
  Compass,
  Search,
  ShieldCheck,
  Sparkles,
  Tag,
  TrendingUp,
  Zap,
} from 'lucide-react';
import { CATEGORIES, DEALS, TRENDING_SEARCHES } from '../data/deals';
import type { CategoryId } from '../types/deal';
import { DealCard } from '../components/DealCard';
import { CategoryIcon } from '../components/CategoryIcon';
import { useApp } from '../context/AppContext';

function CyanHexIcon({ children }: { children: React.ReactNode }) {
  return (
    <div className="relative mx-auto flex h-16 w-16 items-center justify-center">
      <svg
        viewBox="0 0 64 64"
        className="absolute inset-0 h-full w-full text-[#00E5FF]/55 dark:text-[#00E5FF]/35"
        aria-hidden="true"
      >
        <polygon
          points="32,3 58,17.5 58,46.5 32,61 6,46.5 6,17.5"
          fill="currentColor"
        />
      </svg>
      <div className="relative z-10 text-[#020202] dark:text-white">{children}</div>
    </div>
  );
}

export default function HomePage() {
  const navigate = useNavigate();
  const { pushToast, verifiedEmail } = useApp();
  const [heroQuery, setHeroQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<CategoryId | 'all'>('all');
  const [newsletterEmail, setNewsletterEmail] = useState('');
  const [subscribed, setSubscribed] = useState(false);

  const deferredQuery = useDeferredValue(heroQuery.trim().toLowerCase());

  const featuredDeals = useMemo(() => DEALS.filter((d) => d.featured), []);

  const filteredDeals = useMemo(() => {
    return DEALS.filter((deal) => {
      if (selectedCategory !== 'all' && deal.category !== selectedCategory) return false;
      if (!deferredQuery) return true;
      return (
        deal.brand.toLowerCase().includes(deferredQuery) ||
        deal.title.toLowerCase().includes(deferredQuery) ||
        deal.subtitle.toLowerCase().includes(deferredQuery) ||
        deal.category.toLowerCase().includes(deferredQuery)
      );
    }).slice(0, 9);
  }, [selectedCategory, deferredQuery]);

  const handleHeroSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const q = heroQuery.trim();
    navigate(q ? `/deals?q=${encodeURIComponent(q)}` : '/deals');
  };

  const handleNewsletterSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newsletterEmail.trim() || !newsletterEmail.includes('@')) return;
    setSubscribed(true);
    pushToast({
      title: 'Subscribed to Student Wow Deals!',
      description: 'Fresh student discounts and codes will hit your inbox weekly.',
      variant: 'success',
    });
    setNewsletterEmail('');
  };

  return (
    <div className="pb-16">
      {/* Elevated White Hero Card — signature Student Wow Deals layout */}
      <section className="mx-auto max-w-7xl px-4 pt-8 sm:px-6 lg:px-8">
        <div className="swd-hero-shadow rounded-[9px] bg-white px-6 py-10 sm:px-10 sm:py-12 dark:border dark:border-purple-900/50 dark:bg-[#1B1226]">
          <div className="mx-auto max-w-3xl text-center">
            <h1 className="text-3xl font-extrabold tracking-tight leading-tight text-[#020202] sm:text-5xl dark:text-white">
              Student Discounts That Actually{' '}
              <span className="bg-gradient-to-r from-[#741FA2] via-[#9333C9] to-[#00B8D4] bg-clip-text text-transparent dark:from-purple-300 dark:via-fuchsia-300 dark:to-[#00E5FF]">
                Make You Say Wow.
              </span>
            </h1>

            <p className="mx-auto mt-4 max-w-2xl text-[15px] leading-[24px] tracking-[0.2px] text-[#3F3F3F] sm:text-base dark:text-slate-300">
              Verify your student status once and unlock up to 65% off laptops, streaming, streetwear, food delivery, and study software — plus extra cashback on top.
            </p>

            {/* Search Bar */}
            <form
              onSubmit={handleHeroSubmit}
              className="mx-auto mt-7 flex max-w-2xl flex-col gap-2.5 sm:flex-row"
            >
              <div className="relative flex-1">
                <Search className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-[#3F3F3F] dark:text-slate-400" />
                <input
                  type="search"
                  value={heroQuery}
                  onChange={(e) => setHeroQuery(e.target.value)}
                  placeholder="Search Apple, Spotify, Adobe, Nike, flights..."
                  aria-label="Search student deals"
                  className="h-12 w-full rounded-full border border-[#A2A2A2]/35 bg-[#FAFAFA] pl-11 pr-4 text-sm text-[#181818] placeholder:text-slate-500 transition focus:border-[#741FA2] focus:bg-white focus:outline-none dark:border-purple-900/60 dark:bg-[#120B1A] dark:text-white"
                />
              </div>
              <button
                type="submit"
                className="inline-flex h-12 items-center justify-center gap-1.5 rounded-full bg-[#741FA2] px-7 text-[15px] font-medium text-white transition hover:bg-[#54366D] cursor-pointer"
              >
                Search Deals
              </button>
            </form>

            {/* Primary Pill CTA + Trending Pills */}
            <div className="mt-5 flex flex-wrap items-center justify-center gap-2 text-xs">
              <span className="font-semibold text-[#3F3F3F] dark:text-slate-400">Popular:</span>
              {TRENDING_SEARCHES.map((term) => (
                <button
                  key={term}
                  type="button"
                  onClick={() => navigate(`/deals?q=${encodeURIComponent(term)}`)}
                  className="rounded-[10px] border border-[#A2A2A2]/25 bg-white px-3 py-1 font-medium text-black transition hover:border-[#741FA2]/40 hover:text-[#741FA2] cursor-pointer dark:border-purple-900/60 dark:bg-[#231833] dark:text-slate-200 dark:hover:text-purple-300"
                >
                  {term}
                </button>
              ))}
            </div>

            {!verifiedEmail && (
              <div className="mt-7">
                <Link
                  to="/verify"
                  className="inline-flex items-center justify-center gap-2 rounded-full bg-[#741FA2] px-8 py-3 text-[16px] font-medium text-white shadow-sm transition hover:bg-[#54366D]"
                >
                  Join Now, It&apos;s Free!
                </Link>
              </div>
            )}
          </div>

          {/* Stats Strip */}
          <div className="mx-auto mt-10 grid max-w-4xl grid-cols-2 gap-3 border-t border-slate-200/80 pt-7 sm:grid-cols-4 dark:border-purple-900/50">
            {[
              { label: 'Verified Brands', value: '500+', icon: ShieldCheck },
              { label: 'Max Student Savings', value: 'Up to 65%', icon: BadgePercent },
              { label: 'Avg. Yearly Saved', value: '$1,240', icon: TrendingUp },
              { label: 'Verified Offers', value: '99.2%', icon: CheckCircle2 },
            ].map(({ label, value, icon: Icon }) => (
              <div key={label} className="text-center">
                <Icon className="mx-auto h-5 w-5 text-[#741FA2] dark:text-[#00E5FF]" />
                <div className="mt-1 text-lg font-bold text-[#020202] dark:text-white">{value}</div>
                <div className="text-xs text-[#3F3F3F] dark:text-slate-400">{label}</div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Featured Student Codes & Top Deals */}
      <section className="mx-auto max-w-7xl px-4 pt-12 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between gap-4">
          <h2 className="text-2xl font-bold text-black dark:text-white">
            Featured Student Codes &amp; Deals
          </h2>
          <Link
            to="/deals"
            className="inline-flex items-center gap-0.5 text-[16px] font-medium text-[#741FA2] transition hover:text-[#54366D] dark:text-purple-300"
          >
            View More
            <ChevronRight className="h-5 w-5" />
          </Link>
        </div>

        <div className="mt-5 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {featuredDeals.map((deal) => (
            <DealCard key={deal.id} deal={deal} />
          ))}
        </div>
      </section>

      {/* Browse by Category Grid */}
      <section className="mx-auto max-w-7xl px-4 pt-14 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between gap-4">
          <h2 className="text-2xl font-bold text-black dark:text-white">
            Shop by Category
          </h2>
          <Link
            to="/deals"
            className="inline-flex items-center gap-0.5 text-[16px] font-medium text-[#741FA2] transition hover:text-[#54366D] dark:text-purple-300"
          >
            View More
            <ChevronRight className="h-5 w-5" />
          </Link>
        </div>

        <div className="mt-5 grid grid-cols-2 gap-3.5 sm:grid-cols-4 lg:grid-cols-8">
          {CATEGORIES.map((category) => (
            <Link
              key={category.id}
              to={`/deals/${category.id}`}
              className="swd-card-shadow group flex flex-col items-center rounded-[9px] border border-white bg-white p-4 text-center transition hover:-translate-y-0.5 hover:border-[#741FA2]/40 dark:border-purple-900/50 dark:bg-[#1B1226]"
            >
              <span className="flex h-11 w-11 items-center justify-center rounded-full bg-[#741FA2]/10 text-[#741FA2] transition group-hover:bg-[#741FA2] group-hover:text-white dark:bg-purple-500/20 dark:text-purple-200">
                <CategoryIcon name={category.iconName} className="h-5 w-5" />
              </span>
              <span className="mt-2.5 text-xs font-semibold text-black group-hover:text-[#741FA2] dark:text-slate-200 dark:group-hover:text-purple-300">
                {category.shortName}
              </span>
            </Link>
          ))}
        </div>
      </section>

      {/* Live Interactive Deal Explorer */}
      <section className="cv-auto mx-auto max-w-7xl px-4 pt-14 sm:px-6 lg:px-8">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <h2 className="text-2xl font-bold text-black dark:text-white">
            Explore Latest Student Deals
          </h2>

          <div className="no-scrollbar flex items-center gap-2 overflow-x-auto pb-1">
            <button
              type="button"
              onClick={() => setSelectedCategory('all')}
              className={`shrink-0 rounded-[10px] border px-3.5 py-1.5 text-xs font-medium transition cursor-pointer ${
                selectedCategory === 'all'
                  ? 'border-[#741FA2] bg-[#741FA2] text-white'
                  : 'border-[#A2A2A2]/25 bg-white text-black hover:border-[#741FA2]/40 hover:text-[#741FA2] dark:border-purple-900/60 dark:bg-[#1B1226] dark:text-slate-200'
              }`}
            >
              All ({DEALS.length})
            </button>
            {CATEGORIES.map((cat) => (
              <button
                key={cat.id}
                type="button"
                onClick={() => setSelectedCategory(cat.id)}
                className={`shrink-0 rounded-[10px] border px-3.5 py-1.5 text-xs font-medium transition cursor-pointer ${
                  selectedCategory === cat.id
                    ? 'border-[#741FA2] bg-[#741FA2] text-white'
                    : 'border-[#A2A2A2]/25 bg-white text-black hover:border-[#741FA2]/40 hover:text-[#741FA2] dark:border-purple-900/60 dark:bg-[#1B1226] dark:text-slate-200'
                }`}
              >
                {cat.shortName}
              </button>
            ))}
          </div>
        </div>

        <div className="mt-5 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {filteredDeals.map((deal) => (
            <DealCard key={deal.id} deal={deal} />
          ))}
        </div>

        <div className="mt-8 text-center">
          <Link
            to="/deals"
            className="inline-flex items-center gap-1.5 rounded-full border-2 border-[#741FA2] bg-white px-7 py-2.5 text-sm font-semibold text-[#741FA2] transition hover:bg-[#741FA2] hover:text-white dark:bg-transparent dark:text-purple-300 dark:border-purple-400 dark:hover:bg-[#741FA2] dark:hover:text-white"
          >
            View All {DEALS.length} Deals
            <ChevronRight className="h-4 w-4" />
          </Link>
        </div>
      </section>

      {/* Save with Student Wow Deals — cyan hexagon line-art feature icons */}
      <section className="cv-auto mx-auto max-w-7xl px-4 pt-16 sm:px-6 lg:px-8">
        <div className="swd-card-shadow rounded-[9px] bg-white p-8 sm:p-10 dark:border dark:border-purple-900/50 dark:bg-[#1B1226]">
          <div className="mx-auto max-w-2xl text-center">
            <h2 className="text-2xl font-bold text-black dark:text-white">
              Save with Student Wow Deals
            </h2>
            <p className="mt-2 text-[15px] leading-[24px] tracking-[0.3px] text-[#3F3F3F] dark:text-slate-300">
              Built for students everywhere — discover verified discounts, instant promo codes, and stackable cashback without the clutter.
            </p>
          </div>

          <div className="mt-9 grid gap-8 md:grid-cols-3">
            <div className="text-center">
              <CyanHexIcon>
                <Tag className="h-7 w-7 stroke-[2]" />
              </CyanHexIcon>
              <Link
                to="/deals"
                className="mt-4 inline-block text-[18px] font-medium text-black underline decoration-[#741FA2] decoration-2 underline-offset-4 transition hover:text-[#741FA2] dark:text-white dark:hover:text-purple-300"
              >
                Browse student deals
              </Link>
              <p className="mt-2 text-sm leading-relaxed text-[#3F3F3F] dark:text-slate-300">
                Explore curated discounts on tech, streetwear, dining, travel, and study tools updated daily.
              </p>
            </div>

            <div className="text-center">
              <CyanHexIcon>
                <Zap className="h-7 w-7 stroke-[2]" />
              </CyanHexIcon>
              <Link
                to="/verify"
                className="mt-4 inline-block text-[18px] font-medium text-black underline decoration-[#741FA2] decoration-2 underline-offset-4 transition hover:text-[#741FA2] dark:text-white dark:hover:text-purple-300"
              >
                Unlock student codes
              </Link>
              <p className="mt-2 text-sm leading-relaxed text-[#3F3F3F] dark:text-slate-300">
                Verify your student email once for free and reveal exclusive promo codes in a single tap.
              </p>
            </div>

            <div className="text-center">
              <CyanHexIcon>
                <Compass className="h-7 w-7 stroke-[2]" />
              </CyanHexIcon>
              <Link
                to="/saved"
                className="mt-4 inline-block text-[18px] font-medium text-black underline decoration-[#741FA2] decoration-2 underline-offset-4 transition hover:text-[#741FA2] dark:text-white dark:hover:text-purple-300"
              >
                Save your favourites
              </Link>
              <p className="mt-2 text-sm leading-relaxed text-[#3F3F3F] dark:text-slate-300">
                Bookmark offers for checkout later and track working deals verified by fellow students.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* "Found a new deal?" / Weekly Drop Royal Purple Banner (#741FA2 + white button with #54366D text) */}
      <section className="cv-auto mx-auto max-w-7xl px-4 pt-12 sm:px-6 lg:px-8">
        <div className="swd-banner-pattern swd-card-shadow overflow-hidden rounded-[10px] px-6 py-9 text-white sm:px-10 sm:py-10">
          <div className="flex flex-col gap-6 lg:flex-row lg:items-center lg:justify-between">
            <div className="max-w-xl">
              <span className="inline-flex items-center gap-1.5 rounded-full bg-white/15 px-3 py-1 text-xs font-semibold text-white">
                <Sparkles className="h-3.5 w-3.5 text-[#00E5FF]" />
                Student Wow Deals Club
              </span>
              <h2 className="mt-3 text-2xl font-bold sm:text-[26px]">
                Found a new deal or want weekly drops?
              </h2>
              <p className="mt-2 text-[16px] leading-relaxed text-white/90">
                Join free to get boosted student promo codes, local campus events, and fresh discounts straight to your inbox.
              </p>
            </div>

            {subscribed ? (
              <div className="inline-flex items-center gap-2 rounded-full bg-white px-6 py-3 text-sm font-semibold text-[#54366D]">
                <CheckCircle2 className="h-5 w-5 text-[#23A455]" />
                You&apos;re subscribed! Watch for Monday drops.
              </div>
            ) : (
              <form
                onSubmit={handleNewsletterSubmit}
                className="flex w-full max-w-md flex-col gap-2.5 sm:flex-row"
              >
                <input
                  type="email"
                  required
                  value={newsletterEmail}
                  onChange={(e) => setNewsletterEmail(e.target.value)}
                  placeholder="you@university.edu"
                  aria-label="Email address for weekly deals"
                  className="h-12 flex-1 rounded-full border border-white/35 bg-white/15 px-5 text-sm text-white placeholder:text-white/80 focus:border-white focus:outline-none"
                />
                <button
                  type="submit"
                  className="h-12 shrink-0 rounded-full bg-white px-7 text-[15px] font-medium text-[#54366D] transition hover:bg-[#FAFAFA] cursor-pointer"
                >
                  Join Free
                </button>
              </form>
            )}
          </div>
        </div>
      </section>
    </div>
  );
}
