import { useDeferredValue, useEffect, useMemo, useState } from 'react';
import { Link, useParams, useSearchParams } from 'react-router-dom';
import {
  ArrowRight,
  BookOpen,
  Calendar,
  ChevronLeft,
  ChevronRight,
  Clock,
  Search,
  Sparkles,
  User,
  X,
} from 'lucide-react';
import {
  BLOG_CATEGORIES,
  BLOG_POSTS,
  getBlogCategoryInfo,
  getBlogPostsByCategory,
  type BlogIndexItem,
} from '../data/blogIndex';

const PAGE_SIZE = 18;

const FALLBACK_BY_CAT: Record<string, string> = {
  'save-money': '/images/blog-budget.avif',
  'make-money': '/images/blog-earn.avif',
  'student-banking': '/images/blog-budget.avif',
  study: '/images/feat-creative-tech.jpg',
  travel: '/images/feat-travel-flights.jpg',
  'top-10-deals': '/images/blog-grocery.avif',
  deals: '/images/blog-clothing.avif',
  jobs: '/images/blog-earn.avif',
  'international-students': '/images/blog-events.avif',
};

function getFallbackImage(category: string): string {
  return FALLBACK_BY_CAT[category] ?? '/images/blog-budget.avif';
}

export default function BlogPage() {
  const { category } = useParams<{ category?: string }>();
  const [searchParams, setSearchParams] = useSearchParams();
  const [query, setQuery] = useState(searchParams.get('q') ?? '');
  const [page, setPage] = useState(1);
  const deferredQuery = useDeferredValue(query.trim().toLowerCase());

  const activeCategoryInfo = category ? getBlogCategoryInfo(category) : undefined;

  useEffect(() => {
    setPage(1);
  }, [category, deferredQuery]);

  const baseArticles = useMemo<BlogIndexItem[]>(() => {
    if (!category) return BLOG_POSTS;
    return getBlogPostsByCategory(category);
  }, [category]);

  const filteredArticles = useMemo(() => {
    if (!deferredQuery) return baseArticles;
    return baseArticles.filter(
      (a) =>
        a.title.toLowerCase().includes(deferredQuery) ||
        a.excerpt.toLowerCase().includes(deferredQuery) ||
        a.categoryLabel.toLowerCase().includes(deferredQuery) ||
        a.author.toLowerCase().includes(deferredQuery),
    );
  }, [baseArticles, deferredQuery]);

  const showSpotlight = !category && !deferredQuery && page === 1 && filteredArticles.length > 0;
  const spotlightArticle = showSpotlight ? filteredArticles[0] : null;
  const gridSource = showSpotlight ? filteredArticles.slice(1) : filteredArticles;

  const totalPages = Math.max(1, Math.ceil(gridSource.length / PAGE_SIZE));
  const safePage = Math.min(page, totalPages);
  const pageArticles = useMemo(() => {
    const start = (safePage - 1) * PAGE_SIZE;
    return gridSource.slice(start, start + PAGE_SIZE);
  }, [gridSource, safePage]);

  const handleSearchChange = (val: string) => {
    setQuery(val);
    const next = new URLSearchParams(searchParams);
    if (val.trim()) {
      next.set('q', val.trim());
    } else {
      next.delete('q');
    }
    setSearchParams(next, { replace: true });
  };

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
      {/* Editorial Blog Header */}
      <div className="border-b border-slate-200/80 pb-7 dark:border-purple-900/50">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
          <div>
            <p className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-[#741FA2] dark:text-purple-300">
              <BookOpen className="h-3.5 w-3.5" />
              Student Guides, News &amp; Tips
            </p>
            <h1 className="mt-1.5 text-3xl font-bold text-[#020202] sm:text-4xl dark:text-white">
              {activeCategoryInfo
                ? `${activeCategoryInfo.name} — Student Blog`
                : category
                  ? `${category.replace(/-/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase())} — Blog`
                  : 'Student Wow Deals Blog'}
            </h1>
            <p className="mt-2 max-w-2xl text-[15px] leading-relaxed text-[#3F3F3F] dark:text-slate-300">
              {activeCategoryInfo?.description ??
                `Explore all ${BLOG_POSTS.length} student money-saving guides, budgeting tips, travel hacks, career advice, and brand discount breakdowns.`}
            </p>
          </div>

          {/* Search Blog Input */}
          <div className="relative w-full lg:w-80">
            <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#741FA2] dark:text-purple-300" />
            <input
              type="search"
              value={query}
              onChange={(e) => handleSearchChange(e.target.value)}
              placeholder={`Search ${BLOG_POSTS.length} student guides...`}
              aria-label="Search blog articles"
              className="h-11 w-full rounded-full border border-[#741FA2]/25 bg-white pl-10 pr-9 text-sm text-[#181818] shadow-2xs transition focus:border-[#741FA2] focus:outline-none dark:border-purple-900/60 dark:bg-[#120B1A] dark:text-white"
            />
            {query && (
              <button
                type="button"
                onClick={() => handleSearchChange('')}
                aria-label="Clear search"
                className="absolute right-3 top-1/2 -translate-y-1/2 rounded-full p-1 text-slate-400 hover:text-[#741FA2] cursor-pointer"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            )}
          </div>
        </div>

        {/* Category Filter Pills */}
        <div className="no-scrollbar mt-6 flex items-center gap-2 overflow-x-auto pb-1">
          <Link
            to="/blog"
            className={`shrink-0 rounded-full px-4 py-2 text-sm font-medium transition ${
              !category
                ? 'bg-[#741FA2] text-white shadow-xs'
                : 'border border-[#A2A2A2]/30 bg-white text-[#181818] hover:border-[#741FA2] hover:text-[#741FA2] dark:border-purple-900/60 dark:bg-[#1B1226] dark:text-slate-200'
            }`}
          >
            All Guides ({BLOG_POSTS.length})
          </Link>
          {BLOG_CATEGORIES.map((tab) => {
            const active = activeCategoryInfo?.slug === tab.slug || category === tab.slug;
            return (
              <Link
                key={tab.slug}
                to={`/blog/category/${tab.slug}`}
                className={`shrink-0 rounded-full px-4 py-2 text-sm font-medium transition ${
                  active
                    ? 'bg-[#741FA2] text-white shadow-xs'
                    : 'border border-[#A2A2A2]/30 bg-white text-[#181818] hover:border-[#741FA2] hover:text-[#741FA2] dark:border-purple-900/60 dark:bg-[#1B1226] dark:text-slate-200'
                }`}
              >
                {tab.name}
              </Link>
            );
          })}
          <Link
            to="/blog/our-authors"
            className="shrink-0 rounded-full border border-dashed border-[#741FA2]/35 bg-[#741FA2]/5 px-4 py-2 text-sm font-medium text-[#741FA2] transition hover:bg-[#741FA2]/12 dark:text-purple-200"
          >
            Our Authors
          </Link>
        </div>
      </div>

      {/* Featured Hero Spotlight Article */}
      {spotlightArticle && (
        <article className="swd-hero-shadow mt-8 overflow-hidden rounded-[12px] border border-white bg-white dark:border-purple-900/50 dark:bg-[#1B1226]">
          <div className="grid items-stretch lg:grid-cols-12">
            <Link
              to={`/blog/${spotlightArticle.slug}`}
              className="group relative block h-64 overflow-hidden bg-slate-100 sm:h-80 lg:col-span-6 lg:h-full lg:min-h-[340px]"
            >
              <img
                src={spotlightArticle.image}
                alt={spotlightArticle.imageAlt}
                onError={(e) => {
                  e.currentTarget.src = getFallbackImage(spotlightArticle.category);
                }}
                className="h-full w-full object-cover transition duration-500 group-hover:scale-105"
              />
              <span className="absolute left-4 top-4 inline-flex items-center gap-1 rounded-full bg-[#741FA2] px-3.5 py-1 text-xs font-semibold text-white shadow-sm">
                <Sparkles className="h-3.5 w-3.5" />
                Latest Guide
              </span>
            </Link>
            <div className="flex flex-col justify-center p-6 sm:p-8 lg:col-span-6 lg:p-10">
              <div className="flex flex-wrap items-center gap-3 text-xs text-[#3F3F3F] dark:text-slate-400">
                <Link
                  to={`/blog/category/${spotlightArticle.category}`}
                  className="rounded-full bg-[#741FA2]/10 px-2.5 py-0.5 font-semibold text-[#741FA2] hover:bg-[#741FA2] hover:text-white dark:bg-purple-500/20 dark:text-purple-200"
                >
                  {spotlightArticle.categoryLabel}
                </Link>
                <span className="inline-flex items-center gap-1">
                  <Calendar className="h-3.5 w-3.5 text-[#741FA2]" />
                  {spotlightArticle.date}
                </span>
                <span className="inline-flex items-center gap-1">
                  <Clock className="h-3.5 w-3.5 text-[#741FA2]" />
                  {spotlightArticle.readTime}
                </span>
              </div>

              <h2 className="mt-3 text-2xl font-bold leading-snug text-[#020202] sm:text-3xl dark:text-white">
                <Link
                  to={`/blog/${spotlightArticle.slug}`}
                  className="transition hover:text-[#741FA2] dark:hover:text-purple-300"
                >
                  {spotlightArticle.title}
                </Link>
              </h2>

              <p className="mt-3 text-[15px] leading-relaxed text-[#3F3F3F] dark:text-slate-300">
                {spotlightArticle.excerpt}
              </p>

              <div className="mt-6 flex flex-wrap items-center justify-between gap-4">
                <span className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-500 dark:text-slate-400">
                  <User className="h-3.5 w-3.5 text-[#741FA2]" />
                  By {spotlightArticle.author}
                </span>
                <Link
                  to={`/blog/${spotlightArticle.slug}`}
                  className="inline-flex items-center gap-1.5 rounded-full bg-[#741FA2] px-5 py-2.5 text-sm font-semibold text-white shadow-xs transition hover:bg-[#54366D]"
                >
                  Read Full Guide
                  <ArrowRight className="h-4 w-4" />
                </Link>
              </div>
            </div>
          </div>
        </article>
      )}

      {/* Results Count */}
      <div className="mt-8 flex items-center justify-between text-xs font-medium text-slate-500 dark:text-slate-400">
        <span>
          Showing <strong className="text-[#181818] dark:text-white">{filteredArticles.length}</strong>{' '}
          {filteredArticles.length === 1 ? 'guide' : 'guides'}
          {deferredQuery ? ` for "${query.trim()}"` : ''}
        </span>
        {totalPages > 1 && (
          <span>
            Page <strong className="text-[#181818] dark:text-white">{safePage}</strong> of {totalPages}
          </span>
        )}
      </div>

      {/* Articles Grid */}
      {pageArticles.length > 0 ? (
        <div className="mt-5 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {pageArticles.map((article) => (
            <article
              key={article.id}
              className="swd-card-shadow group flex flex-col overflow-hidden rounded-[10px] border border-white bg-white transition hover:-translate-y-0.5 dark:border-purple-900/50 dark:bg-[#1B1226]"
            >
              <Link
                to={`/blog/${article.slug}`}
                className="relative block h-48 w-full overflow-hidden bg-slate-100 dark:bg-[#120B1A]"
              >
                <img
                  src={article.image}
                  alt={article.imageAlt}
                  loading="lazy"
                  decoding="async"
                  onError={(e) => {
                    e.currentTarget.src = getFallbackImage(article.category);
                  }}
                  className="h-full w-full object-cover transition duration-300 group-hover:scale-105"
                />
                <span className="absolute left-3 top-3 rounded-full bg-[#741FA2] px-3 py-1 text-xs font-semibold text-white shadow-xs">
                  {article.categoryLabel}
                </span>
              </Link>

              <div className="flex flex-1 flex-col p-5">
                <div className="flex items-center gap-3 text-xs text-[#3F3F3F] dark:text-slate-400">
                  <span className="inline-flex items-center gap-1">
                    <Calendar className="h-3.5 w-3.5 text-[#741FA2]" />
                    {article.date}
                  </span>
                  <span className="inline-flex items-center gap-1">
                    <Clock className="h-3.5 w-3.5 text-[#741FA2]" />
                    {article.readTime}
                  </span>
                </div>

                <h2 className="mt-2.5 text-lg font-bold leading-snug text-[#020202] group-hover:text-[#741FA2] dark:text-white dark:group-hover:text-purple-300">
                  <Link to={`/blog/${article.slug}`}>{article.title}</Link>
                </h2>

                <p className="mt-2 line-clamp-3 text-sm leading-relaxed text-[#3F3F3F] dark:text-slate-300">
                  {article.excerpt}
                </p>

                <div className="mt-auto flex items-center justify-between pt-4">
                  <span className="truncate text-xs text-slate-400">{article.author}</span>
                  <Link
                    to={`/blog/${article.slug}`}
                    className="inline-flex shrink-0 items-center gap-1 text-sm font-semibold text-[#741FA2] hover:underline dark:text-purple-300"
                  >
                    Read Guide
                    <ArrowRight className="h-3.5 w-3.5" />
                  </Link>
                </div>
              </div>
            </article>
          ))}
        </div>
      ) : (
        <div className="swd-card-shadow mt-8 rounded-[12px] bg-white p-12 text-center dark:border dark:border-purple-900/50 dark:bg-[#1B1226]">
          <BookOpen className="mx-auto h-10 w-10 text-[#741FA2]/40" />
          <h2 className="mt-4 text-lg font-bold text-[#020202] dark:text-white">
            No matching guides found
          </h2>
          <p className="mt-1 text-sm text-[#3F3F3F] dark:text-slate-300">
            Try clearing your search filter or browsing all student guides.
          </p>
          <button
            type="button"
            onClick={() => handleSearchChange('')}
            className="mt-5 rounded-full bg-[#741FA2] px-6 py-2.5 text-sm font-semibold text-white transition hover:bg-[#54366D] cursor-pointer"
          >
            View All Guides
          </button>
        </div>
      )}

      {/* Pagination */}
      {totalPages > 1 && (
        <nav
          aria-label="Blog pagination"
          className="mt-10 flex items-center justify-center gap-2"
        >
          <button
            type="button"
            disabled={safePage <= 1}
            onClick={() => {
              setPage((p) => Math.max(1, p - 1));
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }}
            className="inline-flex items-center gap-1 rounded-full border border-slate-200 bg-white px-4 py-2 text-sm font-semibold text-[#181818] transition hover:border-[#741FA2] hover:text-[#741FA2] disabled:opacity-40 cursor-pointer dark:border-purple-900/60 dark:bg-[#1B1226] dark:text-slate-200"
          >
            <ChevronLeft className="h-4 w-4" />
            Previous
          </button>
          <span className="px-3 text-sm font-semibold text-[#181818] dark:text-slate-200">
            {safePage} / {totalPages}
          </span>
          <button
            type="button"
            disabled={safePage >= totalPages}
            onClick={() => {
              setPage((p) => Math.min(totalPages, p + 1));
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }}
            className="inline-flex items-center gap-1 rounded-full border border-slate-200 bg-white px-4 py-2 text-sm font-semibold text-[#181818] transition hover:border-[#741FA2] hover:text-[#741FA2] disabled:opacity-40 cursor-pointer dark:border-purple-900/60 dark:bg-[#1B1226] dark:text-slate-200"
          >
            Next
            <ChevronRight className="h-4 w-4" />
          </button>
        </nav>
      )}
    </div>
  );
}
