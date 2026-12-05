import { CATEGORIES, DEALS } from '../data/deals';
import { COUNTRIES, DISCOUNT_FAQS } from '../data/siteData';
import { getCountryDetail } from '../data/countryDetails';
import {
  BLOG_POSTS,
  getBlogCategoryInfo,
  getBlogPostBySlug,
  getBlogPostsByCategory,
} from '../data/blogIndex';
import {
  findSitemapDeal,
  getAllLocalDeals,
  getAllOnlineDeals,
  getAllUkDeals,
  type SitemapDealEntry,
} from '../data/sitemapCatalog';
import { resolveDealCover } from './media';
import { CANONICAL_COUNTRY_PATHS, CATEGORY_ROUTE_SLUGS, ensureTrailingSlash } from './routes';
import { getDealReviewSummary } from './dealReviewSummary';

export interface HreflangAlternate {
  hreflang: string;
  href: string;
}

export interface PageSeoMetadata {
  title: string;
  description: string;
  canonical: string;
  robots: string;
  ogType: 'website' | 'article';
  ogImage: string;
  ogImageAlt: string;
  statusCode: 200 | 404;
  htmlLang?: string;
  ogLocale?: string;
  hreflangs?: HreflangAlternate[];
  jsonLd: Record<string, unknown>;
}

export const PRODUCTION_ORIGIN = 'https://studentwowdeals.com';
const DEFAULT_ORIGIN = PRODUCTION_ORIGIN;
const SITE_NAME = 'Student Wow Deals';
const ORG_DESCRIPTION =
  'Founded by Daniel Proctor in 2014 at the University of the Sunshine Coast, Student Wow Deals has grown to become one of Australia’s leading student discount platforms. With over 400,000 members, our mission is to help students live more and spend less by providing exclusive discounts and deals.';

const CURRENT_MONTH_YEAR = 'December 2026';
const CURRENT_YEAR = '2026';

const COUNTRY_SLUG_TO_CODE: Record<string, string> = {
  '/au': 'au',
  '/uk': 'uk',
  '/descuento-estudiantes': 'es',
  '/studierabatter': 'dk',
  '/nz': 'nz',
  '/us': 'us',
  '/ca': 'ca',
  '/fr': 'fr',
  '/th': 'th',
  '/pl': 'pl',
};

const COUNTRY_SEO: Record<
  string,
  { title: string; description: string; lang: string; countryName: string }
> = {
  au: {
    title: `Local Student Discounts, Deals & Events In Australia ${CURRENT_YEAR}`,
    description:
      "Find local student discounts in Brisbane, Sunshine Coast, Sydney, Melbourne, Perth & Adelaide at Student Wow Deals. Join Now, It's Free for students!",
    lang: 'en-AU',
    countryName: 'Australia',
  },
  uk: {
    title: `Student Discounts in United Kingdom ${CURRENT_YEAR} | Student Wow Deals`,
    description:
      'Discover verified UK student discount codes, promo deals, and local campus offers across London, Manchester, Edinburgh, and top UK brands.',
    lang: 'en-GB',
    countryName: 'United Kingdom',
  },
  es: {
    title: `Descuento Estudiantes España ${CURRENT_YEAR} | Student Wow Deals`,
    description:
      'Encuentra los mejores descuentos para estudiantes en Madrid, Barcelona, Valencia y marcas online europeas con Student Wow Deals.',
    lang: 'es-ES',
    countryName: 'Spain',
  },
  dk: {
    title: `Studierabatter Danmark ${CURRENT_YEAR} | Student Wow Deals`,
    description:
      'Find de bedste studierabatter i København, Aarhus og online hos Wolt, Zalando, tech, transport og lokale studiesteder.',
    lang: 'da-DK',
    countryName: 'Denmark',
  },
  nz: {
    title: `Student Discounts in New Zealand ${CURRENT_YEAR} | Student Wow Deals`,
    description:
      'Save on student discounts across Auckland, Wellington, Christchurch, and Dunedin plus verified online student codes in New Zealand.',
    lang: 'en-NZ',
    countryName: 'New Zealand',
  },
  us: {
    title: `Student Discounts in United States ${CURRENT_YEAR} | Student Wow Deals`,
    description:
      'Browse verified US college student discount codes on tech, fashion, streaming, food delivery, and travel nationwide.',
    lang: 'en-US',
    countryName: 'United States',
  },
  ca: {
    title: `Student Discounts in Canada ${CURRENT_YEAR} | Student Wow Deals`,
    description:
      'Verified student discounts and promo codes for university and college students across Toronto, Vancouver, Montreal, and Canada-wide.',
    lang: 'en-CA',
    countryName: 'Canada',
  },
  fr: {
    title: `Réductions Étudiantes France ${CURRENT_YEAR} | Student Wow Deals`,
    description:
      'Découvrez les meilleures réductions étudiantes et codes promo sur la mode, la culture, les voyages et les essentiels en France.',
    lang: 'fr-FR',
    countryName: 'France',
  },
  th: {
    title: `Student Discounts in Thailand ${CURRENT_YEAR} | Student Wow Deals`,
    description:
      'Discover verified Thailand student discounts, promo codes, and local deals across Bangkok, Chiang Mai, Phuket, and nationwide on Student Wow Deals.',
    lang: 'en-TH',
    countryName: 'Thailand',
  },
  pl: {
    title: `Zniżki Studenckie Polska ${CURRENT_YEAR} | Kody Rabatowe | Student Wow Deals`,
    description:
      'Odkryj sprawdzone zniżki studenckie i kody rabatowe w Warszawie, Krakowie, Wrocławiu, Gdańsku i Poznaniu na Wolt, Zalando, modę, technologię i podróże.',
    lang: 'pl-PL',
    countryName: 'Polska',
  },
};

const CATEGORY_SEO: Record<string, { title: string; description: string; image: string }> = {
  fashion: {
    title: `20+ Epic Fashion Student Discount Codes for ${CURRENT_YEAR}`,
    description:
      'Enjoy the latest and best fashion student discount codes for your favourite stores online. Save on ASOS, H&M, Zalando, Vans, Nike, Culture Kings & more.',
    image: '/images/feat-fashion-streetwear.jpg',
  },
  'food-drink': {
    title: `50+ Food & Drink Student Discounts In ${CURRENT_MONTH_YEAR}`,
    description:
      'Find the best Food & Drink student discounts online & in-store, exclusive student codes, discounts & offers on Uber Eats, Grill’d, Subway, Domino’s & more.',
    image: '/images/feat-food-delivery.jpg',
  },
  entertainment: {
    title: `30+ Entertainment Student Discounts In ${CURRENT_MONTH_YEAR}`,
    description:
      'Find the best Entertainment, Tech & Study student discounts online & in-store — Event Cinemas, Australia Zoo, ASUS, Canva, Spotify, Grammarly & more.',
    image: '/images/local-cinebuzz-cover.jpg',
  },
  'health-fitness': {
    title: `40+ Health & Fitness Student Discounts In ${CURRENT_MONTH_YEAR}`,
    description:
      'Find the best Health, Fitness & Beauty student discounts online & in-store — Anytime Fitness, Decathlon, Myprotein, Laser Clinics, Skincare & more.',
    image: '/images/feat-health-fitness.jpg',
  },
  'student-travel': {
    title: `Best Student Travel Discounts, Deals & Codes ${CURRENT_MONTH_YEAR}`,
    description:
      'Find the best student travel discounts online. Get student deals at Emirates, Booking.com, Trip.com, Expedia, Uber, FlixBus & island tours with Student Wow Deals.',
    image: '/images/feat-travel-flights.jpg',
  },
};

