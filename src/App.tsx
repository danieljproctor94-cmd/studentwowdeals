import { Component, lazy, Suspense, useEffect, type ErrorInfo, type ReactNode } from 'react';
import { BrowserRouter, Navigate, Route, Routes, useLocation, useNavigate, useParams } from 'react-router-dom';
import { AppProvider, useApp } from './context/AppContext';
import { Navbar } from './components/Navbar';
import { GeoCountryBanner } from './components/GeoCountryBanner';
import { Footer } from './components/Footer';
import { DealModal } from './components/DealModal';
import { ToastContainer } from './components/ToastContainer';
import { RouteSeo } from './components/RouteSeo';
import { isPolishPathname, localizePath } from './lib/i18n';
import {
  CATEGORY_ROUTE_SLUGS,
  getCountryPath,
  LEGACY_CATEGORY_REDIRECTS,
} from './lib/routes';

const HomePage = lazy(() => import('./pages/HomePage'));
const DealsPage = lazy(() => import('./pages/DealsPage'));
const DealDetailPage = lazy(() => import('./pages/DealDetailPage'));
const LocalDealsPage = lazy(() => import('./pages/LocalDealsPage'));
const BrandsPage = lazy(() => import('./pages/BrandsPage'));
const BlogPage = lazy(() => import('./pages/BlogPage'));
const BlogPostPage = lazy(() => import('./pages/BlogPostPage'));
const AccommodationPage = lazy(() => import('./pages/AccommodationPage'));
const AboutUsPage = lazy(() => import('./pages/AboutUsPage'));
const HowItWorksPage = lazy(() => import('./pages/HowItWorksPage'));
const AdvertisePage = lazy(() => import('./pages/AdvertisePage'));
const AddListingPage = lazy(() => import('./pages/AddListingPage'));
const AppDownloadPage = lazy(() => import('./pages/AppDownloadPage'));
const ContactPage = lazy(() => import('./pages/ContactPage'));
const CountryListPage = lazy(() => import('./pages/CountryListPage'));
const LoginPage = lazy(() => import('./pages/LoginPage'));
const AdminPage = lazy(() => import('./pages/AdminPage'));
const AdminUsersPage = lazy(() => import('./pages/AdminUsersPage'));
const LeadsDashboardPage = lazy(() => import('./pages/LeadsDashboardPage'));
const VerifyPage = lazy(() => import('./pages/VerifyPage'));
const VerifyStudentEmailCallbackPage = lazy(
  () => import('./pages/VerifyStudentEmailCallbackPage'),
);
const StudentPortalPage = lazy(() => import('./pages/StudentPortalPage'));
const BusinessPortalPage = lazy(() => import('./pages/BusinessPortalPage'));
const SavedPage = lazy(() => import('./pages/SavedPage'));
const LegalPage = lazy(() => import('./pages/LegalPage'));
const NotFoundPage = lazy(() => import('./pages/NotFoundPage'));

const BrisbaneDealsPage = lazy(() =>
  import('./pages/SpecialPages').then((m) => ({ default: m.BrisbaneDealsPage })),
);
const TravelToursPage = lazy(() =>
  import('./pages/SpecialPages').then((m) => ({ default: m.TravelToursPage })),
);
const ShopPage = lazy(() =>
  import('./pages/SpecialPages').then((m) => ({ default: m.ShopPage })),
);
const CartPage = lazy(() =>
  import('./pages/SpecialPages').then((m) => ({ default: m.CartPage })),
);
const PostTextbooksPage = lazy(() =>
  import('./pages/SpecialPages').then((m) => ({ default: m.PostTextbooksPage })),
);

function ScrollToTop() {
  const { pathname } = useLocation();
  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior });
  }, [pathname]);
  return null;
}

function TrailingSlashEnforcer() {
  const { pathname, search, hash } = useLocation();
  const navigate = useNavigate();
  useEffect(() => {
    if (pathname !== '/' && !pathname.endsWith('/') && !/\.[a-z0-9]{1,8}$/i.test(pathname)) {
      navigate(`${pathname}/${search}${hash}`, { replace: true });
    }
  }, [pathname, search, hash, navigate]);
  return null;
}

function LocaleDocumentSync() {
  const { pathname } = useLocation();
  const { countryCode, setCountryCode } = useApp();
  const isPl = isPolishPathname(pathname);

  useEffect(() => {
    document.documentElement.lang = isPl ? 'pl' : 'en';
  }, [isPl]);

  useEffect(() => {
    if (isPl && countryCode !== 'PL') {
      setCountryCode('PL');
    }
  }, [isPl, countryCode, setCountryCode]);

  return null;
}

