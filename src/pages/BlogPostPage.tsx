import { useEffect, useMemo, useState } from 'react';
import { Link, Navigate, useNavigate, useParams } from 'react-router-dom';
import {
  ArrowLeft,
  ArrowRight,
  BookOpen,
  Calendar,
  ChevronRight,
  Clock,
  List,
  ShieldCheck,
  Sparkles,
  User,
  Zap,
} from 'lucide-react';
import {
  BLOG_POSTS,
  BLOG_POST_ALIASES,
  getBlogPostBySlug,
  getRelatedBlogPosts,
  type BlogIndexItem,
} from '../data/blogIndex';
import { useDeals } from '../hooks/useCloudData';
import { getDealPath } from '../lib/routes';
import { PartnerLogo } from '../components/PartnerLogo';
import { sanitizeHtmlContent } from '../lib/security';
import { ShareDealButton } from '../components/ShareDealButton';
import NotFoundPage from './NotFoundPage';

interface BlogContentPayload {
  slug: string;
  html: string;
  headings: { id: string; text: string }[];
}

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

function OurAuthorsView() {
  const latestPosts = BLOG_POSTS.slice(0, 6);
  const authors = [
    {
      name: 'Daniel Proctor',
      role: 'Founder & Chief Editor',
      initials: 'DP',
      bio: 'Founded Student Wow Deals in 2014 at the University of the Sunshine Coast with a mission to help students live more and spend less. Over 400,000 students worldwide now rely on Student Wow Deals for verified discounts, campus guides, and local perks.',
    },
    {
      name: 'Wow Deals Editorial Team',
      role: 'Student Finance, Deals & Lifestyle Writers',
      initials: 'WD',
      bio: 'Our team of university students, graduates, and deal researchers verify student discount codes, test student budgeting apps, and write practical guides on saving money, earning side income, and student travel.',
    },
  ];

  return (
    <div className="mx-auto max-w-5xl px-4 py-10 sm:px-6 lg:px-8">
      <nav aria-label="Breadcrumb" className="flex items-center gap-1.5 text-xs font-medium text-[#3F3F3F] dark:text-slate-400">
        <Link to="/" className="hover:text-[#741FA2] hover:underline">Home</Link>
        <ChevronRight className="h-3.5 w-3.5 text-slate-400" />
        <Link to="/blog" className="hover:text-[#741FA2] hover:underline">Blog</Link>
        <ChevronRight className="h-3.5 w-3.5 text-slate-400" />
        <span className="font-semibold text-[#741FA2] dark:text-purple-300">Our Authors</span>
      </nav>

      <div className="mt-6 border-b border-slate-200/80 pb-6 dark:border-purple-900/50">
        <p className="text-xs font-bold uppercase tracking-wider text-[#741FA2] dark:text-purple-300">
          Editorial Team
        </p>
        <h1 className="mt-1 text-3xl font-bold text-[#020202] sm:text-4xl dark:text-white">
          Our Authors
        </h1>
        <p className="mt-2 max-w-2xl text-[15px] text-[#3F3F3F] dark:text-slate-300">
          Meet the writers and student deal researchers behind Student Wow Deals&apos; {BLOG_POSTS.length}+ guides.
        </p>
      </div>

      <div className="mt-8 grid gap-6 md:grid-cols-2">
        {authors.map((a) => (
          <div
            key={a.name}
            className="swd-card-shadow rounded-[12px] border border-white bg-white p-6 dark:border-purple-900/50 dark:bg-[#1B1226]"
          >
            <div className="flex items-center gap-4">
              <span className="flex h-14 w-14 shrink-0 items-center justify-center rounded-full bg-[#741FA2] text-lg font-bold text-white shadow-sm">
                {a.initials}
              </span>
              <div>
                <h2 className="text-xl font-bold text-[#020202] dark:text-white">{a.name}</h2>
                <p className="text-xs font-semibold text-[#741FA2] dark:text-purple-300">{a.role}</p>
              </div>
            </div>
            <p className="mt-4 text-sm leading-relaxed text-[#3F3F3F] dark:text-slate-300">{a.bio}</p>
          </div>
        ))}
      </div>

      <section className="mt-12">
        <div className="flex items-center justify-between">
          <h2 className="text-xl font-bold text-[#020202] dark:text-white">Latest Published Guides</h2>
          <Link to="/blog" className="text-sm font-semibold text-[#741FA2] hover:underline dark:text-purple-300">
            Browse all {BLOG_POSTS.length} guides &rarr;
          </Link>
        </div>
        <div className="mt-5 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {latestPosts.map((post) => (
            <Link
              key={post.id}
              to={`/blog/${post.slug}`}
              className="swd-card-shadow group overflow-hidden rounded-[10px] border border-white bg-white p-4 transition hover:-translate-y-0.5 dark:border-purple-900/50 dark:bg-[#1B1226]"
            >
              <span className="text-[11px] font-bold uppercase tracking-wider text-[#741FA2] dark:text-purple-300">
                {post.categoryLabel}
              </span>
              <h3 className="mt-1.5 line-clamp-2 text-sm font-bold text-[#020202] group-hover:text-[#741FA2] dark:text-white">
                {post.title}
              </h3>
              <p className="mt-1.5 text-xs text-slate-500">{post.date} · {post.readTime}</p>
            </Link>
          ))}
        </div>
      </section>
    </div>
  );
}

