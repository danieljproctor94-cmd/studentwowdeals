import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { Search } from 'lucide-react';
import {
  getAllLocalDeals,
  getAllOnlineDeals,
  getAllUkDeals,
} from '../data/sitemapCatalog';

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

  return (
    <div
      className={`mx-auto px-4 py-12 sm:px-6 lg:px-8 ${
        mode === 'sitemap' ? 'max-w-7xl' : 'max-w-4xl'
      }`}
    >
      <div className="swd-hero-shadow rounded-[9px] bg-white p-8 sm:p-10 dark:border dark:border-purple-900/50 dark:bg-[#1B1226]">
        {mode === 'terms' && (
          <>
            <h1 className="text-3xl font-bold text-[#020202] dark:text-white">
              Terms &amp; Conditions
            </h1>
            <div className="mt-5 space-y-4 text-[15px] leading-[26px] text-[#181818] dark:text-slate-300">
              <p>
                Welcome to Student Wow Deals (ABN 68 857 006 693, Registered Office: 90 Sippy Downs Drive, Sippy Downs QLD 4556 Australia). By accessing or using this website, you agree to these Terms &amp; Conditions.
              </p>
              <h2 id="ad-disclosure" className="pt-2 text-xl font-bold text-[#020202] dark:text-white">
                Affiliate &amp; Ad Disclosure
              </h2>
              <p>
                When you buy through links on Student Wow Deals we may earn a commission at no extra cost to you. Partner commissions allow us to keep Student Wow Deals 100% free forever for students worldwide.
              </p>
              <h2 className="pt-2 text-xl font-bold text-[#020202] dark:text-white">
                Offer Availability
              </h2>
              <p>
                Discounts, student codes, local in-store deals, events, and accommodation listings are provided by third-party partners and may change or expire without notice. Always check partner checkout terms before completing a purchase.
              </p>
            </div>
          </>
        )}

        {mode === 'privacy' && (
          <>
            <h1 className="text-3xl font-bold text-[#020202] dark:text-white">Privacy Policy</h1>
            <div className="mt-5 space-y-4 text-[15px] leading-[26px] text-[#181818] dark:text-slate-300">
              <p>
                Student Wow Deals respects your privacy. We collect only the information needed to deliver student discounts, local campus offers, and optional newsletter drops relevant to your country.
              </p>
              <p>
                Saved deals and theme preferences are stored locally in your browser. You may unsubscribe or request deletion of your account information at any time via our{' '}
                <Link to="/contact" className="font-semibold text-[#741FA2] underline dark:text-purple-300">
                  Contact Us
                </Link>{' '}
                page.
              </p>
            </div>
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
