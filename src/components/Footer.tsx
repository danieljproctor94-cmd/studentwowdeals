import { Link } from 'react-router-dom';
import { BrandLogo } from './BrandLogo';

const USEFUL_LINKS = [
  { label: 'Local Deal Finder', to: '/local-deals/' },
  { label: 'All Discounts', to: '/discounts/' },
  { label: 'Food & Drink', to: '/discounts/food-drink/' },
  { label: 'Entertainment', to: '/discounts/entertainment/' },
  { label: 'Health & Fitness', to: '/discounts/health-fitness/' },
  { label: 'Beauty & Fashion', to: '/discounts/fashion/' },
  { label: 'Student Blog', to: '/blog/' },
  { label: 'Business Login', to: '/business/login/' },
];

const ABOUT_LINKS = [
  { label: 'How It Works', to: '/how-it-works/' },
  { label: 'About Us', to: '/about-us/' },
  { label: 'Advertise', to: '/advertise/' },
  { label: 'Contact Us', to: '/contact/' },
  { label: 'Ad Disclosure', to: '/terms-and-conditions/#ad-disclosure' },
  { label: 'Terms & Conditions', to: '/terms-and-conditions/' },
  { label: 'Privacy Policy', to: '/privacy-policy/' },
  { label: 'Our Sitemap', to: '/sitemap/' },
];

const COUNTRY_LINKS = [
  { label: 'Australia', to: '/au/' },
  { label: 'New Zealand', to: '/nz/' },
  { label: 'United Kingdom', to: '/uk/' },
  { label: 'United States', to: '/us/' },
  { label: 'Canada', to: '/ca/' },
  { label: 'Denmark', to: '/studierabatter/' },
  { label: 'Spain', to: '/descuento-estudiantes/' },
  { label: 'France', to: '/fr/' },
  { label: 'Thailand', to: '/th/' },
  { label: 'Polska', to: '/pl/' },
  { label: 'All Countries', to: '/country-list/' },
];

export function Footer() {
  return (
    <footer className="cv-auto bg-[#741FA2] text-white">
      <div className="mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:px-8">
        <div className="grid gap-10 md:grid-cols-2 lg:grid-cols-4">
          {/* Brand Column */}
          <div>
            <Link to="/" className="inline-flex items-center" aria-label="Student Wow Deals">
              <BrandLogo className="h-9 w-auto" />
            </Link>
            <p className="mt-4 text-[15px] leading-[24px] text-white/95">
              Discover hundreds of exclusive student discounts, events and accommodation from your favorite brands online and in-store using the local deals locator.
            </p>
            <div className="mt-5">
              <div className="flex items-center gap-3">
                <a
                  href="https://www.facebook.com/studentwowdeals/"
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label="Student Wow Deals on Facebook"
                  title="Facebook"
                  className="flex h-10 w-10 items-center justify-center rounded-full border border-white/40 bg-white/10 text-white transition hover:bg-white hover:text-[#741FA2]"
                >
                  <svg viewBox="0 0 24 24" className="h-5 w-5 fill-current" aria-hidden="true">
                    <path d="M13.5 22v-8.2h2.8l.4-3.2h-3.2V8.6c0-.9.3-1.6 1.6-1.6h1.7V4.1c-.3 0-1.3-.1-2.5-.1-2.5 0-4.1 1.5-4.1 4.2v2.4H7.5v3.2h2.7V22h3.3Z" />
                  </svg>
                </a>
                <a
                  href="https://www.instagram.com/studentwowdeals/"
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label="Student Wow Deals on Instagram"
                  title="Instagram"
                  className="flex h-10 w-10 items-center justify-center rounded-full border border-white/40 bg-white/10 text-white transition hover:bg-white hover:text-[#741FA2]"
                >
                  <svg viewBox="0 0 24 24" className="h-5 w-5 fill-none stroke-current" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                    <rect x="2.5" y="2.5" width="19" height="19" rx="5" />
                    <circle cx="12" cy="12" r="4.2" />
                    <circle cx="17.5" cy="6.5" r="1" fill="currentColor" stroke="none" />
                  </svg>
                </a>
              </div>
            </div>
          </div>

          {/* Column 1 — Useful links */}
          <div>
            <h3 className="text-base font-bold text-white">Useful links</h3>
            <ul className="mt-4 space-y-2.5 text-[15px] text-white/95">
              {USEFUL_LINKS.map((item) => (
                <li key={item.label}>
                  <Link to={item.to} className="transition hover:text-[#00E5FF] hover:underline">
                    {item.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          {/* Column 2 — About us */}
          <div>
            <h3 className="text-base font-bold text-white">About us</h3>
            <ul className="mt-4 space-y-2.5 text-[15px] text-white/95">
              {ABOUT_LINKS.map((item) => (
                <li key={item.label}>
                  <Link to={item.to} className="transition hover:text-[#00E5FF] hover:underline">
                    {item.label}
                  </Link>
                </li>
              ))}
              <li>
                <a
                  href="https://ecologi.com/studentwowdeals"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="transition hover:text-[#00E5FF] hover:underline"
                >
                  Climate Positive Website
                </a>
              </li>
            </ul>
          </div>

          {/* Column 3 — Select a country */}
          <div>
            <h3 className="text-base font-bold text-white">Select a country</h3>
            <ul className="mt-4 space-y-2.5 text-[15px] text-white/95">
              {COUNTRY_LINKS.map((item) => (
                <li key={item.label}>
                  <Link to={item.to} className="transition hover:text-[#00E5FF] hover:underline">
                    {item.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        </div>

        <div className="mt-12 border-t border-white/25 pt-6 text-center text-[15px] text-white/95 sm:flex sm:items-center sm:justify-between sm:text-left">
          <p>&copy; 2026 Student Wow Deals. All Rights reserved.</p>
          <p className="mt-2 text-xs text-white/80 sm:mt-0">
            ABN 68 857 006 693 &middot; Sippy Downs, QLD Australia
          </p>
        </div>
      </div>
    </footer>
  );
}