export default function BlogPostPage() {
  const { slug: rawSlug } = useParams<{ slug?: string }>();
  const navigate = useNavigate();
  const { deals } = useDeals();

  const cleanSlug = (rawSlug ?? '').toLowerCase().replace(/^\/+|\/+$/g, '');

  // Handle /blog/our-authors dedicated page
  if (cleanSlug === 'our-authors') {
    return <OurAuthorsView />;
  }

  // Redirect legacy aliases cleanly
  if (BLOG_POST_ALIASES[cleanSlug]) {
    return <Navigate to={`/blog/${BLOG_POST_ALIASES[cleanSlug]}`} replace />;
  }

  const post = getBlogPostBySlug(cleanSlug);
  const [payload, setPayload] = useState<BlogContentPayload | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!post) {
      setLoading(false);
      return;
    }
    let active = true;
    setLoading(true);
    setPayload(null);

    fetch(`/blog-content/${encodeURIComponent(post.slug)}.json`)
      .then((res) => (res.ok ? res.json() : null))
      .then((data: BlogContentPayload | null) => {
        if (active) setPayload(data);
      })
      .catch(() => {
        if (active) setPayload(null);
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [post]);

  const relatedPosts = useMemo<BlogIndexItem[]>(
    () => (post ? getRelatedBlogPosts(post.slug, post.category, 3) : []),
    [post],
  );

  const recommendedDeals = useMemo(() => {
    if (!post) return deals.slice(0, 4);
    const hay = `${post.title} ${post.category}`.toLowerCase();
    const targetCat =
      /travel|flight|airline|trip|hotel|london|europe|cancun/.test(hay)
        ? 'student-travel'
        : /food|grocery|pizza|burger|eat|meal/.test(hay)
          ? 'food-drink'
          : /cloth|fashion|shoe|wardrobe|outfit/.test(hay)
            ? 'fashion'
            : /gym|fitness|health|sport/.test(hay)
              ? 'health-fitness'
              : 'entertainment';
    const matching = deals.filter((d) => d.category === targetCat);
    const rest = deals.filter((d) => d.category !== targetCat);
    return [...matching, ...rest].slice(0, 4);
  }, [deals, post]);

  if (!post) {
    return <NotFoundPage />;
  }

  const fallbackCover = FALLBACK_BY_CAT[post.category] ?? '/images/blog-budget.avif';

  // Intercept internal SPA links inside rendered blog HTML for instant client-side navigation
  const handleArticleClick = (e: React.MouseEvent<HTMLDivElement>) => {
    const anchor = (e.target as HTMLElement).closest('a');
    if (!anchor) return;
    const href = anchor.getAttribute('href');
    if (!href) return;
    if (href.startsWith('/') && !href.startsWith('//')) {
      e.preventDefault();
      navigate(href);
    }
  };

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
      {/* Breadcrumbs */}
      <nav
        aria-label="Breadcrumb"
        className="flex flex-wrap items-center gap-1.5 text-xs font-medium text-[#3F3F3F] dark:text-slate-400"
      >
        <Link to="/" className="hover:text-[#741FA2] hover:underline">
          Home
        </Link>
        <ChevronRight className="h-3.5 w-3.5 text-slate-400" />
        <Link to="/blog" className="hover:text-[#741FA2] hover:underline">
          Blog
        </Link>
        <ChevronRight className="h-3.5 w-3.5 text-slate-400" />
        <Link
          to={`/blog/category/${post.category}`}
          className="hover:text-[#741FA2] hover:underline"
        >
          {post.categoryLabel}
        </Link>
        <ChevronRight className="h-3.5 w-3.5 text-slate-400" />
        <span className="truncate font-semibold text-[#741FA2] dark:text-purple-300">
          {post.title}
        </span>
      </nav>

      {/* Main Article Header Card */}
      <article className="mt-5">
        <header className="swd-hero-shadow rounded-[12px] border border-white bg-white p-6 sm:p-8 lg:p-10 dark:border-purple-900/50 dark:bg-[#1B1226]">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-2.5 text-xs">
              <Link
                to={`/blog/category/${post.category}`}
                className="inline-flex items-center gap-1 rounded-full bg-[#741FA2] px-3.5 py-1 font-semibold text-white transition hover:bg-[#54366D]"
              >
                {post.categoryLabel}
              </Link>
              <span className="inline-flex items-center gap-1 text-[#3F3F3F] dark:text-slate-300">
                <Calendar className="h-3.5 w-3.5 text-[#741FA2]" />
                {post.date}
              </span>
              <span className="inline-flex items-center gap-1 text-[#3F3F3F] dark:text-slate-300">
                <Clock className="h-3.5 w-3.5 text-[#741FA2]" />
                {post.readTime}
              </span>
            </div>

            <ShareDealButton
              title={post.title}
              brand="Student Wow Deals Blog"
              discountBadge={post.categoryLabel}
              heading="Share this guide"
            />
          </div>

          <h1 className="mt-4 text-2xl font-bold leading-tight text-[#020202] sm:text-4xl dark:text-white">
            {post.title}
          </h1>

          <p className="mt-3 max-w-3xl text-base leading-relaxed text-[#3F3F3F] dark:text-slate-300">
            {post.excerpt}
          </p>

          <div className="mt-5 flex flex-wrap items-center gap-4 border-t border-slate-100 pt-4 text-xs text-[#3F3F3F] dark:border-purple-900/50 dark:text-slate-400">
            <Link
              to="/blog/our-authors"
              className="inline-flex items-center gap-2 font-semibold text-[#181818] hover:text-[#741FA2] dark:text-slate-200 dark:hover:text-purple-300"
            >
              <span className="flex h-7 w-7 items-center justify-center rounded-full bg-[#741FA2]/12 text-[#741FA2] dark:bg-purple-500/20 dark:text-purple-200">
                <User className="h-3.5 w-3.5" />
              </span>
              <span>By {post.author}</span>
            </Link>
            <span className="inline-flex items-center gap-1 text-[#1B8142] dark:text-emerald-300">
              <ShieldCheck className="h-3.5 w-3.5" />
              Fact-checked student guide
            </span>
          </div>

          {/* Hero Featured Image */}
          <div className="mt-6 overflow-hidden rounded-[10px] bg-slate-100 dark:bg-[#120B1A]">
            <img
              src={post.image}
              alt={post.imageAlt}
              onError={(e) => {
                e.currentTarget.src = fallbackCover;
              }}
              className="max-h-[460px] w-full object-cover"
            />
          </div>
        </header>

        {/* 12-Column Article Body + Sticky Sidebar */}
        <div className="mt-8 grid gap-8 lg:grid-cols-12">
          {/* Article Body */}
          <div className="lg:col-span-8">
            <div className="swd-card-shadow rounded-[12px] border border-white bg-white p-6 sm:p-8 lg:p-10 dark:border-purple-900/50 dark:bg-[#1B1226]">
              {loading ? (
                <div className="space-y-4">
                  <div className="h-6 w-2/3 animate-pulse rounded bg-slate-200 dark:bg-purple-950/60" />
                  <div className="h-4 w-full animate-pulse rounded bg-slate-100 dark:bg-purple-950/40" />
                  <div className="h-4 w-11/12 animate-pulse rounded bg-slate-100 dark:bg-purple-950/40" />
                  <div className="h-4 w-5/6 animate-pulse rounded bg-slate-100 dark:bg-purple-950/40" />
                  <div className="mt-6 h-48 w-full animate-pulse rounded-[10px] bg-slate-100 dark:bg-purple-950/40" />
                </div>
              ) : payload?.html ? (
                <div
                  onClick={handleArticleClick}
                  className="swd-blog-prose"
                  dangerouslySetInnerHTML={{ __html: sanitizeHtmlContent(payload.html) }}
                />
              ) : (
                <div className="swd-blog-prose">
                  <p>{post.excerpt}</p>
                  <p>
                    Explore verified student discount codes and local campus deals across Australia, the UK, US, Europe, and New Zealand on{' '}
                    <Link to="/discounts">Student Wow Deals</Link>.
                  </p>
                </div>
              )}

              {/* Bottom Back to Blog + Join Free CTA */}
              <div className="mt-10 flex flex-col gap-4 border-t border-slate-100 pt-6 sm:flex-row sm:items-center sm:justify-between dark:border-purple-900/50">
                <Link
                  to="/blog"
                  className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#741FA2] hover:underline dark:text-purple-300"
                >
                  <ArrowLeft className="h-4 w-4" />
                  Back to all student guides
                </Link>
                <Link
                  to="/discounts"
                  className="inline-flex items-center justify-center gap-1.5 rounded-full bg-[#741FA2] px-6 py-2.5 text-sm font-semibold text-white shadow-xs transition hover:bg-[#54366D]"
                >
                  Browse Verified Student Deals
                  <ArrowRight className="h-4 w-4" />
                </Link>
              </div>
            </div>
          </div>

          {/* Sticky Sidebar: Table of Contents + Related Deals */}
          <aside className="space-y-6 lg:col-span-4">
            <div className="space-y-6 lg:sticky lg:top-24">
              {/* Auto-generated Table of Contents */}
              {payload && payload.headings.length > 1 && (
                <div className="swd-card-shadow rounded-[12px] border border-white bg-white p-5 dark:border-purple-900/50 dark:bg-[#1B1226]">
                  <h2 className="inline-flex items-center gap-2 text-sm font-bold uppercase tracking-wider text-[#741FA2] dark:text-purple-300">
                    <List className="h-4 w-4" />
                    In This Guide
                  </h2>
                  <ol className="mt-3 max-h-72 space-y-2 overflow-y-auto pr-1 text-sm">
                    {payload.headings.slice(0, 12).map((h) => (
                      <li key={h.id}>
                        <a
                          href={`#${h.id}`}
                          className="block rounded-[7px] px-2 py-1 text-[#3F3F3F] transition hover:bg-[#741FA2]/8 hover:text-[#741FA2] dark:text-slate-300 dark:hover:bg-purple-500/15 dark:hover:text-purple-200"
                        >
                          {h.text}
                        </a>
                      </li>
                    ))}
                  </ol>
                </div>
              )}

              {/* Recommended Student Deals Card */}
              <div className="swd-card-shadow rounded-[12px] border border-white bg-white p-5 dark:border-purple-900/50 dark:bg-[#1B1226]">
                <h2 className="inline-flex items-center gap-2 text-sm font-bold uppercase tracking-wider text-[#741FA2] dark:text-purple-300">
                  <Sparkles className="h-4 w-4" />
                  Top Student Discounts
                </h2>
                <div className="mt-3.5 space-y-2.5">
                  {recommendedDeals.map((deal) => (
                    <Link
                      key={deal.id}
                      to={getDealPath(deal)}
                      className="group flex items-center justify-between gap-3 rounded-[9px] border border-slate-100 bg-[#FAFAFA] p-2.5 transition hover:border-[#741FA2]/45 hover:bg-white dark:border-purple-900/50 dark:bg-[#120B1A] dark:hover:bg-[#1B1226]"
                    >
                      <div className="flex min-w-0 items-center gap-3">
                        <PartnerLogo
                          name={deal.brand}
                          logoUrl={deal.logoUrl}
                          brandInitials={deal.brandInitials}
                          brandBg={deal.brandBg}
                          brandText={deal.brandText}
                          sizeClass="h-10 w-10"
                          paddingClass="p-1"
                        />
                        <div className="min-w-0">
                          <p className="truncate text-sm font-bold text-[#020202] transition group-hover:text-[#741FA2] dark:text-white dark:group-hover:text-purple-300">
                            {deal.brand}
                          </p>
                          <p className="truncate text-xs text-slate-500 dark:text-slate-400">
                            {deal.title}
                          </p>
                        </div>
                      </div>
                      <span className="inline-flex shrink-0 items-center gap-1 rounded-full bg-[#741FA2] px-2.5 py-1 text-[11px] font-bold text-white">
                        <Zap className="h-3 w-3 fill-current" />
                        {deal.discountBadge}
                      </span>
                    </Link>
                  ))}
                </div>
                <Link
                  to="/discounts"
                  className="mt-4 inline-flex w-full items-center justify-center gap-1.5 rounded-full border border-[#741FA2]/30 py-2 text-xs font-semibold text-[#741FA2] transition hover:bg-[#741FA2] hover:text-white dark:text-purple-200"
                >
                  View All 950+ Student Deals
                  <ArrowRight className="h-3.5 w-3.5" />
                </Link>
              </div>
            </div>
          </aside>
        </div>
      </article>

      {/* Related Blog Guides */}
      {relatedPosts.length > 0 && (
        <section className="mt-14 border-t border-slate-200/80 pt-10 dark:border-purple-900/50">
          <div className="flex items-center justify-between gap-4">
            <h2 className="inline-flex items-center gap-2 text-2xl font-bold text-[#020202] dark:text-white">
              <BookOpen className="h-5 w-5 text-[#741FA2]" />
              More {post.categoryLabel} Guides
            </h2>
            <Link
              to={`/blog/category/${post.category}`}
              className="text-sm font-semibold text-[#741FA2] hover:underline dark:text-purple-300"
            >
              View all &rarr;
            </Link>
          </div>
          <div className="mt-5 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {relatedPosts.map((rel) => (
              <Link
                key={rel.id}
                to={`/blog/${rel.slug}`}
                className="swd-card-shadow group flex flex-col overflow-hidden rounded-[10px] border border-white bg-white transition hover:-translate-y-0.5 dark:border-purple-900/50 dark:bg-[#1B1226]"
              >
                <div className="relative h-44 w-full overflow-hidden bg-slate-100">
                  <img
                    src={rel.image}
                    alt={rel.imageAlt}
                    loading="lazy"
                    decoding="async"
                    onError={(e) => {
                      e.currentTarget.src = FALLBACK_BY_CAT[rel.category] ?? '/images/blog-budget.avif';
                    }}
                    className="h-full w-full object-cover transition duration-300 group-hover:scale-105"
                  />
                  <span className="absolute left-3 top-3 rounded-full bg-[#741FA2] px-2.5 py-0.5 text-[11px] font-semibold text-white">
                    {rel.categoryLabel}
                  </span>
                </div>
                <div className="flex flex-1 flex-col p-5">
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    {rel.date} · {rel.readTime}
                  </p>
                  <h3 className="mt-1.5 line-clamp-2 text-base font-bold text-[#020202] group-hover:text-[#741FA2] dark:text-white dark:group-hover:text-purple-300">
                    {rel.title}
                  </h3>
                  <p className="mt-2 line-clamp-2 text-xs leading-relaxed text-[#3F3F3F] dark:text-slate-300">
                    {rel.excerpt}
                  </p>
                </div>
              </Link>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
