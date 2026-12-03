import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  BookOpen,
  Calendar,
  CheckCircle2,
  ChevronRight,
  Compass,
  MapPin,
  ShoppingBag,
  ShoppingCart,
  Trash2,
  Users,
} from 'lucide-react';
import { getAllLocalDeals } from '../data/sitemapCatalog';
import { PartnerLogo } from '../components/PartnerLogo';
import { useApp } from '../context/AppContext';

// Lightweight local cart for Student Travel Tours & Shop (/shop & /cart)
interface CartItem {
  id: string;
  title: string;
  price: number;
  qty: number;
  path: string;
  image: string;
}

const CART_STORAGE_KEY = 'swd_student_cart_v1';

function readCart(): CartItem[] {
  try {
    const raw = localStorage.getItem(CART_STORAGE_KEY);
    return raw ? (JSON.parse(raw) as CartItem[]) : [];
  } catch {
    return [];
  }
}

function writeCart(items: CartItem[]) {
  try {
    localStorage.setItem(CART_STORAGE_KEY, JSON.stringify(items));
  } catch {
    // ignore
  }
}

interface TourDetail {
  slug: string;
  path: string;
  title: string;
  subtitle: string;
  duration: string;
  departure: string;
  price: number;
  regularPrice: number;
  image: string;
  highlights: string[];
  inclusions: string[];
}

export const STUDENT_TOURS: TourDetail[] = [
  {
    slug: 'great-barrier-reef-tour',
    path: '/great-barrier-reef-tour',
    title: 'Great Barrier Reef Student Tour',
    subtitle: 'Snorkel crystal-clear coral reefs, spot sea turtles, and sail tropical islands at exclusive student rates.',
    duration: '3 Days / 2 Nights',
    departure: 'Brisbane & Sunshine Coast Transfers Available',
    price: 389,
    regularPrice: 485,
    image: '/images/country-au.jpg',
    highlights: [
      'Guided snorkelling across outer Great Barrier Reef coral gardens',
      'All snorkel gear, wetsuit/stinger suit & reef levies included',
      'Student group vibes with sunset deck sessions',
    ],
    inclusions: [
      '2 nights island / vessel accommodation',
      'Freshly prepared meals & reef snacks',
      'Marine biologist reef briefing',
      'Student Wow Deals exclusive discount applied',
    ],
  },
  {
    slug: 'moreton-island-2-day-tour',
    path: '/moreton-island-2-day-tour',
    title: 'Moreton Island 2 Day Tour',
    subtitle: 'Kayak transparent boats over the Tangalooma Wrecks, sandboard giant dunes, and camp by the beach.',
    duration: '2 Days / 1 Night',
    departure: 'Brisbane & Gold Coast',
    price: 279,
    regularPrice: 349,
    image: '/images/local-auszoo-cover.jpg',
    highlights: [
      'Transparent kayak & snorkel tour of the iconic Tangalooma Wrecks',
      'Sand tobogganing down 200ft coastal desert dunes',
      '4WD beach driving and beachfront sunset hangout',
    ],
    inclusions: [
      'Return ferry transfers from Brisbane',
      'Beachfront glamping/cabin stay',
      'Guided snorkel, kayak & sandboarding gear',
      'Breakfast, lunch & BBQ dinner included',
    ],
  },
  {
    slug: 'fraser-island-tour',
    path: '/fraser-island-tour',
    title: 'Fraser Island (K’gari) Student Tour',
    subtitle: 'Explore the world’s largest sand island — swim in Lake McKenzie, float Eli Creek & cruise 75 Mile Beach.',
    duration: '2–3 Days Eco 4WD Adventure',
    departure: 'Sunshine Coast (Noosa) & Rainbow Beach',
    price: 329,
    regularPrice: 419,
    image: '/images/blog-europe.avif',
    highlights: [
      'Swim in the crystal-clear silica waters of Lake McKenzie',
      'Float down Eli Creek & visit the Maheno Shipwreck',
      'Guided 4WD tag-along adventure with fellow uni students',
    ],
    inclusions: [
      'Return ferry & national park permits',
      'Eco camp accommodation & all meals',
      'Experienced local K’gari tour guide',
      'Exclusive Student Wow Deals booking rate',
    ],
  },
];

