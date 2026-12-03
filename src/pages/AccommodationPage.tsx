import { Link } from 'react-router-dom';
import { Building2, CheckCircle2, MapPin, ShieldCheck, Wifi } from 'lucide-react';
import { useLocalListings } from '../hooks/useCloudData';

export default function AccommodationPage() {
  const { listings } = useLocalListings();
  const rentals = listings.filter((item) => item.listingType === 'rent');

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
      <div className="swd-hero-shadow rounded-[9px] bg-white p-8 sm:p-10 dark:border dark:border-purple-900/50 dark:bg-[#1B1226]">
        <span className="inline-flex items-center gap-1.5 rounded-full bg-[#741FA2]/10 px-3.5 py-1 text-xs font-semibold text-[#741FA2] dark:text-purple-200">
          <Building2 className="h-3.5 w-3.5" />
          Student Accommodation Directory
        </span>
        <h1 className="mt-3 text-3xl font-bold text-[#020202] sm:text-4xl dark:text-white">
          Student Accommodation Near Your Campus
        </h1>
        <p className="mt-3 max-w-2xl text-[15px] leading-[25px] text-[#3F3F3F] dark:text-slate-300">
          Compare purpose-built student apartments, shared rooms, and campus residences with all-inclusive bills, high-speed Wi-Fi, and student move-in offers.
        </p>

        <div className="mt-6 flex flex-wrap gap-3">
          <Link
            to="/local-deals"
            className="rounded-full bg-[#741FA2] px-6 py-2.5 text-sm font-medium text-white transition hover:bg-[#54366D]"
          >
            Open Local Map Finder
          </Link>
          <Link
            to="/add-listing"
            className="rounded-full border-2 border-[#741FA2] px-6 py-2 text-sm font-medium text-[#741FA2] transition hover:bg-[#741FA2] hover:text-white dark:border-purple-400 dark:text-purple-300"
          >
            List Student Accommodation
          </Link>
        </div>
      </div>

      <div className="mt-8 grid gap-6 md:grid-cols-2">
        {rentals.map((item) => (
          <article
            key={item.id}
            className="swd-card-shadow overflow-hidden rounded-[9px] border border-white bg-white dark:border-purple-900/50 dark:bg-[#1B1226]"
          >
            <div className="relative h-52 w-full overflow-hidden">
              <img src={item.coverUrl} alt={item.title} className="h-full w-full object-cover" />
              <span className="absolute left-3 top-3 rounded-full bg-[#741FA2] px-3 py-1 text-xs font-semibold text-white">
                {item.badge}
              </span>
            </div>
            <div className="p-6">
              <p className="text-xs font-semibold text-[#741FA2] dark:text-purple-300">{item.brand}</p>
              <h2 className="mt-1 text-xl font-bold text-[#020202] dark:text-white">{item.title}</h2>
              <p className="mt-2 text-sm leading-relaxed text-[#3F3F3F] dark:text-slate-300">
                {item.excerpt}
              </p>
              <p className="mt-3 inline-flex items-center gap-1.5 text-xs font-medium text-[#3F3F3F] dark:text-slate-400">
                <MapPin className="h-4 w-4 text-[#741FA2]" />
                {item.location}
              </p>
              <div className="mt-4 flex flex-wrap gap-3 text-xs text-[#3F3F3F] dark:text-slate-300">
                <span className="inline-flex items-center gap-1">
                  <Wifi className="h-3.5 w-3.5 text-[#741FA2]" /> High-Speed Wi-Fi
                </span>
                <span className="inline-flex items-center gap-1">
                  <ShieldCheck className="h-3.5 w-3.5 text-[#23A455]" /> Verified Student Living
                </span>
                <span className="inline-flex items-center gap-1">
                  <CheckCircle2 className="h-3.5 w-3.5 text-[#23A455]" /> Furnished Rooms
                </span>
              </div>
            </div>
          </article>
        ))}
      </div>
    </div>
  );
}
