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

interface LegalPageProps {
  mode: 'terms' | 'privacy' | 'sitemap';
}

export default function LegalPage({ mode }: LegalPageProps) {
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
                Terms &amp; Conditions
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
                Privacy Policy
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
                <h1 className="text-3xl font-bold text-[#020202] dark:text-white">Our Sitemap</h1>
                <p className="mt-1 text-sm text-[#3F3F3F] dark:text-slate-300">
                  Complete directory of all{' '}
                  {(onlineDeals.length + localDeals.length + ukDeals.length + 45).toLocaleString()}{' '}
                  Student Wow Deals pages, countries, local deals, and brand discount pages.
                </p>
              </div>
              <div className="relative w-full sm:w-80">
                <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                <input
                  type="search"
                  value={sitemapFilter}
                  onChange={(e) => setSitemapFilter(e.target.value)}
                  placeholder="Filter sitemap pages or slugs..."
                  aria-label="Filter sitemap"
                  className="h-10 w-full rounded-full border border-[#A2A2A2]/35 bg-[#FAFAFA] pl-10 pr-4 text-sm text-[#181818] focus:border-[#741FA2] focus:bg-white focus:outline-none dark:border-purple-900/60 dark:bg-[#120B1A] dark:text-white"
                />
              </div>
            </div>

            {/* Core Pages, Countries & Travel Tours */}
            <div className="mt-8 grid gap-8 sm:grid-cols-2 lg:grid-cols-4">
              <div>
                <h2 className="text-base font-bold text-[#741FA2] dark:text-purple-300">
                  Discounts &amp; Categories
                </h2>
                <ul className="mt-3 space-y-2 text-sm text-[#181818] dark:text-slate-300">
                  <li><Link to="/" className="hover:text-[#741FA2] hover:underline">Home</Link></li>
                  <li><Link to="/discounts" className="hover:text-[#741FA2] hover:underline">All Student Discounts</Link></li>
                  <li><Link to="/discounts/fashion" className="hover:text-[#741FA2] hover:underline">Fashion Discounts</Link></li>
                  <li><Link to="/discounts/food-drink" className="hover:text-[#741FA2] hover:underline">Food &amp; Drink Discounts</Link></li>
                  <li><Link to="/discounts/entertainment" className="hover:text-[#741FA2] hover:underline">Entertainment Discounts</Link></li>
                  <li><Link to="/discounts/health-fitness" className="hover:text-[#741FA2] hover:underline">Health &amp; Fitness Discounts</Link></li>
                  <li><Link to="/discounts/student-travel" className="hover:text-[#741FA2] hover:underline">Student Travel</Link></li>
                  <li><Link to="/brands" className="hover:text-[#741FA2] hover:underline">Brands A–Z</Link></li>
                  <li><Link to="/jasper-ai" className="hover:text-[#741FA2] hover:underline">Jasper AI Promo Code</Link></li>
                </ul>
              </div>

              <div>
                <h2 className="text-base font-bold text-[#741FA2] dark:text-purple-300">
                  Countries
                </h2>
                <ul className="mt-3 space-y-2 text-sm text-[#181818] dark:text-slate-300">
                  <li><Link to="/country-list" className="hover:text-[#741FA2] hover:underline">Select Your Country</Link></li>
                  <li><Link to="/au" className="hover:text-[#741FA2] hover:underline">Australia (/au)</Link></li>
                  <li><Link to="/uk" className="hover:text-[#741FA2] hover:underline">United Kingdom (/uk)</Link></li>
                  <li><Link to="/descuento-estudiantes" className="hover:text-[#741FA2] hover:underline">Spain (/descuento-estudiantes)</Link></li>
                  <li><Link to="/studierabatter" className="hover:text-[#741FA2] hover:underline">Denmark (/studierabatter)</Link></li>
                  <li><Link to="/nz" className="hover:text-[#741FA2] hover:underline">New Zealand (/nz)</Link></li>
                  <li><Link to="/us" className="hover:text-[#741FA2] hover:underline">United States (/us)</Link></li>
                  <li><Link to="/ca" className="hover:text-[#741FA2] hover:underline">Canada (/ca)</Link></li>
                  <li><Link to="/fr" className="hover:text-[#741FA2] hover:underline">France (/fr)</Link></li>
                  <li><Link to="/th" className="hover:text-[#741FA2] hover:underline">Thailand (/th)</Link></li>
                  <li><Link to="/pl" className="hover:text-[#741FA2] hover:underline">Poland (/pl)</Link></li>
                </ul>
              </div>

              <div>
                <h2 className="text-base font-bold text-[#741FA2] dark:text-purple-300">
                  Local, Tours &amp; Campus
                </h2>
                <ul className="mt-3 space-y-2 text-sm text-[#181818] dark:text-slate-300">
                  <li><Link to="/local-deals" className="hover:text-[#741FA2] hover:underline">Local Deal Finder (Map)</Link></li>
                  <li><Link to="/listings" className="hover:text-[#741FA2] hover:underline">All Local Listings</Link></li>
                  <li><Link to="/brisbane-student-discounts" className="hover:text-[#741FA2] hover:underline">Brisbane Student Discounts</Link></li>
                  <li><Link to="/student-accommodation" className="hover:text-[#741FA2] hover:underline">Student Accommodation</Link></li>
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
                  Blog, App &amp; Company
                </h2>
                <ul className="mt-3 space-y-2 text-sm text-[#181818] dark:text-slate-300">
                  <li><Link to="/blog" className="hover:text-[#741FA2] hover:underline">Wow Deals Blog</Link></li>
                  <li><Link to="/blog/category/save-money" className="hover:text-[#741FA2] hover:underline">Blog: Save Money</Link></li>
                  <li><Link to="/blog/category/make-money" className="hover:text-[#741FA2] hover:underline">Blog: Make Money</Link></li>
                  <li><Link to="/blog/category/top-10-deals" className="hover:text-[#741FA2] hover:underline">Blog: Top 10 Deals</Link></li>
                  <li><Link to="/how-it-works" className="hover:text-[#741FA2] hover:underline">How It Works</Link></li>
                  <li><Link to="/about-us" className="hover:text-[#741FA2] hover:underline">About Us</Link></li>
                  <li><Link to="/advertise" className="hover:text-[#741FA2] hover:underline">Advertise</Link></li>
                  <li><Link to="/add-listing" className="hover:text-[#741FA2] hover:underline">Add a Local Deal</Link></li>
                  <li><Link to="/student-wow-deals-app" className="hover:text-[#741FA2] hover:underline">Download the App</Link></li>
                  <li><Link to="/contact" className="hover:text-[#741FA2] hover:underline">Contact Us</Link></li>
                  <li><Link to="/login" className="hover:text-[#741FA2] hover:underline">Login</Link></li>
                  <li><Link to="/join-now" className="hover:text-[#741FA2] hover:underline">Join Now</Link></li>
                  <li><Link to="/my-account" className="hover:text-[#741FA2] hover:underline">My Account</Link></li>
                  <li><Link to="/terms-and-conditions" className="hover:text-[#741FA2] hover:underline">Terms &amp; Conditions</Link></li>
                  <li><Link to="/privacy-policy" className="hover:text-[#741FA2] hover:underline">Privacy Policy</Link></li>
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
