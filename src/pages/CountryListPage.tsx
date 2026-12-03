import { Link, useParams } from 'react-router-dom';
import { ChevronRight, Globe } from 'lucide-react';
import { useCountries, useDeals } from '../hooks/useCloudData';
import { DealCard } from '../components/DealCard';
import { CountryFlag } from '../components/CountryFlag';

export default function CountryListPage() {
  const { code } = useParams<{ code?: string }>();
  const { countries } = useCountries();
  const { deals } = useDeals();
  const activeCountry = countries.find((c) => c.code === code);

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
            <div className="p-8">
              <Link
                to="/country-list"
                className="text-xs font-semibold text-[#741FA2] hover:underline dark:text-purple-300"
              >
                &larr; All Countries
              </Link>
              <h1 className="mt-2 flex items-center gap-3 text-3xl font-bold text-[#020202] sm:text-4xl dark:text-white">
                {!activeCountry.image && (
                  <CountryFlag code={activeCountry.code} className="h-8 w-8" />
                )}
                {activeCountry.name} Student Discounts
              </h1>
              <p className="mt-2 max-w-2xl text-[15px] text-[#3F3F3F] dark:text-slate-300">
                {activeCountry.description}
              </p>
            </div>
          </div>

          <div className="mt-8 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {deals.slice(0, 9).map((deal) => (
              <DealCard key={deal.id} deal={deal} />
            ))}
          </div>
        </div>
      ) : (
        <div>
          <div className="border-b border-slate-200/80 pb-6 dark:border-purple-900/50">
            <span className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-[#741FA2] dark:text-purple-300">
              <Globe className="h-4 w-4" />
              Global Student Discounts
            </span>
            <h1 className="mt-1 text-3xl font-bold text-[#020202] sm:text-4xl dark:text-white">
              Select Your Country
            </h1>
            <p className="mt-2 text-[15px] text-[#3F3F3F] dark:text-slate-300">
              Choose your country to browse local in-store deals and region-specific student codes.
            </p>
          </div>

          <div className="mt-8 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {countries.map((country) => (
              <Link
                key={country.code}
                to={`/country/${country.code}`}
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
                    <span className="shrink-0 rounded-full bg-[#741FA2]/10 px-2.5 py-0.5 text-xs font-semibold text-[#741FA2] dark:text-purple-200">
                      {country.dealsCount}
                    </span>
                  </div>
                  <p className="mt-2 flex-1 text-xs leading-relaxed text-[#3F3F3F] dark:text-slate-300">
                    {country.description}
                  </p>
                  <span className="mt-4 inline-flex items-center gap-1 text-xs font-bold text-[#741FA2] dark:text-purple-300">
                    Explore {country.name}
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