const POLISH_CATEGORY_SEO: Record<string, { title: string; description: string }> = {
  fashion: {
    title: `Zniżki Studenckie Moda i Uroda ${CURRENT_YEAR} | Kody Rabatowe | Student Wow Deals`,
    description:
      'Najlepsze zniżki studenckie na modę, buty i kosmetyki online. Oszczędzaj w ASOS, Zalando, Nike, H&M, Vans i innych popularnych sklepach.',
  },
  'food-drink': {
    title: `Zniżki Studenckie Jedzenie i Napoje ${CURRENT_YEAR} | Student Wow Deals`,
    description:
      'Sprawdzone kody rabatowe dla studentów na jedzenie z dowozem, restauracje i kawiarnie, w tym Uber Eats, Wolt i popularne lokale.',
  },
  entertainment: {
    title: `Zniżki Studenckie Rozrywka i Technologia ${CURRENT_YEAR} | Student Wow Deals`,
    description:
      'Odkryj zniżki studenckie na elektronikę, oprogramowanie, streaming, kino i naukę. Oszczędzaj w Canva, ASUS, Spotify, Grammarly i innych markach.',
  },
  'health-fitness': {
    title: `Zniżki Studenckie Zdrowie i Fitness ${CURRENT_YEAR} | Student Wow Deals`,
    description:
      'Rabaty studenckie na odzież sportową, suplementy, siłownie i pielęgnację. Sprawdź oferty Decathlon, Myprotein i topowych marek fitness.',
  },
  'student-travel': {
    title: `Zniżki Studenckie na Podróże, Loty i Hotele ${CURRENT_YEAR} | Student Wow Deals`,
    description:
      'Tańsze loty, pociągi, hotele i autobusy dla studentów. Odbierz zniżki studenckie w Booking.com, FlixBus, Emirates, Trip.com i Uber.',
  },
};

const POLISH_STATIC_SEO: Record<string, { title: string; description: string }> = {
  '/discounts': {
    title: `Wszystkie Zniżki Studenckie i Kody Rabatowe ${CURRENT_YEAR} | Student Wow Deals`,
    description:
      'Przeglądaj ponad 950 zweryfikowanych zniżek studenckich i kodów rabatowych z kategorii moda, jedzenie, rozrywka, fitness, technologia i podróże.',
  },
  '/local-deals': {
    title: `Mapa Zniżek Studenckich i Oferty Lokalne ${CURRENT_YEAR} | Student Wow Deals`,
    description:
      'Korzystaj z interaktywnej mapy Student Wow Deals, aby odkrywać lokalne zniżki studenckie, wydarzenia i zakwaterowanie w pobliżu uczelni.',
  },
  '/brands': {
    title: `Marki A–Z ze Zniżkami Studenckimi ${CURRENT_YEAR} | Student Wow Deals`,
    description:
      'Przeglądaj alfabetyczną listę marek oferujących zniżki studenckie i kody rabatowe w Polsce oraz online.',
  },
  '/country-list': {
    title: 'Wybierz Swój Kraj | Zniżki Studenckie na Świecie | Student Wow Deals',
    description:
      'Wybierz kraj, aby przeglądać lokalne zniżki studenckie i kody rabatowe w Polsce, Europie, Australii, Wielkiej Brytanii i Ameryce Północnej.',
  },
  '/student-accommodation': {
    title: `Zakwaterowanie Studenckie i Akademiki ${CURRENT_YEAR} | Student Wow Deals`,
    description:
      'Porównaj sprawdzone akademiki prywatne i mieszkania studenckie z szybkim Wi-Fi i promocjami dla studentów.',
  },
  '/how-it-works': {
    title: 'Jak to Działa | Darmowe Zniżki Studenckie | Student Wow Deals',
    description:
      'Dowiedz się, jak w 3 prostych krokach odbierać darmowe zniżki studenckie i kody rabatowe w Student Wow Deals.',
  },
  '/about-us': {
    title: 'O nas | Student Wow Deals',
    description:
      'Poznaj Student Wow Deals. Od 2014 roku pomagamy ponad 400 000 studentów oszczędzać na zakupach online i stacjonarnych.',
  },
  '/advertise': {
    title: 'Reklama dla Firm i Partnerstwa Studenckie | Student Wow Deals',
    description:
      'Dotrzyj do ponad 400 000 aktywnych studentów. Promuj swoją markę, zniżkę studencką lub wydarzenie w Student Wow Deals.',
  },
  '/add-listing': {
    title: 'Dodaj Lokalną Zniżkę Studencką | Student Wow Deals',
    description:
      'Zgłoś zniżkę studencką, wydarzenie lub akademik i dotrzyj do studentów w swoim mieście.',
  },
  '/student-wow-deals-app': {
    title: 'Pobierz Aplikację Student Wow Deals (iOS i Android)',
    description:
      'Miej ponad 500 kodów studenckich i mapę lokalnych zniżek zawsze pod ręką w aplikacji Student Wow Deals.',
  },
  '/contact': {
    title: 'Kontakt | Student Wow Deals',
    description:
      'Skontaktuj się z zespołem Student Wow Deals w sprawie współpracy, zniżek lub wsparcia dla studentów.',
  },
  '/join-now': {
    title: 'Dołącz za Darmo do Student Wow Deals',
    description:
      'Załóż darmowe konto studenckie w Student Wow Deals, zapisuj ulubione oferty i odblokuj ekskluzywne kody rabatowe.',
  },
  '/terms-and-conditions': {
    title: 'Regulamin | Student Wow Deals',
    description: 'Zapoznaj się z regulaminem korzystania z serwisu Student Wow Deals.',
  },
  '/privacy-policy': {
    title: 'Polityka Prywatności | Student Wow Deals',
    description: 'Dowiedz się, jak Student Wow Deals chroni prywatność użytkowników serwisu.',
  },
  '/sitemap': {
    title: 'Mapa Strony | Student Wow Deals',
    description: 'Pełny katalog stron, kategorii, krajów i marek ze zniżkami studenckimi w Student Wow Deals.',
  },
  '/login': {
    title: 'Logowanie | Panel Studenta | Student Wow Deals',
    description: 'Zaloguj się do Panelu Studenta, aby uzyskać dostęp do zapisanych ofert i ekskluzywnych kodów.',
  },
  '/student-portal': {
    title: 'Panel Studenta i Ekskluzywne Kody | Student Wow Deals',
    description: 'Twój panel studencki z ekskluzywnymi kodami rabatowymi, listą ulubionych i kartą WOW ID.',
  },
  '/verify': {
    title: 'Weryfikacja Konta Studenta | Student Wow Deals',
    description: 'Zweryfikuj swój uczelniany adres e-mail, aby odblokować wszystkie zniżki studenckie.',
  },
  '/saved': {
    title: 'Zapisane Okazje | Student Wow Deals',
    description: 'Twoje zapisane zniżki studenckie i kody rabatowe w jednym miejscu.',
  },
  '/my-account': {
    title: 'Moje Konto i Ustawienia | Student Wow Deals',
    description: 'Zarządzaj profilem, ustawieniami i zapisanymi zniżkami w Student Wow Deals.',
  },
};

const POLISH_MIRROR_STATIC_PATHS = new Set<string>([
  '/discounts',
  '/local-deals',
  '/brands',
  '/country-list',
  '/student-accommodation',
  '/how-it-works',
  '/about-us',
  '/advertise',
  '/add-listing',
  '/student-wow-deals-app',
  '/contact',
  '/join-now',
  '/terms-and-conditions',
  '/privacy-policy',
  '/sitemap',
  '/jasper-ai',
]);

function hasPolishMirror(lowerPath: string): boolean {
  if (POLISH_MIRROR_STATIC_PATHS.has(lowerPath)) return true;
  if (lowerPath.startsWith('/discounts/') || lowerPath.startsWith('/discount/')) {
    const segs = lowerPath.split('/').filter(Boolean);
    return segs.length === 2;
  }
  return false;
}

const STATIC_PAGE_SEO: Record<
  string,
  {
    title: string;
    description: string;
    image?: string;
    ogType?: 'website' | 'article';
    robots?: string;
    pageType?: string;
    breadcrumbLabel: string;
  }
