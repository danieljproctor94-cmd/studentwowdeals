import { useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ChevronRight, Zap } from 'lucide-react';
import { TRENDING_SEARCHES } from '../data/deals';
import { useDeals } from '../hooks/useCloudData';
import { useApp } from '../context/AppContext';
import { useLocale } from '../hooks/useLocale';
import { BrandSearchInput } from '../components/BrandSearchInput';
import { CountryFlag } from '../components/CountryFlag';
import { resolveBrandLogo } from '../components/PartnerLogo';
import { getDealPath } from '../lib/routes';
import {
  getCountryDisplayName,
  isDealAvailableInCountry,
  isDealCountrySpecific,
} from '../lib/geoDeals';
import { resolveDealCover } from '../lib/media';

const POPULAR_BRAND_PATHS: Record<string, string> = {
  ASOS: '/discounts/asos-student-discount-code',
  'Uber Eats': '/discounts/uber-eats',
  Canva: '/discounts/canva-student-discount-code',
  ASUS: '/discounts/asus-student-discount',
  'Event Cinemas': '/discounts/event-cinemas-student-discount',
};

export default function HomePage() {
  const navigate = useNavigate();
  const { deals } = useDeals();
  const { countryCode } = useApp();
  const { isPl, l, t, tBadge, tDealTitle, tDealSubtitle } = useLocale();
  const [heroQuery, setHeroQuery] = useState('');

  const activeCountryName = isPl && countryCode === 'PL' ? 'Polska' : getCountryDisplayName(countryCode);

  const countryDeals = useMemo(
    () => deals.filter((d) => isDealAvailableInCountry(d, countryCode)),
    [deals, countryCode],
  );

  const studentCodes = useMemo(() => {
    const primary = countryDeals.filter((d) => d.featuredCode);
    if (primary.length >= 6) return primary.slice(0, 6);
    const seen = new Set(primary.map((d) => d.slug));
    const extras = countryDeals.filter((d) => !seen.has(d.slug) && d.type !== 'local');
    return [...primary, ...extras].slice(0, 6);
  }, [countryDeals]);

  const localDeals = useMemo(() => {
    const featuredLocals = countryDeals.filter((d) => d.featuredLocal);
    if (featuredLocals.length >= 4) {
      return featuredLocals.slice(0, 4).map((d) => ({
        ...d,
        coverUrl: resolveDealCover({
          slug: d.slug,
          brand: d.brand,
          title: d.title,
          category: d.category,
          coverUrl: d.coverUrl,
        }),
      }));
    }
    const seen = new Set([
      ...featuredLocals.map((d) => d.slug),
      ...studentCodes.map((d) => d.slug),
    ]);
    const extras = countryDeals
      .filter((d) => !seen.has(d.slug))
      .sort((a, b) => {
        const aSpec = isDealCountrySpecific(a, countryCode) ? 1 : 0;
        const bSpec = isDealCountrySpecific(b, countryCode) ? 1 : 0;
        if (aSpec !== bSpec) return bSpec - aSpec;
        return b.verifiedCount - a.verifiedCount;
      });
    return [...featuredLocals, ...extras].slice(0, 4).map((d) => ({
      ...d,
      coverUrl: resolveDealCover({
        slug: d.slug,
        brand: d.brand,
        title: d.title,
        category: d.category,
        coverUrl: d.coverUrl,
      }),
    }));
  }, [countryDeals, studentCodes, countryCode]);

  const hasCountrySpecificLocals = useMemo(
    () => localDeals.some((d) => d.featuredLocal && isDealCountrySpecific(d, countryCode)),
    [localDeals, countryCode],
  );

  const handleHeroSearchSubmit = (q: string) => {
    navigate(l(q ? `/discounts?q=${encodeURIComponent(q)}` : '/discounts'));
  };

  return (
    <div className="pb-16">
      {/* 1. Hero Card — edge-to-edge image on the left + headline & predictive search on the right */}
      <section className="mx-auto max-w-7xl px-4 pt-9 sm:px-6 lg:px-8">
        <div className="swd-hero-shadow rounded-[9px] bg-white dark:border dark:border-purple-900/50 dark:bg-[#1B1226]">
          <div className="grid items-stretch lg:grid-cols-12">
            {/* Full-bleed Left Hero Image */}
            <div className="overflow-hidden rounded-t-[9px] lg:col-span-5 lg:rounded-l-[9px] lg:rounded-tr-none">
              <img
                src={isPl ? '/images/country-pl.jpg' : '/images/hero-grilld.jpg'}
                alt={isPl ? 'Zniżki studenckie w Polsce' : "Students Eating Burgers at Grill'd"}
                width={600}
                height={480}
                fetchPriority="high"
                className="block h-64 w-full object-cover sm:h-80 lg:h-full lg:min-h-[390px]"
              />
            </div>

            {/* Right Content & Predictive Search */}
            <div className="flex flex-col justify-center p-6 sm:p-10 lg:col-span-7 lg:px-12 lg:py-12">
              <h1 className="max-w-xl text-3xl font-extrabold leading-tight tracking-tight text-[#020202] sm:text-[42px] sm:leading-[50px] dark:text-white">
                {isPl ? (
                  <>
                    Zniżki Studenckie, Które Naprawdę{' '}
                    <span className="bg-gradient-to-r from-[#741FA2] via-[#9333C9] to-[#00B8D4] bg-clip-text text-transparent dark:from-purple-300 dark:via-fuchsia-300 dark:to-[#00E5FF]">
                      Robią Wrażenie.
                    </span>
                  </>
                ) : (
                  <>
                    Student Discounts That Actually{' '}
                    <span className="bg-gradient-to-r from-[#741FA2] via-[#9333C9] to-[#00B8D4] bg-clip-text text-transparent dark:from-purple-300 dark:via-fuchsia-300 dark:to-[#00E5FF]">
                      Make You Say Wow.
                    </span>
                  </>
                )}
              </h1>

              <p className="mt-4 max-w-xl text-[15px] leading-[24px] tracking-[0.2px] text-[#181818] dark:text-slate-300">
                {t(
                  'Find the best local Student Discounts, Events & Accommodation from your favourite brands around the world 🥳',
                  'Odkryj najlepsze zniżki studenckie w Polsce i online, wydarzenia oraz zakwaterowanie od ulubionych marek 🥳',
                )}
              </p>

              {/* Predictive Brand Search */}
              <div className="mt-7 max-w-xl">
                <BrandSearchInput
                  value={heroQuery}
                  onChange={setHeroQuery}
                  showSubmitButton
                  submitLabel={t('Search Deals', 'Szukaj zniżek')}
                  placeholder={t(
                    'Type a brand (e.g. A for ASOS, Apple, AliExpress...)',
                    'Wpisz markę (np. A jak ASOS, Apple, AliExpress...)',
                  )}
                  ariaLabel={t('Search student discount brands', 'Szukaj marek ze zniżkami studenckimi')}
                  onSubmitSearch={handleHeroSearchSubmit}
                  onSelectBrand={(brandName, matchedDeal, targetPath) => {
                    if (targetPath) {
                      navigate(l(targetPath));
                    } else if (matchedDeal) {
                      navigate(l(getDealPath(matchedDeal)));
                    } else {
                      navigate(l(`/discounts?q=${encodeURIComponent(brandName)}`));
                    }
                  }}
                />
              </div>

              {/* Trending brand chips */}
              <div className="mt-5 flex max-w-xl flex-wrap items-center gap-2 text-xs">
                <span className="font-semibold text-[#3F3F3F] dark:text-slate-400">
                  {t('Popular:', 'Popularne:')}
                </span>
                {TRENDING_SEARCHES.map((term) => (
                  <Link
                    key={term}
                    to={l(POPULAR_BRAND_PATHS[term] ?? `/discounts?q=${encodeURIComponent(term)}`)}
                    className="rounded-[8px] border border-[#A2A2A2]/25 bg-white px-3 py-1 font-medium text-black transition hover:border-[#741FA2]/50 hover:text-[#741FA2] dark:border-purple-900/60 dark:bg-[#231833] dark:text-slate-200"
                  >
                    {term}
                  </Link>
                ))}
              </div>
            </div>
          </div>
        </div>

        <p className="mt-8 text-center text-sm text-[#3F3F3F] dark:text-slate-300">
          {t(
            'When you buy through links on Student Wow Deals',
            'Gdy kupujesz przez linki w Student Wow Deals,',
          )}{' '}
          <Link
            to={l('/terms-and-conditions')}
            className="font-medium text-[#741FA2] underline underline-offset-2 transition hover:text-[#54366D] dark:text-purple-300"
          >
            {t('we may earn a commission.', 'możemy otrzymać prowizję partnerską.')}
          </Link>
        </p>
      </section>

      {/* 2. Official Student Codes Section (6 Brand Logo Cards) */}
      <section className="mx-auto max-w-7xl px-4 pt-10 sm:px-6 lg:px-8">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-3">
            <h2 className="text-[24px] font-bold text-black dark:text-white">
              {t('Student codes', 'Kody studenckie')}
            </h2>
            <Link
              to={l('/country-list')}
              title={t('Change your country', 'Zmień swój kraj')}
              className="inline-flex items-center gap-1.5 rounded-full border border-[#741FA2]/20 bg-[#741FA2]/[0.06] px-3 py-1 text-xs font-semibold text-[#741FA2] transition hover:bg-[#741FA2]/12 dark:border-purple-500/35 dark:bg-purple-500/15 dark:text-purple-200"
            >
              <CountryFlag code={countryCode} className="h-4 w-4" />
              <span>
                {isPl ? `${activeCountryName} i świat` : `${activeCountryName} & Global`}
              </span>
            </Link>
          </div>
          <Link
            to={l('/discounts')}
            className="inline-flex items-center gap-0.5 text-[17px] font-medium text-[#741FA2] transition hover:text-[#54366D] dark:text-purple-300"
          >
            {t('View More', 'Zobacz więcej')}
            <ChevronRight className="h-5 w-5" />
          </Link>
        </div>

        <div className="mt-5 grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-6">
          {studentCodes.map((deal) => {
            const resolvedLogo = resolveBrandLogo(deal.brand, deal.logoUrl);
            return (
              <Link
                key={deal.id}
                to={l(getDealPath(deal))}
                className="group flex flex-col items-center text-center focus:outline-none"
              >
                <div className="swd-card-shadow flex h-28 w-full items-center justify-center overflow-hidden rounded-[6px] bg-white p-4 transition duration-200 group-hover:-translate-y-0.5 dark:bg-white">
                  {resolvedLogo ? (
                    <img
                      src={resolvedLogo}
                      alt={isPl ? `Zniżka studencka ${deal.brand}` : `${deal.brand} student discount`}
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
                  {tBadge(deal.discountBadge)}
                </span>
                <span className="mt-0.5 text-xs text-[#3F3F3F] dark:text-slate-400">
                  {deal.brand}
                </span>
              </Link>
            );
          })}
        </div>
      </section>

      {/* 3. Official Local / Regional Deals Section (4 Photo Cards) */}
      <section className="mx-auto max-w-7xl px-4 pt-14 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between gap-4">
          <h2 className="text-[24px] font-bold text-black dark:text-white">
            {hasCountrySpecificLocals
              ? isPl
                ? 'Lokalne zniżki w Polsce'
                : `Local deals in ${activeCountryName}`
              : isPl
                ? 'Najlepsze zniżki studenckie dla Polski'
                : `Top student deals for ${activeCountryName}`}
          </h2>
          <Link
            to={l(hasCountrySpecificLocals ? '/local-deals' : '/discounts')}
            className="inline-flex items-center gap-0.5 text-[17px] font-medium text-[#741FA2] transition hover:text-[#54366D] dark:text-purple-300"
          >
            {t('View More', 'Zobacz więcej')}
            <ChevronRight className="h-5 w-5" />
          </Link>
        </div>

        <div className="mt-5 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {localDeals.map((deal) => {
            const resolvedLogo = resolveBrandLogo(deal.brand, deal.logoUrl);
            const displayTitle = tDealTitle(deal.title, deal.brand);
            const displaySubtitle = tDealSubtitle(deal.subtitle, deal.brand);
            return (
              <Link
                key={deal.id}
                to={l(getDealPath(deal))}
                className="swd-card-shadow group flex flex-col overflow-hidden rounded-[6px] border border-white bg-white text-left transition duration-200 hover:-translate-y-0.5 dark:border-purple-900/50 dark:bg-[#1B1226]"
              >
                <div className="relative h-44 w-full overflow-hidden bg-slate-100">
                  {deal.coverUrl && (
                    <img
                      src={deal.coverUrl}
                      alt={`${deal.brand} ${displayTitle}`}
                      loading="lazy"
                      decoding="async"
                      className="h-full w-full rounded-t-[5px] object-cover transition duration-300 group-hover:scale-105"
                    />
                  )}
                  {resolvedLogo && (
                    <div className="absolute bottom-3 left-3 flex h-12 w-12 items-center justify-center overflow-hidden rounded-full border-2 border-white bg-white p-1 shadow-md">
                      <img
                        src={resolvedLogo}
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
                    {displayTitle}
                  </h3>
                  <p className="mt-1.5 text-[16px] font-normal text-[#741FA2] dark:text-purple-300">
                    {displaySubtitle}
                  </p>
                </div>
              </Link>
            );
          })}
        </div>
      </section>

      {/* 4. Save with Student Wow Deals (Official 3 SVG Illustrations from studentwowdeals.com) */}
      <section className="cv-auto mx-auto max-w-7xl px-4 pb-3 pt-14 sm:px-6 lg:px-8">
        <div className="swd-card-shadow rounded-[9px] bg-white p-8 sm:p-10 dark:border dark:border-purple-900/50 dark:bg-[#1B1226]">
          <h2 className="text-center text-[24px] font-bold text-black dark:text-white">
            {t('Save with Student Wow Deals', 'Oszczędzaj ze Student Wow Deals')}
          </h2>

          <div className="mt-9 grid gap-8 md:grid-cols-3">
            <div className="flex flex-col items-center text-center">
              <img
                src="/images/icon-huge-savings.svg"
                alt={t('Huge savings', 'Duże oszczędności')}
                width={96}
                height={96}
                loading="lazy"
                decoding="async"
                className="h-24 w-24 object-contain"
              />
              <h3 className="mt-4 text-lg font-bold text-[#020202] dark:text-white">
                {t('Huge savings', 'Duże oszczędności')}
              </h3>
              <p className="mt-1.5 max-w-xs text-[15px] leading-[24px] text-[#3F3F3F] dark:text-slate-300">
                {t(
                  'Unlock epic deals at your favorite brands today',
                  'Odblokuj świetne rabaty w ulubionych sklepach już dziś',
                )}
              </p>
              <Link
                to={l('/discounts')}
                className="mt-auto pt-4 inline-block text-[17px] font-medium text-black underline decoration-[#741FA2] decoration-2 underline-offset-4 transition hover:text-[#741FA2] dark:text-white dark:hover:text-purple-300"
              >
                {t('Browse student deals', 'Przeglądaj zniżki studenckie')}
              </Link>
            </div>

            <div className="flex flex-col items-center text-center">
              <img
                src="/images/icon-instore-deals.svg"
                alt={t('In-store deals', 'Zniżki stacjonarne')}
                width={96}
                height={96}
                loading="lazy"
                decoding="async"
                className="h-24 w-24 object-contain"
              />
              <h3 className="mt-4 text-lg font-bold text-[#020202] dark:text-white">
                {t('In-store deals', 'Zniżki stacjonarne')}
              </h3>
              <p className="mt-1.5 max-w-xs text-[15px] leading-[24px] text-[#3F3F3F] dark:text-slate-300">
                {t(
                  'Discover student discounts near you with the deal finder',
                  'Znajdź zniżki studenckie w swojej okolicy na mapie okazji',
                )}
              </p>
              <Link
                to={l('/local-deals')}
                className="mt-auto pt-4 inline-block text-[17px] font-medium text-black underline decoration-[#741FA2] decoration-2 underline-offset-4 transition hover:text-[#741FA2] dark:text-white dark:hover:text-purple-300"
              >
                {t('Find student discounts', 'Znajdź zniżki w pobliżu')}
              </Link>
            </div>

            <div className="flex flex-col items-center text-center">
              <img
                src="/images/icon-share-friends.svg"
                alt={t('Share with friends', 'Podziel się ze znajomymi')}
                width={96}
                height={96}
                loading="lazy"
                decoding="async"
                className="h-24 w-24 object-contain"
              />
              <h3 className="mt-4 text-lg font-bold text-[#020202] dark:text-white">
                {t('Share with friends', 'Podziel się ze znajomymi')}
              </h3>
              <p className="mt-1.5 max-w-xs text-[15px] leading-[24px] text-[#3F3F3F] dark:text-slate-300">
                {t(
                  'Be part of a community of money smart students',
                  'Dołącz do społeczności studentów, którzy sprytnie oszczędzają',
                )}
              </p>
              <Link
                to={l('/join-now')}
                className="mt-auto pt-4 inline-block text-[17px] font-medium text-black underline decoration-[#741FA2] decoration-2 underline-offset-4 transition hover:text-[#741FA2] dark:text-white dark:hover:text-purple-300"
              >
                {t("Join now, it's free!", 'Dołącz teraz za darmo!')}
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* 5. Official "Found a new deal?" Promo Banner with real doodle background */}
      <section className="cv-auto mx-auto max-w-7xl px-4 pb-3 pt-11 sm:px-6 lg:px-8">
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
                {t('Found a new deal?', 'Znalazłeś nową zniżkę?')}
              </h2>
              <p className="mt-1.5 text-[18px] text-white/95">
                {t(
                  'Share your favourite, event or accommodation in seconds!',
                  'Dodaj ulubioną promocję, wydarzenie lub akademik w kilka sekund!',
                )}
              </p>
            </div>
            <Link
              to={l('/advertise')}
              className="inline-flex shrink-0 items-center justify-center rounded-[30px] bg-white px-7 py-3 text-[16px] font-medium text-[#54366D] shadow-sm transition hover:bg-[#FAFAFA]"
            >
              {t('Submit a deal', 'Zgłoś okazję')}
            </Link>
          </div>
        </div>
      </section>

      {/* 6. Official Bottom 3 Info Cards */}
      <section className="cv-auto mx-auto max-w-7xl space-y-6 px-4 pb-4 pt-11 sm:px-6 lg:px-8">
        {/* Card 1: Why Student Wow Deals? — matching full-bleed left photo alignment */}
        <div className="swd-card-shadow overflow-hidden rounded-[9px] bg-white dark:border dark:border-purple-900/50 dark:bg-[#1B1226]">
          <div className="grid items-stretch lg:grid-cols-12">
            <div className="lg:col-span-5">
              <img
                src="/images/why-wow-deals.jpg"
                alt={t('Why Student Wow Deals', 'Dlaczego Student Wow Deals')}
                loading="lazy"
                decoding="async"
                className="block h-64 w-full object-cover sm:h-72 lg:h-full lg:min-h-[300px]"
              />
            </div>
            <div className="flex flex-col justify-center p-6 sm:p-8 lg:col-span-7 lg:px-10 lg:py-10">
              <h2 className="text-[24px] font-bold text-black dark:text-white">
                {t('Why Student Wow Deals?', 'Dlaczego Student Wow Deals?')}
              </h2>
              <p className="mt-3 text-[15px] leading-[26px] tracking-[0.2px] text-[#181818] dark:text-slate-300">
                {t(
                  'Student Wow Deals is a large organization designed for students of all ages and education levels, including those in primary school, high school, university and online learning. Since our official launch in Queensland, Australia in 2014, we have proudly helped more than 400,000 students save online and in-store. We understand how tough it can be financially while studying which is why our mission is to make student life that little bit more affordable and fun! Thanks to our partners, becoming a member of Student Wow Deals is 100% free forever!',
                  'Student Wow Deals to platforma stworzona z myślą o uczniach i studentach na każdym etapie edukacji: w liceum, na uczelniach wyższych oraz na kursach online. Od 2014 roku pomogliśmy już ponad 400 000 studentów oszczędzać online i stacjonarnie. Wiemy, jak wymagający bywa budżet studencki, dlatego zbieramy najlepsze rabaty, kody i promocje w jednym miejscu. Dzięki naszym partnerom dołączenie do Student Wow Deals jest w 100% darmowe na zawsze!',
                )}
              </p>
            </div>
          </div>
        </div>

        {/* Card 2 & 3 */}
        <div className="grid gap-6 lg:grid-cols-2">
          <div className="swd-card-shadow rounded-[9px] bg-white p-6 sm:p-8 dark:border dark:border-purple-900/50 dark:bg-[#1B1226]">
            <h2 className="text-[24px] font-bold text-black dark:text-white">
              {t('Student Discounts & Deals', 'Zniżki i promocje studenckie')}
            </h2>
            {isPl ? (
              <p className="mt-3 text-[15px] leading-[26px] tracking-[0.3px] text-[#181818] dark:text-slate-300">
                Po rejestracji zyskujesz dostęp do ponad 500 zweryfikowanych{' '}
                <Link to={l('/discounts')} className="font-semibold text-[#741FA2] hover:underline dark:text-purple-300">
                  zniżek studenckich
                </Link>{' '}
                w takich markach jak{' '}
                <Link to={l('/discounts/food-drink')} className="font-semibold text-[#741FA2] hover:underline dark:text-purple-300">
                  Uber Eats
                </Link>
                ,{' '}
                <Link to={l('/discounts/software')} className="font-semibold text-[#741FA2] hover:underline dark:text-purple-300">
                  Canva
                </Link>
                ,{' '}
                <Link to={l('/discounts/health-fitness')} className="font-semibold text-[#741FA2] hover:underline dark:text-purple-300">
                  Decathlon
                </Link>{' '}
                czy ASOS. Na jednej stronie znajdziesz zarówno kody rabatowe online, jak i{' '}
                <Link to={l('/local-deals')} className="font-semibold text-[#741FA2] hover:underline dark:text-purple-300">
                  lokalne oferty
                </Link>{' '}
                oraz akademiki w popularnych miastach studenckich. Masz pomysł na współpracę albo chcesz polecić lokalną zniżkę?{' '}
                <Link to={l('/contact')} className="font-semibold text-[#741FA2] hover:underline dark:text-purple-300">
                  Skontaktuj się z nami
                </Link>
                .
              </p>
            ) : (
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
            )}
          </div>

          <div className="swd-card-shadow flex flex-col justify-between rounded-[9px] bg-white p-6 sm:p-8 dark:border dark:border-purple-900/50 dark:bg-[#1B1226]">
            <div>
              <h2 className="text-[24px] font-bold text-black dark:text-white">
                {t('Student Guides & Tips', 'Poradniki i wskazówki dla studentów')}
              </h2>
              <p className="mt-3 text-[15px] leading-[26px] tracking-[0.3px] text-[#181818] dark:text-slate-300">
                {isPl ? (
                  <>
                    Szukasz praktycznych poradników o oszczędzaniu, budżecie studenckim i podróżach? Sprawdź nasz{' '}
                    <Link to="/blog" className="font-semibold text-[#741FA2] hover:underline dark:text-purple-300">
                      blog studencki (EN)
                    </Link>{' '}
                    z aktualnymi artykułami i zestawieniami najlepszych okazji. Zacznij już dziś i dołącz do studentów, którzy oszczędzają na co dzień!
                  </>
                ) : (
                  <>
                    Are you looking for helpful student guides &amp; tips? We also have you covered with up-to-date news, fun competitions, job opportunities,{' '}
                    <Link to="/blog" className="font-semibold text-[#741FA2] hover:underline dark:text-purple-300">
                      student news
                    </Link>{' '}
                    and more which can be found under our resources section. Get started today and join a community of like minded students saving every day!
                  </>
                )}
              </p>
            </div>
            <div className="mt-6 flex flex-wrap gap-3">
              <Link
                to="/blog"
                className="inline-flex items-center gap-1.5 rounded-full bg-[#741FA2] px-6 py-2.5 text-sm font-medium text-white transition hover:bg-[#54366D]"
              >
                {t('Read Student Blog', 'Czytaj blog studencki (EN)')}
                <ChevronRight className="h-4 w-4" />
              </Link>
              <Link
                to={l('/how-it-works')}
                className="inline-flex items-center gap-1.5 rounded-full border-2 border-[#741FA2] px-6 py-2 text-sm font-medium text-[#741FA2] transition hover:bg-[#741FA2] hover:text-white dark:border-purple-400 dark:text-purple-300"
              >
                {t('How It Works', 'Jak to działa')}
              </Link>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