export function BrisbaneDealsPage() {
  const brisbaneDeals = getAllLocalDeals().filter(
    (d) =>
      d.location?.toLowerCase().includes('brisbane') ||
      /(brisbane|toowong|chermside|toombul|fortitude|albert-street|taringa|new-farm|cannon-hill|queens-st|grilld|subway|australia-zoo)/i.test(
        d.slug,
      ),
  );

  useEffect(() => {
    document.title = 'Brisbane Student Discounts | Student Wow Deals';
  }, []);

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
      <div className="swd-hero-shadow overflow-hidden rounded-[12px] bg-white dark:border dark:border-purple-900/50 dark:bg-[#1B1226]">
        <div className="grid items-center lg:grid-cols-12">
          <div className="p-8 sm:p-10 lg:col-span-7">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-[#741FA2]/10 px-3 py-1 text-xs font-bold uppercase tracking-wider text-[#741FA2] dark:text-purple-200">
              <MapPin className="h-3.5 w-3.5" />
              Brisbane, QLD
            </span>
            <h1 className="mt-3 text-3xl font-bold text-[#020202] sm:text-4xl dark:text-white">
              Brisbane Student Discounts
            </h1>
            <p className="mt-3 text-[15px] leading-relaxed text-[#3F3F3F] dark:text-slate-300">
              Verified local in-store student deals for UQ, QUT, Griffith, and Brisbane TAFE students — from Toowong &amp; Fortitude Valley eats to Chermside cinemas and weekend tours.
            </p>
            <div className="mt-6 flex flex-wrap gap-3">
              <Link
                to="/local-deals"
                className="inline-flex items-center gap-2 rounded-full bg-[#741FA2] px-6 py-2.5 text-sm font-semibold text-white transition hover:bg-[#54366D]"
              >
                <MapPin className="h-4 w-4" />
                Open Brisbane Map
              </Link>
              <Link
                to="/student-travel-tours"
                className="inline-flex items-center gap-2 rounded-full border border-[#741FA2]/30 px-6 py-2.5 text-sm font-semibold text-[#741FA2] transition hover:bg-[#741FA2]/5 dark:text-purple-200"
              >
                Student Travel Tours
              </Link>
            </div>
          </div>
          <div className="h-56 lg:col-span-5 lg:h-full">
            <img
              src="/images/country-au.jpg"
              alt="Brisbane Student Discounts"
              className="h-full w-full object-cover"
            />
          </div>
        </div>
      </div>

      <h2 className="mt-10 text-xl font-bold text-[#020202] dark:text-white">
        Local Brisbane &amp; SEQ Student Deals ({brisbaneDeals.length})
      </h2>
      <div className="mt-5 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {brisbaneDeals.map((deal) => (
          <Link
            key={deal.path}
            to={deal.path}
            className="swd-card-shadow group flex items-center gap-4 rounded-[9px] border border-white bg-white p-4 transition hover:-translate-y-0.5 hover:border-[#741FA2]/40 dark:border-purple-900/50 dark:bg-[#1B1226]"
          >
            <PartnerLogo name={deal.brand} sizeClass="h-12 w-12" paddingClass="p-1.5" />
            <div className="min-w-0 flex-1">
              <span className="inline-block rounded-full bg-[#741FA2]/10 px-2 py-0.5 text-[11px] font-semibold text-[#741FA2] dark:text-purple-200">
                {deal.discountBadge}
              </span>
              <h3 className="mt-1 truncate text-sm font-bold text-[#020202] group-hover:text-[#741FA2] dark:text-white">
                {deal.title}
              </h3>
              <p className="mt-0.5 text-xs text-[#3F3F3F] dark:text-slate-400">{deal.location}</p>
            </div>
            <ChevronRight className="h-4 w-4 shrink-0 text-slate-400 group-hover:text-[#741FA2]" />
          </Link>
        ))}
      </div>
    </div>
  );
}

