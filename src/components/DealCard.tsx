import { memo } from 'react';
import {
  Bookmark,
  CheckCircle2,
  Clock,
  Flame,
  Sparkles,
  Zap,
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
    <article className="swd-card-shadow group relative flex flex-col overflow-hidden rounded-[9px] border border-white bg-white p-5 transition duration-200 hover:-translate-y-0.5 hover:border-[#741FA2]/30 dark:border-purple-900/50 dark:bg-[#1B1226] dark:shadow-none">
      {/* Top row: brand badge + purple brand subtitle + save */}
      <div className="flex items-start justify-between gap-3">
        <div className="flex items-center gap-3 min-w-0">
          <div
            className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-[6px] font-bold text-sm tracking-tight shadow-xs ${deal.brandBg} ${deal.brandText}`}
            aria-hidden="true"
          >
            {deal.brandInitials}
          </div>
          <div className="min-w-0">
            <div className="flex items-center gap-1.5">
              <span className="truncate text-sm font-semibold text-[#741FA2] dark:text-purple-300">
                {deal.brand}
              </span>
              {deal.trending && (
                <span
                  title="Trending student deal"
                  className="inline-flex items-center gap-0.5 rounded-full bg-[#741FA2]/10 px-2 py-0.5 text-[10px] font-semibold text-[#741FA2] dark:bg-purple-500/20 dark:text-purple-200"
                >
                  <Flame className="h-3 w-3" />
                  Hot
                </span>
              )}
            </div>
            <div className="mt-0.5 flex items-center gap-1.5 text-xs text-[#3F3F3F] dark:text-slate-400">
              <CheckCircle2 className="h-3.5 w-3.5 text-[#23A455]" />
              <span>{deal.verifiedCount.toLocaleString()} verified</span>
            </div>
          </div>
        </div>

        <button
          type="button"
          onClick={() => toggleSaveDeal(deal)}
          aria-label={saved ? `Remove ${deal.brand} from saved deals` : `Save ${deal.brand} deal`}
          aria-pressed={saved}
          className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-full border transition cursor-pointer ${
            saved
              ? 'border-[#741FA2]/30 bg-[#741FA2]/10 text-[#741FA2] dark:border-purple-400/40 dark:bg-purple-500/20 dark:text-purple-300'
              : 'border-[#A2A2A2]/30 bg-white text-slate-400 hover:border-[#741FA2]/40 hover:text-[#741FA2] dark:border-purple-900/60 dark:bg-[#231833] dark:hover:text-purple-300'
          }`}
        >
          <Bookmark className={`h-4 w-4 ${saved ? 'fill-current' : ''}`} />
        </button>
      </div>

      {/* Signature Student Wow Deals lightning discount label */}
      <div className="mt-4 flex flex-wrap items-center gap-2">
        <span className="inline-flex items-center gap-1 text-[15px] font-semibold text-black transition-colors group-hover:text-[#741FA2] dark:text-white dark:group-hover:text-purple-300">
          <Zap className="h-4 w-4 fill-current text-[#741FA2] dark:text-[#00E5FF]" />
          {deal.discountBadge}
        </span>
        {deal.cashbackBonus && (
          <span className="inline-flex items-center gap-1 rounded-full bg-[#00E5FF]/18 px-2.5 py-0.5 text-xs font-semibold text-[#020202] dark:bg-[#00E5FF]/15 dark:text-[#00E5FF]">
            <Sparkles className="h-3 w-3 text-[#741FA2] dark:text-[#00E5FF]" />+ {deal.cashbackBonus}
          </span>
        )}
      </div>

      {/* Title & Copy */}
      <h3 className="mt-2.5 text-[17px] font-bold leading-snug text-[#040C06] transition-colors group-hover:text-[#741FA2] dark:text-white dark:group-hover:text-purple-300">
        <button
          type="button"
          onClick={() => openDealModal(deal)}
          className="text-left cursor-pointer focus:outline-none"
        >
          {deal.title}
        </button>
      </h3>
      <p className="mt-1.5 line-clamp-2 text-[14px] leading-[22px] tracking-[0.2px] text-[#3F3F3F] dark:text-slate-300">
        {deal.subtitle}
      </p>

      {/* Footer CTA */}
      <div className="mt-auto pt-5">
        <div className="mb-3 flex items-center justify-between text-xs text-[#3F3F3F] dark:text-slate-400">
          <span className="inline-flex items-center gap-1">
            <Clock className="h-3.5 w-3.5" />
            {deal.expiresInDays <= 5 ? (
              <span className="font-semibold text-[#741FA2] dark:text-[#00E5FF]">
                Ends in {deal.expiresInDays}d
              </span>
            ) : (
              <span>Valid {deal.expiresInDays}d</span>
            )}
          </span>
          <span className="font-medium">
            {deal.type === 'code'
              ? 'Student Code'
              : deal.type === 'free-trial'
                ? 'Free Trial'
                : deal.type === 'cashback'
                  ? 'Cashback Deal'
                  : 'Student Exclusive'}
          </span>
        </div>

        <button
          type="button"
          onClick={() => openDealModal(deal)}
          className="flex w-full items-center justify-center gap-2 rounded-full bg-[#741FA2] px-5 py-2.5 text-sm font-medium text-white transition hover:bg-[#54366D] cursor-pointer"
        >
          <Zap className="h-4 w-4" />
          {deal.code ? 'Get Student Code' : 'Get Student Deal'}
        </button>
      </div>
    </article>
  );
});
