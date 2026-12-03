import { useMemo } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, Bookmark } from 'lucide-react';
import { useDeals } from '../hooks/useCloudData';
import { useApp } from '../context/AppContext';
import { DealCard } from '../components/DealCard';

export default function SavedPage() {
  const { savedIds } = useApp();
  const { deals } = useDeals();

  const savedDeals = useMemo(
    () => deals.filter((deal) => savedIds.includes(deal.id)),
    [deals, savedIds],
  );

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
      <div className="border-b border-slate-200/80 pb-6 dark:border-purple-900/50">
        <div className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-[#741FA2] dark:text-purple-300">
          <Bookmark className="h-4 w-4" />
          Personal Watchlist
        </div>
        <h1 className="mt-1 text-3xl font-bold text-[#020202] dark:text-white">
          Saved Deals ({savedDeals.length})
        </h1>
        <p className="mt-1 text-sm text-[#3F3F3F] dark:text-slate-300">
          Bookmark offers you want to redeem later. Saved automatically on this device.
        </p>
      </div>

      {savedDeals.length > 0 ? (
        <div className="mt-7 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {savedDeals.map((deal) => (
            <DealCard key={deal.id} deal={deal} />
          ))}
        </div>
      ) : (
        <div className="swd-card-shadow mt-10 rounded-[9px] bg-white p-12 text-center dark:border dark:border-purple-900/50 dark:bg-[#1B1226]">
          <Bookmark className="mx-auto h-10 w-10 text-[#741FA2]/40" />
          <h2 className="mt-4 text-lg font-bold text-[#020202] dark:text-white">
            No saved deals yet
          </h2>
          <p className="mt-1 text-sm text-[#3F3F3F] dark:text-slate-300">
            Tap the bookmark icon on any deal card to keep it handy for checkout.
          </p>
          <Link
            to="/discounts"
            className="mt-6 inline-flex items-center gap-2 rounded-full bg-[#741FA2] px-6 py-2.5 text-sm font-medium text-white transition hover:bg-[#54366D]"
          >
            Browse Deals
            <ArrowRight className="h-4 w-4" />
          </Link>
        </div>
      )}
    </div>
  );
}
