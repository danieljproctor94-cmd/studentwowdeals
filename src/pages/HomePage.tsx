import { useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  ChevronRight,
  MapPin,
  Search,
  Share2,
  Tag,
  Zap,
} from 'lucide-react';
import { TRENDING_SEARCHES } from '../data/deals';
import { useDeals } from '../hooks/useCloudData';
import { useApp } from '../context/AppContext';

function CyanHexIcon({ children }: { children: React.ReactNode }) {
  return (
    <div className="relative mx-auto flex h-16 w-16 items-center justify-center">
      <svg
        viewBox="0 0 64 64"
        className="absolute inset-0 h-full w-full text-[#00E5FF]/55 dark:text-[#00E5FF]/35"
        aria-hidden="true"
      >
        <polygon points="32,3 58,17.5 58,46.5 32,61 6,46.5 6,17.5" fill="currentColor" />
      </svg>
      <div className="relative z-10 text-[#020202] dark:text-white">{children}</div>
    </div>
  );
}

export default function HomePage() {
  const navigate = useNavigate();
  const { openDealModal } = useApp();
  const { deals } = useDeals();
  const [heroQuery, setHeroQuery] = useState('');

  const studentCodes = useMemo(() => deals.filter((d) => d.featuredCode), [deals]);
  const localDeals = useMemo(() => deals.filter((d) => d.featuredLocal), [deals]);

  const handleHeroSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const q = heroQuery.trim();
    navigate(q ? `/discounts?q=${encodeURIComponent(q)}` : '/discounts');
  };

  return (
    <div className="pb-16">
      {/* 1. Hero Card — matches studentwowdeals.com with preferred headline + official Grill'd photo */}
      <section className="mx-auto max-w-7xl px-4 pt-7 sm:px-6 lg:px-8">
        <div className="swd-hero-shadow overflow-hidden rounded-[9px] bg-white dark:border dark:border-purple-900/50 dark:bg-[#1B1226]">
          <div className="grid items-center gap-8 p-6 sm:p-10 lg:grid-cols-12">
            <div className="lg:col-span-7">
              <h1 className="text-3xl font-extrabold leading-tight tracking-tight text-[#020202] sm:text-[42px] sm:leading-[50px] dark:text-white">
                Student Discounts That Actually{' '}
                <span className="bg-gradient-to-r from-[#741FA2] via-[#9333C9] to-[#00B8D4] bg-clip-text text-transparent dark:from-purple-300 dark:via-fuchsia-300 dark:to-[#00E5FF]">
                  Make You Say Wow.
                </span>
              </h1>

              <p className="mt-4 max-w-xl text-[15px] leading-[24px] tracking-[0.3px] text-[#181818] dark:text-slate-300">
                Find the best local Student Discounts, Events &amp; Accommodation from your favourite brands around the world 🥳
              </p>

              {/* Quick Search */}
              <form
                onSubmit={handleHeroSubmit}
                className="mt-6 flex max-w-xl flex-col gap-2.5 sm:flex-row"
              >
                <div className="relative flex-1">
                  <Search className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-[#3F3F3F] dark:text-slate-400" />
                  <input
                    type="search"
                    value={heroQuery}
                    onChange={(e) => setHeroQuery(e.target.value)}
                    placeholder="Search ASOS, Uber Eats, Canva, Event Cinemas..."
                    aria-label="Search student discounts"
                    className="h-12 w-full rounded-full border border-[#A2A2A2]/35 bg-[#FAFAFA] pl-11 pr-4 text-sm text-[#181818] placeholder:text-slate-500 transition focus:border-[#741FA2] focus:bg-white focus:outline-none dark:border-purple-900/60 dark:bg-[#120B1A] dark:text-white"
                  />
                </div>
                <button
                  type="submit"
                  className="inline-flex h-12 shrink-0 items-center justify-center rounded-full bg-[#741FA2] px-7 text-[15px] font-medium text-white transition hover:bg-[#54366D] cursor-pointer"
                >
                  Search Deals
                </button>
              </form>

              <div className="mt-5 flex flex-wrap items-center gap-3">
                <Link
                  to="/join-now"
                  className="inline-flex items-center justify-center rounded-full bg-[#741FA2] px-8 py-3 text-[16px] font-medium text-white shadow-xs transition hover:bg-[#54366D]"
                >
                  Join Now, It&apos;s Free!
                </Link>
                <Link
                  to="/local-deals"
                  className="inline-flex items-center gap-1.5 rounded-full border-2 border-[#741FA2] px-6 py-2.5 text-[15px] font-medium text-[#741FA2] transition hover:bg-[#741FA2] hover:text-white dark:border-purple-400 dark:text-purple-300"
                >
                  <MapPin className="h-4 w-4" />
                  Local Deal Finder
                </Link>
              </div>

              {/* Trending brand chips */}
              <div className="mt-5 flex flex-wrap items-center gap-1.5 text-xs">
                <span className="font-semibold text-[#3F3F3F] dark:text-slate-400">Popular:</span>
                {TRENDING_SEARCHES.map((term) => (
                  <button
                    key={term}
                    type="button"
                    onClick={() => navigate(`/discounts?q=${encodeURIComponent(term)}`)}
                    className="rounded-[8px] border border-[#A2A2A2]/25 bg-white px-2.5 py-1 font-medium text-black transition hover:border-[#741FA2]/50 hover:text-[#741FA2] cursor-pointer dark:border-purple-900/60 dark:bg-[#231833] dark:text-slate-200"
                  >
                    {term}
                  </button>
                ))}
              </div>
            </div>

            <div className="lg:col-span-5">
              <div className="overflow-hidden rounded-[9px] shadow-md">
                <img
                  src="/images/hero-grilld.jpg"
                  alt="Students Eating Burgers at Grill'd"
                  width={600}
                  height={420}
                  fetchPriority="high"
                  className="h-64 w-full object-cover sm:h-80 lg:h-[340px]"
                />
              </div>
            </div>
          </div>
        </div>

        <p className="mt-3 text-center text-xs text-[#3F3F3F] dark:text-slate-400">
          When you buy through links on Student Wow Deals we may earn a commission.{' '}
          <Link to="/terms-and-conditions" className="font-medium text-[#741FA2] underline dark:text-purple-300">
            Learn more
          </Link>
        </p>
      </section>

      {/* 2. Official Student Codes Section (6 Brand Logo Cards) */}
      <section className="mx-auto max-w-7xl px-4 pt-12 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between gap-4">
          <h2 className="text-[24px] font-bold text-black dark:text-white">Student codes</h2>
          <Link
            to="/discounts"
            className="inline-flex items-center gap-0.5 text-[17px] font-medium text-[#741FA2] transition hover:text-[#54366D] dark:text-purple-300"
          >
            View More
            <ChevronRight className="h-5 w-5" />
          </Link>
        </div>

        <div className="mt-5 grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-6">
          {studentCodes.map((deal) => (
            <button
              key={deal.id}
              type="button"
              onClick={() => openDealModal(deal)}
              className="group flex flex-col items-center text-center cursor-pointer focus:outline-none"
            >
              <div className="swd-card-shadow flex h-28 w-full items-center justify-center overflow-hidden rounded-[6px] bg-white p-4 transition duration-200 group-hover:-translate-y-0.5 dark:bg-white">
                {deal.logoUrl ? (
                  <img
                    src={deal.logoUrl}
                    alt={`${deal.brand} student discount`}
                    loading="lazy"
                    decoding="async"
                    className="max-h-16 w-auto max-w-full object-contain"
                  />
                ) : (
                  <span className="text-lg font-bold text-[#741FA2]">{deal.brand}</span>
                )}
              </div>
              <span className="mt-3 inline-flex items-center gap-1 text-[16px] font-semibold text-black transition group-hover:text-[#741FA2] dark:text-white dark:group-hover:text-purple-300">
                <Zap className="h-4 w-4 fill-current text-black transition group-hover:text-[#741FA2] dark:text-[#00E5FF]" />
                {deal.discountBadge}
              </span>
              <span className="mt-0.5 text-xs text-[#3F3F3F] dark:text-slate-400">
                {deal.brand}
              </span>
            </button>
          ))}
        </div>
      </section>

      {/* 3. Official Local Deals Section (4 Photo Cards) */}
      <section className="mx-auto max-w-7xl px-4 pt-14 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between gap-4">
          <h2 className="text-[24px] font-bold text-black dark:text-white">Local deals</h2>
          <Link
            to="/local-deals"
            className="inline-flex items-center gap-0.5 text-[17px] font-medium text-[#741FA2] transition hover:text-[#54366D] dark:text-purple-300"
          >
            View More
            <ChevronRight className="h-5 w-5" />
          </Link>
        </div>

        <div className="mt-5 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {localDeals.map((deal) => (
            <button
              key={deal.id}
              type="button"
              onClick={() => openDealModal(deal)}
              className="swd-card-shadow group flex flex-col overflow-hidden rounded-[6px] border border-white bg-white text-left transition duration-200 hover:-translate-y-0.5 cursor-pointer dark:border-purple-900/50 dark:bg-[#1B1226]"
            >
              <div className="relative h-44 w-full overflow-hidden bg-slate-100">
                {deal.coverUrl && (
                  <img
                    src={deal.coverUrl}
                    alt={`${deal.brand} ${deal.title}`}
                    loading="lazy"
                    decoding="async"
                    className="h-full w-full rounded-t-[5px] object-cover transition duration-300 group-hover:scale-105"
                  />
                )}
                {deal.logoUrl && (
                  <div className="absolute bottom-3 left-3 flex h-12 w-12 items-center justify-center overflow-hidden rounded-full border-2 border-white bg-white p-1 shadow-md">
                    <img
                      src={deal.logoUrl}
                      alt={deal.brand}
                      loading="lazy"
                      decoding="async"
                      className="h-full w-full object-contain"
                    />
                  </div>
                )}
              </div>
              <div className="flex flex-1 flex-col p-4">
                <h3 className="text-[20px] font-bold leading-snug text-[#040C06] transition group-hover:text-[#741FA2] dark:text-white dark:group-hover:text-purple-300">
                  {deal.title}
                </h3>
                <p className="mt-1.5 text-[16px] font-normal text-[#741FA2] dark:text-purple-300">
                  {deal.subtitle}
                </p>
              </div>
            </button>
          ))}
        </div>
      </section>

      {/* 4. Save with Student Wow Deals (3 Cyan Hexagon Feature Columns) */}
      <section className="cv-auto mx-auto max-w-7xl px-4 pt-16 sm:px-6 lg:px-8">
        <div className="swd-card-shadow rounded-[9px] bg-white p-8 sm:p-10 dark:border dark:border-purple-900/50 dark:bg-[#1B1226]">
          <h2 className="text-center text-[24px] font-bold text-black dark:text-white">
            Save with Student Wow Deals
          </h2>

          <div className="mt-9 grid gap-8 md:grid-cols-3">
            <div className="text-center">
              <CyanHexIcon>
                <Tag className="h-7 w-7 stroke-[2]" />
              </CyanHexIcon>
              <h3 className="mt-4 text-lg font-bold text-[#020202] dark:text-white">
                Huge savings
              </h3>
              <p className="mt-1.5 text-[15px] leading-[24px] text-[#3F3F3F] dark:text-slate-300">
                Unlock epic deals at your favorite brands today
              </p>
              <Link
                to="/discounts"
                className="mt-3 inline-block text-[17px] font-medium text-black underline decoration-[#741FA2] decoration-2 underline-offset-4 transition hover:text-[#741FA2] dark:text-white dark:hover:text-purple-300"
              >
                Browse student deals
              </Link>
            </div>

            <div className="text-center">
              <CyanHexIcon>
                <MapPin className="h-7 w-7 stroke-[2]" />
              </CyanHexIcon>
              <h3 className="mt-4 text-lg font-bold text-[#020202] dark:text-white">
                In-store deals
              </h3>
              <p className="mt-1.5 text-[15px] leading-[24px] text-[#3F3F3F] dark:text-slate-300">
                Discover student discounts near you with the deal finder
              </p>
              <Link
                to="/local-deals"
                className="mt-3 inline-block text-[17px] font-medium text-black underline decoration-[#741FA2] decoration-2 underline-offset-4 transition hover:text-[#741FA2] dark:text-white dark:hover:text-purple-300"
              >
                Find student discounts
              </Link>
            </div>

            <div className="text-center">
              <CyanHexIcon>
                <Share2 className="h-7 w-7 stroke-[2]" />
              </CyanHexIcon>
              <h3 className="mt-4 text-lg font-bold text-[#020202] dark:text-white">
                Share with friends
              </h3>
              <p className="mt-1.5 text-[15px] leading-[24px] text-[#3F3F3F] dark:text-slate-300">
                Be part of a community of money smart students
              </p>
              <Link
                to="/join-now"
                className="mt-3 inline-block text-[17px] font-medium text-black underline decoration-[#741FA2] decoration-2 underline-offset-4 transition hover:text-[#741FA2] dark:text-white dark:hover:text-purple-300"
              >
                Join now, it&apos;s free!
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* 5. Official "Found a new deal?" Promo Banner with real doodle background */}
      <section className="cv-auto mx-auto max-w-7xl px-4 pt-12 sm:px-6 lg:px-8">
        <div
          className="swd-card-shadow relative overflow-hidden rounded-[10px] bg-[#741FA2] px-6 py-10 text-white sm:px-12"
          style={{
            backgroundImage: 'url(/images/banner-doodle.png)',
            backgroundSize: 'cover',
            backgroundPosition: 'center',
          }}
        >
          <div className="absolute inset-0 bg-[#741FA2]/82" aria-hidden="true" />
          <div className="relative z-10 flex flex-col items-start justify-between gap-6 sm:flex-row sm:items-center">
            <div>
              <h2 className="text-[24px] font-bold text-white sm:text-[28px]">
                Found a new deal?
              </h2>
              <p className="mt-1.5 text-[18px] text-white/95">
                Share your favourite, event or accommodation in seconds!
              </p>
            </div>
            <Link
              to="/advertise"
              className="inline-flex shrink-0 items-center justify-center rounded-[30px] bg-white px-7 py-3 text-[16px] font-medium text-[#54366D] shadow-sm transition hover:bg-[#FAFAFA]"
            >
              Submit a deal
            </Link>
          </div>
        </div>
      </section>

      {/* 6. Official Bottom 3 Info Cards */}
      <section className="cv-auto mx-auto max-w-7xl space-y-6 px-4 pt-12 sm:px-6 lg:px-8">
        {/* Card 1: Why Student Wow Deals? */}
        <div className="swd-card-shadow overflow-hidden rounded-[9px] bg-white dark:border dark:border-purple-900/50 dark:bg-[#1B1226]">
          <div className="grid items-center gap-6 p-6 sm:p-8 lg:grid-cols-12">
            <div className="lg:col-span-5">
              <img
                src="/images/why-wow-deals.jpg"
                alt="Why Student Wow Deals"
                loading="lazy"
                decoding="async"
                className="h-60 w-full rounded-[8px] object-cover sm:h-72"
              />
            </div>
            <div className="lg:col-span-7">
              <h2 className="text-[24px] font-bold text-black dark:text-white">
                Why Student Wow Deals?
              </h2>
              <p className="mt-3 text-[15px] leading-[26px] tracking-[0.3px] text-[#181818] dark:text-slate-300">
                Student Wow Deals is a large organization designed for students of all ages and education levels, including those in primary school, high school, university and online learning. Since our official launch in Queensland, Australia in 2014, we have proudly helped more than 400,000 students save online and in-store. We understand how tough it can be financially while studying which is why our mission is to make student life that little bit more affordable and fun! Thanks to our partners, becoming a member of Student Wow Deals is 100% free forever!
              </p>
            </div>
          </div>
        </div>

        {/* Card 2 & 3 */}
        <div className="grid gap-6 lg:grid-cols-2">
          <div className="swd-card-shadow rounded-[9px] bg-white p-6 sm:p-8 dark:border dark:border-purple-900/50 dark:bg-[#1B1226]">
            <h2 className="text-[24px] font-bold text-black dark:text-white">
              Student Discounts &amp; Deals
            </h2>
            <p className="mt-3 text-[15px] leading-[26px] tracking-[0.3px] text-[#181818] dark:text-slate-300">
              Once you become a member you will gain access to over 500+ online and in-store{' '}
              <Link to="/discounts" className="font-semibold text-[#741FA2] hover:underline dark:text-purple-300">
                student discounts
              </Link>{' '}
              at brands like{' '}
              <Link to="/discounts/food-drink" className="font-semibold text-[#741FA2] hover:underline dark:text-purple-300">
                Uber Eats
              </Link>
              , McDonald&apos;s,{' '}
              <Link to="/discounts/software" className="font-semibold text-[#741FA2] hover:underline dark:text-purple-300">
                Canva
              </Link>
              ,{' '}
              <Link to="/discounts/health-fitness" className="font-semibold text-[#741FA2] hover:underline dark:text-purple-300">
                Decathlon
              </Link>{' '}
              and City Beach. We really wanted one website to encompass everything a student will need which is why we have one of the largest lists of local student accommodation options and events which you can filter by location using the{' '}
              <Link to="/local-deals" className="font-semibold text-[#741FA2] hover:underline dark:text-purple-300">
                local deals
              </Link>{' '}
              finder. From time to time we also offer exclusive limited time offers as well, so stay tuned by following us on socials! If you would like to help us grow, we also have a student ambassador program where you can get rewarded for finding new deals &amp; events in your area.{' '}
              <Link to="/contact" className="font-semibold text-[#741FA2] hover:underline dark:text-purple-300">
                Contact us
              </Link>{' '}
              for more information about this opportunity today.
            </p>
          </div>

          <div className="swd-card-shadow flex flex-col justify-between rounded-[9px] bg-white p-6 sm:p-8 dark:border dark:border-purple-900/50 dark:bg-[#1B1226]">
            <div>
              <h2 className="text-[24px] font-bold text-black dark:text-white">
                Student Guides &amp; Tips
              </h2>
              <p className="mt-3 text-[15px] leading-[26px] tracking-[0.3px] text-[#181818] dark:text-slate-300">
                Are you looking for helpful student guides &amp; tips? We also have you covered with up-to-date news, fun competitions, job opportunities,{' '}
                <Link to="/blog" className="font-semibold text-[#741FA2] hover:underline dark:text-purple-300">
                  student news
                </Link>{' '}
                and more which can be found under our resources section. Get started today and join a community of like minded students saving every day!
              </p>
            </div>
            <div className="mt-6 flex flex-wrap gap-3">
              <Link
                to="/blog"
                className="inline-flex items-center gap-1.5 rounded-full bg-[#741FA2] px-6 py-2.5 text-sm font-medium text-white transition hover:bg-[#54366D]"
              >
                Read Student Blog
                <ChevronRight className="h-4 w-4" />
              </Link>
              <Link
                to="/how-it-works"
                className="inline-flex items-center gap-1.5 rounded-full border-2 border-[#741FA2] px-6 py-2 text-sm font-medium text-[#741FA2] transition hover:bg-[#741FA2] hover:text-white dark:border-purple-400 dark:text-purple-300"
              >
                How It Works
              </Link>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
