import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  BellRing,
  Check,
  CheckCircle2,
  Clock,
  Copy,
  Database,
  QrCode,
  RefreshCw,
  Store,
  X,
  XCircle,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import {
  assignDealToBusiness,
  buildWowIdAndBusinessSqlSnippet,
  fetchBusinessRedemptions,
  fetchDealEditRequests,
  reviewDealEditRequest,
} from '../lib/businessPortal';
import {
  adminRecordToDeal,
  notifyDealsUpdated,
  saveLocalDealOverride,
  type AdminDealRecord,
} from '../lib/dealOverrides';
import { invalidateDealsCache, upsertDealInCloud } from '../lib/api';
import type {
  BusinessDealEditRequest,
  CategoryId,
  DealEditRequestStatus,
  InstoreRedemption,
} from '../types/deal';

interface AdminPendingEditsModalProps {
  open: boolean;
  onClose: () => void;
  existingDealsBySlug: Map<string, AdminDealRecord>;
  onDealPublished: () => void;
}

type ModalTab = DealEditRequestStatus | 'redemptions';

function formatTime(iso: string): string {
  const ts = Date.parse(iso);
  if (Number.isNaN(ts)) return 'Just now';
  return new Date(ts).toLocaleString('en-AU', {
    day: 'numeric',
    month: 'short',
    hour: '2-digit',
    minute: '2-digit',
  });
}

