import { Link, useParams } from 'react-router-dom';
import { ChevronRight, Globe } from 'lucide-react';
import { useCountries, useDeals } from '../hooks/useCloudData';
import { DealCard } from '../components/DealCard';

export default function CountryListPage() {
  const { code } = useParams<{ code?: string }>();
  const { countries } = useCountries();
  const { deals } = useDeals();
  const activeCountry = countries.find((c) => c.code === code);

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
      {activeCountry ? (
        <div>
          <div className="swd-hero-shadow rounded-[9px] bg-white p-8 dark:border dark:border-purple-900/50 dark:bg-[#1B1226]">
            <Link
              to="/country-list"
              className="text-xs font-semibold text-[#741FA2] hover:underline dark:text-purple-300"
            >
              &larr; All Countries
            </Link>
            <h1 className="mt-2 text-3xl font-bold text-[#020202] sm:text-4xl dark:text-white">
              {activeCountry.flag} {activeCountry.name} Student Discounts
            </h1>
            <p className="mt-2 max-w-2xl text-[15px] text-[#3F3F3F] dark:text-slate-300">
              {activeCountry.description}
            </p>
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
                {country.image ? (
                  <img
                    src={country.image}
                    alt={country.name}
                    loading="lazy"
                    decoding="async"
                    className="h-36 w-full object-cover transition duration-300 group-hover:scale-105"
                  />
                ) : (
                  <div className="flex h-36 items-center justify-center bg-[#741FA2]/8 text-5xl">
                    {country.flag}
                  </div>
                )}
                <div className="flex flex-1 flex-col p-5">
                  <div className="flex items-center justify-between">
                    <h2 className="text-lg font-bold text-[#020202] group-hover:text-[#741FA2] dark:text-white">
                      {country.name}
                    </h2>
                    <span className="rounded-full bg-[#741FA2]/10 px-2.5 py-0.5 text-xs font-semibold text-[#741FA2] dark:text-purple-200">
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
