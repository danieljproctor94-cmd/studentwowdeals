import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { Search } from 'lucide-react';
import {
  getAllLocalDeals,
  getAllOnlineDeals,
  getAllUkDeals,
} from '../data/sitemapCatalog';
import { BLOG_POSTS } from '../data/blogIndex';
import {
  PRIVACY_POLICY_HTML,
  PRIVACY_POLICY_LAST_UPDATED,
  TERMS_AND_CONDITIONS_HTML,
} from '../data/legalContent';
import { sanitizeHtmlContent } from '../lib/security';
import { useLocale } from '../hooks/useLocale';

interface LegalPageProps {
  mode: 'terms' | 'privacy' | 'sitemap';
}

export default function LegalPage({ mode }: LegalPageProps) {
  const { l, t } = useLocale();
  const [sitemapFilter, setSitemapFilter] = useState('');

  const onlineDeals = useMemo(() => (mode === 'sitemap' ? getAllOnlineDeals() : []), [mode]);
  const localDeals = useMemo(() => (mode === 'sitemap' ? getAllLocalDeals() : []), [mode]);
  const ukDeals = useMemo(() => (mode === 'sitemap' ? getAllUkDeals() : []), [mode]);

  const q = sitemapFilter.trim().toLowerCase();
  const filteredOnline = useMemo(
    () =>
      q
        ? onlineDeals.filter(
            (d) => d.title.toLowerCase().includes(q) || d.path.toLowerCase().includes(q),
          )
        : onlineDeals,
    [onlineDeals, q],
  );
  const filteredLocal = useMemo(
    () =>
      q
        ? localDeals.filter(
            (d) => d.title.toLowerCase().includes(q) || d.path.toLowerCase().includes(q),
          )
        : localDeals,
    [localDeals, q],
  );
  const filteredUk = useMemo(
    () =>
      q
        ? ukDeals.filter(
            (d) => d.title.toLowerCase().includes(q) || d.path.toLowerCase().includes(q),
          )
        : ukDeals,
    [ukDeals, q],
  );
  const filteredBlog = useMemo(
    () =>
      mode !== 'sitemap'
        ? []
        : q
          ? BLOG_POSTS.filter(
              (p) =>
                p.title.toLowerCase().includes(q) ||
                p.slug.toLowerCase().includes(q) ||
                p.categoryLabel.toLowerCase().includes(q),
            )
          : BLOG_POSTS,
    [mode, q],
  );

  return (
    <div
      className={`mx-auto px-4 py-12 sm:px-6 lg:px-8 ${
        mode === 'sitemap' ? 'max-w-7xl' : 'max-w-4xl'
      }`}
    >
      <div className="swd-hero-shadow rounded-[9px] bg-white p-8 sm:p-10 dark:border dark:border-purple-900/50 dark:bg-[#1B1226]">
        {mode === 'terms' && (
          <>
            <div className="border-b border-slate-200/80 pb-5 dark:border-purple-900/50">
              <h1 className="text-3xl font-bold text-[#020202] sm:text-4xl dark:text-white">
                {t('Terms & Conditions', 'Regulamin')}
              </h1>
              <p id="ad-disclosure" className="mt-2 text-sm text-[#3F3F3F] dark:text-slate-400">
                Wow Deals Pty Limited (ABN 68 857 006 693) &middot; Student Wow Deals
              </p>
            </div>
            <div
              className="swd-legal-prose mt-6"
              dangerouslySetInnerHTML={{ __html: sanitizeHtmlContent(TERMS_AND_CONDITIONS_HTML) }}
            />
          </>
        )}

        {mode === 'privacy' && (
          <>
            <div className="border-b border-slate-200/80 pb-5 dark:border-purple-900/50">
              <h1 className="text-3xl font-bold text-[#020202] sm:text-4xl dark:text-white">
                {t('Privacy Policy', 'Polityka prywatności')}
              </h1>
              <p className="mt-2 text-sm font-semibold text-[#741FA2] dark:text-purple-300">
                {PRIVACY_POLICY_LAST_UPDATED}
              </p>
            </div>
            <div
              className="swd-legal-prose mt-6"
              dangerouslySetInnerHTML={{ __html: sanitizeHtmlContent(PRIVACY_POLICY_HTML) }}
            />
          </>
        )}

        {mode === 'sitemap' && (
          <>
            <div className="flex flex-col gap-4 border-b border-slate-200/80 pb-6 sm:flex-row sm:items-end sm:justify-between dark:border-purple-900/50">
              <div>
                <h1 className="text-3xl font-bold text-[#020202] dark:text-white">
                  {t('Our Sitemap', 'Mapa strony')}
                </h1>
                <p className="mt-1 text-sm text-[#3F3F3F] dark:text-slate-300">
                  {t(
                    `Complete directory of all ${(onlineDeals.length + localDeals.length + ukDeals.length + 45).toLocaleString()} Student Wow Deals pages, countries, local deals, and brand discount pages.`,
                    `Pełny katalog ${(onlineDeals.length + localDeals.length + ukDeals.length + 45).toLocaleString()} podstron Student Wow Deals, krajów, lokalnych ofert i marek ze zniżkami.`,
                  )}
                </p>
              </div>
              <div className="relative w-full sm:w-80">
                <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                <input
                  type="search"
                  value={sitemapFilter}
                  onChange={(e) => setSitemapFilter(e.target.value)}
                  placeholder={t('Filter sitemap pages or slugs...', 'Filtruj strony lub marki...')}
                  aria-label={t('Filter sitemap', 'Filtruj mapę strony')}
                  className="h-10 w-full rounded-full border border-[#A2A2A2]/35 bg-[#FAFAFA] pl-10 pr-4 text-sm text-[#181818] focus:border-[#741FA2] focus:bg-white focus:outline-none dark:border-purple-900/60 dark:bg-[#120B1A] dark:text-white"
                />
              </div>
            </div>

            {/* Core Pages, Countries & Travel Tours */}
            <div className="mt-8 grid gap-8 sm:grid-cols-2 lg:grid-cols-4">
              <div>
                <h2 className="text-base font-bold text-[#741FA2] dark:text-purple-300">
                  {t('Discounts & Categories', 'Zniżki i kategorie')}
                </h2>
                <ul className="mt-3 space-y-2 text-sm text-[#181818] dark:text-slate-300">
                  <li><Link to={l('/')} className="hover:text-[#741FA2] hover:underline">{t('Home', 'Strona główna')}</Link></li>
                  <li><Link to={l('/discounts')} className="hover:text-[#741FA2] hover:underline">{t('All Student Discounts', 'Wszystkie zniżki')}</Link></li>
                  <li><Link to={l('/discounts/fashion')} className="hover:text-[#741FA2] hover:underline">{t('Fashion Discounts', 'Moda i uroda')}</Link></li>
                  <li><Link to={l('/discounts/food-drink')} className="hover:text-[#741FA2] hover:underline">{t('Food & Drink Discounts', 'Jedzenie i napoje')}</Link></li>
                  <li><Link to={l('/discounts/entertainment')} className="hover:text-[#741FA2] hover:underline">{t('Entertainment Discounts', 'Rozrywka')}</Link></li>
                  <li><Link to={l('/discounts/health-fitness')} className="hover:text-[#741FA2] hover:underline">{t('Health & Fitness Discounts', 'Zdrowie i fitness')}</Link></li>
                  <li><Link to={l('/discounts/student-travel')} className="hover:text-[#741FA2] hover:underline">{t('Student Travel', 'Podróże studenckie')}</Link></li>
                  <li><Link to={l('/brands')} className="hover:text-[#741FA2] hover:underline">{t('Brands A–Z', 'Marki A–Z')}</Link></li>
                  <li><Link to={l('/jasper-ai')} className="hover:text-[#741FA2] hover:underline">Jasper AI</Link></li>
                </ul>
              </div>

              <div>
                <h2 className="text-base font-bold text-[#741FA2] dark:text-purple-300">
                  {t('Countries', 'Kraje')}
                </h2>
                <ul className="mt-3 space-y-2 text-sm text-[#181818] dark:text-slate-300">
                  <li><Link to={l('/country-list')} className="hover:text-[#741FA2] hover:underline">{t('Select Your Country', 'Wybierz kraj')}</Link></li>
                  <li><Link to="/au" className="hover:text-[#741FA2] hover:underline">Australia (/au)</Link></li>
                  <li><Link to="/uk" className="hover:text-[#741FA2] hover:underline">United Kingdom (/uk)</Link></li>
                  <li><Link to="/descuento-estudiantes" className="hover:text-[#741FA2] hover:underline">Spain (/descuento-estudiantes)</Link></li>
                  <li><Link to="/studierabatter" className="hover:text-[#741FA2] hover:underline">Denmark (/studierabatter)</Link></li>
                  <li><Link to="/nz" className="hover:text-[#741FA2] hover:underline">New Zealand (/nz)</Link></li>
                  <li><Link to="/us" className="hover:text-[#741FA2] hover:underline">United States (/us)</Link></li>
                  <li><Link to="/ca" className="hover:text-[#741FA2] hover:underline">Canada (/ca)</Link></li>
                  <li><Link to="/fr" className="hover:text-[#741FA2] hover:underline">France (/fr)</Link></li>
                  <li><Link to="/th" className="hover:text-[#741FA2] hover:underline">Thailand (/th)</Link></li>
                  <li><Link to="/pl" className="hover:text-[#741FA2] hover:underline">Polska (/pl)</Link></li>
                </ul>
              </div>

              <div>
                <h2 className="text-base font-bold text-[#741FA2] dark:text-purple-300">
                  {t('Local, Tours & Campus', 'Lokalne i kampus')}
                </h2>
                <ul className="mt-3 space-y-2 text-sm text-[#181818] dark:text-slate-300">
                  <li><Link to={l('/local-deals')} className="hover:text-[#741FA2] hover:underline">{t('Local Deal Finder (Map)', 'Mapa zniżek')}</Link></li>
                  <li><Link to="/listings" className="hover:text-[#741FA2] hover:underline">{t('All Local Listings', 'Wszystkie lokale')}</Link></li>
                  <li><Link to="/brisbane-student-discounts" className="hover:text-[#741FA2] hover:underline">Brisbane Student Discounts</Link></li>
                  <li><Link to={l('/student-accommodation')} className="hover:text-[#741FA2] hover:underline">{t('Student Accommodation', 'Zakwaterowanie')}</Link></li>
                  <li><Link to="/student-travel-tours" className="hover:text-[#741FA2] hover:underline">Student Travel Tours</Link></li>
                  <li><Link to="/great-barrier-reef-tour" className="hover:text-[#741FA2] hover:underline">Great Barrier Reef Tour</Link></li>
                  <li><Link to="/moreton-island-2-day-tour" className="hover:text-[#741FA2] hover:underline">Moreton Island 2 Day Tour</Link></li>
                  <li><Link to="/fraser-island-tour" className="hover:text-[#741FA2] hover:underline">Fraser Island Tour</Link></li>
                  <li><Link to="/post-textbooks" className="hover:text-[#741FA2] hover:underline">Post Textbooks</Link></li>
                  <li><Link to="/shop" className="hover:text-[#741FA2] hover:underline">Shop</Link></li>
                  <li><Link to="/cart" className="hover:text-[#741FA2] hover:underline">Cart</Link></li>
                </ul>
              </div>

              <div>
                <h2 className="text-base font-bold text-[#741FA2] dark:text-purple-300">
                  {t('Blog, App & Company', 'Blog, aplikacja i firma')}
                </h2>
                <ul className="mt-3 space-y-2 text-sm text-[#181818] dark:text-slate-300">
                  <li><Link to="/blog" className="hover:text-[#741FA2] hover:underline">Wow Deals Blog (EN)</Link></li>
                  <li><Link to="/blog/category/save-money" className="hover:text-[#741FA2] hover:underline">Blog: Save Money</Link></li>
                  <li><Link to="/blog/category/make-money" className="hover:text-[#741FA2] hover:underline">Blog: Make Money</Link></li>
                  <li><Link to="/blog/category/top-10-deals" className="hover:text-[#741FA2] hover:underline">Blog: Top 10 Deals</Link></li>
                  <li><Link to={l('/how-it-works')} className="hover:text-[#741FA2] hover:underline">{t('How It Works', 'Jak to działa')}</Link></li>
                  <li><Link to={l('/about-us')} className="hover:text-[#741FA2] hover:underline">{t('About Us', 'O nas')}</Link></li>
                  <li><Link to={l('/advertise')} className="hover:text-[#741FA2] hover:underline">{t('Advertise', 'Reklama dla firm')}</Link></li>
                  <li><Link to={l('/add-listing')} className="hover:text-[#741FA2] hover:underline">{t('Add a Local Deal', 'Dodaj lokalną ofertę')}</Link></li>
                  <li><Link to={l('/student-wow-deals-app')} className="hover:text-[#741FA2] hover:underline">{t('Download the App', 'Pobierz aplikację')}</Link></li>
                  <li><Link to={l('/contact')} className="hover:text-[#741FA2] hover:underline">{t('Contact Us', 'Kontakt')}</Link></li>
                  <li><Link to={l('/login')} className="hover:text-[#741FA2] hover:underline">{t('Login', 'Logowanie')}</Link></li>
                  <li><Link to={l('/join-now')} className="hover:text-[#741FA2] hover:underline">{t('Join Now', 'Dołącz za darmo')}</Link></li>
                  <li><Link to={l('/my-account')} className="hover:text-[#741FA2] hover:underline">{t('My Account', 'Moje konto')}</Link></li>
                  <li><Link to={l('/terms-and-conditions')} className="hover:text-[#741FA2] hover:underline">{t('Terms & Conditions', 'Regulamin')}</Link></li>
                  <li><Link to={l('/privacy-policy')} className="hover:text-[#741FA2] hover:underline">{t('Privacy Policy', 'Polityka prywatności')}</Link></li>
                </ul>
              </div>
            </div>

            {/* Blog Articles (136) */}
            {filteredBlog.length > 0 && (
              <div className="mt-10 border-t border-slate-200/80 pt-8 dark:border-purple-900/50">
                <h2 className="text-lg font-bold text-[#741FA2] dark:text-purple-300">
                  Student Blog Guides ({filteredBlog.length})
                </h2>
                <ul className="mt-4 grid gap-x-6 gap-y-2 text-sm text-[#181818] sm:grid-cols-2 lg:grid-cols-3 dark:text-slate-300">
                  {filteredBlog.map((post) => (
                    <li key={post.slug} className="truncate">
                      <Link
                        to={`/blog/${post.slug}`}
                        className="hover:text-[#741FA2] hover:underline"
                      >
                        {post.title}
                      </Link>
                    </li>
                  ))}
                </ul>
              </div>
            )}

            {/* UK Student Discount Pages (12) */}
            {filteredUk.length > 0 && (
              <div className="mt-10 border-t border-slate-200/80 pt-8 dark:border-purple-900/50">
                <h2 className="text-lg font-bold text-[#741FA2] dark:text-purple-300">
                  UK Student Discount Pages ({filteredUk.length})
                </h2>
                <ul className="mt-4 grid gap-x-6 gap-y-2 text-sm text-[#181818] sm:grid-cols-2 lg:grid-cols-3 dark:text-slate-300">
                  {filteredUk.map((item) => (
                    <li key={item.path} className="truncate">
                      <Link to={item.path} className="hover:text-[#741FA2] hover:underline">
                        {item.title}
                      </Link>
                    </li>
                  ))}
                </ul>
              </div>
            )}

            {/* Local In-Store Deal Pages (137) */}
            {filteredLocal.length > 0 && (
              <div className="mt-10 border-t border-slate-200/80 pt-8 dark:border-purple-900/50">
                <h2 className="text-lg font-bold text-[#741FA2] dark:text-purple-300">
                  Local In-Store Deal Pages ({filteredLocal.length})
                </h2>
                <ul className="mt-4 grid gap-x-6 gap-y-2 text-sm text-[#181818] sm:grid-cols-2 lg:grid-cols-3 dark:text-slate-300">
                  {filteredLocal.map((item) => (
                    <li key={item.path} className="truncate">
                      <Link to={item.path} className="hover:text-[#741FA2] hover:underline">
                        {item.title}
                      </Link>
                    </li>
                  ))}
                </ul>
              </div>
            )}

            {/* Online Student Discount Brand Pages (809) */}
            {filteredOnline.length > 0 && (
              <div className="mt-10 border-t border-slate-200/80 pt-8 dark:border-purple-900/50">
                <h2 className="text-lg font-bold text-[#741FA2] dark:text-purple-300">
                  Online Student Discount Pages ({filteredOnline.length})
                </h2>
                <ul className="mt-4 grid gap-x-6 gap-y-1.5 text-sm text-[#181818] sm:grid-cols-2 lg:grid-cols-4 dark:text-slate-300">
                  {filteredOnline.map((item) => (
                    <li key={item.path} className="truncate">
                      <Link to={item.path} className="hover:text-[#741FA2] hover:underline">
                        {item.title}
                      </Link>
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
}
