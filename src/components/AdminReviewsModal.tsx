import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  CheckCircle2,
  Clock,
  ExternalLink,
  Loader2,
  MessageSquareText,
  RefreshCw,
  RotateCcw,
  Search,
  Star,
  Trash2,
  X,
  XCircle,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import {
  deleteDealReview,
  fetchAllDealReviewsForAdmin,
  moderateDealReview,
  SWD_REVIEWS_EVENT,
  type DealReviewStatus,
  type ModeratedDealReview,
} from '../lib/dealReviews';
import { getDealPathForKind, type DealKind } from '../lib/dealOverrides';

interface AdminReviewsModalProps {
  open: boolean;
  onClose: () => void;
  onCountChanged?: (pendingCount: number) => void;
}

type StatusTab = 'pending' | 'approved' | 'rejected' | 'all';

function formatReviewDate(iso: string): string {
  const ts = Date.parse(iso);
  if (Number.isNaN(ts)) return iso;
  return new Date(ts).toLocaleString('en-AU', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

function getSafeDealPath(slug: string, kind: string): string {
  const validKinds: DealKind[] = ['online', 'local', 'uk', 'au', 'nz', 'us', 'ca', 'dk', 'es', 'fr'];
  const dealKind: DealKind = validKinds.includes(kind as DealKind) ? (kind as DealKind) : 'online';
  return getDealPathForKind(dealKind, slug);
}

export function AdminReviewsModal({ open, onClose, onCountChanged }: AdminReviewsModalProps) {
  const { user, pushToast } = useApp();
  const [reviews, setReviews] = useState<ModeratedDealReview[]>([]);
  const [loading, setLoading] = useState(false);
  const [loadError, setLoadError] = useState('');
  const [tab, setTab] = useState<StatusTab>('pending');
  const [search, setSearch] = useState('');
  const [notesById, setNotesById] = useState<Record<string, string>>({});
  const [busyId, setBusyId] = useState<string | null>(null);
  const onCountChangedRef = useRef(onCountChanged);
  onCountChangedRef.current = onCountChanged;

  const loadReviews = useCallback(async () => {
    setLoading(true);
    setLoadError('');
    try {
      const res = await fetchAllDealReviewsForAdmin('all');
      if (res.error) {
        setLoadError(res.error);
        return;
      }
      setReviews(res.reviews);
      const pendingCount = res.reviews.filter((r) => r.status === 'pending').length;
      onCountChangedRef.current?.(pendingCount);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (!open) return;
    void loadReviews();
    const onUpdated = () => void loadReviews();
    window.addEventListener(SWD_REVIEWS_EVENT, onUpdated);
    return () => window.removeEventListener(SWD_REVIEWS_EVENT, onUpdated);
  }, [open, loadReviews]);

  const counts = useMemo(() => {
    let pending = 0;
    let approved = 0;
    let rejected = 0;
    for (const r of reviews) {
      if (r.status === 'pending') pending += 1;
      else if (r.status === 'approved') approved += 1;
      else if (r.status === 'rejected') rejected += 1;
    }
    return { pending, approved, rejected, all: reviews.length };
  }, [reviews]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return reviews.filter((r) => {
      if (tab !== 'all' && r.status !== tab) return false;
      if (!q) return true;
      return (
        r.dealBrand.toLowerCase().includes(q) ||
        r.dealSlug.toLowerCase().includes(q) ||
        r.dealTitle.toLowerCase().includes(q) ||
        r.author.toLowerCase().includes(q) ||
        (r.institution ?? '').toLowerCase().includes(q) ||
        r.reviewBody.toLowerCase().includes(q)
      );
    });
  }, [reviews, tab, search]);

  if (!open) return null;

  const handleModerate = async (review: ModeratedDealReview, decision: DealReviewStatus) => {
    setBusyId(review.id);
    const note = notesById[review.id] ?? review.adminNote ?? '';
    const res = await moderateDealReview({
      id: review.id,
      decision,
      adminNote: note,
      reviewerId: user?.id ?? null,
    });
    setBusyId(null);

    if (!res.ok) {
      pushToast({
        title: 'Could not update review',
        description: res.error || 'Please try again.',
        variant: 'info',
      });
      return;
    }

    pushToast({
      title:
        decision === 'approved'
          ? `Approved & published ${review.author}'s review`
          : decision === 'rejected'
            ? `Rejected ${review.author}'s review`
            : `Moved ${review.author}'s review back to pending`,
      description:
        decision === 'approved'
          ? `Now live publicly on ${review.dealBrand}.`
          : decision === 'rejected'
            ? 'Hidden from public deal pages.'
            : 'Waiting in the moderation queue.',
      variant: decision === 'approved' ? 'success' : 'info',
    });
    await loadReviews();
  };

  const handleDelete = async (review: ModeratedDealReview) => {
    setBusyId(review.id);
    const res = await deleteDealReview(review.id);
    setBusyId(null);
    if (!res.ok) {
      pushToast({
        title: 'Delete failed',
        description: res.error || 'Please try again.',
        variant: 'info',
      });
      return;
    }
    pushToast({
      title: `Deleted review by ${review.author}`,
      variant: 'info',
    });
    await loadReviews();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-label="Moderate Student Reviews"
      onClick={onClose}
    >
      <div
        className="flex max-h-[90vh] w-full max-w-4xl flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-2xl dark:border-purple-900/60 dark:bg-[#1B1226]"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200/80 px-6 py-4 dark:border-purple-900/50">
          <div className="flex items-center gap-3">
            <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-amber-100 text-amber-700 dark:bg-amber-950/60 dark:text-amber-300">
              <MessageSquareText className="h-5 w-5" />
            </span>
            <div>
              <h2 className="text-lg font-extrabold text-[#020202] dark:text-white">
                Student Reviews Moderation
              </h2>
              <p className="text-xs text-[#3F3F3F] dark:text-slate-400">
                All student reviews start as <strong>Pending</strong> and only go public once you
                click <strong>Approve &amp; Publish</strong>.
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => void loadReviews()}
              disabled={loading}
              className="inline-flex items-center gap-1.5 rounded-full border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-[#181818] transition hover:border-[#741FA2] hover:text-[#741FA2] cursor-pointer dark:border-purple-900/60 dark:bg-[#231833] dark:text-slate-200"
            >
              <RefreshCw className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`} />
              Refresh
            </button>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close reviews moderation modal"
              className="flex h-9 w-9 items-center justify-center rounded-full bg-slate-100 text-slate-600 transition hover:bg-slate-200 cursor-pointer dark:bg-purple-950/70 dark:text-slate-300"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>

        {/* Filter Tabs + Search */}
        <div className="flex flex-col gap-3 border-b border-slate-200/70 bg-[#FAF8FC] px-6 py-3.5 sm:flex-row sm:items-center sm:justify-between dark:border-purple-900/40 dark:bg-[#140D1E]">
          <div className="flex flex-wrap items-center gap-1.5">
            {(
              [
                { id: 'pending', label: 'Pending', count: counts.pending },
                { id: 'approved', label: 'Approved', count: counts.approved },
                { id: 'rejected', label: 'Rejected', count: counts.rejected },
                { id: 'all', label: 'All', count: counts.all },
              ] as const
            ).map((t) => {
              const active = tab === t.id;
              return (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => setTab(t.id)}
                  className={`inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-bold transition cursor-pointer ${
                    active
                      ? 'bg-[#741FA2] text-white shadow-2xs'
                      : 'bg-white text-[#3F3F3F] ring-1 ring-slate-200 hover:ring-[#741FA2]/40 dark:bg-[#1B1226] dark:text-slate-300 dark:ring-purple-900/60'
                  }`}
                >
                  {t.label}
                  <span
                    className={`rounded-full px-1.5 py-0.5 text-[10px] font-extrabold ${
                      active
                        ? 'bg-white/20 text-white'
                        : t.id === 'pending' && t.count > 0
                          ? 'bg-amber-400 text-amber-950'
                          : 'bg-slate-100 text-slate-600 dark:bg-purple-950/80 dark:text-slate-300'
                    }`}
                  >
                    {t.count}
                  </span>
                </button>
              );
            })}
          </div>

          <div className="relative w-full sm:w-64">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search brand, author, text..."
              className="h-9 w-full rounded-full border border-slate-200 bg-white pl-9 pr-3 text-xs text-[#181818] focus:border-[#741FA2] focus:outline-none dark:border-purple-900/60 dark:bg-[#1B1226] dark:text-white"
            />
          </div>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto px-6 py-5">
          {loading && reviews.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-16 text-center text-slate-500 dark:text-slate-400">
              <Loader2 className="h-7 w-7 animate-spin text-[#741FA2]" />
              <p className="mt-3 text-sm font-medium">Loading student reviews...</p>
            </div>
          ) : loadError ? (
            <div className="rounded-xl border border-rose-200 bg-rose-50 p-4 text-xs text-rose-800 dark:border-rose-900/60 dark:bg-rose-950/30 dark:text-rose-200">
              <p className="font-bold">Could not load reviews from Supabase</p>
              <p className="mt-1">{loadError}</p>
            </div>
          ) : filtered.length === 0 ? (
            <div className="flex flex-col items-center justify-center rounded-xl border border-dashed border-slate-200 py-14 text-center dark:border-purple-900/50">
              <CheckCircle2 className="h-9 w-9 text-emerald-500" />
              <p className="mt-3 text-sm font-bold text-[#020202] dark:text-white">
                {tab === 'pending'
                  ? 'No pending reviews waiting!'
                  : `No ${tab === 'all' ? '' : `${tab} `}reviews match your filter`}
              </p>
              <p className="mt-1 max-w-sm text-xs text-[#3F3F3F] dark:text-slate-400">
                {tab === 'pending'
                  ? 'Whenever a student submits a new review on any deal page, it will appear right here for your approval.'
                  : 'Try switching status tabs or clearing your search query.'}
              </p>
            </div>
          ) : (
            <div className="space-y-4">
              {filtered.map((rev) => {
                const isBusy = busyId === rev.id;
                const dealPath = getSafeDealPath(rev.dealSlug, rev.dealKind);
                const noteValue = notesById[rev.id] ?? rev.adminNote ?? '';

                return (
                  <article
                    key={rev.id}
                    className={`rounded-xl border p-4 transition ${
                      rev.status === 'pending'
                        ? 'border-amber-300/80 bg-amber-50/40 dark:border-amber-700/50 dark:bg-amber-950/20'
                        : rev.status === 'approved'
                          ? 'border-emerald-200/80 bg-white dark:border-emerald-900/50 dark:bg-[#211630]'
                          : 'border-rose-200/80 bg-rose-50/30 dark:border-rose-900/50 dark:bg-rose-950/15'
                    }`}
                  >
                    <div className="flex flex-wrap items-start justify-between gap-3">
                      <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-center gap-2">
                          {rev.status === 'pending' && (
                            <span className="inline-flex items-center gap-1 rounded-full bg-amber-400 px-2.5 py-0.5 text-[10px] font-extrabold uppercase tracking-wider text-amber-950">
                              <Clock className="h-3 w-3" />
                              Pending
                            </span>
                          )}
                          {rev.status === 'approved' && (
                            <span className="inline-flex items-center gap-1 rounded-full bg-emerald-100 px-2.5 py-0.5 text-[10px] font-extrabold uppercase tracking-wider text-emerald-800 dark:bg-emerald-950/70 dark:text-emerald-300">
                              <CheckCircle2 className="h-3 w-3" />
                              Approved &amp; Live
                            </span>
                          )}
                          {rev.status === 'rejected' && (
                            <span className="inline-flex items-center gap-1 rounded-full bg-rose-100 px-2.5 py-0.5 text-[10px] font-extrabold uppercase tracking-wider text-rose-800 dark:bg-rose-950/70 dark:text-rose-300">
                              <XCircle className="h-3 w-3" />
                              Rejected
                            </span>
                          )}

                          <span className="text-sm font-extrabold text-[#020202] dark:text-white">
                            {rev.dealBrand}
                          </span>
                          <Link
                            to={dealPath}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-1 text-xs font-semibold text-[#741FA2] hover:underline dark:text-purple-300"
                          >
                            View Deal
                            <ExternalLink className="h-3 w-3" />
                          </Link>
                        </div>

                        <div className="mt-1.5 flex flex-wrap items-center gap-2 text-xs text-[#3F3F3F] dark:text-slate-300">
                          <span className="font-bold text-[#181818] dark:text-white">
                            {rev.author}
                          </span>
                          {rev.institution && (
                            <span className="rounded-full bg-[#741FA2]/10 px-2 py-0.5 text-[10px] font-semibold text-[#741FA2] dark:bg-purple-500/20 dark:text-purple-200">
                              {rev.institution}
                            </span>
                          )}
                          <div className="flex items-center gap-0.5 text-amber-400">
                            {[1, 2, 3, 4, 5].map((star) => (
                              <Star
                                key={star}
                                className={`h-3.5 w-3.5 ${
                                  star <= rev.rating
                                    ? 'fill-amber-400 text-amber-400'
                                    : 'text-slate-300 dark:text-slate-600'
                                }`}
                              />
                            ))}
                          </div>
                          <span className="font-bold text-[#020202] dark:text-white">
                            {rev.rating}/5
                          </span>
                        </div>
                      </div>

                      <span className="shrink-0 text-[11px] text-slate-500 dark:text-slate-400">
                        {formatReviewDate(rev.createdAt)}
                      </span>
                    </div>

                    <p className="mt-3 rounded-lg border border-slate-200/80 bg-white p-3 text-xs leading-relaxed text-[#181818] dark:border-purple-900/50 dark:bg-[#120B1A] dark:text-slate-200">
                      “{rev.reviewBody}”
                    </p>

                    <div className="mt-3 flex flex-col gap-2.5 sm:flex-row sm:items-center sm:justify-between">
                      <input
                        type="text"
                        value={noteValue}
                        onChange={(e) =>
                          setNotesById((prev) => ({ ...prev, [rev.id]: e.target.value }))
                        }
                        placeholder="Optional internal moderation note..."
                        className="h-8 flex-1 rounded-lg border border-slate-200 bg-white px-3 text-xs text-[#181818] focus:border-[#741FA2] focus:outline-none dark:border-purple-900/60 dark:bg-[#120B1A] dark:text-white"
                      />

                      <div className="flex flex-wrap items-center gap-2">
                        {rev.status !== 'approved' && (
                          <button
                            type="button"
                            disabled={isBusy}
                            onClick={() => void handleModerate(rev, 'approved')}
                            className="inline-flex items-center gap-1.5 rounded-full bg-emerald-600 px-4 py-1.5 text-xs font-bold text-white shadow-2xs transition hover:bg-emerald-700 disabled:opacity-60 cursor-pointer"
                          >
                            {isBusy ? (
                              <Loader2 className="h-3.5 w-3.5 animate-spin" />
                            ) : (
                              <CheckCircle2 className="h-3.5 w-3.5" />
                            )}
                            Approve &amp; Publish
                          </button>
                        )}

                        {rev.status !== 'rejected' && (
                          <button
                            type="button"
                            disabled={isBusy}
                            onClick={() => void handleModerate(rev, 'rejected')}
                            className="inline-flex items-center gap-1.5 rounded-full border border-amber-400 bg-amber-50 px-3.5 py-1.5 text-xs font-bold text-amber-900 transition hover:bg-amber-100 disabled:opacity-60 cursor-pointer dark:border-amber-700/60 dark:bg-amber-950/50 dark:text-amber-200"
                          >
                            <XCircle className="h-3.5 w-3.5" />
                            Reject
                          </button>
                        )}

                        {rev.status !== 'pending' && (
                          <button
                            type="button"
                            disabled={isBusy}
                            onClick={() => void handleModerate(rev, 'pending')}
                            className="inline-flex items-center gap-1.5 rounded-full border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 transition hover:border-[#741FA2] hover:text-[#741FA2] disabled:opacity-60 cursor-pointer dark:border-purple-900/60 dark:bg-[#1B1226] dark:text-slate-300"
                          >
                            <RotateCcw className="h-3.5 w-3.5" />
                            Set Pending
                          </button>
                        )}

                        <button
                          type="button"
                          disabled={isBusy}
                          onClick={() => void handleDelete(rev)}
                          aria-label="Delete review permanently"
                          title="Delete review permanently"
                          className="inline-flex items-center gap-1 rounded-full border border-rose-200 bg-white px-3 py-1.5 text-xs font-semibold text-rose-600 transition hover:bg-rose-600 hover:text-white disabled:opacity-60 cursor-pointer dark:border-rose-900/60 dark:bg-[#1B1226] dark:text-rose-400"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                          Delete
                        </button>
                      </div>
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
