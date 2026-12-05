import { Link } from 'react-router-dom';
import { BrandLogo } from './BrandLogo';
import { useLocale } from '../hooks/useLocale';

const USEFUL_LINKS = [
  { label: 'Local Deal Finder', pl: 'Mapa Zniżek Lokalnych', to: '/local-deals/' },
  { label: 'All Discounts', pl: 'Wszystkie Zniżki', to: '/discounts/' },
  { label: 'Food & Drink', pl: 'Jedzenie i Napoje', to: '/discounts/food-drink/' },
  { label: 'Entertainment', pl: 'Rozrywka i Tech', to: '/discounts/entertainment/' },
  { label: 'Health & Fitness', pl: 'Zdrowie i Fitness', to: '/discounts/health-fitness/' },
  { label: 'Beauty & Fashion', pl: 'Moda i Uroda', to: '/discounts/fashion/' },
  { label: 'Student Blog', pl: 'Blog Studencki (EN)', to: '/blog/' },
  { label: 'Business Login', pl: 'Logowanie dla Firm', to: '/business/login/' },
];

const ABOUT_LINKS = [
  { label: 'How It Works', pl: 'Jak to działa', to: '/how-it-works/' },
  { label: 'About Us', pl: 'O nas', to: '/about-us/' },
  { label: 'Advertise', pl: 'Reklama dla firm', to: '/advertise/' },
  { label: 'Contact Us', pl: 'Kontakt', to: '/contact/' },
  { label: 'Ad Disclosure', pl: 'Informacja o reklamach', to: '/terms-and-conditions/#ad-disclosure' },
  { label: 'Terms & Conditions', pl: 'Regulamin', to: '/terms-and-conditions/' },
  { label: 'Privacy Policy', pl: 'Polityka prywatności', to: '/privacy-policy/' },
  { label: 'Our Sitemap', pl: 'Mapa strony', to: '/sitemap/' },
];

const COUNTRY_LINKS = [
  { label: 'Australia', pl: 'Australia', to: '/au/' },
  { label: 'New Zealand', pl: 'Nowa Zelandia', to: '/nz/' },
  { label: 'United Kingdom', pl: 'Wielka Brytania', to: '/uk/' },
  { label: 'United States', pl: 'Stany Zjednoczone', to: '/us/' },
  { label: 'Canada', pl: 'Kanada', to: '/ca/' },
  { label: 'Denmark', pl: 'Dania', to: '/studierabatter/' },
  { label: 'Spain', pl: 'Hiszpania', to: '/descuento-estudiantes/' },
  { label: 'France', pl: 'Francja', to: '/fr/' },
  { label: 'Thailand', pl: 'Tajlandia', to: '/th/' },
  { label: 'Polska', pl: 'Polska', to: '/pl/' },
  { label: 'All Countries', pl: 'Wszystkie kraje', to: '/country-list/' },
];

export function Footer() {
  const { isPl, l, t } = useLocale();

  return (
    <footer className="cv-auto bg-[#741FA2] text-white">
      <div className="mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:px-8">
        <div className="grid gap-10 md:grid-cols-2 lg:grid-cols-4">
          {/* Brand Column */}
          <div>
            <Link to={l('/')} className="inline-flex items-center" aria-label="Student Wow Deals">
              <BrandLogo className="h-9 w-auto" />
            </Link>
            <p className="mt-4 text-[15px] leading-[24px] text-white/95">
              {t(
                'Discover hundreds of exclusive student discounts, events and accommodation from your favorite brands online and in-store using the local deals locator.',
                'Odkryj setki sprawdzonych zniżek studenckich, kodów rabatowych, wydarzeń i ofert zakwaterowania online oraz stacjonarnie.',
              )}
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
            <h3 className="text-base font-bold text-white">
              {t('Useful links', 'Przydatne linki')}
            </h3>
            <ul className="mt-4 space-y-2.5 text-[15px] text-white/95">
              {USEFUL_LINKS.map((item) => (
                <li key={item.label}>
                  <Link to={l(item.to)} className="transition hover:text-[#00E5FF] hover:underline">
                    {isPl ? item.pl : item.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          {/* Column 2 — About us */}
          <div>
            <h3 className="text-base font-bold text-white">{t('About us', 'O nas')}</h3>
            <ul className="mt-4 space-y-2.5 text-[15px] text-white/95">
              {ABOUT_LINKS.map((item) => (
                <li key={item.label}>
                  <Link to={l(item.to)} className="transition hover:text-[#00E5FF] hover:underline">
                    {isPl ? item.pl : item.label}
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
                  {t('Climate Positive Website', 'Strona przyjazna klimatowi')}
                </a>
              </li>
            </ul>
          </div>

          {/* Column 3 — Select a country */}
          <div>
            <h3 className="text-base font-bold text-white">
              {t('Select a country', 'Wybierz kraj')}
            </h3>
            <ul className="mt-4 space-y-2.5 text-[15px] text-white/95">
              {COUNTRY_LINKS.map((item) => (
                <li key={item.label}>
                  <Link
                    to={item.to === '/country-list/' ? l(item.to) : item.to}
                    className="transition hover:text-[#00E5FF] hover:underline"
                  >
                    {isPl ? item.pl : item.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        </div>

        <div className="mt-12 border-t border-white/25 pt-6 text-center text-[15px] text-white/95 sm:flex sm:items-center sm:justify-between sm:text-left">
          <p>
            &copy; 2026 Student Wow Deals.{' '}
            {t('All Rights reserved.', 'Wszelkie prawa zastrzeżone.')}
          </p>
          <p className="mt-2 text-xs text-white/80 sm:mt-0">
            ABN 68 857 006 693 &middot; Sippy Downs, QLD Australia
          </p>
        </div>
      </div>
    </footer>
  );
}