function PolishBlogRedirect() {
  const { pathname, search, hash } = useLocation();
  const englishPath = pathname.replace(/^\/pl(?=\/blog(?:\/|$))/i, '') || '/blog/';
  return <Navigate to={`${englishPath}${search}${hash}`} replace />;
}

// Dispatches /discounts/:slug between category pages (/discounts/fashion, /discounts/food-drink, etc.)
// and all 809 individual online brand deal pages (/discounts/asos-student-discount-code, etc.)
function DiscountsSlugRoute() {
  const { slug } = useParams<{ slug?: string }>();
  const { pathname } = useLocation();
  const locale = isPolishPathname(pathname) ? 'pl' : 'en';
  const key = (slug ?? '').toLowerCase();

  if (LEGACY_CATEGORY_REDIRECTS[key]) {
    return <Navigate to={localizePath(LEGACY_CATEGORY_REDIRECTS[key], locale)} replace />;
  }
  if (CATEGORY_ROUTE_SLUGS.has(key)) {
    return <DealsPage forcedCategory={key} />;
  }
  return <DealDetailPage kind="online" />;
}

// Redirects legacy /country/:code URLs to canonical studentwowdeals.com sitemap slugs (/au, /uk, /descuento-estudiantes, /studierabatter, etc.)
function CountryLegacyRedirect() {
  const { code } = useParams<{ code?: string }>();
  return <Navigate to={getCountryPath(code ?? '')} replace />;
}

function PageSkeleton() {
  return (
    <div className="mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:px-8">
      <div className="h-8 w-56 animate-pulse rounded-[8px] bg-slate-200 dark:bg-purple-950/60" />
      <div className="mt-6 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
        {Array.from({ length: 6 }).map((_, i) => (
          <div
            key={i}
            className="h-64 animate-pulse rounded-[9px] border border-slate-200 bg-white dark:border-purple-900/50 dark:bg-[#1B1226]"
          />
        ))}
      </div>
    </div>
  );
}

class AppErrorBoundary extends Component<
  { children: ReactNode },
  { hasError: boolean; isChunkError: boolean }
> {
  state = { hasError: false, isChunkError: false };

  static getDerivedStateFromError(error: unknown) {
    const msg = error instanceof Error ? error.message : String(error ?? '');
    const isChunkError =
      /Failed to fetch dynamically imported module|Importing a module script failed|Loading chunk|MIME type/i.test(
        msg,
      );
    return { hasError: true, isChunkError };
  }

  componentDidCatch(error: Error, _info: ErrorInfo) {
    const isChunkError =
      /Failed to fetch dynamically imported module|Importing a module script failed|Loading chunk|MIME type/i.test(
        error?.message ?? '',
      );
    if (isChunkError) {
      try {
        const last = Number(sessionStorage.getItem('swd_chunk_reload_at') || '0');
        if (Date.now() - last >= 15_000) {
          sessionStorage.setItem('swd_chunk_reload_at', String(Date.now()));
          window.location.reload();
        }
      } catch {
        window.location.reload();
      }
    }
  }

  render() {
    if (!this.state.hasError) return this.props.children;
    return (
      <div className="flex min-h-screen flex-col items-center justify-center bg-[#FAFAFC] px-4 text-center dark:bg-[#0D0814]">
        <div className="max-w-md rounded-2xl border border-slate-200 bg-white p-8 shadow-sm dark:border-purple-900/50 dark:bg-[#1B1226]">
          <h1 className="text-xl font-bold text-[#020202] dark:text-white">
            {this.state.isChunkError ? 'App updated — refreshing' : 'Something went wrong'}
          </h1>
          <p className="mt-2 text-sm text-[#3F3F3F] dark:text-slate-300">
            {this.state.isChunkError
              ? 'A newer version of Student Wow Deals just went live. Click below to load the latest version.'
              : 'Please reload the page to continue browsing student deals.'}
          </p>
          <button
            type="button"
            onClick={() => window.location.reload()}
            className="mt-5 inline-flex items-center justify-center rounded-lg bg-[#741FA2] px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-[#5D1785] cursor-pointer"
          >
            Reload Page
          </button>
        </div>
      </div>
    );
  }
}