> = {
  '/': {
    title: 'Student Wow Deals - Best Local Student Discounts & Codes',
    description:
      "Find local student discounts and deals from top brands like ASOS, Uber Eats, Decathlon, ASUS, Canva & Grill'd. Join now and save with Student Wow Deals.",
    image: '/images/hero-grilld.jpg',
    ogType: 'website',
    pageType: 'WebPage',
    breadcrumbLabel: 'Home',
  },
  '/discounts': {
    title: `All Student Discounts & Promo Codes ${CURRENT_MONTH_YEAR} | Student Wow Deals`,
    description:
      'Browse 950+ verified student discounts, promo codes, and local deals across fashion, food & drink, entertainment, health & fitness, and travel.',
    image: '/images/hero-grilld.jpg',
    pageType: 'CollectionPage',
    breadcrumbLabel: 'Discounts',
  },
  '/local-deals': {
    title: `Local Student Deals Map & In-Store Discounts ${CURRENT_YEAR} | Student Wow Deals`,
    description:
      'Use the Student Wow Deals Local Deal Finder map to discover in-store student discounts, events, and student accommodation near your campus.',
    image: '/images/local-auszoo-cover.jpg',
    pageType: 'CollectionPage',
    breadcrumbLabel: 'Local Deals',
  },
  '/listings': {
    title: `All Local Student Deal Listings ${CURRENT_YEAR} | Student Wow Deals`,
    description:
      'Browse all verified local student deal listings across Sunshine Coast, Brisbane, Gold Coast, Melbourne, and global university cities.',
    image: '/images/local-auszoo-cover.jpg',
    pageType: 'CollectionPage',
    breadcrumbLabel: 'Listings',
  },
  '/brands': {
    title: `Brands A–Z Student Discounts Directory ${CURRENT_YEAR} | Student Wow Deals`,
    description:
      'Browse over 950 verified student discount brands alphabetically and filter by category on Student Wow Deals.',
    image: '/images/feat-fashion-boutique.jpg',
    pageType: 'CollectionPage',
    breadcrumbLabel: 'Brands A–Z',
  },
  '/country-list': {
    title: 'Select Your Country | Global Student Discounts | Student Wow Deals',
    description:
      'Choose your country — Australia, United Kingdom, Spain, Denmark, New Zealand, United States, Canada, France, Thailand, or Poland — to browse local student discounts.',
    image: '/images/country-au.jpg',
    pageType: 'CollectionPage',
    breadcrumbLabel: 'Countries',
  },
  '/brisbane-student-discounts': {
    title: `Brisbane Student Discounts & Campus Deals ${CURRENT_YEAR} | Student Wow Deals`,
    description:
      'Explore verified Brisbane student discounts for UQ, QUT, Griffith & TAFE students across Toowong, Brisbane City, Chermside & Fortitude Valley.',
    image: '/images/country-au.jpg',
    pageType: 'CollectionPage',
    breadcrumbLabel: 'Brisbane Student Discounts',
  },
  '/student-accommodation': {
    title: `Student Accommodation Deals & Campus Living ${CURRENT_YEAR} | Student Wow Deals`,
    description:
      'Compare student accommodation options near Sunshine Coast, Brisbane, and major Australian campuses with exclusive Student Wow Deals perks.',
    image: '/images/why-wow-deals.jpg',
    pageType: 'CollectionPage',
    breadcrumbLabel: 'Student Accommodation',
  },
  '/student-travel-tours': {
    title: `Student Travel Tours Sunshine Coast & Brisbane ${CURRENT_YEAR} | Student Wow Deals`,
    description:
      'Book discounted student travel tours from Brisbane & Sunshine Coast to the Great Barrier Reef, Moreton Island, and Fraser Island (K’gari).',
    image: '/images/feat-travel-flights.jpg',
    pageType: 'CollectionPage',
    breadcrumbLabel: 'Student Travel Tours',
  },
  '/great-barrier-reef-tour': {
    title: `Great Barrier Reef Student Tour Deals ${CURRENT_YEAR} | Student Wow Deals`,
    description:
      'Save on 3-day Great Barrier Reef student snorkelling and island tours with transfers from Brisbane and Sunshine Coast.',
    image: '/images/country-au.jpg',
    pageType: 'WebPage',
    breadcrumbLabel: 'Great Barrier Reef Tour',
  },
  '/moreton-island-2-day-tour': {
    title: `Moreton Island 2 Day Student Tour ${CURRENT_YEAR} | Student Wow Deals`,
    description:
      'Transparent kayak the Tangalooma Wrecks, sandboard giant dunes, and camp beachfront on our discounted Moreton Island 2 Day Student Tour.',
    image: '/images/local-auszoo-cover.jpg',
    pageType: 'WebPage',
    breadcrumbLabel: 'Moreton Island 2 Day Tour',
  },
  '/fraser-island-tour': {
    title: `Fraser Island (K'gari) Student Tour ${CURRENT_YEAR} | Student Wow Deals`,
    description:
      'Swim Lake McKenzie, float Eli Creek, and explore 75 Mile Beach with exclusive student tour rates departing Sunshine Coast & Noosa.',
    image: '/images/blog-europe.avif',
    pageType: 'WebPage',
    breadcrumbLabel: 'Fraser Island Tour',
  },
  '/post-textbooks': {
    title: 'Post Used University Textbooks Free | Student Wow Deals',
    description:
      'List your used university or college textbooks for free and sell directly to students on your campus with zero commission.',
    image: '/images/feat-creative-tech.jpg',
    pageType: 'WebPage',
    breadcrumbLabel: 'Post Textbooks',
  },
  '/shop': {
    title: 'Student Shop — Tours, Experiences & Student Deals | Student Wow Deals',
    description:
      'Shop discounted Queensland student island tours, campus experiences, and verified student offers.',
    image: '/images/feat-travel-flights.jpg',
    pageType: 'CollectionPage',
    breadcrumbLabel: 'Shop',
  },
  '/blog': {
    title: 'Student Money Saving Blog, Guides & Top 10 Deals | Student Wow Deals',
    description:
      'Read practical student guides on how to save money, make money at university, budget smarter, and score top 10 student deals.',
    image: '/images/blog-budget.avif',
    pageType: 'Blog',
    breadcrumbLabel: 'Blog',
  },
  '/blog/category/save-money': {
    title: 'Save Money Student Guides & Tips | Student Wow Deals Blog',
    description:
      'Actionable student money-saving tips on groceries, gym memberships, clothing, and everyday university living.',
    image: '/images/blog-grocery.avif',
    pageType: 'CollectionPage',
    breadcrumbLabel: 'Save Money',
  },
  '/blog/category/make-money': {
    title: 'How to Make Money as a Student | Student Wow Deals Blog',
    description:
      'Flexible side hustles, campus jobs, and practical ways to earn extra cash while studying.',
    image: '/images/blog-earn.avif',
    pageType: 'CollectionPage',
    breadcrumbLabel: 'Make Money',
  },
  '/blog/category/budgeting': {
    title: 'Student Banking & Budgeting Guides | Student Wow Deals Blog',
    description:
      'Smart student budgeting strategies, bank account tips, and financial habits for university life.',
    image: '/images/blog-budget.avif',
    pageType: 'CollectionPage',
    breadcrumbLabel: 'Budgeting',
  },
  '/blog/category/top-10-deals': {
    title: `Top 10 Student Deals ${CURRENT_YEAR} | Student Wow Deals Blog`,
    description:
      'Curated roundups of the highest-value student discounts on laptops, fashion, food, and travel.',
    image: '/images/blog-asus.avif',
    pageType: 'CollectionPage',
    breadcrumbLabel: 'Top 10 Deals',
  },
  '/how-it-works': {
    title: 'How It Works | Free Student Discounts | Student Wow Deals',
    description:
      'Learn how Student Wow Deals works in 3 easy steps — search verified online codes, flash your student ID in-store, and save 100% free.',
    image: '/images/why-wow-deals.jpg',
    pageType: 'WebPage',
    breadcrumbLabel: 'How It Works',
  },
  '/about-us': {
    title: 'About Us | Student Wow Deals',
    description:
      'Student Wow Deals, proudly helping students live more & spend less since 2014. Learn about our mission, awards, and values from founder Daniel Proctor.',
    image: '/images/daniel-proctor.png',
    pageType: 'AboutPage',
    breadcrumbLabel: 'About Us',
  },
  '/advertise': {
    title: 'Advertise With Us & Reach 400,000+ Students | Student Wow Deals',
    description:
      'Partner with Student Wow Deals to promote your student discount, local business, campus event, or accommodation to Gen Z university students.',
    image: '/images/why-wow-deals.jpg',
    pageType: 'WebPage',
    breadcrumbLabel: 'Advertise',
  },
  '/add-listing': {
    title: 'Add a Local Student Deal Listing | Student Wow Deals',
    description:
      'Submit a local student discount, campus event, or student accommodation listing to reach students near your business.',
    image: '/images/why-wow-deals.jpg',
    pageType: 'WebPage',
    breadcrumbLabel: 'Add Listing',
  },
  '/student-wow-deals-app': {
    title: 'Download the Student Wow Deals App (iOS & Android)',
    description:
      'Get instant access to local student discounts near you, digital student ID deals, and exclusive promo codes on the free Student Wow Deals app.',
    image: '/images/hero-grilld.jpg',
    pageType: 'WebPage',
    breadcrumbLabel: 'Download App',
  },
  '/contact': {
    title: 'Contact Us | Student Wow Deals',
    description:
      'Get in touch with the Student Wow Deals team for brand partnerships, student support, or feedback.',
    image: '/images/why-wow-deals.jpg',
    pageType: 'ContactPage',
    breadcrumbLabel: 'Contact Us',
  },
  '/join-now': {
    title: "Join Student Wow Deals — It's Free Forever!",
    description:
      'Sign up free to Student Wow Deals to unlock verified student discount codes, save favourite brands, and discover local campus deals.',
    image: '/images/hero-grilld.jpg',
    pageType: 'WebPage',
    breadcrumbLabel: 'Join Now',
  },
  '/terms-and-conditions': {
    title: 'Terms & Conditions Updated 2024 | Student Wow Deals',
    description:
      'Before you become a member of Student Wow Deals you must read, agree to and accept all of the terms and conditions outlined on this web page.',
    image: '/images/hero-grilld.jpg',
    pageType: 'WebPage',
    breadcrumbLabel: 'Terms & Conditions',
  },
  '/privacy-policy': {
    title: 'Our Privacy Policy | Student Wow Deals',
    description:
      'Student Wow Deals respects and is committed to maintaining the privacy of all visitors to this Site. Last updated 04 April 2024.',
    image: '/images/hero-grilld.jpg',
    pageType: 'WebPage',
    breadcrumbLabel: 'Privacy Policy',
  },
  '/sitemap': {
    title: 'Sitemap - Student Wow Deals',
    description:
      'Check out the complete Student Wow Deals sitemap to quickly find all 1,000+ student discounts, local deals, country hubs, and guides.',
    image: '/images/hero-grilld.jpg',
    pageType: 'CollectionPage',
    breadcrumbLabel: 'Sitemap',
  },
  // Utility / account pages marked noindex, follow to prevent thin-content indexing
  '/login': {
    title: 'Student Login Portal | Student Wow Deals',
    description: 'Log in to your Student Wow Deals portal to access exclusive login-only student discounts.',
    robots: 'noindex, follow',
    breadcrumbLabel: 'Login',
  },
  '/student-portal': {
    title: 'Student Portal & Exclusive Login Deals | Student Wow Deals',
    description: 'Access your verified Student Wow Deals dashboard, exclusive login-only promo codes, and digital student pass.',
    robots: 'noindex, follow',
    breadcrumbLabel: 'Student Portal',
  },
  '/portal': {
    title: 'Student Portal & Exclusive Login Deals | Student Wow Deals',
    description: 'Access your verified Student Wow Deals dashboard, exclusive login-only promo codes, and digital student pass.',
    robots: 'noindex, follow',
    breadcrumbLabel: 'Student Portal',
  },
  '/dashboard': {
    title: 'Student Portal & Exclusive Login Deals | Student Wow Deals',
    description: 'Access your verified Student Wow Deals dashboard, exclusive login-only promo codes, and digital student pass.',
    robots: 'noindex, follow',
    breadcrumbLabel: 'Student Portal',
  },
  '/wow-id': {
    title: 'Student WOW ID QR Pass | Student Wow Deals',
    description: 'Access your verified Student WOW ID QR code for instant in-store student discount redemptions.',
    robots: 'noindex, follow',
    breadcrumbLabel: 'WOW ID',
  },
  '/business': {
    title: 'Business Partner Portal & WOW ID Scanner | Student Wow Deals',
    description: 'Manage your in-store student deals, track stats, submit edit requests, and scan student WOW ID QR codes.',
    robots: 'noindex, nofollow',
    breadcrumbLabel: 'Business Portal',
  },
  '/business-portal': {
    title: 'Business Partner Portal & WOW ID Scanner | Student Wow Deals',
    description: 'Manage your in-store student deals, track stats, submit edit requests, and scan student WOW ID QR codes.',
    robots: 'noindex, nofollow',
    breadcrumbLabel: 'Business Portal',
  },
  '/business/login': {
    title: 'Business Partner Login | Student Wow Deals',
    description: 'Log in to the Student Wow Deals Business Partner Portal.',
    robots: 'noindex, nofollow',
    breadcrumbLabel: 'Business Login',
  },
  '/verify': {
    title: 'Verify Student Status | Student Wow Deals',
    description: 'Verify your student status to unlock exclusive student discount codes.',
    robots: 'noindex, follow',
    breadcrumbLabel: 'Verify',
  },
  '/verify-student-email': {
    title: 'Confirm Student Email | Student Wow Deals',
    description: 'Confirming your 2-step student education email verification.',
    robots: 'noindex, follow',
    breadcrumbLabel: 'Confirm Student Email',
  },
  '/cart': {
    title: 'Cart | Student Wow Deals',
    description: 'Review your selected student travel tours and booking items.',
    robots: 'noindex, follow',
    breadcrumbLabel: 'Cart',
  },
  '/saved': {
    title: 'Saved Student Deals | Student Wow Deals',
    description: 'View and manage your bookmarked student discount codes and local deals.',
    robots: 'noindex, follow',
    breadcrumbLabel: 'Saved Deals',
  },
  '/my-account': {
    title: 'My Account | Student Wow Deals',
    description: 'Manage your Student Wow Deals saved offers and member preferences.',
    robots: 'noindex, follow',
    breadcrumbLabel: 'My Account',
  },
  '/admin': {
    title: 'Admin Deals Dashboard | Student Wow Deals',
    description: 'Student Wow Deals administrator dashboard for managing student discounts.',
    robots: 'noindex, nofollow',
    breadcrumbLabel: 'Admin',
  },
  '/admin/leads': {
    title: 'Lead Pipeline Dashboard | Student Wow Deals Admin',
    description: 'Student Wow Deals CRM lead pipeline dashboard for business enquiries and contact messages.',
    robots: 'noindex, nofollow',
    breadcrumbLabel: 'Lead Dashboard',
  },
  '/admin/users': {
    title: 'Users & Roles | Student Wow Deals Admin',
    description: 'Student Wow Deals administrator user directory and role management.',
    robots: 'noindex, nofollow',
    breadcrumbLabel: 'Users & Roles',
  },
  '/admin/login': {
    title: 'Admin Login | Student Wow Deals',
    description: 'Sign in to the Student Wow Deals administrator portal.',
    robots: 'noindex, nofollow',
    breadcrumbLabel: 'Admin Login',
  },
};

