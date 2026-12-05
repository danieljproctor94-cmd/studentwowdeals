import { useEffect, useMemo, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import {
  CheckCircle2,
  ChevronDown,
  ChevronRight,
  Compass,
  Globe,
  HelpCircle,
  MapPin,
  PlusCircle,
} from 'lucide-react';
import { useCatalogDeals, useCountries } from '../hooks/useCloudData';
import { useApp } from '../context/AppContext';
import { useLocale } from '../hooks/useLocale';
import { DealCard } from '../components/DealCard';
import { CountryFlag } from '../components/CountryFlag';
import { PartnerLogo, resolveBrandLogo } from '../components/PartnerLogo';
import { getAllLocalDeals } from '../data/sitemapCatalog';
import { getCountryDetail } from '../data/countryDetails';
import { getCountryPath } from '../lib/routes';
import {
  isDealAvailableInCountry,
  isDealCountrySpecific,
} from '../lib/geoDeals';

interface CountryListPageProps {
  forcedCode?: string;
}

export default function CountryListPage({ forcedCode }: CountryListPageProps = {}) {
  const { code: paramCode } = useParams<{ code?: string }>();
  const code = (forcedCode ?? paramCode)?.toLowerCase();
  const { countries } = useCountries();
  const { entries: catalogEntries, deals } = useCatalogDeals();
  const { setCountryCode } = useApp();
  const { isPl, t } = useLocale();
  const activeCountry = countries.find((c) => c.code.toLowerCase() === code);
  const countryDetail = getCountryDetail(activeCountry?.code);
  const [openFaq, setOpenFaq] = useState<number | null>(0);

  useEffect(() => {
    setOpenFaq(0);
  }, [activeCountry?.code]);

  // Show ONLY deals belonging to this country (dedicated country deals + region-specific online deals)
  const countrySpecificDeals = useMemo(() => {
    if (!activeCountry) return [];
    return catalogEntries.filter(
      (entry) =>
        entry.kind !== 'local' && isDealCountrySpecific(entry, activeCountry.code),
    );
  }, [activeCountry, catalogEntries]);

  // Top featured deals valid in THIS country + global online deals (never other countries)
  const scopedTopDeals = useMemo(() => {
    if (!activeCountry) return [];
    return deals
      .filter((deal) => isDealAvailableInCountry(deal, activeCountry.code))
      .sort((a, b) => {
        const aSpec = isDealCountrySpecific(a, activeCountry.code) ? 1 : 0;
        const bSpec = isDealCountrySpecific(b, activeCountry.code) ? 1 : 0;
        if (aSpec !== bSpec) return bSpec - aSpec;
        return b.verifiedCount - a.verifiedCount;
      });
  }, [activeCountry, deals]);

  // Global online brands available in this country (excluding other countries' local/regional brands)
  const scopedGlobalCatalog = useMemo(() => {
    if (!activeCountry) return [];
    return catalogEntries
      .filter(
        (entry) =>
          entry.kind === 'online' &&
          !isDealCountrySpecific(entry, activeCountry.code) &&
          isDealAvailableInCountry(entry, activeCountry.code),
      )
      .slice(0, 18);
  }, [activeCountry, catalogEntries]);

  const auLocalHighlights = activeCountry?.code === 'au' ? getAllLocalDeals().slice(0, 12) : [];
  const isPolish = activeCountry?.code.toLowerCase() === 'pl';

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
      {activeCountry ? (
        <div>
          <div className="swd-hero-shadow overflow-hidden rounded-[9px] bg-white dark:border dark:border-purple-900/50 dark:bg-[#1B1226]">
            {activeCountry.image && (
              <div className="relative h-48 w-full overflow-hidden sm:h-60">
                <img
                  src={activeCountry.image}
                  alt={activeCountry.name}
                  className="h-full w-full object-cover"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-black/50 via-black/15 to-transparent" />
                <div className="absolute bottom-4 left-6 flex items-center gap-3">
                  <CountryFlag
                    code={activeCountry.code}
                    className="h-9 w-9 shadow-md ring-2 ring-white"
                  />
                  <span className="rounded-full bg-white/95 px-3 py-1 text-xs font-bold text-[#741FA2] shadow-sm">
                    {activeCountry.dealsCount}
                  </span>
                </div>
              </div>
            )}
            <div className="p-6 sm:p-8">
              <Link
                to="/country-list"
                className="text-xs font-semibold text-[#741FA2] hover:underline dark:text-purple-300"
              >
                &larr; {isPolish ? 'Wszystkie kraje' : 'All Countries'}
              </Link>
              <h1 className="mt-2 flex items-center gap-3 text-3xl font-bold text-[#020202] sm:text-4xl dark:text-white">
                {!activeCountry.image && (
                  <CountryFlag code={activeCountry.code} className="h-8 w-8" />
                )}
                {isPolish
                  ? 'Zniżki Studenckie w Polsce'
                  : `${activeCountry.name} Student Discounts`}
              </h1>
              <p className="mt-2 max-w-2xl text-[15px] text-[#3F3F3F] dark:text-slate-300">
                {activeCountry.description}
              </p>

              {activeCountry.code === 'au' && (
                <div className="mt-5 flex flex-wrap gap-3">
                  <Link
                    to="/brisbane-student-discounts"
                    className="inline-flex items-center gap-1.5 rounded-full bg-[#741FA2] px-5 py-2 text-xs font-semibold text-white transition hover:bg-[#54366D]"
                  >
                    <MapPin className="h-3.5 w-3.5" />
                    Brisbane Student Discounts
                  </Link>
                  <Link
                    to="/student-travel-tours"
                    className="inline-flex items-center gap-1.5 rounded-full border border-[#741FA2]/30 px-5 py-2 text-xs font-semibold text-[#741FA2] transition hover:bg-[#741FA2]/5 dark:text-purple-200"
                  >
                    <Compass className="h-3.5 w-3.5" />
                    Student Travel Tours
                  </Link>
                </div>
              )}
            </div>
          </div>

          {/* Dedicated Country-Specific Deals Section (e.g. UK + Admin country deals) */}
          {countrySpecificDeals.length > 0 && (
            <section className="mt-10">
              <h2 className="text-xl font-bold text-[#020202] dark:text-white">
                {isPolish
                  ? `Polecane zniżki studenckie w Polsce (${countrySpecificDeals.length})`
                  : `Featured ${activeCountry.name} Student Discounts (${countrySpecificDeals.length})`}
              </h2>
              <div className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                {countrySpecificDeals.map((deal) => (
                  <Link
                    key={deal.path}
                    to={deal.path}
                    className="swd-card-shadow group flex min-w-0 max-w-full items-center gap-4 overflow-hidden rounded-[9px] border border-white bg-white p-4 transition hover:-translate-y-0.5 hover:border-[#741FA2]/40 dark:border-purple-900/50 dark:bg-[#1B1226]"
                  >
                    <PartnerLogo
                      name={deal.brand}
                      logoUrl={resolveBrandLogo(deal.brand, deal.logoUrl)}
                      sizeClass="h-12 w-12"
                      paddingClass="p-1.5"
                    />
                    <div className="min-w-0 flex-1">
                      <span className="inline-block rounded-full bg-[#741FA2]/10 px-2 py-0.5 text-[11px] font-semibold text-[#741FA2] dark:bg-purple-500/20 dark:text-purple-200">
                        {deal.discountBadge}
                      </span>
                      <h3 className="mt-1 truncate text-sm font-bold text-[#020202] group-hover:text-[#741FA2] dark:text-white">
                        {deal.title}
                      </h3>
                    </div>
                    <ChevronRight className="h-4 w-4 shrink-0 text-slate-400 group-hover:text-[#741FA2]" />
                  </Link>
                ))}
              </div>
            </section>
          )}

          {/* Featured Deals in This Country + Global Online Deals */}
          <h2 className="mt-10 text-xl font-bold text-[#020202] dark:text-white">
            {isPolish
              ? 'Najlepsze zniżki studenckie w Polsce i online'
              : `Top Student Deals in ${activeCountry.name} & Global Online`}
          </h2>
          <div className="mt-4 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {scopedTopDeals.slice(0, 9).map((deal) => (
              <DealCard key={deal.id} deal={deal} />
            ))}
          </div>

          {scopedGlobalCatalog.length > 0 && (
            <section className="mt-12">
              <div className="flex items-center justify-between gap-3">
                <h2 className="text-xl font-bold text-[#020202] dark:text-white">
                  {isPolish
                    ? 'Popularne marki online dostępne w Polsce'
                    : `Popular Global Online Brands Available in ${activeCountry.name}`}
                </h2>
                <Link
                  to="/discounts"
                  onClick={() => setCountryCode(activeCountry.code)}
                  className="inline-flex items-center gap-0.5 text-sm font-semibold text-[#741FA2] hover:underline dark:text-purple-300"
                >
                  {isPolish ? 'Zobacz wszystkie' : 'Browse All'}
                  <ChevronRight className="h-4 w-4" />
                </Link>
              </div>
              <div className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                {scopedGlobalCatalog.map((deal) => (
                  <Link
                    key={deal.path}
                    to={deal.path}
                    className="swd-card-shadow group flex min-w-0 max-w-full items-center gap-4 overflow-hidden rounded-[9px] border border-white bg-white p-4 transition hover:-translate-y-0.5 hover:border-[#741FA2]/40 dark:border-purple-900/50 dark:bg-[#1B1226]"
                  >
                    <PartnerLogo
                      name={deal.brand}
                      logoUrl={resolveBrandLogo(deal.brand, deal.logoUrl)}
                      sizeClass="h-11 w-11"
                      paddingClass="p-1.5"
                    />
                    <div className="min-w-0 flex-1">
                      <span className="inline-block rounded-full bg-[#741FA2]/10 px-2 py-0.5 text-[11px] font-semibold text-[#741FA2] dark:bg-purple-500/20 dark:text-purple-200">
                        {deal.discountBadge}
                      </span>
                      <h3 className="mt-1 truncate text-sm font-bold text-[#020202] group-hover:text-[#741FA2] dark:text-white">
                        {deal.brand}
                      </h3>
                    </div>
                    <ChevronRight className="h-4 w-4 shrink-0 text-slate-400 group-hover:text-[#741FA2]" />
                  </Link>
                ))}
              </div>
            </section>
          )}

          {/* Local In-Store Deals Showcase on /au */}
          {auLocalHighlights.length > 0 && (
            <section className="mt-12">
              <div className="flex items-center justify-between">
                <h2 className="text-xl font-bold text-[#020202] dark:text-white">
                  Popular Australian In-Store Deals
                </h2>
                <Link
                  to="/local-deals"
                  className="inline-flex items-center gap-0.5 text-sm font-semibold text-[#741FA2] hover:underline dark:text-purple-300"
                >
                  View All Local Deals
                  <ChevronRight className="h-4 w-4" />
                </Link>
              </div>
              <div className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                {auLocalHighlights.map((item) => (
                  <Link
                    key={item.path}
                    to={item.path}
                    className="swd-card-shadow group flex min-w-0 max-w-full items-center gap-4 overflow-hidden rounded-[9px] border border-white bg-white p-4 transition hover:-translate-y-0.5 hover:border-[#741FA2]/40 dark:border-purple-900/50 dark:bg-[#1B1226]"
                  >
                    <PartnerLogo name={item.brand} sizeClass="h-11 w-11" paddingClass="p-1.5" />
                    <div className="min-w-0 flex-1">
                      <h3 className="truncate text-sm font-bold text-[#020202] group-hover:text-[#741FA2] dark:text-white">
                        {item.title}
                      </h3>
                      <p className="mt-0.5 text-xs text-[#3F3F3F] dark:text-slate-400">
                        {item.location}
                      </p>
                    </div>
                    <ChevronRight className="h-4 w-4 shrink-0 text-slate-400 group-hover:text-[#741FA2]" />
                  </Link>
                ))}
              </div>
            </section>
          )}

          {/* Individualized About Section for This Country */}
          {countryDetail && (
            <section className="swd-card-shadow mt-14 overflow-hidden rounded-[12px] border border-white bg-white p-6 sm:p-8 lg:p-10 dark:border-purple-900/50 dark:bg-[#1B1226]">
              <div className="flex flex-wrap items-center gap-3">
                <CountryFlag
                  code={activeCountry.code}
                  className="h-8 w-8 shadow-xs ring-2 ring-[#741FA2]/15"
                />
                <span className="text-xs font-bold uppercase tracking-wider text-[#741FA2] dark:text-purple-300">
                  {countryDetail.aboutBadge}
                </span>
              </div>

              <h2 className="mt-3 text-2xl font-bold text-[#020202] sm:text-3xl dark:text-white">
                {countryDetail.aboutTitle}
              </h2>

              <div className="mt-4 max-w-4xl space-y-3.5 text-[15px] leading-[26px] text-[#3F3F3F] dark:text-slate-300">
                {countryDetail.aboutParagraphs.map((para) => (
                  <p key={para}>{para}</p>
                ))}
              </div>

              {/* Popular Student Cities */}
              <div className="mt-6">
                <p className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                  {isPolish
                    ? 'Popularne miasta studenckie w Polsce'
                    : `Popular Student Cities in ${activeCountry.name}`}
                </p>
                <div className="mt-2.5 flex flex-wrap gap-2">
                  {countryDetail.studentCities.map((city) => (
                    <span
                      key={city}
                      className="inline-flex items-center gap-1.5 rounded-full border border-[#741FA2]/20 bg-[#741FA2]/5 px-3.5 py-1.5 text-xs font-semibold text-[#54366D] dark:border-purple-500/30 dark:bg-purple-500/15 dark:text-purple-200"
                    >
                      <MapPin className="h-3.5 w-3.5 text-[#741FA2] dark:text-purple-300" />
                      {city}
                    </span>
                  ))}
                </div>
              </div>

              {/* 3 Localized Highlights */}
              <div className="mt-7 grid gap-4 border-t border-slate-100 pt-6 sm:grid-cols-3 dark:border-purple-900/50">
                {countryDetail.highlights.map((item) => (
                  <div
                    key={item.label}
                    className="rounded-[10px] border border-slate-100 bg-[#FAFAFA] p-4 dark:border-purple-900/50 dark:bg-[#140D1E]"
                  >
                    <p className="inline-flex items-center gap-1.5 text-sm font-bold text-[#020202] dark:text-white">
                      <CheckCircle2 className="h-4 w-4 shrink-0 text-[#741FA2] dark:text-purple-300" />
                      {item.label}
                    </p>
                    <p className="mt-1.5 text-xs leading-relaxed text-[#3F3F3F] dark:text-slate-300">
                      {item.detail}
                    </p>
                  </div>
                ))}
              </div>
            </section>
          )}

          {/* Individualized Country FAQs Accordion */}
          {countryDetail && countryDetail.faqs.length > 0 && (
            <section className="swd-card-shadow mt-8 rounded-[12px] border border-white bg-white p-6 sm:p-8 lg:p-10 dark:border-purple-900/50 dark:bg-[#1B1226]">
              <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                <div>
                  <span className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-[#741FA2] dark:text-purple-300">
                    <HelpCircle className="h-3.5 w-3.5" />
                    {isPolish ? 'Najczęściej zadawane pytania' : 'Frequently Asked Questions'}
                  </span>
                  <h2 className="mt-1 text-2xl font-bold text-[#020202] dark:text-white">
                    {countryDetail.faqTitle}
                  </h2>
                </div>
                <Link
                  to="/add-listing"
                  className="inline-flex shrink-0 items-center gap-1.5 self-start rounded-full border border-[#741FA2]/30 bg-[#741FA2]/5 px-4 py-2 text-xs font-semibold text-[#741FA2] transition hover:bg-[#741FA2] hover:text-white sm:self-auto dark:text-purple-200"
                >
                  <PlusCircle className="h-3.5 w-3.5" />
                  {isPolish ? 'Dodaj zniżkę w Polsce' : `Submit a ${activeCountry.name} Deal`}
                </Link>
              </div>

              <div className="mt-6 divide-y divide-slate-100 rounded-[10px] border border-slate-200/80 dark:divide-purple-900/50 dark:border-purple-900/50">
                {countryDetail.faqs.map((faq, idx) => {
                  const isOpen = openFaq === idx;
                  return (
                    <div key={faq.q} className="px-5 py-4">
                      <button
                        type="button"
                        onClick={() => setOpenFaq(isOpen ? null : idx)}
                        aria-expanded={isOpen}
                        className="flex w-full items-center justify-between gap-4 text-left text-[15px] font-semibold text-[#020202] transition hover:text-[#741FA2] cursor-pointer dark:text-white dark:hover:text-purple-300"
                      >
                        <span>{faq.q}</span>
                        <ChevronDown
                          className={`h-4 w-4 shrink-0 text-[#741FA2] transition-transform duration-200 dark:text-purple-300 ${
                            isOpen ? 'rotate-180' : ''
                          }`}
                        />
                      </button>
                      {isOpen && (
                        <p className="mt-2.5 pr-6 text-sm leading-relaxed text-[#3F3F3F] dark:text-slate-300">
                          {faq.a}
                        </p>
                      )}
                    </div>
                  );
                })}
              </div>
            </section>
          )}
        </div>
      ) : (
        <div>
          <div className="border-b border-slate-200/80 pb-6 dark:border-purple-900/50">
            <span className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-[#741FA2] dark:text-purple-300">
              <Globe className="h-4 w-4" />
              {t('Global Student Discounts', 'Zniżki studenckie na świecie')}
            </span>
            <h1 className="mt-1 text-3xl font-bold text-[#020202] sm:text-4xl dark:text-white">
              {t('Select Your Country', 'Wybierz swój kraj')}
            </h1>
            <p className="mt-2 text-[15px] text-[#3F3F3F] dark:text-slate-300">
              {t(
                'Choose your country to browse local in-store deals and region-specific student codes.',
                'Wybierz kraj, aby przeglądać lokalne zniżki stacjonarne i regionalne kody studenckie.',
              )}
            </p>
          </div>

          <div className="mt-8 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {countries.map((country) => (
              <Link
                key={country.code}
                to={getCountryPath(country.code)}
                onClick={() => setCountryCode(country.code)}
                className="swd-card-shadow group flex flex-col overflow-hidden rounded-[9px] border border-white bg-white transition hover:-translate-y-0.5 hover:border-[#741FA2]/40 dark:border-purple-900/50 dark:bg-[#1B1226]"
              >
                <div className="relative h-40 w-full overflow-hidden bg-[#741FA2]/8">
                  {country.image ? (
                    <img
                      src={country.image}
                      alt={country.name}
                      loading="lazy"
                      decoding="async"
                      className="h-full w-full object-cover transition duration-300 group-hover:scale-105"
                    />
                  ) : (
                    <div className="flex h-full items-center justify-center">
                      <CountryFlag code={country.code} className="h-12 w-12" />
                    </div>
                  )}
                  <div className="pointer-events-none absolute inset-x-0 bottom-0 h-12 bg-gradient-to-t from-black/35 to-transparent" />
                  <div className="absolute bottom-2.5 left-3 flex items-center">
                    <CountryFlag
                      code={country.code}
                      className="h-7 w-7 shadow-md ring-2 ring-white"
                    />
                  </div>
                </div>
                <div className="flex flex-1 flex-col p-5">
                  <div className="flex items-center justify-between gap-2">
                    <h2 className="text-lg font-bold text-[#020202] group-hover:text-[#741FA2] dark:text-white">
                      {country.name}
                    </h2>
                    <span className="shrink-0 rounded-full bg-[#741FA2]/10 px-2.5 py-0.5 text-xs font-semibold text-[#741FA2] dark:bg-purple-500/20 dark:text-purple-200">
                      {country.dealsCount}
                    </span>
                  </div>
                  <p className="mt-2 flex-1 text-xs leading-relaxed text-[#3F3F3F] dark:text-slate-300">
                    {country.description}
                  </p>
                  <span className="mt-4 inline-flex items-center gap-1 text-xs font-bold text-[#741FA2] dark:text-purple-300">
                    {country.code.toLowerCase() === 'pl'
                      ? 'Sprawdź oferty w Polsce'
                      : isPl
                        ? `Zobacz: ${country.name}`
                        : `Explore ${country.name}`}
                    <ChevronRight className="h-4 w-4" />
                  </span>
                </div>
              </Link>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
