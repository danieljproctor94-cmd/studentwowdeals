import { lazy, Suspense, useEffect } from 'react';
import { BrowserRouter, Route, Routes, useLocation } from 'react-router-dom';
import { AppProvider } from './context/AppContext';
import { Navbar } from './components/Navbar';
import { Footer } from './components/Footer';
import { DealModal } from './components/DealModal';
import { ToastContainer } from './components/ToastContainer';

const HomePage = lazy(() => import('./pages/HomePage'));
const DealsPage = lazy(() => import('./pages/DealsPage'));
const LocalDealsPage = lazy(() => import('./pages/LocalDealsPage'));
const BrandsPage = lazy(() => import('./pages/BrandsPage'));
const BlogPage = lazy(() => import('./pages/BlogPage'));
const AccommodationPage = lazy(() => import('./pages/AccommodationPage'));
const AboutUsPage = lazy(() => import('./pages/AboutUsPage'));
const HowItWorksPage = lazy(() => import('./pages/HowItWorksPage'));
const AdvertisePage = lazy(() => import('./pages/AdvertisePage'));
const AddListingPage = lazy(() => import('./pages/AddListingPage'));
const AppDownloadPage = lazy(() => import('./pages/AppDownloadPage'));
const ContactPage = lazy(() => import('./pages/ContactPage'));
const CountryListPage = lazy(() => import('./pages/CountryListPage'));
const LoginPage = lazy(() => import('./pages/LoginPage'));
const VerifyPage = lazy(() => import('./pages/VerifyPage'));
const SavedPage = lazy(() => import('./pages/SavedPage'));
const LegalPage = lazy(() => import('./pages/LegalPage'));
const NotFoundPage = lazy(() => import('./pages/NotFoundPage'));

function ScrollToTop() {
  const { pathname } = useLocation();
  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior });
  }, [pathname]);
  return null;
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

export default function App() {
  return (
    <AppProvider>
      <BrowserRouter>
        <ScrollToTop />
        <div className="flex min-h-screen flex-col">
          <Navbar />
          <main className="flex-1">
            <Suspense fallback={<PageSkeleton />}>
              <Routes>
                <Route path="/" element={<HomePage />} />
                <Route path="/local-deals" element={<LocalDealsPage />} />
                <Route path="/discounts" element={<DealsPage />} />
                <Route path="/discounts/:category" element={<DealsPage />} />
                <Route path="/deals" element={<DealsPage />} />
                <Route path="/deals/:category" element={<DealsPage />} />
                <Route path="/brands" element={<BrandsPage />} />
                <Route path="/blog" element={<BlogPage />} />
                <Route path="/blog/category/:category" element={<BlogPage />} />
                <Route path="/student-accommodation" element={<AccommodationPage />} />
                <Route path="/how-it-works" element={<HowItWorksPage />} />
                <Route path="/about-us" element={<AboutUsPage />} />
                <Route path="/advertise" element={<AdvertisePage />} />
                <Route path="/add-listing" element={<AddListingPage />} />
                <Route path="/student-wow-deals-app" element={<AppDownloadPage />} />
                <Route path="/contact" element={<ContactPage />} />
                <Route path="/country-list" element={<CountryListPage />} />
                <Route path="/country/:code" element={<CountryListPage />} />
                <Route path="/login" element={<LoginPage />} />
                <Route path="/join-now" element={<VerifyPage />} />
                <Route path="/verify" element={<VerifyPage />} />
                <Route path="/saved" element={<SavedPage />} />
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
  );
}
