import { useMemo, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { Calendar, Clock, X } from 'lucide-react';
import { useBlogArticles } from '../hooks/useCloudData';
import type { BlogArticle } from '../types/deal';

const BLOG_TABS = [
  { id: 'all', label: 'All Guides', to: '/blog' },
  { id: 'save-money', label: 'Save Money', to: '/blog/category/save-money' },
  { id: 'make-money', label: 'Make Money', to: '/blog/category/make-money' },
  { id: 'budgeting', label: 'Banking & Budgeting', to: '/blog/category/budgeting' },
  { id: 'top-10-deals', label: 'Top 10 List', to: '/blog/category/top-10-deals' },
];

export default function BlogPage() {
  const { category } = useParams<{ category?: string }>();
  const { articles } = useBlogArticles();
  const [activeArticle, setActiveArticle] = useState<BlogArticle | null>(null);

  const filteredArticles = useMemo(() => {
    if (!category) return articles;
    return articles.filter((a) => a.category === category);
  }, [articles, category]);

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
      <div className="border-b border-slate-200/80 pb-6 dark:border-purple-900/50">
        <p className="text-xs font-bold uppercase tracking-wider text-[#741FA2] dark:text-purple-300">
          Student Guides, News &amp; Tips
        </p>
        <h1 className="mt-1 text-3xl font-bold text-[#020202] sm:text-4xl dark:text-white">
          Wow Deals Blog
        </h1>
        <p className="mt-2 max-w-2xl text-[15px] text-[#3F3F3F] dark:text-slate-300">
          Money-saving guides, student budget tips, top 10 deal roundups, and ways to earn extra cash while studying.
        </p>

        {/* Category Filter Tabs */}
        <div className="no-scrollbar mt-5 flex items-center gap-2 overflow-x-auto pb-1">
          {BLOG_TABS.map((tab) => {
            const active = (!category && tab.id === 'all') || category === tab.id;
            return (
              <Link
                key={tab.id}
                to={tab.to}
                className={`shrink-0 rounded-full px-4 py-2 text-sm font-medium transition ${
                  active
                    ? 'bg-[#741FA2] text-white'
                    : 'border border-[#A2A2A2]/30 bg-white text-[#181818] hover:border-[#741FA2] hover:text-[#741FA2] dark:border-purple-900/60 dark:bg-[#1B1226] dark:text-slate-200'
                }`}
              >
                {tab.label}
              </Link>
            );
          })}
        </div>
      </div>

      {/* Articles Grid */}
      <div className="mt-8 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
        {filteredArticles.map((article) => (
          <article
            key={article.id}
            className="swd-card-shadow group flex flex-col overflow-hidden rounded-[9px] border border-white bg-white transition hover:-translate-y-0.5 dark:border-purple-900/50 dark:bg-[#1B1226]"
          >
            <button
              type="button"
              onClick={() => setActiveArticle(article)}
              className="relative block h-48 w-full overflow-hidden bg-slate-100 text-left cursor-pointer"
            >
              <img
                src={article.image}
                alt={article.title}
                loading="lazy"
                decoding="async"
                className="h-full w-full object-cover transition duration-300 group-hover:scale-105"
              />
              <span className="absolute left-3 top-3 rounded-full bg-[#741FA2] px-3 py-1 text-xs font-semibold text-white">
                {article.categoryLabel}
              </span>
            </button>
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
                <button
                  type="button"
                  onClick={() => setActiveArticle(article)}
                  className="cursor-pointer text-left"
                >
                  {article.title}
                </button>
              </h2>

              <p className="mt-2 line-clamp-3 text-sm leading-relaxed text-[#3F3F3F] dark:text-slate-300">
                {article.excerpt}
              </p>

              <div className="mt-auto pt-4">
                <button
                  type="button"
                  onClick={() => setActiveArticle(article)}
                  className="text-sm font-semibold text-[#741FA2] hover:underline cursor-pointer dark:text-purple-300"
                >
                  Read Guide &rarr;
                </button>
              </div>
            </div>
          </article>
        ))}
      </div>

      {/* Article Reader Modal */}
      {activeArticle && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/65 p-4 backdrop-blur-xs"
          role="dialog"
          aria-modal="true"
          onClick={() => setActiveArticle(null)}
        >
          <div
            className="relative max-h-[88vh] w-full max-w-2xl overflow-y-auto rounded-[12px] bg-white p-6 shadow-2xl sm:p-8 dark:border dark:border-purple-900/60 dark:bg-[#1B1226]"
            onClick={(e) => e.stopPropagation()}
          >
            <button
              type="button"
              onClick={() => setActiveArticle(null)}
              aria-label="Close article"
              className="absolute right-5 top-5 flex h-9 w-9 items-center justify-center rounded-full bg-[#F4F4F4] text-[#181818] hover:text-[#741FA2] cursor-pointer dark:bg-purple-950 dark:text-white"
            >
              <X className="h-4 w-4" />
            </button>

            <span className="inline-block rounded-full bg-[#741FA2] px-3 py-1 text-xs font-semibold text-white">
              {activeArticle.categoryLabel}
            </span>
            <h2 className="mt-3 pr-8 text-2xl font-bold text-[#020202] dark:text-white">
              {activeArticle.title}
            </h2>
            <p className="mt-1 text-xs text-[#3F3F3F] dark:text-slate-400">
              {activeArticle.date} &middot; {activeArticle.readTime}
            </p>
            <img
              src={activeArticle.image}
              alt={activeArticle.title}
              className="mt-4 h-56 w-full rounded-[8px] object-cover"
            />
            <div className="mt-5 space-y-4 text-[15px] leading-[26px] text-[#181818] dark:text-slate-200">
              {activeArticle.content.map((para) => (
                <p key={para}>{para}</p>
              ))}
            </div>
            <div className="mt-6 flex justify-end">
              <Link
                to="/discounts"
                onClick={() => setActiveArticle(null)}
                className="rounded-full bg-[#741FA2] px-6 py-2.5 text-sm font-medium text-white hover:bg-[#54366D]"
              >
                Explore Related Deals
              </Link>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
