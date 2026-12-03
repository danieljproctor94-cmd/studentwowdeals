import { useMemo } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, Bookmark } from 'lucide-react';
import { DEALS } from '../data/deals';
import { useApp } from '../context/AppContext';
import { DealCard } from '../components/DealCard';

export default function SavedPage() {
  const { savedIds } = useApp();

  const savedDeals = useMemo(
    () => DEALS.filter((deal) => savedIds.includes(deal.id)),
    [savedIds],
  );

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
      <div className="border-b border-slate-200 pb-6 dark:border-slate-800">
        <div className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-indigo-600 dark:text-indigo-400">
          <Bookmark className="h-4 w-4" />
          Personal Watchlist
        </div>
        <h1 className="mt-1 text-3xl font-extrabold text-slate-900 dark:text-white">
          Saved Deals ({savedDeals.length})
        </h1>
        <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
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
        <div className="mt-10 rounded-3xl border border-dashed border-slate-300 bg-white p-12 text-center dark:border-slate-700 dark:bg-slate-900">
          <Bookmark className="mx-auto h-10 w-10 text-slate-300 dark:text-slate-600" />
          <h2 className="mt-4 text-lg font-bold text-slate-900 dark:text-white">
            No saved deals yet
          </h2>
          <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
            Tap the bookmark icon on any deal card to keep it handy for checkout.
          </p>
          <Link
            to="/deals"
            className="mt-6 inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-indigo-500"
          >
            Browse Deals
            <ArrowRight className="h-4 w-4" />
          </Link>
        </div>
      )}
    </div>
  );
}