function toAbsoluteUrl(origin: string, urlOrPath: string): string {
  if (/^https?:\/\//i.test(urlOrPath)) return urlOrPath;
  const clean = urlOrPath.startsWith('/') ? urlOrPath : `/${urlOrPath}`;
  return `${origin}${clean}`;
}

function toAbsolutePageUrl(origin: string, urlOrPath: string): string {
  if (/^https?:\/\//i.test(urlOrPath)) return urlOrPath;
  return `${origin}${ensureTrailingSlash(urlOrPath)}`;
}

function buildOrgAndWebsiteNodes(origin: string) {
  const logoUrl = `${origin}/student-wow-deals-logo.svg`;
  return [
    {
      '@type': 'Organization',
      '@id': `${origin}/#organization`,
      name: SITE_NAME,
      legalName: 'Wow Deals Pty Limited',
      taxID: 'ABN 68 857 006 693',
      url: `${origin}/`,
      email: 'admin@studentwowdeals.com',
      foundingDate: '2014',
      founder: {
        '@type': 'Person',
        name: 'Daniel Proctor',
      },
      address: {
        '@type': 'PostalAddress',
        streetAddress: '90 Sippy Downs Drive',
        addressLocality: 'Sippy Downs',
        addressRegion: 'QLD',
        postalCode: '4556',
        addressCountry: 'AU',
      },
      sameAs: [
        'https://www.facebook.com/studentwowdeals/',
        'https://www.instagram.com/studentwowdeals/',
      ],
      logo: {
        '@type': 'ImageObject',
        '@id': `${origin}/#logo`,
        url: logoUrl,
        contentUrl: logoUrl,
        caption: SITE_NAME,
        inLanguage: 'en-US',
      },
      description: ORG_DESCRIPTION,
    },
    {
      '@type': 'WebSite',
      '@id': `${origin}/#website`,
      url: `${origin}/`,
      name: SITE_NAME,
      publisher: { '@id': `${origin}/#organization` },
      inLanguage: 'en-US',
      potentialAction: {
        '@type': 'SearchAction',
        target: {
          '@type': 'EntryPoint',
          urlTemplate: `${origin}/discounts/?q={search_term_string}`,
        },
        'query-input': 'required name=search_term_string',
      },
    },
  ];
}

function buildBreadcrumbNode(
  origin: string,
  canonical: string,
  items: Array<{ name: string; path: string }>,
) {
  return {
    '@type': 'BreadcrumbList',
    '@id': `${canonical}#breadcrumb`,
    itemListElement: items.map((item, idx) => ({
      '@type': 'ListItem',
      position: idx + 1,
      name: item.name,
      item: toAbsolutePageUrl(origin, item.path),
    })),
  };
}

function buildDealSeo(
  origin: string,
  kind: 'online' | 'local' | 'uk' | 'jasper',
  entry: SitemapDealEntry,
): PageSeoMetadata {
  const canonical = toAbsolutePageUrl(origin, entry.path);
  const isLocal = kind === 'local';
  const featured = DEALS.find((d) => d.slug.toLowerCase() === entry.slug.toLowerCase());
  const categoryInfo =
    CATEGORIES.find((c) => c.id === entry.category) ??
    CATEGORIES[0];

  const coverPath = resolveDealCover({
    slug: entry.slug,
    brand: entry.brand,
    title: entry.title,
    category: entry.category,
    coverUrl: featured?.coverUrl,
    tags: entry.tags,
  });
  const ogImage = toAbsoluteUrl(origin, coverPath);

  const effectiveBadge = featured?.discountBadge ?? entry.discountBadge;
  const effectiveBrand = featured?.brand ?? entry.brand;
  const hasStudentDiscountInTitle = /student discount/i.test(entry.title);

  const title = isLocal
    ? hasStudentDiscountInTitle
      ? `${entry.title} ${CURRENT_YEAR}`
      : `${entry.title} Student Discount ${CURRENT_YEAR}`
    : `${effectiveBadge !== 'Student Code' && !entry.title.toLowerCase().includes(effectiveBadge.toLowerCase()) ? `${effectiveBadge} ` : ''}${entry.title} ${CURRENT_MONTH_YEAR}`;

  const description = isLocal
    ? `Get the latest ${effectiveBrand} student discount${entry.location ? ` in ${entry.location}` : ''} at Student Wow Deals. ${entry.title} — verified for ${CURRENT_YEAR}.`
    : effectiveBadge !== 'Student Code'
      ? `Save ${effectiveBadge} with a verified ${effectiveBrand} student discount code. Apply the promo code at checkout. Visit Student Wow Deals for active ${effectiveBrand} student discounts.`
      : `Save with a verified ${effectiveBrand} student discount code. Apply the promo code at checkout. Visit Student Wow Deals for active ${effectiveBrand} student discounts.`;

  const faqs = isLocal
    ? [
        {
          q: `How do I redeem the ${entry.brand} student discount in-store?`,
          a: `Visit ${entry.brand}${entry.location ? ` in ${entry.location}` : ''} and present your valid student ID card or show this listing on the Student Wow Deals app before ordering or paying.`,
        },
        {
          q: `Is the ${entry.brand} student deal free to use?`,
          a: 'Yes! Student Wow Deals is 100% free for university, TAFE, college, and high school students. Simply bring your current student ID.',
        },
        {
          q: `Can I combine this ${entry.brand} student offer with other specials?`,
          a: 'Most local student offers cannot be stacked with other in-store promos or public holiday specials. Check with staff when ordering.',
        },
      ]
    : [
        {
          q: `Does ${entry.brand} offer a student discount?`,
          a: `Yes! Students can unlock savings at ${entry.brand} using our verified student code or direct student offer link on Student Wow Deals.`,
        },
        {
          q: `How do I apply my ${entry.brand} student discount code?`,
          a: `Click Reveal Code to view your code and open ${entry.brand}'s official store, then enter the promo code into the discount or coupon box at checkout.`,
        },
        {
          q: `Do I need a student email to claim the ${entry.brand} deal?`,
          a: `Some ${entry.brand} offers require quick verification with a university or college email (.edu, .edu.au, .ac.uk) or Student Wow Deals membership, while select codes apply instantly at checkout.`,
        },
      ];

  const breadcrumbs = isLocal
    ? [
        { name: 'Home', path: '/' },
        { name: 'Local Deals', path: '/local-deals' },
        { name: entry.brand, path: entry.path },
      ]
    : kind === 'uk'
      ? [
          { name: 'Home', path: '/' },
          { name: 'United Kingdom', path: '/uk' },
          { name: entry.brand, path: entry.path },
        ]
      : [
          { name: 'Home', path: '/' },
          { name: 'Discounts', path: '/discounts' },
          { name: categoryInfo.name, path: `/discounts/${categoryInfo.id}` },
          { name: entry.brand, path: entry.path },
        ];

  const reviewSummary = getDealReviewSummary({
    slug: entry.slug,
    brand: effectiveBrand,
    discountBadge: effectiveBadge,
    isLocal,
    location: entry.location,
    category: entry.category,
  });

  const aggregateRatingNode = {
    '@type': 'AggregateRating',
    ratingValue: reviewSummary.ratingValue,
    ratingCount: String(reviewSummary.reviewCount),
    reviewCount: String(reviewSummary.reviewCount),
    bestRating: String(reviewSummary.bestRating),
    worstRating: String(reviewSummary.worstRating),
  };

  const reviewNodes = reviewSummary.reviews.map((rev) => ({
    '@type': 'Review',
    author: {
      '@type': 'Person',
      name: rev.author,
    },
    datePublished: rev.datePublished,
    reviewBody: rev.reviewBody,
    reviewRating: {
      '@type': 'Rating',
      ratingValue: String(rev.rating),
      bestRating: '5',
      worstRating: '1',
    },
  }));

  const priceCurrency =
    kind === 'uk' || /united kingdom|\buk\b/i.test(entry.location ?? '')
      ? 'GBP'
      : /united states|\bus\b/i.test(entry.location ?? '')
        ? 'USD'
        : /canada/i.test(entry.location ?? '')
          ? 'CAD'
          : /new zealand/i.test(entry.location ?? '')
            ? 'NZD'
            : /spain|france|germany|italy|europe/i.test(entry.location ?? '')
              ? 'EUR'
              : 'AUD';

  const offerNode = {
    '@type': 'Offer',
    '@id': `${canonical}#offer`,
    name: entry.title,
    description,
    url: canonical,
    price: '0',
    priceCurrency,
    category: categoryInfo.name,
    availability: 'https://schema.org/InStock',
    eligibleCustomerType: 'https://schema.org/Student',
    offeredBy: {
      '@type': 'Organization',
      name: entry.brand,
    },
    seller: { '@id': `${origin}/#organization` },
  };

  const faqNode = {
    '@type': 'FAQPage',
    '@id': `${canonical}#faq`,
    mainEntity: faqs.map((f) => ({
      '@type': 'Question',
      name: f.q,
      acceptedAnswer: {
        '@type': 'Answer',
        text: f.a,
      },
    })),
  };

  const graph: Record<string, unknown>[] = [
    ...buildOrgAndWebsiteNodes(origin),
    {
      '@type': 'ImageObject',
      '@id': `${canonical}#primaryimage`,
      url: ogImage,
      contentUrl: ogImage,
      caption: `${entry.brand} student discount`,
      inLanguage: 'en-US',
    },
    {
      '@type': 'WebPage',
      '@id': `${canonical}#webpage`,
      url: canonical,
      name: title,
      description,
      isPartOf: { '@id': `${origin}/#website` },
      primaryImageOfPage: { '@id': `${canonical}#primaryimage` },
      breadcrumb: { '@id': `${canonical}#breadcrumb` },
      inLanguage: 'en-US',
    },
    buildBreadcrumbNode(origin, canonical, breadcrumbs),
    faqNode,
  ];

  if (isLocal) {
    const loc = entry.location ?? 'Australia';
    const mapsQuery = encodeURIComponent(`${entry.brand}, ${loc}`);
    graph.push({
      '@type': 'LocalBusiness',
      '@id': `${canonical}#localbusiness`,
      name: entry.brand,
      description,
      url: canonical,
      image: ogImage,
      hasMap: `https://www.google.com/maps/search/?api=1&query=${mapsQuery}`,
      address: {
        '@type': 'PostalAddress',
        addressLocality: loc.split(',')[0].trim(),
        addressRegion: loc.includes(',') ? loc.split(',')[1].trim() : undefined,
        addressCountry: /united kingdom/i.test(loc)
          ? 'GB'
          : /denmark/i.test(loc)
            ? 'DK'
            : /germany/i.test(loc)
              ? 'DE'
              : 'AU',
      },
      aggregateRating: aggregateRatingNode,
      review: reviewNodes,
      makesOffer: offerNode,
    });
  } else {
    graph.push({
      '@type': 'Product',
      '@id': `${canonical}#product`,
      name: entry.title,
      description,
      url: canonical,
      image: ogImage,
      brand: {
        '@type': 'Brand',
        name: effectiveBrand,
      },
      category: categoryInfo.name,
      offers: offerNode,
      aggregateRating: aggregateRatingNode,
      review: reviewNodes,
    });
  }

  return {
    title,
    description,
    canonical,
    robots: 'follow, index, max-snippet:-1, max-video-preview:-1, max-image-preview:large',
    ogType: 'article',
    ogImage,
    ogImageAlt: `${entry.brand} student discount`,
    statusCode: 200,
    jsonLd: {
      '@context': 'https://schema.org',
      '@graph': graph,
    },
  };
}

function buildCountryHreflangs(origin: string): HreflangAlternate[] {
  const list: HreflangAlternate[] = [
    { hreflang: 'x-default', href: `${origin}/` },
  ];
  for (const [code, meta] of Object.entries(COUNTRY_SEO)) {
    const path = CANONICAL_COUNTRY_PATHS[code];
    if (path) {
      list.push({ hreflang: meta.lang, href: toAbsolutePageUrl(origin, path) });
    }
  }
  return list;
}

export function resolveSeoForPath(rawPathname: string, origin = DEFAULT_ORIGIN): PageSeoMetadata {
  const normalizedOrigin = origin.replace(/\/$/, '');
  const cleanPath =
    rawPathname === '/' ? '/' : rawPathname.replace(/\/+$/, '') || '/';
  const lowerPath = cleanPath.toLowerCase();

  // 0. Full-Site Polish Localization (/pl/...)
  if (lowerPath.startsWith('/pl/')) {
    const innerPath = lowerPath.slice(3) || '/';
    const base = resolveSeoForPath(innerPath, normalizedOrigin);
    const plCanonical = toAbsolutePageUrl(normalizedOrigin, lowerPath);

    if (base.statusCode === 404) {
      return {
        ...base,
        title: 'Strona nie znaleziona | Student Wow Deals',
        description:
          'Nie znaleziono szukanej strony. Przeglądaj ponad 950 zweryfikowanych zniżek studenckich na Student Wow Deals.',
        canonical: plCanonical,
        htmlLang: 'pl',
        ogLocale: 'pl_PL',
      };
    }

    let plTitle = base.title;
    let plDescription = base.description;

    const innerSegs = innerPath.split('/').filter(Boolean);
    if (POLISH_STATIC_SEO[innerPath]) {
      plTitle = POLISH_STATIC_SEO[innerPath].title;
      plDescription = POLISH_STATIC_SEO[innerPath].description;
    } else if (
      innerSegs[0] === 'discounts' &&
      innerSegs.length === 2 &&
      POLISH_CATEGORY_SEO[innerSegs[1]]
    ) {
      plTitle = POLISH_CATEGORY_SEO[innerSegs[1]].title;
      plDescription = POLISH_CATEGORY_SEO[innerSegs[1]].description;
    } else if (
      innerPath === '/jasper-ai' ||
      ((innerSegs[0] === 'discounts' || innerSegs[0] === 'discount') && innerSegs.length === 2)
    ) {
      const slug = innerPath === '/jasper-ai' ? 'jasper-ai' : innerSegs[1];
      const entry =
        innerSegs[0] === 'discount'
          ? findSitemapDeal('local', slug)
          : findSitemapDeal('online', slug);
      const brandName =
        entry?.brand ?? slug.replace(/-/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase());
      const badge = entry?.discountBadge ?? 'Zniżka studencka';
      plTitle = `Zniżka studencka ${brandName} ${CURRENT_YEAR} | Kod rabatowy | Student Wow Deals`;
      plDescription = `Odbierz zweryfikowaną zniżkę studencką ${brandName} (${badge}) w Polsce i online. Darmowe kody rabatowe i promocje dla studentów na Student Wow Deals.`;
    }

    const isIndexable = !base.robots.includes('noindex');
    const hreflangs: HreflangAlternate[] | undefined =
      isIndexable && hasPolishMirror(innerPath)
        ? [
            { hreflang: 'en', href: base.canonical },
            { hreflang: 'pl-PL', href: plCanonical },
            { hreflang: 'x-default', href: base.canonical },
          ]
        : undefined;

    const baseGraph = Array.isArray((base.jsonLd as { '@graph'?: unknown[] })['@graph'])
      ? ((base.jsonLd as { '@graph': Record<string, unknown>[] })['@graph']).map((node) => {
          const copy = { ...node };
          if (typeof copy.inLanguage === 'string') {
            copy.inLanguage = 'pl-PL';
          }
          if (copy['@id'] === `${base.canonical}#webpage`) {
            copy['@id'] = `${plCanonical}#webpage`;
            copy.url = plCanonical;
            copy.name = plTitle;
            copy.description = plDescription;
          }
          return copy;
        })
      : [];

    return {
      ...base,
      title: plTitle,
      description: plDescription,
      canonical: plCanonical,
      htmlLang: 'pl',
      ogLocale: 'pl_PL',
      hreflangs,
      jsonLd: {
        '@context': 'https://schema.org',
        '@graph': baseGraph,
      },
    };
  }

  // Wrap standard English resolver to automatically attach reciprocal en <-> pl-PL hreflangs
  const result = resolveEnglishSeoForPath(cleanPath, lowerPath, normalizedOrigin);
  if (
    result.statusCode === 200 &&
    !result.robots.includes('noindex') &&
    !result.hreflangs &&
    hasPolishMirror(lowerPath)
  ) {
    const plUrl = toAbsolutePageUrl(normalizedOrigin, `/pl${lowerPath}`);
    return {
      ...result,
      hreflangs: [
        { hreflang: 'en', href: result.canonical },
        { hreflang: 'pl-PL', href: plUrl },
        { hreflang: 'x-default', href: result.canonical },
      ],
    };
  }
  return result;
}

function resolveEnglishSeoForPath(
  cleanPath: string,
  lowerPath: string,
  normalizedOrigin: string,
): PageSeoMetadata {
  // 1. Canonical Country Pages (/au, /uk, /descuento-estudiantes, /studierabatter, /nz, /us, /ca, /fr, /th, /pl)
  if (COUNTRY_SLUG_TO_CODE[lowerPath]) {
    const code = COUNTRY_SLUG_TO_CODE[lowerPath];
    const seo = COUNTRY_SEO[code];
    const country = COUNTRIES.find((c) => c.code === code);
    const detail = getCountryDetail(code);
    const canonical = toAbsolutePageUrl(normalizedOrigin, lowerPath);
    const ogImage = toAbsoluteUrl(normalizedOrigin, country?.image ?? '/images/country-au.jpg');
    const graph: Record<string, unknown>[] = [
      ...buildOrgAndWebsiteNodes(normalizedOrigin),
      {
        '@type': 'CollectionPage',
        '@id': `${canonical}#webpage`,
        url: canonical,
        name: seo.title,
        description: seo.description,
        isPartOf: { '@id': `${normalizedOrigin}/#website` },
        breadcrumb: { '@id': `${canonical}#breadcrumb` },
        inLanguage: seo.lang,
        spatialCoverage: {
          '@type': 'Country',
          name: seo.countryName,
        },
      },
      buildBreadcrumbNode(normalizedOrigin, canonical, [
        { name: 'Home', path: '/' },
        { name: 'Countries', path: '/country-list' },
        { name: seo.countryName, path: lowerPath },
      ]),
    ];

    if (detail && detail.faqs.length > 0) {
      graph.push({
        '@type': 'FAQPage',
        '@id': `${canonical}#faq`,
        mainEntity: detail.faqs.map((f) => ({
          '@type': 'Question',
          name: f.q,
          acceptedAnswer: { '@type': 'Answer', text: f.a },
        })),
      });
    }

    return {
      title: seo.title,
      description: seo.description,
      canonical,
      robots: 'follow, index, max-snippet:-1, max-video-preview:-1, max-image-preview:large',
      ogType: 'website',
      ogImage,
      ogImageAlt: `${seo.countryName} Student Discounts`,
      statusCode: 200,
      htmlLang: code === 'pl' ? 'pl' : 'en',
      ogLocale: code === 'pl' ? 'pl_PL' : 'en_US',
      hreflangs: buildCountryHreflangs(normalizedOrigin),
      jsonLd: {
        '@context': 'https://schema.org',
        '@graph': graph,
      },
    };
  }

  // 2. Jasper AI special deal page (/jasper-ai)
  if (lowerPath === '/jasper-ai') {
    return buildDealSeo(normalizedOrigin, 'jasper', {
      kind: 'online',
      slug: 'jasper-ai',
      path: '/jasper-ai',
      title: 'Jasper AI Promo Code & Student Discount',
      brand: 'Jasper AI',
      category: 'entertainment',
      discountBadge: '7-Day Free Trial',
      tags: ['Software & Study', 'Online Code'],
    });
  }

  // 3. Category Pages (/discounts/:category) & All 809 Online Brand Deal Pages (/discounts/:slug)
  const segs = lowerPath.split('/').filter(Boolean);
  if (segs[0] === 'discounts' && segs.length === 2) {
    const slug = segs[1];
    if (CATEGORY_ROUTE_SLUGS.has(slug)) {
      const catSeo = CATEGORY_SEO[slug];
      const catInfo = CATEGORIES.find((c) => c.id === slug)!;
      const canonical = toAbsolutePageUrl(normalizedOrigin, `/discounts/${slug}`);
      const ogImage = toAbsoluteUrl(normalizedOrigin, catSeo.image);
      const topItems = getAllOnlineDeals()
        .filter((d) => d.category === slug)
        .slice(0, 10);

      return {
        title: catSeo.title,
        description: catSeo.description,
        canonical,
        robots: 'follow, index, max-snippet:-1, max-video-preview:-1, max-image-preview:large',
        ogType: 'article',
        ogImage,
        ogImageAlt: `${catInfo.name} Student Discounts`,
        statusCode: 200,
        jsonLd: {
          '@context': 'https://schema.org',
          '@graph': [
            ...buildOrgAndWebsiteNodes(normalizedOrigin),
            {
              '@type': 'CollectionPage',
              '@id': `${canonical}#webpage`,
              url: canonical,
              name: catSeo.title,
              description: catSeo.description,
              isPartOf: { '@id': `${normalizedOrigin}/#website` },
              breadcrumb: { '@id': `${canonical}#breadcrumb` },
              inLanguage: 'en-US',
            },
            buildBreadcrumbNode(normalizedOrigin, canonical, [
              { name: 'Home', path: '/' },
              { name: 'Discounts', path: '/discounts' },
              { name: catInfo.name, path: `/discounts/${slug}` },
            ]),
            {
              '@type': 'ItemList',
              '@id': `${canonical}#itemlist`,
              name: `${catInfo.name} Student Discounts`,
              numberOfItems: topItems.length,
              itemListElement: topItems.map((item, idx) => ({
                '@type': 'ListItem',
                position: idx + 1,
                name: item.title,
                url: toAbsolutePageUrl(normalizedOrigin, item.path),
              })),
            },
            {
              '@type': 'FAQPage',
              '@id': `${canonical}#faq`,
              mainEntity: DISCOUNT_FAQS.map((f) => ({
                '@type': 'Question',
                name: f.q,
                acceptedAnswer: { '@type': 'Answer', text: f.a },
              })),
            },
          ],
        },
      };
    }

    const onlineEntry = findSitemapDeal('online', slug);
    if (onlineEntry) {
      return buildDealSeo(normalizedOrigin, 'online', onlineEntry);
    }
  }

  // 4. All 137 Local In-Store Deal Pages (/discount/:slug)
  if (segs[0] === 'discount' && segs.length === 2) {
    const localEntry = findSitemapDeal('local', segs[1]);
    if (localEntry) {
      return buildDealSeo(normalizedOrigin, 'local', localEntry);
    }
  }

  // 5. All Country-Specific Brand Deal Pages (/uk/:slug, /au/:slug, /nz/:slug, /us/:slug, /ca/:slug, /studierabatter/:slug, /descuento-estudiantes/:slug, /fr/:slug)
  const countryDealPrefix = `/${segs[0] ?? ''}`;
  if (segs.length === 2 && COUNTRY_SLUG_TO_CODE[countryDealPrefix]) {
    const countryCode = COUNTRY_SLUG_TO_CODE[countryDealPrefix];
    const dealSlug = segs[1];
    const matched =
      (countryCode === 'uk' ? findSitemapDeal('uk', dealSlug) : undefined) ??
      findSitemapDeal('online', dealSlug) ??
      findSitemapDeal('local', dealSlug);
    if (matched) {
      return buildDealSeo(normalizedOrigin, countryCode === 'uk' ? 'uk' : 'online', {
        ...matched,
        path: `${countryDealPrefix}/${dealSlug}`,
        location: COUNTRY_SEO[countryCode]?.countryName ?? matched.location,
      });
    }
  }

  // 5b. Blog Our Authors (/blog/our-authors), Blog Categories (/blog/category/:cat), & All 136 Blog Posts (/blog/:slug)
  if (segs[0] === 'blog' && segs.length === 2 && segs[1] === 'our-authors') {
    const canonical = toAbsolutePageUrl(normalizedOrigin, '/blog/our-authors');
    const ogImage = toAbsoluteUrl(normalizedOrigin, '/images/why-wow-deals.jpg');
    return {
      title: 'Our Authors — Student Wow Deals Blog',
      description:
        'Meet Daniel Proctor and the Student Wow Deals editorial team behind our 136+ student money-saving, budgeting, travel, and discount guides.',
      canonical,
      robots: 'follow, index, max-snippet:-1, max-video-preview:-1, max-image-preview:large',
      ogType: 'website',
      ogImage,
      ogImageAlt: 'Student Wow Deals Blog Authors',
      statusCode: 200,
      jsonLd: {
        '@context': 'https://schema.org',
        '@graph': [
          ...buildOrgAndWebsiteNodes(normalizedOrigin),
          {
            '@type': 'AboutPage',
            '@id': `${canonical}#webpage`,
            url: canonical,
            name: 'Our Authors — Student Wow Deals Blog',
            description:
              'Meet the writers and student deal researchers behind Student Wow Deals.',
            isPartOf: { '@id': `${normalizedOrigin}/#website` },
            breadcrumb: { '@id': `${canonical}#breadcrumb` },
            inLanguage: 'en-US',
          },
          buildBreadcrumbNode(normalizedOrigin, canonical, [
            { name: 'Home', path: '/' },
            { name: 'Blog', path: '/blog' },
            { name: 'Our Authors', path: '/blog/our-authors' },
          ]),
        ],
      },
    };
  }

  if (segs[0] === 'blog' && segs[1] === 'category' && segs.length === 3) {
    const catSlug = segs[2];
    const catPosts = getBlogPostsByCategory(catSlug);
    const catInfo = getBlogCategoryInfo(catSlug);
    if (catInfo || catPosts.length > 0) {
      const catName =
        catInfo?.name ??
        catSlug.replace(/-/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase());
      const canonical = toAbsolutePageUrl(
        normalizedOrigin,
        `/blog/category/${catInfo?.slug ?? catSlug}`,
      );
      const description =
        catInfo?.description ??
        `Browse ${catPosts.length} ${catName} student guides and money-saving tips on the Student Wow Deals Blog.`;
      const ogImage = toAbsoluteUrl(
        normalizedOrigin,
        catPosts[0]?.image ?? '/images/blog-budget.avif',
      );
      return {
        title: `${catName} — Student Wow Deals Blog`,
        description,
        canonical,
        robots: 'follow, index, max-snippet:-1, max-video-preview:-1, max-image-preview:large',
        ogType: 'website',
        ogImage,
        ogImageAlt: `${catName} Student Blog Guides`,
        statusCode: 200,
        jsonLd: {
          '@context': 'https://schema.org',
          '@graph': [
            ...buildOrgAndWebsiteNodes(normalizedOrigin),
            {
              '@type': 'CollectionPage',
              '@id': `${canonical}#webpage`,
              url: canonical,
              name: `${catName} — Student Wow Deals Blog`,
              description,
              isPartOf: { '@id': `${normalizedOrigin}/#website` },
              breadcrumb: { '@id': `${canonical}#breadcrumb` },
              inLanguage: 'en-US',
            },
            buildBreadcrumbNode(normalizedOrigin, canonical, [
              { name: 'Home', path: '/' },
              { name: 'Blog', path: '/blog' },
              { name: catName, path: `/blog/category/${catInfo?.slug ?? catSlug}` },
            ]),
            {
              '@type': 'ItemList',
              '@id': `${canonical}#posts`,
              name: `${catName} Blog Posts`,
              numberOfItems: catPosts.length,
              itemListElement: catPosts.slice(0, 12).map((p, idx) => ({
                '@type': 'ListItem',
                position: idx + 1,
                name: p.title,
                url: toAbsolutePageUrl(normalizedOrigin, `/blog/${p.slug}`),
              })),
            },
          ],
        },
      };
    }
  }

  if (segs[0] === 'blog' && segs.length === 2) {
    const blogPost = getBlogPostBySlug(segs[1]);
    if (blogPost) {
      const canonical = toAbsolutePageUrl(normalizedOrigin, `/blog/${blogPost.slug}`);
      const ogImage = toAbsoluteUrl(normalizedOrigin, blogPost.image);
      const seoTitle = blogPost.title.includes(SITE_NAME)
        ? blogPost.title
        : `${blogPost.title} | ${SITE_NAME}`;
      return {
        title: seoTitle,
        description: blogPost.excerpt,
        canonical,
        robots: 'follow, index, max-snippet:-1, max-video-preview:-1, max-image-preview:large',
        ogType: 'article',
        ogImage,
        ogImageAlt: blogPost.imageAlt || blogPost.title,
        statusCode: 200,
        jsonLd: {
          '@context': 'https://schema.org',
          '@graph': [
            ...buildOrgAndWebsiteNodes(normalizedOrigin),
            {
              '@type': 'WebPage',
              '@id': `${canonical}#webpage`,
              url: canonical,
              name: seoTitle,
              description: blogPost.excerpt,
              isPartOf: { '@id': `${normalizedOrigin}/#website` },
              breadcrumb: { '@id': `${canonical}#breadcrumb` },
              datePublished: blogPost.isoDate,
              dateModified: blogPost.isoModified,
              inLanguage: 'en-US',
            },
            buildBreadcrumbNode(normalizedOrigin, canonical, [
              { name: 'Home', path: '/' },
              { name: 'Blog', path: '/blog' },
              { name: blogPost.categoryLabel, path: `/blog/category/${blogPost.category}` },
              { name: blogPost.title, path: `/blog/${blogPost.slug}` },
            ]),
            {
              '@type': 'BlogPosting',
              '@id': `${canonical}#article`,
              mainEntityOfPage: { '@id': `${canonical}#webpage` },
              headline: blogPost.title,
              description: blogPost.excerpt,
              image: {
                '@type': 'ImageObject',
                url: ogImage,
              },
              articleSection: blogPost.categoryLabel,
              datePublished: blogPost.isoDate,
              dateModified: blogPost.isoModified,
              author: {
                '@type': 'Person',
                name: blogPost.author,
                url: toAbsolutePageUrl(normalizedOrigin, '/blog/our-authors'),
              },
              publisher: { '@id': `${normalizedOrigin}/#organization` },
              inLanguage: 'en-US',
            },
          ],
        },
      };
    }
  }

  // 6. Static Core, Legal, Tour, Blog & Utility Pages
  const staticMeta = STATIC_PAGE_SEO[lowerPath];
  if (staticMeta) {
    const canonical = toAbsolutePageUrl(normalizedOrigin, lowerPath);
    const ogImage = toAbsoluteUrl(normalizedOrigin, staticMeta.image ?? '/images/hero-grilld.jpg');
    const graph: Record<string, unknown>[] = [
      ...buildOrgAndWebsiteNodes(normalizedOrigin),
      {
        '@type': staticMeta.pageType ?? 'WebPage',
        '@id': `${canonical}#webpage`,
        url: canonical,
        name: staticMeta.title,
        description: staticMeta.description,
        isPartOf: { '@id': `${normalizedOrigin}/#website` },
        breadcrumb: { '@id': `${canonical}#breadcrumb` },
        inLanguage: 'en-US',
      },
      buildBreadcrumbNode(
        normalizedOrigin,
        canonical,
        lowerPath === '/'
          ? [{ name: 'Home', path: '/' }]
          : [
              { name: 'Home', path: '/' },
              { name: staticMeta.breadcrumbLabel, path: lowerPath },
            ],
      ),
    ];

    // Add FAQPage schema to /discounts hub
    if (lowerPath === '/discounts') {
      graph.push({
        '@type': 'FAQPage',
        '@id': `${canonical}#faq`,
        mainEntity: DISCOUNT_FAQS.map((f) => ({
          '@type': 'Question',
          name: f.q,
          acceptedAnswer: { '@type': 'Answer', text: f.a },
        })),
      });
    }

    // Add BlogPosting items on /blog
    if (lowerPath === '/blog') {
      graph.push({
        '@type': 'ItemList',
        '@id': `${canonical}#posts`,
        name: 'Student Wow Deals Blog Articles',
        numberOfItems: BLOG_POSTS.length,
        itemListElement: BLOG_POSTS.slice(0, 12).map((post, idx) => ({
          '@type': 'ListItem',
          position: idx + 1,
          url: toAbsolutePageUrl(normalizedOrigin, `/blog/${post.slug}`),
          item: {
            '@type': 'BlogPosting',
            headline: post.title,
            description: post.excerpt,
            url: toAbsolutePageUrl(normalizedOrigin, `/blog/${post.slug}`),
            datePublished: post.isoDate,
            dateModified: post.isoModified,
            image: toAbsoluteUrl(normalizedOrigin, post.image),
            author: { '@type': 'Person', name: post.author },
            publisher: { '@id': `${normalizedOrigin}/#organization` },
          },
        })),
      });
    }

    // Add TouristTrip + Offer schema on dedicated student tour pages
    const tourPrices: Record<string, number> = {
      '/great-barrier-reef-tour': 389,
      '/moreton-island-2-day-tour': 279,
      '/fraser-island-tour': 329,
    };
    if (tourPrices[lowerPath]) {
      graph.push({
        '@type': 'TouristTrip',
        '@id': `${canonical}#tour`,
        name: staticMeta.breadcrumbLabel,
        description: staticMeta.description,
        touristType: 'Students',
        image: ogImage,
        offers: {
          '@type': 'Offer',
          price: String(tourPrices[lowerPath]),
          priceCurrency: 'AUD',
          availability: 'https://schema.org/InStock',
          url: canonical,
        },
      });
    }

    // Add ItemList counts on /local-deals & /uk & /brands
    if (lowerPath === '/local-deals') {
      const sampleLocal = getAllLocalDeals().slice(0, 10);
      graph.push({
        '@type': 'ItemList',
        '@id': `${canonical}#local-list`,
        name: 'Local Student Deals',
        itemListElement: sampleLocal.map((item, idx) => ({
          '@type': 'ListItem',
          position: idx + 1,
          name: item.title,
          url: toAbsolutePageUrl(normalizedOrigin, item.path),
        })),
      });
    }

    return {
      title: staticMeta.title,
      description: staticMeta.description,
      canonical,
      robots:
        staticMeta.robots ??
        'follow, index, max-snippet:-1, max-video-preview:-1, max-image-preview:large',
      ogType: staticMeta.ogType ?? 'website',
      ogImage,
      ogImageAlt: staticMeta.title,
      statusCode: 200,
      hreflangs: lowerPath === '/' ? buildCountryHreflangs(normalizedOrigin) : undefined,
      jsonLd: {
        '@context': 'https://schema.org',
        '@graph': graph,
      },
    };
  }

  // 7. True 404 Not Found
  const canonical = toAbsolutePageUrl(normalizedOrigin, cleanPath);
  return {
    title: 'Page Not Found | Student Wow Deals',
    description:
      'The page you are looking for could not be found. Browse 950+ verified student discounts on Student Wow Deals.',
    canonical,
    robots: 'noindex, follow',
    ogType: 'website',
    ogImage: `${normalizedOrigin}/images/hero-grilld.jpg`,
    ogImageAlt: SITE_NAME,
    statusCode: 404,
    jsonLd: {
      '@context': 'https://schema.org',
      '@graph': buildOrgAndWebsiteNodes(normalizedOrigin),
    },
  };
}

export function getIndexableSitemapCount(): number {
  return getAllOnlineDeals().length + getAllLocalDeals().length + getAllUkDeals().length;
}