export default function App() {
  return (
    <AppErrorBoundary>
      <AppProvider>
      <BrowserRouter>
        <TrailingSlashEnforcer />
        <LocaleDocumentSync />
        <ScrollToTop />
        <RouteSeo />
        <div className="flex min-h-screen flex-col">
          <Navbar />
          <GeoCountryBanner />
          <main className="flex-1">
            <Suspense fallback={<PageSkeleton />}>
              <Routes>
                <Route path="/" element={<HomePage />} />

                {/* Discounts Hub, Categories & All 809 Online Brand Deal Pages */}
                <Route path="/discounts" element={<DealsPage />} />
                <Route path="/discounts/:slug" element={<DiscountsSlugRoute />} />
                <Route path="/deals" element={<Navigate to="/discounts" replace />} />
                <Route path="/deals/:slug" element={<DiscountsSlugRoute />} />

                {/* All 137 Local In-Store Deal Pages */}
                <Route path="/discount/:slug" element={<DealDetailPage kind="local" />} />

                {/* Canonical Country Pages + Country-Specific Deal Pages */}
                <Route path="/uk" element={<CountryListPage forcedCode="uk" />} />
                <Route path="/uk/:slug" element={<DealDetailPage kind="uk" />} />
                <Route path="/au" element={<CountryListPage forcedCode="au" />} />
                <Route path="/au/:slug" element={<DealDetailPage kind="au" />} />
                <Route path="/descuento-estudiantes" element={<CountryListPage forcedCode="es" />} />
                <Route path="/descuento-estudiantes/:slug" element={<DealDetailPage kind="es" />} />
                <Route path="/studierabatter" element={<CountryListPage forcedCode="dk" />} />
                <Route path="/studierabatter/:slug" element={<DealDetailPage kind="dk" />} />
                <Route path="/nz" element={<CountryListPage forcedCode="nz" />} />
                <Route path="/nz/:slug" element={<DealDetailPage kind="nz" />} />
                <Route path="/us" element={<CountryListPage forcedCode="us" />} />
                <Route path="/us/:slug" element={<DealDetailPage kind="us" />} />
                <Route path="/ca" element={<CountryListPage forcedCode="ca" />} />
                <Route path="/ca/:slug" element={<DealDetailPage kind="ca" />} />
                <Route path="/fr" element={<CountryListPage forcedCode="fr" />} />
                <Route path="/fr/:slug" element={<DealDetailPage kind="fr" />} />
                <Route path="/th" element={<CountryListPage forcedCode="th" />} />
                <Route path="/th/:slug" element={<DealDetailPage kind="th" />} />
                <Route path="/country-list" element={<CountryListPage />} />
                <Route path="/country/:code" element={<CountryLegacyRedirect />} />

                {/* Full Polish Site Prefix (/pl/...) — Blogs always redirect to English /blog/ */}
                <Route path="/pl" element={<HomePage />} />
                <Route path="/pl/discounts" element={<DealsPage />} />
                <Route path="/pl/discounts/:slug" element={<DiscountsSlugRoute />} />
                <Route path="/pl/deals" element={<Navigate to="/pl/discounts/" replace />} />
                <Route path="/pl/deals/:slug" element={<DiscountsSlugRoute />} />
                <Route path="/pl/discount/:slug" element={<DealDetailPage kind="local" />} />
                <Route path="/pl/local-deals" element={<LocalDealsPage />} />
                <Route path="/pl/listings" element={<LocalDealsPage />} />
                <Route path="/pl/brands" element={<BrandsPage />} />
                <Route path="/pl/country-list" element={<CountryListPage />} />
                <Route path="/pl/student-accommodation" element={<AccommodationPage />} />
                <Route path="/pl/how-it-works" element={<HowItWorksPage />} />
                <Route path="/pl/about-us" element={<AboutUsPage />} />
                <Route path="/pl/advertise" element={<AdvertisePage />} />
                <Route path="/pl/add-listing" element={<AddListingPage />} />
                <Route path="/pl/student-wow-deals-app" element={<AppDownloadPage />} />
                <Route path="/pl/contact" element={<ContactPage />} />
                <Route path="/pl/jasper-ai" element={<DealDetailPage kind="jasper" />} />
                <Route path="/pl/post-textbooks" element={<PostTextbooksPage />} />
                <Route path="/pl/shop" element={<ShopPage />} />
                <Route path="/pl/cart" element={<CartPage />} />
                <Route path="/pl/login" element={<LoginPage />} />
                <Route path="/pl/join-now" element={<VerifyPage />} />
                <Route path="/pl/verify" element={<VerifyPage />} />
                <Route
                  path="/pl/verify-student-email"
                  element={<VerifyStudentEmailCallbackPage />}
                />
                <Route path="/pl/student-portal" element={<StudentPortalPage />} />
                <Route path="/pl/portal" element={<StudentPortalPage />} />
                <Route path="/pl/dashboard" element={<StudentPortalPage />} />
                <Route
                  path="/pl/wow-id"
                  element={<Navigate to="/pl/student-portal/?tab=wow-id" replace />}
                />
                <Route path="/pl/saved" element={<SavedPage />} />
                <Route path="/pl/my-account" element={<SavedPage />} />
                <Route path="/pl/terms-and-conditions" element={<LegalPage mode="terms" />} />
                <Route path="/pl/privacy-policy" element={<LegalPage mode="privacy" />} />
                <Route path="/pl/sitemap" element={<LegalPage mode="sitemap" />} />
                <Route path="/pl/blog" element={<PolishBlogRedirect />} />
                <Route path="/pl/blog/*" element={<PolishBlogRedirect />} />
                <Route path="/pl/:slug" element={<DealDetailPage kind="pl" />} />

                {/* Local Map, Listings & City Hubs */}
                <Route path="/local-deals" element={<LocalDealsPage />} />
                <Route path="/listings" element={<LocalDealsPage />} />
                <Route path="/brisbane-student-discounts" element={<BrisbaneDealsPage />} />

                {/* Student Travel Tours, Shop, Textbooks & Special Promo Pages */}
                <Route path="/student-travel-tours" element={<TravelToursPage />} />
                <Route
                  path="/great-barrier-reef-tour"
                  element={<TravelToursPage tourSlug="great-barrier-reef-tour" />}
                />
                <Route
                  path="/moreton-island-2-day-tour"
                  element={<TravelToursPage tourSlug="moreton-island-2-day-tour" />}
                />
                <Route
                  path="/fraser-island-tour"
                  element={<TravelToursPage tourSlug="fraser-island-tour" />}
                />
                <Route path="/jasper-ai" element={<DealDetailPage kind="jasper" />} />
                <Route path="/post-textbooks" element={<PostTextbooksPage />} />
                <Route path="/shop" element={<ShopPage />} />
                <Route path="/cart" element={<CartPage />} />

                {/* Brands, Blog & Core Pages */}
                <Route path="/brands" element={<BrandsPage />} />
                <Route path="/blog" element={<BlogPage />} />
                <Route path="/blog/category/:category" element={<BlogPage />} />
                <Route path="/blog/:slug" element={<BlogPostPage />} />
                <Route path="/student-accommodation" element={<AccommodationPage />} />
                <Route path="/how-it-works" element={<HowItWorksPage />} />
                <Route path="/about-us" element={<AboutUsPage />} />
                <Route path="/advertise" element={<AdvertisePage />} />
                <Route path="/add-listing" element={<AddListingPage />} />
                <Route path="/student-wow-deals-app" element={<AppDownloadPage />} />
                <Route path="/contact" element={<ContactPage />} />

                {/* Auth & Account */}
                <Route path="/login" element={<LoginPage />} />
                <Route path="/student-portal" element={<StudentPortalPage />} />
                <Route path="/portal" element={<StudentPortalPage />} />
                <Route path="/dashboard" element={<StudentPortalPage />} />
                <Route path="/wow-id" element={<Navigate to="/student-portal?tab=wow-id" replace />} />
                <Route path="/business" element={<BusinessPortalPage mode="dashboard" />} />
                <Route path="/business-portal" element={<BusinessPortalPage mode="dashboard" />} />
                <Route path="/business/login" element={<BusinessPortalPage mode="login" />} />
                <Route path="/admin/login" element={<AdminPage mode="login" />} />
                <Route path="/admin/leads" element={<LeadsDashboardPage />} />
                <Route path="/admin/users" element={<AdminUsersPage />} />
                <Route path="/admin" element={<AdminPage mode="dashboard" />} />
                <Route path="/join-now" element={<VerifyPage />} />
                <Route path="/verify" element={<VerifyPage />} />
                <Route
                  path="/verify-student-email"
                  element={<VerifyStudentEmailCallbackPage />}
                />
                <Route path="/saved" element={<SavedPage />} />
                <Route path="/my-account" element={<SavedPage />} />

                {/* Legal & Full Sitemap */}
                <Route path="/terms-and-conditions" element={<LegalPage mode="terms" />} />
                <Route path="/privacy-policy" element={<LegalPage mode="privacy" />} />
                <Route path="/sitemap" element={<LegalPage mode="sitemap" />} />

                <Route path="*" element={<NotFoundPage />} />
              </Routes>
            </Suspense>
          </main>
          <Footer />
        </div>
        <DealModal />
        <ToastContainer />
      </BrowserRouter>
    </AppProvider>
    </AppErrorBoundary>
  );
}
