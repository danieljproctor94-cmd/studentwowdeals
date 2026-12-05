import { useMemo, useState } from 'react';
import {
  ArrowRight,
  Cloud,
  ExternalLink,
  HardDrive,
  Loader2,
  RefreshCw,
  RotateCcw,
  Search,
  Trash2,
  X,
} from 'lucide-react';
import { PartnerLogo, resolveBrandLogo } from './PartnerLogo';
import { getCategoryDisplayName } from '../lib/routes';
import type { DeletedDealEntry } from '../lib/dealOverrides';

interface AdminDeletedDealsModalProps {
  open: boolean;
  onClose: () => void;
  deletedDeals: DeletedDealEntry[];
  onRestore: (entry: DeletedDealEntry) => Promise<void>;
  onRefresh: () => Promise<void>;
}

function formatDeletedAt(iso: string): string {
  const ts = Date.parse(iso);
  if (Number.isNaN(ts)) return 'Recently';
  return new Date(ts).toLocaleString('en-AU', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
  });
}

export function AdminDeletedDealsModal({
  open,
  onClose,
  deletedDeals,
  onRestore,
  onRefresh,
}: AdminDeletedDealsModalProps) {
  const [search, setSearch] = useState('');
  const [restoringSlug, setRestoringSlug] = useState<string | null>(null);
  const [refreshing, setRefreshing] = useState(false);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return deletedDeals;
    return deletedDeals.filter(
      (d) =>
        d.brand.toLowerCase().includes(q) ||
        d.title.toLowerCase().includes(q) ||
        d.slug.toLowerCase().includes(q) ||
        d.redirectTo.toLowerCase().includes(q) ||
        getCategoryDisplayName(d.category).toLowerCase().includes(q),
    );
  }, [deletedDeals, search]);

  if (!open) return null;

  const handleRestoreClick = async (entry: DeletedDealEntry) => {
    setRestoringSlug(entry.slug);
    try {
      await onRestore(entry);
    } finally {
      setRestoringSlug(null);
    }
  };

  const handleRefreshClick = async () => {
    setRefreshing(true);
    try {
      await onRefresh();
    } finally {
      setRefreshing(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <div
        onClick={onClose}
        className="absolute inset-0 bg-slate-950/55 backdrop-blur-xs"
      />
      <div className="relative flex max-h-[88vh] w-full max-w-4xl flex-col overflow-hidden rounded-2xl bg-white shadow-2xl dark:border dark:border-purple-900/60 dark:bg-[#1B1226]">
        {/* Header */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 px-6 py-4 dark:border-purple-900/50">
          <div className="flex items-center gap-3">
            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-rose-100 text-rose-700 dark:bg-rose-950/60 dark:text-rose-300">
              <Trash2 className="h-5 w-5" />
            </span>
            <div>
              <h2 className="text-lg font-extrabold text-[#020202] dark:text-white">
                Deleted Deals &amp; Active 301 Redirects ({deletedDeals.length})
              </h2>
              <p className="text-xs text-[#3F3F3F] dark:text-slate-400">
                Every deleted deal stays saved here with an active 301 redirect to its category page. Restore any deal at any time.
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => void handleRefreshClick()}
              disabled={refreshing}
              className="inline-flex items-center gap-1.5 rounded-full border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-[#181818] transition hover:border-[#741FA2] hover:text-[#741FA2] cursor-pointer disabled:opacity-60 dark:border-purple-900/60 dark:bg-[#231833] dark:text-slate-200"
            >
              <RefreshCw className={`h-3.5 w-3.5 ${refreshing ? 'animate-spin' : ''}`} />
              Refresh
            </button>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close deleted deals modal"
              className="flex h-8 w-8 items-center justify-center rounded-full text-slate-500 transition hover:bg-slate-100 hover:text-slate-900 cursor-pointer dark:text-slate-300 dark:hover:bg-purple-900/50"
            >
              <X className="h-4.5 w-4.5" />
            </button>
          </div>
        </div>

        {/* Search Bar */}
        <div className="border-b border-slate-100 bg-slate-50/70 px-6 py-3 dark:border-purple-900/40 dark:bg-[#140D1E]">
          <div className="relative max-w-md">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search deleted brand, slug, or category..."
              className="h-9 w-full rounded-full border border-slate-200 bg-white pl-9 pr-4 text-xs text-[#181818] focus:border-[#741FA2] focus:outline-none dark:border-purple-900/60 dark:bg-[#1B1226] dark:text-white"
            />
          </div>
        </div>

        {/* List */}
        <div className="flex-1 overflow-y-auto px-6 py-4">
          {filtered.length === 0 ? (
            <div className="py-12 text-center">
              <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-slate-100 text-slate-400 dark:bg-purple-950/60 dark:text-slate-500">
                <RotateCcw className="h-5 w-5" />
              </div>
              <p className="mt-3 text-sm font-bold text-[#020202] dark:text-white">
                {deletedDeals.length === 0
                  ? 'No deleted deals yet'
                  : 'No deleted deals match your search'}
              </p>
              <p className="mt-1 text-xs text-[#3F3F3F] dark:text-slate-400">
                {deletedDeals.length === 0
                  ? 'When you delete a deal, it appears here with its active 301 redirect and a Restore button.'
                  : 'Try clearing your search filter.'}
              </p>
            </div>
          ) : (
            <div className="space-y-3">
              {filtered.map((entry) => {
                const isRestoring = restoringSlug === entry.slug;
                const categoryLabel = getCategoryDisplayName(entry.category);
                const resolvedLogo = resolveBrandLogo(entry.brand, entry.logoUrl);

                return (
                  <div
                    key={entry.slug}
                    className="flex flex-col gap-3 rounded-xl border border-slate-200 bg-white p-4 transition hover:border-[#741FA2]/30 sm:flex-row sm:items-center sm:justify-between dark:border-purple-900/50 dark:bg-[#140D1E]"
                  >
                    <div className="flex min-w-0 items-start gap-3">
                      <PartnerLogo
                        name={entry.brand}
                        logoUrl={resolvedLogo}
                        sizeClass="h-10 w-10"
                      />
                      <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <h3 className="truncate text-sm font-bold text-[#020202] dark:text-white">
                            {entry.brand}
                          </h3>
                          <span className="rounded-full bg-[#741FA2]/10 px-2 py-0.5 text-[10px] font-bold text-[#741FA2] dark:bg-purple-500/20 dark:text-purple-200">
                            {categoryLabel}
                          </span>
                          <span
                            className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-bold ${
                              entry.source === 'cloud'
                                ? 'bg-emerald-50 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300'
                                : 'bg-amber-50 text-amber-800 dark:bg-amber-950/60 dark:text-amber-300'
                            }`}
                          >
                            {entry.source === 'cloud' ? (
                              <>
                                <Cloud className="h-2.5 w-2.5" />
                                Global 301 Active
                              </>
                            ) : (
                              <>
                                <HardDrive className="h-2.5 w-2.5" />
                                Local Only
                              </>
                            )}
                          </span>
                        </div>
                        <p className="mt-0.5 truncate text-xs text-[#3F3F3F] dark:text-slate-300">
                          {entry.title}
                        </p>
                        <div className="mt-2 flex flex-wrap items-center gap-1.5 text-[11px]">
                          <span className="rounded bg-rose-100 px-1.5 py-0.5 font-mono font-bold text-rose-700 dark:bg-rose-950/70 dark:text-rose-300">
                            301
                          </span>
                          <code className="truncate rounded bg-slate-100 px-1.5 py-0.5 font-mono text-slate-700 dark:bg-purple-950/60 dark:text-slate-300">
                            {entry.fromPath}
                          </code>
                          <ArrowRight className="h-3 w-3 shrink-0 text-slate-400" />
                          <code className="truncate rounded bg-emerald-50 px-1.5 py-0.5 font-mono font-semibold text-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300">
                            {entry.redirectTo}
                          </code>
                        </div>
                        <p className="mt-1 text-[10px] text-slate-400 dark:text-slate-500">
                          Deleted {formatDeletedAt(entry.deletedAt)}
                        </p>
                      </div>
                    </div>

                    <div className="flex shrink-0 flex-wrap items-center gap-2 sm:flex-col sm:items-end lg:flex-row">
                      <a
                        href={`${entry.fromPath}?verify_redirect=1`}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 rounded-full border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-[#181818] transition hover:border-[#741FA2] hover:text-[#741FA2] dark:border-purple-900/60 dark:bg-[#231833] dark:text-slate-200"
                      >
                        <ExternalLink className="h-3.5 w-3.5" />
                        Test 301
                      </a>
                      <button
                        type="button"
                        disabled={isRestoring}
                        onClick={() => void handleRestoreClick(entry)}
                        className="inline-flex items-center gap-1.5 rounded-full bg-[#741FA2] px-4 py-1.5 text-xs font-bold text-white shadow-2xs transition hover:bg-[#54366D] cursor-pointer disabled:opacity-60"
                      >
                        {isRestoring ? (
                          <Loader2 className="h-3.5 w-3.5 animate-spin" />
                        ) : (
                          <RotateCcw className="h-3.5 w-3.5" />
                        )}
                        {isRestoring ? 'Restoring...' : 'Restore Deal'}
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
