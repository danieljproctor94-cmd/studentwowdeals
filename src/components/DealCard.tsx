import { memo, useState } from 'react';
import { Link } from 'react-router-dom';
import { Bookmark, CheckCircle2, Flame, MapPin, Zap } from 'lucide-react';
import type { Deal } from '../types/deal';
import { useApp } from '../context/AppContext';
import { getDealPath } from '../lib/routes';
import { resolveDealCover } from '../lib/media';
import { resolveBrandLogo } from './PartnerLogo';
import { useLocale } from '../hooks/useLocale';

interface DealCardProps {
  deal: Deal;
}

export const DealCard = memo(function DealCard({ deal }: DealCardProps) {
  const { isDealSaved, toggleSaveDeal } = useApp();
  const { l, t, tBadge, tDealTitle, tDealSubtitle } = useLocale();
  const saved = isDealSaved(deal.id);
  const dealPath = l(getDealPath(deal));
  const badgeText = tBadge(deal.discountBadge);
  const titleText = tDealTitle(deal.title, deal.brand);
  const subtitleText = tDealSubtitle(deal.subtitle, deal.brand);
  const resolvedCover = resolveDealCover({
    slug: deal.slug,
    brand: deal.brand,
    title: deal.title,
    category: deal.category,
    coverUrl: deal.coverUrl,
  });
  const [failedCoverSrc, setFailedCoverSrc] = useState<string | null>(null);
  const [failedLogoSrc, setFailedLogoSrc] = useState<string | null>(null);
  const coverFailed = failedCoverSrc === resolvedCover;
  const activeCover = coverFailed ? '/images/deals/niche-online-retail.jpg' : resolvedCover;
  const resolvedLogo = resolveBrandLogo(deal.brand, deal.logoUrl);
  const logoFailed = Boolean(resolvedLogo && failedLogoSrc === resolvedLogo);

  return (
    <article className="swd-card-shadow group relative flex flex-col overflow-hidden rounded-[9px] border border-white bg-white transition duration-200 hover:-translate-y-0.5 hover:border-[#741FA2]/30 dark:border-purple-900/50 dark:bg-[#1B1226] dark:shadow-none">
      <Link
        to={dealPath}
        className="relative block h-44 w-full overflow-hidden bg-slate-100 text-left dark:bg-[#120B1A]"
      >
        <img
          src={activeCover}
          alt={`${deal.brand} — ${deal.title}`}
          loading="lazy"
          decoding="async"
          onError={() => {
            if (!coverFailed) setFailedCoverSrc(resolvedCover);
          }}
          className="h-full w-full object-cover transition duration-300 group-hover:scale-105"
        />
        <span className="absolute left-3 top-3 inline-flex items-center gap-1 rounded-full bg-[#741FA2] px-3 py-1 text-xs font-semibold text-white shadow-sm">
          <Zap className="h-3.5 w-3.5 fill-current" />
          {badgeText}
        </span>
      </Link>

      <div className="flex flex-1 flex-col p-5">
        <div className="flex items-start justify-between gap-3">
          <Link to={dealPath} className="flex min-w-0 items-center gap-3">
            {resolvedLogo && !logoFailed ? (
              <div className="flex h-12 w-12 shrink-0 items-center justify-center overflow-hidden rounded-[6px] border border-slate-100 bg-white p-1 shadow-xs">
                <img
                  src={resolvedLogo}
                  alt={deal.brand}
                  loading="lazy"
                  decoding="async"
                  onError={() => setFailedLogoSrc(resolvedLogo)}
                  className="h-full w-full object-contain"
                />
              </div>
            ) : (
              <div
                className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-[6px] text-sm font-bold tracking-tight shadow-xs ${deal.brandBg} ${deal.brandText}`}
                aria-hidden="true"
              >
                {deal.brandInitials}
              </div>
            )}

            <div className="min-w-0">
              <div className="flex items-center gap-1.5">
                <span className="truncate text-sm font-semibold text-[#741FA2] dark:text-purple-300">
                  {deal.brand}
                </span>
                {deal.trending && (
                  <span className="inline-flex items-center gap-0.5 rounded-full bg-[#741FA2]/10 px-2 py-0.5 text-[10px] font-semibold text-[#741FA2] dark:bg-purple-500/20 dark:text-purple-200">
                    <Flame className="h-3 w-3" />
                    {t('Hot', 'Hit')}
                  </span>
                )}
              </div>
              <div className="mt-0.5 flex items-center gap-1.5 text-xs text-[#3F3F3F] dark:text-slate-400">
                <CheckCircle2 className="h-3.5 w-3.5 text-[#23A455]" />
                <span>
                  {deal.verifiedCount.toLocaleString()} {t('verified', 'zweryfikowano')}
                </span>
              </div>
            </div>
          </Link>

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

        {!deal.coverUrl && (
          <div className="mt-3.5 flex items-center gap-2">
            <span className="inline-flex items-center gap-1 text-[16px] font-semibold text-black transition-colors group-hover:text-[#741FA2] dark:text-white dark:group-hover:text-purple-300">
              <Zap className="h-4 w-4 fill-current text-[#741FA2] dark:text-[#00E5FF]" />
              {badgeText}
            </span>
          </div>
        )}

        <h3 className="mt-2.5 text-[18px] font-bold leading-snug text-[#040C06] transition-colors group-hover:text-[#741FA2] dark:text-white dark:group-hover:text-purple-300">
          <Link to={dealPath} className="focus:outline-none">
            {titleText}
          </Link>
        </h3>

        <p className="mt-1 line-clamp-2 text-[14px] leading-[22px] tracking-[0.2px] text-[#3F3F3F] dark:text-slate-300">
          {subtitleText}
        </p>

        {deal.location && (
          <p className="mt-2 inline-flex items-center gap-1 text-xs font-medium text-[#741FA2] dark:text-purple-300">
            <MapPin className="h-3.5 w-3.5 shrink-0" />
            <span className="truncate">{deal.location}</span>
          </p>
        )}

        <div className="mt-auto pt-4">
          <Link
            to={dealPath}
            className="flex w-full items-center justify-center gap-2 rounded-full bg-[#741FA2] px-5 py-2.5 text-sm font-medium text-white transition hover:bg-[#54366D]"
          >
            <Zap className="h-4 w-4" />
            {deal.code
              ? t('Get Student Code', 'Pobierz kod studencki')
              : t('Get Student Deal', 'Odbierz zniżkę')}
          </Link>
        </div>
      </div>
    </article>
  );
});
