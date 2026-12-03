import { useDeferredValue, useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  ArrowRight,
  BadgePercent,
  CheckCircle2,
  Flame,
  Mail,
  Search,
  ShieldCheck,
  Sparkles,
  TrendingUp,
  Zap,
} from 'lucide-react';
import { CATEGORIES, DEALS, TRENDING_SEARCHES } from '../data/deals';
import type { CategoryId } from '../types/deal';
import { DealCard } from '../components/DealCard';
import { CategoryIcon } from '../components/CategoryIcon';
import { useApp } from '../context/AppContext';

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
      title: 'Subscribed to Weekly Wow Drops!',
      description: 'Top student flash deals will land in your inbox every Monday.',
      variant: 'success',
    });
    setNewsletterEmail('');
  };

  return (
    <div className="pb-16">
      {/* Hero Section */}
      <section className="relative overflow-hidden border-b border-slate-200/70 bg-gradient-to-b from-indigo-50/80 via-white to-slate-50 dark:border-slate-800/80 dark:from-indigo-950/35 dark:via-slate-950 dark:to-slate-950">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -top-24 left-1/2 h-96 w-[48rem] -translate-x-1/2 rounded-full bg-gradient-to-r from-indigo-500/20 via-violet-500/15 to-emerald-400/15 blur-3xl"
        />

        <div className="relative mx-auto max-w-7xl px-4 pb-16 pt-14 sm:px-6 lg:px-8 lg:pb-20 lg:pt-20">
          <div className="mx-auto max-w-3xl text-center">
            <div className="inline-flex items-center gap-2 rounded-full border border-indigo-200/80 bg-white/90 px-3.5 py-1.5 text-xs font-semibold text-indigo-700 shadow-xs dark:border-indigo-500/30 dark:bg-slate-900/90 dark:text-indigo-300">
              <Zap className="h-3.5 w-3.5 text-amber-500" />
              Instant student savings &amp; stackable cashback rewards
            </div>

            <h1 className="mt-6 text-4xl font-extrabold tracking-tight text-slate-900 sm:text-5xl lg:text-6xl dark:text-white">
              Student Discounts That Actually{' '}
              <span className="bg-gradient-to-r from-indigo-600 via-violet-600 to-emerald-500 bg-clip-text text-transparent">
                Make You Say Wow.
              </span>
            </h1>

            <p className="mt-5 text-base leading-relaxed text-slate-600 sm:text-lg dark:text-slate-300">
              Verify your student status once and unlock up to 65% off laptops, streaming, streetwear, food delivery, and study software — plus extra cashback on top.
            </p>

            {/* Instant Search Bar */}
            <form
              onSubmit={handleHeroSubmit}
              className="mx-auto mt-8 flex max-w-2xl flex-col gap-2 rounded-2xl border border-slate-200 bg-white p-2 shadow-xl shadow-indigo-500/5 sm:flex-row dark:border-slate-800 dark:bg-slate-900"
            >
              <div className="relative flex-1">
                <Search className="pointer-events-none absolute left-3.5 top-1/2 h-5 w-5 -translate-y-1/2 text-slate-400" />
                <input
                  type="search"
                  value={heroQuery}
                  onChange={(e) => setHeroQuery(e.target.value)}
                  placeholder="Search Apple, Spotify, Adobe, Nike, flights..."
                  aria-label="Search student deals"
                  className="h-12 w-full rounded-xl bg-transparent pl-11 pr-4 text-sm font-medium text-slate-900 placeholder:text-slate-400 focus:outline-none dark:text-white"
                />
              </div>
              <button
                type="submit"
                className="inline-flex h-12 items-center justify-center gap-2 rounded-xl bg-indigo-600 px-6 text-sm font-semibold text-white shadow-xs transition hover:bg-indigo-500 cursor-pointer"
              >
                Find Deals
                <ArrowRight className="h-4 w-4" />
              </button>
            </form>

            {/* Trending Pills */}
            <div className="mt-4 flex flex-wrap items-center justify-center gap-2 text-xs">
              <span className="font-semibold text-slate-500 dark:text-slate-400">Trending:</span>
              {TRENDING_SEARCHES.map((term) => (
                <button
                  key={term}
                  type="button"
                  onClick={() => navigate(`/deals?q=${encodeURIComponent(term)}`)}
                  className="rounded-full border border-slate-200 bg-white/90 px-3 py-1 font-medium text-slate-700 transition hover:border-indigo-300 hover:text-indigo-600 cursor-pointer dark:border-slate-800 dark:bg-slate-900 dark:text-slate-300 dark:hover:border-indigo-500/50 dark:hover:text-indigo-300"
                >
                  {term}
                </button>
              ))}
            </div>
          </div>

          {/* Stats Bar */}
          <div className="mx-auto mt-12 grid max-w-4xl grid-cols-2 gap-4 sm:grid-cols-4">
            {[
              { label: 'Verified Brands', value: '500+', icon: ShieldCheck },
              { label: 'Max Student Savings', value: 'Up to 65%', icon: BadgePercent },
              { label: 'Avg. Yearly Saved', value: '$1,240', icon: TrendingUp },
              { label: 'Code Success Rate', value: '99.2%', icon: CheckCircle2 },
            ].map(({ label, value, icon: Icon }) => (
              <div
                key={label}
                className="rounded-2xl border border-slate-200/80 bg-white/80 p-4 text-center backdrop-blur-xs dark:border-slate-800/80 dark:bg-slate-900/70"
              >
                <Icon className="mx-auto h-5 w-5 text-indigo-600 dark:text-indigo-400" />
                <div className="mt-1.5 text-xl font-extrabold text-slate-900 dark:text-white">
                  {value}
                </div>
                <div className="text-xs font-medium text-slate-500 dark:text-slate-400">
                  {label}
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Category Quick Strip */}
      <section className="mx-auto max-w-7xl px-4 pt-12 sm:px-6 lg:px-8">
        <div className="flex items-end justify-between gap-4">
          <div>
            <h2 className="text-2xl font-extrabold text-slate-900 dark:text-white">
              Shop by Category
            </h2>
            <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
              Jump straight to verified campus perks in your favorite categories.
            </p>
          </div>
          <Link
            to="/deals"
            className="hidden items-center gap-1 text-sm font-semibold text-indigo-600 hover:text-indigo-500 sm:inline-flex dark:text-indigo-400"
          >
            View all deals
            <ArrowRight className="h-4 w-4" />
          </Link>
        </div>

        <div className="mt-6 grid grid-cols-2 gap-3 sm:grid-cols-4 lg:grid-cols-8">
          {CATEGORIES.map((category) => (
            <Link
              key={category.id}
              to={`/deals/${category.id}`}
              className="group flex flex-col items-center rounded-2xl border border-slate-200/80 bg-white p-4 text-center transition hover:-translate-y-0.5 hover:border-indigo-300 hover:shadow-md dark:border-slate-800 dark:bg-slate-900 dark:hover:border-indigo-500/50"
            >
              <span
                className={`flex h-11 w-11 items-center justify-center rounded-xl bg-gradient-to-br text-white shadow-xs transition group-hover:scale-105 ${category.accent}`}
              >
                <CategoryIcon name={category.iconName} className="h-5 w-5" />
              </span>
              <span className="mt-2.5 text-xs font-bold text-slate-800 dark:text-slate-200">
                {category.shortName}
              </span>
            </Link>
          ))}
        </div>
      </section>

      {/* Featured Wow Deals */}
      <section className="mx-auto max-w-7xl px-4 pt-14 sm:px-6 lg:px-8">
        <div className="flex items-end justify-between gap-4">
          <div>
            <div className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-orange-600 dark:text-orange-400">
              <Flame className="h-4 w-4" />
              Top Picks Right Now
            </div>
            <h2 className="mt-1 text-2xl font-extrabold text-slate-900 sm:text-3xl dark:text-white">
              Featured Wow Deals
            </h2>
          </div>
          <Link
            to="/deals"
            className="inline-flex items-center gap-1 text-sm font-semibold text-indigo-600 hover:text-indigo-500 dark:text-indigo-400"
          >
            Explore all
            <ArrowRight className="h-4 w-4" />
          </Link>
        </div>

        <div className="mt-6 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {featuredDeals.map((deal) => (
            <DealCard key={deal.id} deal={deal} />
          ))}
        </div>
      </section>

      {/* Live Interactive Deal Explorer */}
      <section className="cv-auto mx-auto max-w-7xl px-4 pt-16 sm:px-6 lg:px-8">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <div className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-indigo-600 dark:text-indigo-400">
              <Sparkles className="h-4 w-4" />
              Instant Filter
            </div>
            <h2 className="mt-1 text-2xl font-extrabold text-slate-900 sm:text-3xl dark:text-white">
              Browse Verified Student Perks
            </h2>
          </div>

          <div className="no-scrollbar flex items-center gap-2 overflow-x-auto pb-1">
            <button
              type="button"
              onClick={() => setSelectedCategory('all')}
              className={`shrink-0 rounded-full px-3.5 py-1.5 text-xs font-semibold transition cursor-pointer ${
                selectedCategory === 'all'
                  ? 'bg-indigo-600 text-white shadow-xs'
                  : 'border border-slate-200 bg-white text-slate-700 hover:border-indigo-300 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-300'
              }`}
            >
              All ({DEALS.length})
            </button>
            {CATEGORIES.map((cat) => (
              <button
                key={cat.id}
                type="button"
                onClick={() => setSelectedCategory(cat.id)}
                className={`shrink-0 rounded-full px-3.5 py-1.5 text-xs font-semibold transition cursor-pointer ${
                  selectedCategory === cat.id
                    ? 'bg-indigo-600 text-white shadow-xs'
                    : 'border border-slate-200 bg-white text-slate-700 hover:border-indigo-300 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-300'
                }`}
              >
                {cat.shortName}
              </button>
            ))}
          </div>
        </div>

        <div className="mt-6 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {filteredDeals.map((deal) => (
            <DealCard key={deal.id} deal={deal} />
          ))}
        </div>

        <div className="mt-8 text-center">
          <Link
            to="/deals"
            className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-6 py-3 text-sm font-semibold text-slate-900 shadow-xs transition hover:border-indigo-300 hover:text-indigo-600 dark:border-slate-800 dark:bg-slate-900 dark:text-white dark:hover:border-indigo-500/50"
          >
            View Full Directory ({DEALS.length} Live Offers)
            <ArrowRight className="h-4 w-4" />
          </Link>
        </div>
      </section>

      {/* How It Works */}
      <section className="cv-auto mx-auto max-w-7xl px-4 pt-18 sm:px-6 lg:px-8">
        <div className="rounded-3xl border border-slate-200 bg-white p-8 shadow-xs sm:p-10 dark:border-slate-800 dark:bg-slate-900">
          <div className="mx-auto max-w-2xl text-center">
            <h2 className="text-2xl font-extrabold text-slate-900 sm:text-3xl dark:text-white">
              Start Saving in Under 30 Seconds
            </h2>
            <p className="mt-2 text-sm text-slate-600 dark:text-slate-400">
              No clunky browser extensions or expired coupon spam. Every offer is tested daily.
            </p>
          </div>

          <div className="mt-8 grid gap-6 md:grid-cols-3">
            {[
              {
                step: '01',
                title: 'Verify Your Student Email',
                desc: 'Confirm enrollment once with your .edu, .ac.uk, or campus email for instant access.',
              },
              {
                step: '02',
                title: 'Copy Verified Codes',
                desc: 'Reveal fresh single-use promo codes or activate direct education store pricing.',
              },
              {
                step: '03',
                title: 'Stack Bonus Cashback',
                desc: 'Earn extra cashback rewards on top of student discounts at participating brands.',
              },
            ].map((item) => (
              <div
                key={item.step}
                className="rounded-2xl bg-slate-50 p-6 dark:bg-slate-800/50"
              >
                <span className="inline-flex h-9 w-9 items-center justify-center rounded-xl bg-indigo-600 text-xs font-extrabold text-white">
                  {item.step}
                </span>
                <h3 className="mt-4 text-lg font-bold text-slate-900 dark:text-white">
                  {item.title}
                </h3>
                <p className="mt-1.5 text-sm leading-relaxed text-slate-600 dark:text-slate-400">
                  {item.desc}
                </p>
              </div>
            ))}
          </div>

          {!verifiedEmail && (
            <div className="mt-8 text-center">
              <Link
                to="/verify"
                className="inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-6 py-3 text-sm font-semibold text-white shadow-xs transition hover:bg-indigo-500"
              >
                <ShieldCheck className="h-4 w-4" />
                Unlock Your Free Student Pass
              </Link>
            </div>
          )}
        </div>
      </section>

      {/* Weekly Flash Drops CTA */}
      <section className="cv-auto mx-auto max-w-7xl px-4 pt-14 sm:px-6 lg:px-8">
        <div className="relative overflow-hidden rounded-3xl bg-gradient-to-r from-indigo-600 via-violet-600 to-indigo-700 p-8 text-white shadow-xl sm:p-10">
          <div className="relative flex flex-col gap-6 lg:flex-row lg:items-center lg:justify-between">
            <div className="max-w-xl">
              <span className="inline-flex items-center gap-1.5 rounded-full bg-white/15 px-3 py-1 text-xs font-semibold backdrop-blur-xs">
                <Mail className="h-3.5 w-3.5" />
                Weekly Campus Drop
              </span>
              <h2 className="mt-3 text-2xl font-extrabold sm:text-3xl">
                Never Miss a 48-Hour Boosted Student Code
              </h2>
              <p className="mt-2 text-sm text-indigo-100">
                Get one concise Monday digest with boosted 20%+ fashion codes, free software trials, and tech sales.
              </p>
            </div>

            {subscribed ? (
              <div className="inline-flex items-center gap-2 rounded-2xl bg-white/15 px-5 py-3.5 text-sm font-semibold backdrop-blur-xs">
                <CheckCircle2 className="h-5 w-5 text-emerald-300" />
                You&apos;re on the list! Check your inbox Monday.
              </div>
            ) : (
              <form
                onSubmit={handleNewsletterSubmit}
                className="flex w-full max-w-md flex-col gap-2 sm:flex-row"
              >
                <input
                  type="email"
                  required
                  value={newsletterEmail}
                  onChange={(e) => setNewsletterEmail(e.target.value)}
                  placeholder="you@university.edu"
                  aria-label="Email address for weekly deals"
                  className="h-12 flex-1 rounded-xl border border-white/25 bg-white/15 px-4 text-sm text-white placeholder:text-indigo-200 backdrop-blur-xs focus:border-white focus:outline-none"
                />
                <button
                  type="submit"
                  className="h-12 rounded-xl bg-white px-5 text-sm font-bold text-indigo-700 transition hover:bg-indigo-50 cursor-pointer"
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
