import { Link } from 'react-router-dom';

interface LegalPageProps {
  mode: 'terms' | 'privacy' | 'sitemap';
}

export default function LegalPage({ mode }: LegalPageProps) {
  return (
    <div className="mx-auto max-w-4xl px-4 py-12 sm:px-6 lg:px-8">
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
            <h1 className="text-3xl font-bold text-[#020202] dark:text-white">Our Sitemap</h1>
            <div className="mt-6 grid gap-6 sm:grid-cols-2">
              <div>
                <h2 className="text-lg font-bold text-[#741FA2] dark:text-purple-300">
                  Discounts &amp; Discovery
                </h2>
                <ul className="mt-3 space-y-2 text-sm text-[#181818] dark:text-slate-300">
                  <li><Link to="/" className="hover:text-[#741FA2] hover:underline">Home</Link></li>
                  <li><Link to="/local-deals" className="hover:text-[#741FA2] hover:underline">Local Deal Finder (Map)</Link></li>
                  <li><Link to="/discounts" className="hover:text-[#741FA2] hover:underline">All Student Discounts</Link></li>
                  <li><Link to="/discounts/fashion" className="hover:text-[#741FA2] hover:underline">Fashion Discounts</Link></li>
                  <li><Link to="/discounts/food-drink" className="hover:text-[#741FA2] hover:underline">Food &amp; Drink Discounts</Link></li>
                  <li><Link to="/discounts/entertainment" className="hover:text-[#741FA2] hover:underline">Entertainment Discounts</Link></li>
                  <li><Link to="/discounts/health-fitness" className="hover:text-[#741FA2] hover:underline">Health &amp; Fitness Discounts</Link></li>
                  <li><Link to="/discounts/student-travel" className="hover:text-[#741FA2] hover:underline">Student Travel</Link></li>
                  <li><Link to="/student-accommodation" className="hover:text-[#741FA2] hover:underline">Student Accommodation</Link></li>
                  <li><Link to="/brands" className="hover:text-[#741FA2] hover:underline">Brands A–Z</Link></li>
                  <li><Link to="/country-list" className="hover:text-[#741FA2] hover:underline">Country List</Link></li>
                </ul>
              </div>
              <div>
                <h2 className="text-lg font-bold text-[#741FA2] dark:text-purple-300">
                  Resources &amp; Company
                </h2>
                <ul className="mt-3 space-y-2 text-sm text-[#181818] dark:text-slate-300">
                  <li><Link to="/blog" className="hover:text-[#741FA2] hover:underline">Wow Deals Blog</Link></li>
                  <li><Link to="/how-it-works" className="hover:text-[#741FA2] hover:underline">How It Works</Link></li>
                  <li><Link to="/about-us" className="hover:text-[#741FA2] hover:underline">About Us</Link></li>
                  <li><Link to="/advertise" className="hover:text-[#741FA2] hover:underline">Advertise / Submit a Deal</Link></li>
                  <li><Link to="/add-listing" className="hover:text-[#741FA2] hover:underline">Add a Local Deal</Link></li>
                  <li><Link to="/student-wow-deals-app" className="hover:text-[#741FA2] hover:underline">Download the App</Link></li>
                  <li><Link to="/contact" className="hover:text-[#741FA2] hover:underline">Contact Us</Link></li>
                  <li><Link to="/login" className="hover:text-[#741FA2] hover:underline">Login</Link></li>
                  <li><Link to="/join-now" className="hover:text-[#741FA2] hover:underline">Join Now</Link></li>
                  <li><Link to="/terms-and-conditions" className="hover:text-[#741FA2] hover:underline">Terms &amp; Conditions</Link></li>
                  <li><Link to="/privacy-policy" className="hover:text-[#741FA2] hover:underline">Privacy Policy</Link></li>
                </ul>
              </div>
            </div>
          </>
        )}
      </div>
    </div>
  );
}
