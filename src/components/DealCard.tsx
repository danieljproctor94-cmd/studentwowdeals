import { memo } from 'react';
import {
  Bookmark,
  CheckCircle2,
  Clock,
  Flame,
  Sparkles,
  Tag,
  Ticket,
} from 'lucide-react';
import type { Deal } from '../types/deal';
import { useApp } from '../context/AppContext';

interface DealCardProps {
  deal: Deal;
}

export const DealCard = memo(function DealCard({ deal }: DealCardProps) {
  const { isDealSaved, toggleSaveDeal, openDealModal } = useApp();
  const saved = isDealSaved(deal.id);

  return (
    <article className="group relative flex flex-col overflow-hidden rounded-2xl border border-slate-200/80 bg-white p-5 shadow-xs transition duration-200 hover:-translate-y-0.5 hover:border-indigo-300/80 hover:shadow-lg hover:shadow-indigo-500/5 dark:border-slate-800/80 dark:bg-slate-900/90 dark:hover:border-indigo-500/40">
      {/* Top row: brand + badges + save */}
      <div className="flex items-start justify-between gap-3">
        <div className="flex items-center gap-3 min-w-0">
          <div
            className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-xl font-bold text-sm tracking-tight shadow-xs ${deal.brandBg} ${deal.brandText}`}
            aria-hidden="true"
          >
            {deal.brandInitials}
          </div>
          <div className="min-w-0">
            <div className="flex items-center gap-1.5">
              <span className="truncate text-sm font-semibold text-slate-900 dark:text-white">
                {deal.brand}
              </span>
              {deal.trending && (
                <span
                  title="Trending on campus"
                  className="inline-flex items-center gap-0.5 rounded-full bg-orange-500/10 px-1.5 py-0.5 text-[10px] font-semibold text-orange-600 dark:text-orange-400"
                >
                  <Flame className="h-3 w-3" />
                  Hot
                </span>
              )}
            </div>
            <div className="mt-0.5 flex items-center gap-1.5 text-xs text-slate-500 dark:text-slate-400">
              <CheckCircle2 className="h-3.5 w-3.5 text-emerald-500" />
              <span>{deal.verifiedCount.toLocaleString()} verified</span>
            </div>
          </div>
        </div>

        <button
          type="button"
          onClick={() => toggleSaveDeal(deal)}
          aria-label={saved ? `Remove ${deal.brand} from saved deals` : `Save ${deal.brand} deal`}
          aria-pressed={saved}
          className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border transition cursor-pointer ${
            saved
              ? 'border-indigo-200 bg-indigo-50 text-indigo-600 dark:border-indigo-500/40 dark:bg-indigo-500/15 dark:text-indigo-300'
              : 'border-slate-200 bg-slate-50 text-slate-400 hover:border-slate-300 hover:text-slate-700 dark:border-slate-800 dark:bg-slate-800/60 dark:hover:text-slate-200'
          }`}
        >
          <Bookmark className={`h-4 w-4 ${saved ? 'fill-current' : ''}`} />
        </button>
      </div>

      {/* Discount badges */}
      <div className="mt-4 flex flex-wrap items-center gap-2">
        <span className="inline-flex items-center gap-1 rounded-lg bg-indigo-600 px-2.5 py-1 text-xs font-bold tracking-wide text-white shadow-xs">
          <Tag className="h-3 w-3" />
          {deal.discountBadge}
        </span>
        {deal.cashbackBonus && (
          <span className="inline-flex items-center gap-1 rounded-lg bg-emerald-500/10 px-2.5 py-1 text-xs font-semibold text-emerald-700 ring-1 ring-inset ring-emerald-500/20 dark:text-emerald-300">
            <Sparkles className="h-3 w-3" />+ {deal.cashbackBonus}
          </span>
        )}
      </div>

      {/* Copy */}
      <h3 className="mt-3 text-base font-bold leading-snug text-slate-900 group-hover:text-indigo-600 transition-colors dark:text-white dark:group-hover:text-indigo-400">
        <button
          type="button"
          onClick={() => openDealModal(deal)}
          className="text-left cursor-pointer focus:outline-none"
        >
          {deal.title}
        </button>
      </h3>
      <p className="mt-1.5 line-clamp-2 text-sm leading-relaxed text-slate-600 dark:text-slate-400">
        {deal.subtitle}
      </p>

      {/* Footer CTA */}
      <div className="mt-auto pt-5">
        <div className="mb-3 flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
          <span className="inline-flex items-center gap-1">
            <Clock className="h-3.5 w-3.5" />
            {deal.expiresInDays <= 5 ? (
              <span className="font-semibold text-rose-600 dark:text-rose-400">
                Ends in {deal.expiresInDays}d
              </span>
            ) : (
              <span>Valid {deal.expiresInDays}d</span>
            )}
          </span>
          <span className="capitalize">
            {deal.type === 'code'
              ? 'Promo Code'
              : deal.type === 'free-trial'
                ? 'Free Trial'
                : deal.type === 'cashback'
                  ? 'Cashback Stack'
                  : 'Student Exclusive'}
          </span>
        </div>

        <button
          type="button"
          onClick={() => openDealModal(deal)}
          className="flex w-full items-center justify-center gap-2 rounded-xl bg-slate-900 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-indigo-600 cursor-pointer dark:bg-indigo-600 dark:hover:bg-indigo-500"
        >
          <Ticket className="h-4 w-4" />
          {deal.code ? 'Reveal Promo Code' : 'Unlock Student Offer'}
        </button>
      </div>
    </article>
  );
});