export function AdminPendingEditsModal({
  open,
  onClose,
  existingDealsBySlug,
  onDealPublished,
}: AdminPendingEditsModalProps) {
  const { user, pushToast, refreshPendingBusinessEdits } = useApp();
  const [tab, setTab] = useState<ModalTab>('pending');
  const [requests, setRequests] = useState<BusinessDealEditRequest[]>([]);
  const [redemptions, setRedemptions] = useState<InstoreRedemption[]>([]);
  const [loading, setLoading] = useState(false);
  const [notesById, setNotesById] = useState<Record<string, string>>({});
  const [busyId, setBusyId] = useState<string | null>(null);
  const [copiedSql, setCopiedSql] = useState(false);

  const loadAll = useCallback(async () => {
    setLoading(true);
    try {
      const [reqRes, redRes] = await Promise.all([
        fetchDealEditRequests(),
        fetchBusinessRedemptions(),
      ]);
      setRequests(reqRes.requests);
      setRedemptions(redRes.redemptions);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (open) {
      void loadAll();
    }
  }, [open, loadAll]);

  const counts = useMemo(
    () => ({
      pending: requests.filter((r) => r.status === 'pending').length,
      approved: requests.filter((r) => r.status === 'approved').length,
      rejected: requests.filter((r) => r.status === 'rejected').length,
      redemptions: redemptions.length,
    }),
    [requests, redemptions],
  );

  const visibleRequests = useMemo(
    () => (tab === 'redemptions' ? [] : requests.filter((r) => r.status === tab)),
    [requests, tab],
  );

  const handleDecision = async (
    req: BusinessDealEditRequest,
    decision: 'approved' | 'rejected',
  ) => {
    setBusyId(req.id);
    const adminNote = (notesById[req.id] ?? '').trim();

    try {
      if (decision === 'approved') {
        const existing = existingDealsBySlug.get(req.dealSlug.toLowerCase());
        const p = req.proposedChanges;
        const brand = (p.brand || existing?.brand || req.businessName || 'Partner').trim();

        const updatedRecord: AdminDealRecord = {
          id: existing?.id || `local-${req.dealSlug}`,
          slug: req.dealSlug,
          kind: existing?.kind || 'local',
          brand,
          logoUrl: existing?.logoUrl,
          coverUrl: p.coverUrl || existing?.coverUrl,
          location: p.location !== undefined ? p.location : existing?.location,
          title: p.title || existing?.title || `${brand} Student Discount`,
          subtitle:
            p.subtitle !== undefined
              ? p.subtitle
              : existing?.subtitle || `In-store student deal at ${brand}.`,
          discountBadge: p.discountBadge || existing?.discountBadge || 'Student Deal',
          discountValue: existing?.discountValue ?? 15,
          cashbackBonus: existing?.cashbackBonus,
          category: (p.category || existing?.category || 'food-drink') as CategoryId,
          type: existing?.type || 'local',
          code: existing?.code,
          url: p.url || existing?.url || `/discount/${req.dealSlug}`,
          featuredCode: existing?.featuredCode ?? false,
          featuredLocal: existing?.featuredLocal ?? true,
          trending: existing?.trending ?? false,
          verifiedCount: existing?.verifiedCount ?? 1,
          expiresInDays: p.expiresInDays ?? existing?.expiresInDays ?? 30,
          requiresVerification: existing?.requiresVerification ?? false,
          terms: p.terms?.length ? p.terms : existing?.terms ?? [],
          highlights: p.highlights?.length ? p.highlights : existing?.highlights ?? [],
          tags: existing?.tags ?? ['In-Store'],
          updatedAt: new Date().toISOString(),
        };

        saveLocalDealOverride(updatedRecord);
        invalidateDealsCache();
        await upsertDealInCloud(adminRecordToDeal(updatedRecord)).catch(() => {});
        notifyDealsUpdated();

        // Ensure the business owns this deal if it was a new deal submission
        if (req.requestType === 'new_deal') {
          await assignDealToBusiness({
            businessUserId: req.businessUserId,
            businessEmail: req.businessEmail,
            businessName: req.businessName,
            dealSlug: updatedRecord.slug,
            dealKind: updatedRecord.kind,
            dealBrand: updatedRecord.brand,
            dealTitle: updatedRecord.title,
            assignedBy: user?.id ?? null,
          });
        }
      }

      await reviewDealEditRequest({
        requestId: req.id,
        decision,
        adminNote,
        reviewerId: user?.id ?? null,
      });

      refreshPendingBusinessEdits();
      if (decision === 'approved') {
        onDealPublished();
      }
      await loadAll();

      pushToast({
        title:
          decision === 'approved'
            ? `Approved & Published ${req.proposedChanges.brand || req.businessName}`
            : `Rejected edit request from ${req.businessName}`,
        description:
          decision === 'approved'
            ? 'Live deal updated and business status marked Approved.'
            : 'The business will see your rejection status and note in their portal.',
        variant: decision === 'approved' ? 'success' : 'info',
      });
    } finally {
      setBusyId(null);
    }
  };

  const handleCopySql = async () => {
    try {
      await navigator.clipboard.writeText(buildWowIdAndBusinessSqlSnippet());
      setCopiedSql(true);
      setTimeout(() => setCopiedSql(false), 2500);
      pushToast({ title: 'Copied WOW ID & Business Portal Cloud SQL!', variant: 'success' });
    } catch {
      pushToast({ title: 'Unable to access clipboard.', variant: 'info' });
    }
  };

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-[70] flex items-center justify-center bg-black/65 p-4 backdrop-blur-xs"
      onClick={onClose}
    >
      <div
        className="flex max-h-[90vh] w-full max-w-4xl flex-col overflow-hidden rounded-[18px] bg-white shadow-2xl dark:border dark:border-purple-900/60 dark:bg-[#1B1226]"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Modal Header */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200/80 px-6 py-4 dark:border-purple-900/50">
          <div className="flex items-center gap-2.5">
            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-amber-100 text-amber-700 dark:bg-amber-950/60 dark:text-amber-300">
              <BellRing className="h-5 w-5" />
            </span>
            <div>
              <h2 className="text-lg font-extrabold text-[#020202] dark:text-white">
                Business Edit Requests &amp; WOW ID Redemptions
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Review partner deal changes before they go live and monitor in-store QR scans.
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => void handleCopySql()}
              className="inline-flex items-center gap-1.5 rounded-full border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-[#181818] transition hover:border-[#741FA2] hover:text-[#741FA2] cursor-pointer dark:border-purple-900/60 dark:bg-[#231833] dark:text-slate-200"
            >
              {copiedSql ? <Check className="h-3.5 w-3.5" /> : <Database className="h-3.5 w-3.5" />}
              {copiedSql ? 'Copied SQL!' : 'Copy Business SQL'}
            </button>
            <button
              type="button"
              onClick={() => void loadAll()}
              disabled={loading}
              className="inline-flex h-8 w-8 items-center justify-center rounded-full border border-slate-200 bg-white text-slate-600 hover:border-[#741FA2] cursor-pointer dark:border-purple-900/60 dark:bg-[#231833] dark:text-slate-300"
            >
              <RefreshCw className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`} />
            </button>
            <button
              type="button"
              onClick={onClose}
              className="inline-flex h-8 w-8 items-center justify-center rounded-full bg-slate-100 text-slate-500 hover:bg-slate-200 cursor-pointer dark:bg-purple-950/60 dark:text-slate-300"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>

        {/* Filter Tabs */}
        <div className="flex flex-wrap items-center gap-2 border-b border-slate-100 bg-[#FAF7FC] px-6 py-3 dark:border-purple-900/40 dark:bg-[#150E20]">
          {(
            [
              { id: 'pending' as const, label: 'Pending Alerts', count: counts.pending },
              { id: 'approved' as const, label: 'Approved', count: counts.approved },
              { id: 'rejected' as const, label: 'Rejected', count: counts.rejected },
              { id: 'redemptions' as const, label: 'WOW ID QR Redemptions', count: counts.redemptions },
            ]
          ).map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => setTab(t.id)}
              className={`inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-bold transition cursor-pointer ${
                tab === t.id
                  ? 'bg-[#741FA2] text-white shadow-xs'
                  : 'border border-slate-200 bg-white text-[#181818] hover:border-[#741FA2]/40 dark:border-purple-900/60 dark:bg-[#1B1226] dark:text-slate-200'
              }`}
            >
              <span>{t.label}</span>
              <span
                className={`rounded-full px-1.5 py-0.5 text-[10px] font-extrabold ${
                  tab === t.id
                    ? 'bg-white/20 text-white'
                    : t.id === 'pending' && t.count > 0
                      ? 'bg-amber-400 text-amber-950'
                      : 'bg-slate-100 text-slate-600 dark:bg-purple-950 dark:text-slate-300'
                }`}
              >
                {t.count}
              </span>
            </button>
          ))}
        </div>

        {/* Scrollable Content */}
        <div className="flex-1 overflow-y-auto p-6">
          {tab === 'redemptions' ? (
            redemptions.length === 0 ? (
              <div className="rounded-xl border border-dashed border-slate-200 p-10 text-center text-xs text-slate-500 dark:border-purple-900/50">
                <QrCode className="mx-auto h-9 w-9 text-[#741FA2]/35" />
                <p className="mt-2 font-bold text-[#181818] dark:text-white">
                  No in-store WOW ID redemptions recorded yet
                </p>
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full min-w-[640px] text-left text-xs">
                  <thead>
                    <tr className="border-b border-slate-100 text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:border-purple-900/40 dark:text-slate-400">
                      <th className="py-2.5 pr-3">Student &amp; WOW ID</th>
                      <th className="px-3 py-2.5">Business &amp; Deal</th>
                      <th className="px-3 py-2.5">Method</th>
                      <th className="py-2.5 pl-3 text-right">Redeemed At</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 dark:divide-purple-900/40">
                    {redemptions.map((r) => (
                      <tr key={r.id}>
                        <td className="py-3 pr-3">
                          <p className="font-bold text-[#020202] dark:text-white">
                            {r.studentName}
                          </p>
                          <p className="font-mono text-[11px] font-bold text-[#741FA2] dark:text-[#00E5FF]">
                            {r.wowId}
                          </p>
                        </td>
                        <td className="px-3 py-3">
                          <p className="font-semibold text-[#181818] dark:text-slate-200">
                            {r.businessName} &mdash;{' '}
                            <span className="text-emerald-700 dark:text-emerald-300">
                              {r.discountBadge}
                            </span>
                          </p>
                          <p className="text-slate-500 dark:text-slate-400">{r.dealTitle}</p>
                        </td>
                        <td className="px-3 py-3 uppercase">
                          <span className="rounded-full bg-slate-100 px-2 py-0.5 text-[10px] font-bold text-slate-700 dark:bg-purple-950 dark:text-slate-300">
                            {r.method}
                          </span>
                        </td>
                        <td className="py-3 pl-3 text-right text-slate-500 dark:text-slate-400">
                          {formatTime(r.redeemedAt)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )
          ) : visibleRequests.length === 0 ? (
            <div className="rounded-xl border border-dashed border-slate-200 p-10 text-center text-xs text-slate-500 dark:border-purple-900/50">
              <CheckCircle2 className="mx-auto h-9 w-9 text-emerald-500/50" />
              <p className="mt-2 text-sm font-bold text-[#181818] dark:text-white">
                No {tab} business edit requests
              </p>
              <p className="mt-1">
                {tab === 'pending'
                  ? 'All business deal edit requests have been reviewed.'
                  : `No requests in the ${tab} archive yet.`}
              </p>
            </div>
          ) : (
            <div className="space-y-4">
              {visibleRequests.map((req) => {
                const before = req.currentSnapshot ?? {};
                const after = req.proposedChanges ?? {};
                const diffFields: { label: string; oldVal: string; newVal: string }[] = [
                  { label: 'Brand', oldVal: before.brand ?? '—', newVal: after.brand ?? '—' },
                  {
                    label: 'Discount Badge',
                    oldVal: before.discountBadge ?? '—',
                    newVal: after.discountBadge ?? '—',
                  },
                  { label: 'Title', oldVal: before.title ?? '—', newVal: after.title ?? '—' },
                  {
                    label: 'Location',
                    oldVal: before.location ?? '—',
                    newVal: after.location ?? '—',
                  },
                  {
                    label: 'Subtitle',
                    oldVal: before.subtitle ?? '—',
                    newVal: after.subtitle ?? '—',
                  },
                ];

                return (
                  <div
                    key={req.id}
                    className="rounded-2xl border border-slate-200/80 bg-[#FAFAFA] p-5 dark:border-purple-900/50 dark:bg-[#120B1A]"
                  >
                    <div className="flex flex-wrap items-start justify-between gap-2">
                      <div>
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="inline-flex items-center gap-1 rounded-full bg-[#741FA2]/10 px-2.5 py-0.5 text-[10px] font-bold uppercase text-[#741FA2] dark:bg-purple-500/20 dark:text-purple-200">
                            <Store className="h-3 w-3" />
                            {req.requestType === 'new_deal' ? 'New In-Store Deal' : 'Deal Edit Request'}
                          </span>
                          <span className="text-sm font-extrabold text-[#020202] dark:text-white">
                            {req.businessName}
                          </span>
                          <span className="text-xs text-slate-500 dark:text-slate-400">
                            ({req.businessEmail})
                          </span>
                        </div>
                        <p className="mt-1.5 text-xs font-medium text-[#3F3F3F] dark:text-slate-300">
                          <strong className="text-[#741FA2] dark:text-purple-300">Summary:</strong>{' '}
                          {req.changeSummary || 'Requested deal update'}
                        </p>
                      </div>
                      <div className="text-right text-[11px] text-slate-400">
                        <span
                          className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 font-bold ${
                            req.status === 'pending'
                              ? 'bg-amber-100 text-amber-800 dark:bg-amber-950/60 dark:text-amber-300'
                              : req.status === 'approved'
                                ? 'bg-emerald-100 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300'
                                : 'bg-rose-100 text-rose-700 dark:bg-rose-950/60 dark:text-rose-300'
                          }`}
                        >
                          {req.status === 'pending' && <Clock className="h-3 w-3" />}
                          {req.status === 'approved' && <CheckCircle2 className="h-3 w-3" />}
                          {req.status === 'rejected' && <XCircle className="h-3 w-3" />}
                          {req.status.toUpperCase()}
                        </span>
                        <p className="mt-1">{formatTime(req.createdAt)}</p>
                      </div>
                    </div>

                    {/* Side-by-Side Diff Table */}
                    <div className="mt-4 overflow-hidden rounded-xl border border-slate-200/80 bg-white dark:border-purple-900/50 dark:bg-[#1B1226]">
                      <table className="w-full text-left text-xs">
                        <thead>
                          <tr className="border-b border-slate-100 bg-slate-50 text-[10px] font-bold uppercase tracking-wider text-slate-500 dark:border-purple-900/40 dark:bg-[#150E20] dark:text-slate-400">
                            <th className="w-32 px-3 py-2">Field</th>
                            <th className="px-3 py-2">Current Live</th>
                            <th className="px-3 py-2">Requested Change</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100 dark:divide-purple-900/40">
                          {diffFields.map((f) => {
                            const changed = f.oldVal !== f.newVal;
                            return (
                              <tr
                                key={f.label}
                                className={
                                  changed ? 'bg-amber-50/40 dark:bg-amber-950/15' : undefined
                                }
                              >
                                <td className="px-3 py-2 font-bold text-slate-600 dark:text-slate-300">
                                  {f.label}
                                </td>
                                <td className="px-3 py-2 text-slate-500 dark:text-slate-400">
                                  {f.oldVal}
                                </td>
                                <td
                                  className={`px-3 py-2 ${
                                    changed
                                      ? 'font-bold text-[#741FA2] dark:text-[#00E5FF]'
                                      : 'text-slate-500 dark:text-slate-400'
                                  }`}
                                >
                                  {f.newVal}
                                </td>
                              </tr>
                            );
                          })}
                        </tbody>
                      </table>
                    </div>

                    {req.status === 'pending' ? (
                      <div className="mt-4 flex flex-col gap-2.5 sm:flex-row sm:items-center">
                        <input
                          type="text"
                          value={notesById[req.id] ?? ''}
                          onChange={(e) =>
                            setNotesById((prev) => ({ ...prev, [req.id]: e.target.value }))
                          }
                          placeholder="Optional note to business (e.g. Approved and live!)"
                          className="h-10 flex-1 rounded-[9px] border border-slate-200 bg-white px-3.5 text-xs text-[#181818] focus:border-[#741FA2] focus:outline-none dark:border-purple-900/60 dark:bg-[#1B1226] dark:text-white"
                        />
                        <div className="flex items-center gap-2">
                          <button
                            type="button"
                            disabled={busyId === req.id}
                            onClick={() => void handleDecision(req, 'approved')}
                            className="inline-flex items-center gap-1.5 rounded-full bg-[#23A455] px-4 py-2 text-xs font-bold text-white shadow-xs transition hover:bg-emerald-700 disabled:opacity-50 cursor-pointer"
                          >
                            <Check className="h-3.5 w-3.5" />
                            Approve &amp; Publish
                          </button>
                          <button
                            type="button"
                            disabled={busyId === req.id}
                            onClick={() => void handleDecision(req, 'rejected')}
                            className="inline-flex items-center gap-1.5 rounded-full border border-rose-300 bg-rose-50 px-4 py-2 text-xs font-bold text-rose-700 transition hover:bg-rose-600 hover:text-white disabled:opacity-50 cursor-pointer dark:border-rose-900 dark:bg-rose-950/50 dark:text-rose-300"
                          >
                            <XCircle className="h-3.5 w-3.5" />
                            Reject
                          </button>
                        </div>
                      </div>
                    ) : (
                      req.adminNote && (
                        <p className="mt-3 text-xs text-slate-600 dark:text-slate-300">
                          <strong>Review Note:</strong> {req.adminNote}
                        </p>
                      )
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Footer tip */}
        <div className="flex items-center justify-between border-t border-slate-100 bg-[#FAF7FC] px-6 py-3 text-[11px] text-slate-500 dark:border-purple-900/40 dark:bg-[#150E20] dark:text-slate-400">
          <span className="inline-flex items-center gap-1.5">
            <AlertTriangle className="h-3.5 w-3.5 text-amber-500" />
            Approving a request immediately updates the live deal in Supabase Cloud &amp; catalog.
          </span>
          <button
            type="button"
            onClick={() => void handleCopySql()}
            className="inline-flex items-center gap-1 font-semibold text-[#741FA2] hover:underline cursor-pointer dark:text-purple-300"
          >
            <Copy className="h-3 w-3" />
            SQL Setup
          </button>
        </div>
      </div>
    </div>
  );
}