export function TravelToursPage({ tourSlug }: { tourSlug?: string }) {
  const { pushToast } = useApp();
  const activeTour = tourSlug ? STUDENT_TOURS.find((t) => t.slug === tourSlug) : undefined;

  useEffect(() => {
    document.title = activeTour
      ? `${activeTour.title} | Student Wow Deals`
      : 'Student Travel Tours Sunshine Coast & Brisbane | Student Wow Deals';
  }, [activeTour]);

  const handleAddToCart = (tour: TourDetail) => {
    const cart = readCart();
    const existing = cart.find((i) => i.id === tour.slug);
    if (existing) {
      existing.qty += 1;
    } else {
      cart.push({
        id: tour.slug,
        title: tour.title,
        price: tour.price,
        qty: 1,
        path: tour.path,
        image: tour.image,
      });
    }
    writeCart(cart);
    pushToast({ title: `Added ${tour.title} to your student cart!`, variant: 'success' });
  };

  if (activeTour) {
    return (
      <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6 lg:px-8">
        <Link
          to="/student-travel-tours"
          className="text-xs font-semibold text-[#741FA2] hover:underline dark:text-purple-300"
        >
          &larr; All Student Travel Tours
        </Link>

        <div className="swd-hero-shadow mt-4 overflow-hidden rounded-[12px] bg-white dark:border dark:border-purple-900/50 dark:bg-[#1B1226]">
          <div className="relative h-64 w-full sm:h-80">
            <img
              src={activeTour.image}
              alt={activeTour.title}
              className="h-full w-full object-cover"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-black/65 via-black/20 to-transparent" />
            <div className="absolute bottom-6 left-6 right-6 text-white">
              <span className="inline-flex items-center gap-1.5 rounded-full bg-[#741FA2] px-3 py-1 text-xs font-bold">
                <Compass className="h-3.5 w-3.5" />
                Student Exclusive Rate
              </span>
              <h1 className="mt-2 text-3xl font-bold sm:text-4xl">{activeTour.title}</h1>
            </div>
          </div>

          <div className="grid gap-8 p-6 sm:p-8 lg:grid-cols-12">
            <div className="space-y-6 lg:col-span-8">
              <p className="text-[15px] leading-relaxed text-[#181818] dark:text-slate-200">
                {activeTour.subtitle}
              </p>

              <div className="flex flex-wrap gap-4 text-sm text-[#3F3F3F] dark:text-slate-300">
                <span className="inline-flex items-center gap-1.5 rounded-full bg-slate-100 px-3.5 py-1.5 font-medium dark:bg-purple-950/60">
                  <Calendar className="h-4 w-4 text-[#741FA2]" />
                  {activeTour.duration}
                </span>
                <span className="inline-flex items-center gap-1.5 rounded-full bg-slate-100 px-3.5 py-1.5 font-medium dark:bg-purple-950/60">
                  <MapPin className="h-4 w-4 text-[#741FA2]" />
                  {activeTour.departure}
                </span>
                <span className="inline-flex items-center gap-1.5 rounded-full bg-slate-100 px-3.5 py-1.5 font-medium dark:bg-purple-950/60">
                  <Users className="h-4 w-4 text-[#741FA2]" />
                  18–35 Student Friendly
                </span>
              </div>

              <div>
                <h2 className="text-lg font-bold text-[#020202] dark:text-white">Tour Highlights</h2>
                <ul className="mt-3 space-y-2 text-sm text-[#3F3F3F] dark:text-slate-300">
                  {activeTour.highlights.map((h) => (
                    <li key={h} className="flex items-start gap-2.5">
                      <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[#23A455]" />
                      <span>{h}</span>
                    </li>
                  ))}
                </ul>
              </div>

              <div>
                <h2 className="text-lg font-bold text-[#020202] dark:text-white">What&apos;s Included</h2>
                <ul className="mt-3 space-y-2 text-sm text-[#3F3F3F] dark:text-slate-300">
                  {activeTour.inclusions.map((inc) => (
                    <li key={inc} className="flex items-start gap-2.5">
                      <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[#741FA2]" />
                      <span>{inc}</span>
                    </li>
                  ))}
                </ul>
              </div>
            </div>

            <div className="lg:col-span-4">
              <div className="rounded-[10px] border border-[#741FA2]/20 bg-[#741FA2]/[0.04] p-6 dark:border-purple-500/30 dark:bg-purple-950/30">
                <p className="text-xs font-semibold uppercase tracking-wider text-[#741FA2] dark:text-purple-300">
                  Student Price
                </p>
                <div className="mt-1 flex items-baseline gap-2.5">
                  <span className="text-3xl font-bold text-[#020202] dark:text-white">
                    ${activeTour.price}
                  </span>
                  <span className="text-sm text-slate-400 line-through">
                    ${activeTour.regularPrice}
                  </span>
                  <span className="rounded-full bg-[#23A455]/15 px-2 py-0.5 text-xs font-bold text-[#1B8142]">
                    Save ${activeTour.regularPrice - activeTour.price}
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => handleAddToCart(activeTour)}
                  className="mt-5 flex w-full items-center justify-center gap-2 rounded-full bg-[#741FA2] px-6 py-3 text-sm font-semibold text-white transition hover:bg-[#54366D] cursor-pointer"
                >
                  <ShoppingCart className="h-4 w-4" />
                  Add Tour to Cart
                </button>
                <Link
                  to="/cart"
                  className="mt-3 flex w-full items-center justify-center rounded-full border border-[#741FA2]/30 px-6 py-2.5 text-sm font-semibold text-[#741FA2] transition hover:bg-[#741FA2]/5 dark:text-purple-200"
                >
                  View Cart &amp; Checkout
                </Link>
              </div>
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
      <div className="border-b border-slate-200/80 pb-6 dark:border-purple-900/50">
        <span className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-[#741FA2] dark:text-purple-300">
          <Compass className="h-4 w-4" />
          Queensland Student Adventures
        </span>
        <h1 className="mt-1 text-3xl font-bold text-[#020202] sm:text-4xl dark:text-white">
          Student Travel Tours Sunshine Coast &amp; Brisbane
        </h1>
        <p className="mt-2 max-w-2xl text-[15px] text-[#3F3F3F] dark:text-slate-300">
          Exclusive student pricing on Australia&apos;s best island &amp; reef getaways — depart from Brisbane, Sunshine Coast, or Noosa with fellow uni students.
        </p>
      </div>

      <div className="mt-8 grid gap-6 md:grid-cols-3">
        {STUDENT_TOURS.map((tour) => (
          <div
            key={tour.slug}
            className="swd-card-shadow group flex flex-col overflow-hidden rounded-[10px] border border-white bg-white dark:border-purple-900/50 dark:bg-[#1B1226]"
          >
            <Link to={tour.path} className="relative block h-48 overflow-hidden">
              <img
                src={tour.image}
                alt={tour.title}
                className="h-full w-full object-cover transition duration-300 group-hover:scale-105"
              />
              <span className="absolute right-3 top-3 rounded-full bg-[#741FA2] px-3 py-1 text-xs font-bold text-white shadow">
                From ${tour.price}
              </span>
            </Link>
            <div className="flex flex-1 flex-col p-5">
              <p className="text-xs font-semibold text-[#741FA2] dark:text-purple-300">
                {tour.duration}
              </p>
              <h2 className="mt-1 text-lg font-bold text-[#020202] dark:text-white">
                <Link to={tour.path} className="hover:text-[#741FA2]">
                  {tour.title}
                </Link>
              </h2>
              <p className="mt-2 flex-1 text-sm leading-relaxed text-[#3F3F3F] dark:text-slate-300">
                {tour.subtitle}
              </p>
              <div className="mt-5 flex items-center gap-2.5">
                <Link
                  to={tour.path}
                  className="flex-1 rounded-full bg-[#741FA2] px-4 py-2.5 text-center text-sm font-semibold text-white transition hover:bg-[#54366D]"
                >
                  View Itinerary
                </Link>
                <button
                  type="button"
                  onClick={() => handleAddToCart(tour)}
                  aria-label={`Add ${tour.title} to cart`}
                  className="rounded-full border border-[#741FA2]/30 p-2.5 text-[#741FA2] transition hover:bg-[#741FA2] hover:text-white cursor-pointer"
                >
                  <ShoppingCart className="h-4 w-4" />
                </button>
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

export function ShopPage() {
  return <TravelToursPage />;
}

export function CartPage() {
  const { pushToast } = useApp();
  const [items, setItems] = useState<CartItem[]>(() => readCart());
  const [submitted, setSubmitted] = useState(false);

  useEffect(() => {
    document.title = 'Cart | Student Wow Deals';
  }, []);

  const removeItem = (id: string) => {
    const next = items.filter((i) => i.id !== id);
    setItems(next);
    writeCart(next);
  };

  const total = items.reduce((sum, i) => sum + i.price * i.qty, 0);

  return (
    <div className="mx-auto max-w-4xl px-4 py-10 sm:px-6 lg:px-8">
      <div className="swd-hero-shadow rounded-[10px] bg-white p-6 sm:p-8 dark:border dark:border-purple-900/50 dark:bg-[#1B1226]">
        <div className="flex items-center justify-between border-b border-slate-200/80 pb-5 dark:border-purple-900/50">
          <h1 className="flex items-center gap-2.5 text-2xl font-bold text-[#020202] sm:text-3xl dark:text-white">
            <ShoppingBag className="h-6 w-6 text-[#741FA2]" />
            Your Student Cart
          </h1>
          <Link to="/shop" className="text-sm font-semibold text-[#741FA2] hover:underline">
            Continue Browsing
          </Link>
        </div>

        {submitted ? (
          <div className="py-12 text-center">
            <CheckCircle2 className="mx-auto h-12 w-12 text-[#23A455]" />
            <h2 className="mt-3 text-xl font-bold text-[#020202] dark:text-white">
              Booking Request Received!
            </h2>
            <p className="mt-2 text-sm text-[#3F3F3F] dark:text-slate-300">
              Our student travel team will email your discounted confirmation and itinerary shortly.
            </p>
            <Link
              to="/discounts"
              className="mt-6 inline-flex rounded-full bg-[#741FA2] px-6 py-2.5 text-sm font-semibold text-white hover:bg-[#54366D]"
            >
              Browse Student Discounts
            </Link>
          </div>
        ) : items.length === 0 ? (
          <div className="py-12 text-center">
            <p className="text-base font-semibold text-[#020202] dark:text-white">
              Your cart is currently empty.
            </p>
            <p className="mt-1.5 text-sm text-[#3F3F3F] dark:text-slate-300">
              Explore exclusive student travel tours or browse 800+ free student discount codes.
            </p>
            <div className="mt-6 flex flex-wrap justify-center gap-3">
              <Link
                to="/student-travel-tours"
                className="rounded-full bg-[#741FA2] px-6 py-2.5 text-sm font-semibold text-white hover:bg-[#54366D]"
              >
                Explore Student Tours
              </Link>
              <Link
                to="/discounts"
                className="rounded-full border border-[#741FA2]/30 px-6 py-2.5 text-sm font-semibold text-[#741FA2] hover:bg-[#741FA2]/5 dark:text-purple-200"
              >
                All Discounts
              </Link>
            </div>
          </div>
        ) : (
          <div className="mt-6 space-y-4">
            {items.map((item) => (
              <div
                key={item.id}
                className="flex items-center justify-between gap-4 rounded-[9px] border border-slate-200/80 p-4 dark:border-purple-900/50"
              >
                <div className="flex items-center gap-4">
                  <img
                    src={item.image}
                    alt={item.title}
                    className="h-14 w-20 rounded-[6px] object-cover"
                  />
                  <div>
                    <Link
                      to={item.path}
                      className="font-bold text-[#020202] hover:text-[#741FA2] dark:text-white"
                    >
                      {item.title}
                    </Link>
                    <p className="text-xs text-[#3F3F3F] dark:text-slate-400">
                      Qty: {item.qty} &middot; ${item.price} student rate
                    </p>
                  </div>
                </div>
                <div className="flex items-center gap-4">
                  <span className="font-bold text-[#741FA2] dark:text-purple-300">
                    ${item.price * item.qty}
                  </span>
                  <button
                    type="button"
                    onClick={() => removeItem(item.id)}
                    aria-label="Remove item"
                    className="rounded-full p-2 text-slate-400 hover:bg-red-50 hover:text-red-600 cursor-pointer"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              </div>
            ))}

            <div className="flex items-center justify-between border-t border-slate-200/80 pt-5 dark:border-purple-900/50">
              <span className="text-base font-bold text-[#020202] dark:text-white">
                Student Total
              </span>
              <span className="text-2xl font-bold text-[#741FA2] dark:text-purple-300">
                ${total}
              </span>
            </div>

            <button
              type="button"
              onClick={() => {
                setItems([]);
                writeCart([]);
                setSubmitted(true);
                pushToast({ title: 'Student tour booking request submitted!', variant: 'success' });
              }}
              className="w-full rounded-full bg-[#741FA2] py-3 text-sm font-semibold text-white transition hover:bg-[#54366D] cursor-pointer"
            >
              Request Student Booking
            </button>
          </div>
        )}
      </div>
    </div>
  );
}

export function PostTextbooksPage() {
  const { pushToast } = useApp();
  const [title, setTitle] = useState('');
  const [university, setUniversity] = useState('');
  const [price, setPrice] = useState('');
  const [email, setEmail] = useState('');
  const [submitted, setSubmitted] = useState(false);

  useEffect(() => {
    document.title = 'Post Textbooks | Student Wow Deals';
  }, []);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim() || !email.trim()) return;
    setSubmitted(true);
    pushToast({ title: 'Your textbook listing has been submitted!', variant: 'success' });
  };

  return (
    <div className="mx-auto max-w-3xl px-4 py-10 sm:px-6 lg:px-8">
      <div className="swd-hero-shadow rounded-[10px] bg-white p-6 sm:p-10 dark:border dark:border-purple-900/50 dark:bg-[#1B1226]">
        <span className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-[#741FA2] dark:text-purple-300">
          <BookOpen className="h-4 w-4" />
          Student Textbook Exchange
        </span>
        <h1 className="mt-1.5 text-3xl font-bold text-[#020202] dark:text-white">
          Post Textbooks
        </h1>
        <p className="mt-2 text-sm text-[#3F3F3F] dark:text-slate-300">
          Sell your used university or college textbooks directly to students on your campus — zero commission fees.
        </p>

        {submitted ? (
          <div className="mt-8 rounded-[9px] bg-[#23A455]/10 p-6 text-center">
            <CheckCircle2 className="mx-auto h-10 w-10 text-[#23A455]" />
            <h2 className="mt-2 text-lg font-bold text-[#020202] dark:text-white">
              Textbook Listed!
            </h2>
            <p className="mt-1 text-sm text-[#3F3F3F] dark:text-slate-300">
              We&apos;ve posted <strong>{title}</strong> for students at {university || 'your campus'}.
            </p>
            <button
              type="button"
              onClick={() => {
                setTitle('');
                setUniversity('');
                setPrice('');
                setSubmitted(false);
              }}
              className="mt-4 rounded-full bg-[#741FA2] px-6 py-2 text-sm font-semibold text-white hover:bg-[#54366D] cursor-pointer"
            >
              Post Another Textbook
            </button>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="mt-6 space-y-4">
            <div>
              <label className="block text-sm font-semibold text-[#020202] dark:text-white">
                Textbook Title &amp; Course Code
              </label>
              <input
                type="text"
                required
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="e.g. Principles of Economics 8th Ed (ECON1010)"
                className="mt-1.5 h-11 w-full rounded-[8px] border border-slate-200 bg-[#FAFAFA] px-4 text-sm text-[#181818] focus:border-[#741FA2] focus:outline-none dark:border-purple-900/60 dark:bg-[#120B1A] dark:text-white"
              />
            </div>
            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label className="block text-sm font-semibold text-[#020202] dark:text-white">
                  University / Campus
                </label>
                <input
                  type="text"
                  required
                  value={university}
                  onChange={(e) => setUniversity(e.target.value)}
                  placeholder="e.g. UniSC, UQ, QUT, USYD"
                  className="mt-1.5 h-11 w-full rounded-[8px] border border-slate-200 bg-[#FAFAFA] px-4 text-sm text-[#181818] focus:border-[#741FA2] focus:outline-none dark:border-purple-900/60 dark:bg-[#120B1A] dark:text-white"
                />
              </div>
              <div>
                <label className="block text-sm font-semibold text-[#020202] dark:text-white">
                  Asking Price ($)
                </label>
                <input
                  type="number"
                  min="0"
                  required
                  value={price}
                  onChange={(e) => setPrice(e.target.value)}
                  placeholder="45"
                  className="mt-1.5 h-11 w-full rounded-[8px] border border-slate-200 bg-[#FAFAFA] px-4 text-sm text-[#181818] focus:border-[#741FA2] focus:outline-none dark:border-purple-900/60 dark:bg-[#120B1A] dark:text-white"
                />
              </div>
            </div>
            <div>
              <label className="block text-sm font-semibold text-[#020202] dark:text-white">
                Your Student Email
              </label>
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@student.edu.au"
                className="mt-1.5 h-11 w-full rounded-[8px] border border-slate-200 bg-[#FAFAFA] px-4 text-sm text-[#181818] focus:border-[#741FA2] focus:outline-none dark:border-purple-900/60 dark:bg-[#120B1A] dark:text-white"
              />
            </div>
            <button
              type="submit"
              className="w-full rounded-full bg-[#741FA2] py-3 text-sm font-semibold text-white transition hover:bg-[#54366D] cursor-pointer"
            >
              Submit Free Textbook Listing
            </button>
          </form>
        )}
      </div>
    </div>
  );
}
