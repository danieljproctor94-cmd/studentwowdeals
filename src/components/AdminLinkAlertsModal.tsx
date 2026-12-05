import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  Check,
  CheckCircle2,
  Copy,
  Database,
  ExternalLink,
  Link2Off,
  Loader2,
  Pencil,
  Play,
  RefreshCw,
  Search,
  ShieldAlert,
  Square,
  Trash2,
  X,
} from 'lucide-react';
import {
  DEAL_LINK_ALERTS_SQL,
  deleteDealLinkAlert,
  fetchAllDealLinkAlertsForAdmin,
  resolveDealLinkAlert,
  scanAffiliateLinksBatch,
  type DealLinkAlert,
  type DealLinkAlertStatus,
  type LinkScanTarget,
} from '../lib/linkHealth';
import { useApp } from '../context/AppContext';

interface AdminLinkAlertsModalProps {
  open: boolean;
  onClose: () => void;
  scanTargets: LinkScanTarget[];
  featuredSlugs: Set<string>;
  onEditDealSlug: (slug: string) => void;
  onCountsChanged?: (counts: { broken: number; warning: number }) => void;
}

type FilterTab = 'broken' | 'warning' | 'healthy' | 'resolved' | 'all';

export function AdminLinkAlertsModal({
  open,
  onClose,
  scanTargets,
  featuredSlugs,
  onEditDealSlug,
  onCountsChanged,
}: AdminLinkAlertsModalProps) {
  const { pushToast } = useApp();
  const [alerts, setAlerts] = useState<DealLinkAlert[]>([]);
  const [loading, setLoading] = useState(false);
  const [cloudReady, setCloudReady] = useState(true);
  const [tab, setTab] = useState<FilterTab>('broken');
  const [search, setSearch] = useState('');
  const [busySlug, setBusySlug] = useState<string | null>(null);
  const [showSql, setShowSql] = useState(false);
  const [copiedSql, setCopiedSql] = useState(false);

  // Batch scan state
  const [scanning, setScanning] = useState(false);
  const [scanProgress, setScanProgress] = useState({ done: 0, total: 0, brokenFound: 0 });
  const [scanError, setScanError] = useState<string | null>(null);
  const cancelScanRef = useRef(false);
  const onCountsChangedRef = useRef(onCountsChanged);
  onCountsChangedRef.current = onCountsChanged;

  const reportCounts = useCallback((list: DealLinkAlert[]) => {
    const broken = list.filter((a) => a.status === 'broken').length;
    const warning = list.filter((a) => a.status === 'warning').length;
    onCountsChangedRef.current?.({ broken, warning });
  }, []);

  const loadAlerts = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetchAllDealLinkAlertsForAdmin();
      setAlerts(res.alerts);
      setCloudReady(res.cloudReady);
      reportCounts(res.alerts);
    } finally {
      setLoading(false);
    }
  }, [reportCounts]);

  useEffect(() => {
    if (!open) return;
    void loadAlerts();
  }, [open, loadAlerts]);

  useEffect(() => {
    return () => {
      cancelScanRef.current = true;
    };
  }, []);

  const counts = useMemo(() => {
    let broken = 0;
    let warning = 0;
    let healthy = 0;
    let resolved = 0;
    for (const a of alerts) {
      if (a.status === 'broken') broken++;
      else if (a.status === 'warning') warning++;
      else if (a.status === 'healthy') healthy++;
      else if (a.status === 'resolved') resolved++;
    }
    return { broken, warning, healthy, resolved, all: alerts.length };
  }, [alerts]);

  const filteredAlerts = useMemo(() => {
    const q = search.trim().toLowerCase();
    return alerts.filter((a) => {
      if (tab !== 'all' && a.status !== tab) return false;
      if (!q) return true;
      return (
        a.dealBrand.toLowerCase().includes(q) ||
        a.dealTitle.toLowerCase().includes(q) ||
        a.dealSlug.toLowerCase().includes(q) ||
        a.affiliateUrl.toLowerCase().includes(q) ||
        a.errorReason.toLowerCase().includes(q)
      );
    });
  }, [alerts, tab, search]);

  const runScan = async (mode: 'priority' | 'all') => {
    const flaggedSlugs = new Set(
      alerts.filter((a) => a.status === 'broken' || a.status === 'warning').map((a) => a.dealSlug),
    );
    const queue =
      mode === 'priority'
        ? scanTargets.filter(
            (t) => featuredSlugs.has(t.slug.toLowerCase()) || flaggedSlugs.has(t.slug.toLowerCase()),
          )
        : scanTargets;

    if (queue.length === 0) {
      pushToast({
        title: 'No external affiliate URLs to scan',
        variant: 'info',
      });
      return;
    }

    cancelScanRef.current = false;
    setScanning(true);
    setScanError(null);
    setScanProgress({ done: 0, total: queue.length, brokenFound: 0 });

    const BATCH_SIZE = 10;
    let done = 0;
    let brokenFound = 0;

    for (let i = 0; i < queue.length; i += BATCH_SIZE) {
      if (cancelScanRef.current) break;
      const batch = queue.slice(i, i + BATCH_SIZE);
      const res = await scanAffiliateLinksBatch(batch);
      if (res.error) {
        setScanError(res.error);
        break;
      }
      for (const a of res.alerts) {
        if (a.status === 'broken') brokenFound++;
      }
      done = Math.min(queue.length, i + batch.length);
      setScanProgress({ done, total: queue.length, brokenFound });

      // Refresh visible list live after each batch
      const fresh = await fetchAllDealLinkAlertsForAdmin();
      setAlerts(fresh.alerts);
      setCloudReady(fresh.cloudReady);
      reportCounts(fresh.alerts);
    }

    setScanning(false);
    if (!cancelScanRef.current) {
      pushToast({
        title:
          brokenFound > 0
            ? `Scan complete — ${brokenFound} broken link${brokenFound === 1 ? '' : 's'} found`
            : `Scan complete — checked ${done} affiliate links`,
        description:
          brokenFound > 0
            ? 'Review the broken affiliate URLs below and click Edit Deal to fix them.'
            : 'All scanned affiliate links responded cleanly.',
        variant: brokenFound > 0 ? 'warning' : 'success',
      });
      if (brokenFound > 0) setTab('broken');
    }
  };

  const handleRecheckOne = async (alert: DealLinkAlert) => {
    setBusySlug(alert.dealSlug);
    const latestTarget = scanTargets.find(
      (t) => t.slug.toLowerCase() === alert.dealSlug.toLowerCase(),
    );
    const res = await scanAffiliateLinksBatch([
      {
        slug: alert.dealSlug,
        brand: latestTarget?.brand ?? alert.dealBrand,
        title: latestTarget?.title ?? alert.dealTitle,
        kind: latestTarget?.kind ?? alert.dealKind,
        url: latestTarget?.url ?? alert.affiliateUrl,
      },
    ]);
    setBusySlug(null);
    if (res.error) {
      pushToast({ title: 'Could not re-check link', description: res.error, variant: 'warning' });
      return;
    }
    await loadAlerts();
    const updated = res.alerts[0];
    if (updated) {
      pushToast({
        title: `${alert.dealBrand}: ${updated.status === 'healthy' ? 'Link Healthy' : updated.status === 'broken' ? 'Still Broken (404/Error)' : 'Warning'}`,
        description: updated.errorReason || `HTTP ${updated.httpStatus ?? 200} OK`,
        variant: updated.status === 'healthy' ? 'success' : 'warning',
      });
    }
  };

  const handleResolve = async (slug: string) => {
    setBusySlug(slug);
    await resolveDealLinkAlert(slug);
    setBusySlug(null);
    await loadAlerts();
    pushToast({ title: 'Alert marked as resolved', variant: 'success' });
  };

  const handleDelete = async (slug: string) => {
    setBusySlug(slug);
    await deleteDealLinkAlert(slug);
    setBusySlug(null);
    await loadAlerts();
  };

  if (!open) return null;

  const statusBadge = (status: DealLinkAlertStatus, httpStatus: number | null) => {
    if (status === 'broken') {
      return (
        <span className="inline-flex items-center gap-1 rounded-full bg-rose-100 px-2.5 py-0.5 text-[11px] font-bold text-rose-800 dark:bg-rose-950/70 dark:text-rose-200">
          <Link2Off className="h-3 w-3" />
          {httpStatus ? `Broken (${httpStatus})` : 'Broken / Unreachable'}
        </span>
      );
    }
    if (status === 'warning') {
      return (
        <span className="inline-flex items-center gap-1 rounded-full bg-amber-100 px-2.5 py-0.5 text-[11px] font-bold text-amber-800 dark:bg-amber-950/70 dark:text-amber-200">
          <AlertTriangle className="h-3 w-3" />
          {httpStatus ? `Warning (${httpStatus})` : 'Reported / Warning'}
        </span>
      );
    }
    if (status === 'resolved') {
      return (
        <span className="inline-flex items-center gap-1 rounded-full bg-slate-100 px-2.5 py-0.5 text-[11px] font-bold text-slate-700 dark:bg-purple-950 dark:text-slate-300">
          <CheckCircle2 className="h-3 w-3" />
          Resolved
        </span>
      );
    }
    return (
      <span className="inline-flex items-center gap-1 rounded-full bg-emerald-100 px-2.5 py-0.5 text-[11px] font-bold text-emerald-800 dark:bg-emerald-950/70 dark:text-emerald-200">
        <CheckCircle2 className="h-3 w-3" />
        {httpStatus ? `Healthy (${httpStatus})` : 'Healthy'}
      </span>
    );
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/65 p-4 backdrop-blur-xs"
      onClick={onClose}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="swd-hero-shadow flex max-h-[92vh] w-full max-w-5xl flex-col overflow-hidden rounded-[16px] border border-white bg-white dark:border-purple-900/60 dark:bg-[#1B1226]"
      >
        {/* Header */}
        <div className="flex flex-wrap items-start justify-between gap-4 border-b border-slate-200/80 px-6 py-4 dark:border-purple-900/50">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex h-8 w-8 items-center justify-center rounded-lg bg-rose-600 text-white">
                <ShieldAlert className="h-4 w-4" />
              </span>
              <h2 className="text-lg font-bold text-[#020202] dark:text-white">
                Affiliate Link Health &amp; 404 Alerts
              </h2>
              {counts.broken > 0 && (
                <span className="rounded-full bg-rose-100 px-2.5 py-0.5 text-xs font-bold text-rose-800 dark:bg-rose-950/70 dark:text-rose-200">
                  {counts.broken} Broken
                </span>
              )}
              {counts.warning > 0 && (
                <span className="rounded-full bg-amber-100 px-2.5 py-0.5 text-xs font-bold text-amber-800 dark:bg-amber-950/70 dark:text-amber-200">
                  {counts.warning} Warning{counts.warning === 1 ? '' : 's'}
                </span>
              )}
            </div>
            <p className="mt-1 text-xs text-[#3F3F3F] dark:text-slate-400">
              Automatically detects 404s, dead redirects, and student-reported broken affiliate URLs. Broken deals display a live warning banner until fixed.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close Link Health modal"
            className="flex h-8 w-8 items-center justify-center rounded-full border border-slate-200 text-slate-500 hover:border-[#741FA2] hover:text-[#741FA2] cursor-pointer dark:border-purple-900/60 dark:text-slate-300"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Scanner Action Bar */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 bg-[#FAF7FC] px-6 py-3.5 dark:border-purple-900/40 dark:bg-[#150E20]">
          <div className="flex flex-wrap items-center gap-2">
            {scanning ? (
              <button
                type="button"
                onClick={() => {
                  cancelScanRef.current = true;
                }}
                className="inline-flex items-center gap-1.5 rounded-full bg-rose-600 px-4 py-2 text-xs font-bold text-white transition hover:bg-rose-700 cursor-pointer"
              >
                <Square className="h-3.5 w-3.5 fill-current" />
                Stop Scan ({scanProgress.done}/{scanProgress.total})
              </button>
            ) : (
              <>
                <button
                  type="button"
                  onClick={() => void runScan('priority')}
                  className="inline-flex items-center gap-1.5 rounded-full bg-[#741FA2] px-4 py-2 text-xs font-bold text-white transition hover:bg-[#54366D] cursor-pointer"
                >
                  <Play className="h-3.5 w-3.5 fill-current" />
                  Quick Scan Featured &amp; Flagged
                </button>
                <button
                  type="button"
                  onClick={() => void runScan('all')}
                  className="inline-flex items-center gap-1.5 rounded-full border border-[#741FA2]/30 bg-white px-4 py-2 text-xs font-bold text-[#741FA2] transition hover:bg-[#741FA2] hover:text-white cursor-pointer dark:border-purple-500/40 dark:bg-[#231833] dark:text-purple-200"
                >
                  <RefreshCw className="h-3.5 w-3.5" />
                  Scan All {scanTargets.length} Affiliate Links
                </button>
              </>
            )}

            {!cloudReady && (
              <button
                type="button"
                onClick={() => setShowSql((prev) => !prev)}
                className="inline-flex items-center gap-1.5 rounded-full border border-amber-300 bg-amber-50 px-3.5 py-2 text-xs font-semibold text-amber-900 hover:bg-amber-100 cursor-pointer dark:border-amber-800 dark:bg-amber-950/50 dark:text-amber-200"
              >
                <Database className="h-3.5 w-3.5" />
                {showSql ? 'Hide Cloud Sync SQL' : 'Enable Cloud Sync SQL'}
              </button>
            )}
          </div>

          <div className="relative min-w-[210px] flex-1 sm:max-w-xs">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
            <input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Filter brand, URL, or error..."
              className="h-9 w-full rounded-full border border-slate-200 bg-white pl-8 pr-3 text-xs text-[#181818] focus:border-[#741FA2] focus:outline-none dark:border-purple-900/60 dark:bg-[#120B1A] dark:text-white"
            />
          </div>
        </div>

        {/* Live Scan Progress Bar */}
        {scanning && scanProgress.total > 0 && (
          <div className="border-b border-slate-100 bg-white px-6 py-2.5 dark:border-purple-900/40 dark:bg-[#1B1226]">
            <div className="flex items-center justify-between text-xs font-semibold text-[#181818] dark:text-slate-200">
              <span className="inline-flex items-center gap-2">
                <Loader2 className="h-3.5 w-3.5 animate-spin text-[#741FA2]" />
                Checking affiliate links live via Cloudflare Worker... ({scanProgress.done} /{' '}
                {scanProgress.total})
              </span>
              {scanProgress.brokenFound > 0 && (
                <span className="text-rose-600 dark:text-rose-400">
                  {scanProgress.brokenFound} broken found so far
                </span>
              )}
            </div>
            <div className="mt-1.5 h-2 w-full overflow-hidden rounded-full bg-slate-100 dark:bg-purple-950">
              <div
                className="h-full rounded-full bg-[#741FA2] transition-all duration-300"
                style={{
                  width: `${Math.round((scanProgress.done / Math.max(1, scanProgress.total)) * 100)}%`,
                }}
              />
            </div>
          </div>
        )}

        {scanError && (
          <div className="border-b border-rose-200 bg-rose-50 px-6 py-2.5 text-xs font-semibold text-rose-800 dark:border-rose-900/60 dark:bg-rose-950/50 dark:text-rose-200">
            Scan error: {scanError}
          </div>
        )}

        {showSql && (
          <div className="border-b border-amber-200 bg-amber-50/70 px-6 py-3 dark:border-amber-900/50 dark:bg-amber-950/30">
            <div className="flex items-center justify-between gap-2">
              <p className="text-xs font-bold text-amber-900 dark:text-amber-200">
                Optional: Run once in Supabase SQL Editor to sync link alerts across all admins &amp; visitors
              </p>
              <button
                type="button"
                onClick={() => {
                  navigator.clipboard.writeText(DEAL_LINK_ALERTS_SQL);
                  setCopiedSql(true);
                  setTimeout(() => setCopiedSql(false), 2000);
                }}
                className="inline-flex items-center gap-1 rounded-full bg-[#741FA2] px-3 py-1 text-[11px] font-semibold text-white cursor-pointer"
              >
                {copiedSql ? <Check className="h-3 w-3" /> : <Copy className="h-3 w-3" />}
                {copiedSql ? 'Copied SQL' : 'Copy SQL'}
              </button>
            </div>
            <pre className="mt-2 max-h-36 overflow-auto rounded-lg bg-slate-900 p-3 text-[11px] text-slate-100">
              {DEAL_LINK_ALERTS_SQL}
            </pre>
          </div>
        )}

        {/* Filter Tabs */}
        <div className="flex flex-wrap items-center gap-1.5 border-b border-slate-100 px-6 py-2.5 dark:border-purple-900/40">
          {(
            [
              { id: 'broken', label: 'Broken (404 / Dead)', count: counts.broken },
              { id: 'warning', label: 'Warnings & Reports', count: counts.warning },
              { id: 'healthy', label: 'Healthy', count: counts.healthy },
              { id: 'resolved', label: 'Resolved', count: counts.resolved },
              { id: 'all', label: 'All Checked', count: counts.all },
            ] as const
          ).map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => setTab(item.id)}
              className={`inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-bold transition cursor-pointer ${
                tab === item.id
                  ? item.id === 'broken'
                    ? 'bg-rose-600 text-white'
                    : item.id === 'warning'
                      ? 'bg-amber-600 text-white'
                      : 'bg-[#741FA2] text-white'
                  : 'bg-slate-100 text-[#3F3F3F] hover:bg-slate-200 dark:bg-purple-950/60 dark:text-slate-300'
              }`}
            >
              <span>{item.label}</span>
              <span
                className={`rounded-full px-1.5 py-0.5 text-[10px] ${
                  tab === item.id ? 'bg-white/20 text-white' : 'bg-white text-slate-700 dark:bg-[#1B1226] dark:text-slate-200'
                }`}
              >
                {item.count}
              </span>
            </button>
          ))}
        </div>

        {/* Alerts List */}
        <div className="flex-1 overflow-y-auto p-6">
          {loading && alerts.length === 0 ? (
            <div className="py-12 text-center text-sm text-slate-500">
              Loading affiliate link health alerts...
            </div>
          ) : filteredAlerts.length === 0 ? (
            <div className="rounded-xl border border-dashed border-slate-200 bg-[#FAFAFC] p-10 text-center dark:border-purple-900/50 dark:bg-[#120B1A]">
              <CheckCircle2 className="mx-auto h-8 w-8 text-[#23A455]" />
              <p className="mt-2 font-bold text-[#020202] dark:text-white">
                {tab === 'broken'
                  ? 'No broken affiliate links detected'
                  : 'No link alerts in this view'}
              </p>
              <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                Click <strong>Quick Scan Featured &amp; Flagged</strong> or{' '}
                <strong>Scan All Affiliate Links</strong> above to verify outbound URLs live.
              </p>
            </div>
          ) : (
            <div className="space-y-3">
              {filteredAlerts.map((alert) => {
                const isBusy = busySlug === alert.dealSlug;
                return (
                  <div
                    key={alert.dealSlug}
                    className={`rounded-xl border p-4 transition ${
                      alert.status === 'broken'
                        ? 'border-rose-200 bg-rose-50/40 dark:border-rose-900/60 dark:bg-rose-950/20'
                        : alert.status === 'warning'
                          ? 'border-amber-200 bg-amber-50/40 dark:border-amber-900/60 dark:bg-amber-950/20'
                          : 'border-slate-200/80 bg-white dark:border-purple-900/50 dark:bg-[#150E20]'
                    }`}
                  >
                    <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                      <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-center gap-2">
                          {statusBadge(alert.status, alert.httpStatus)}
                          <span className="font-bold text-[#020202] dark:text-white">
                            {alert.dealBrand}
                          </span>
                          <span className="truncate text-xs text-slate-500 dark:text-slate-400">
                            {alert.dealTitle}
                          </span>
                          {alert.reportedBy === 'student_report' && (
                            <span className="rounded-full bg-[#741FA2]/10 px-2 py-0.5 text-[10px] font-bold text-[#741FA2] dark:bg-purple-500/20 dark:text-purple-200">
                              Student Reported{alert.reportCount > 1 ? ` (${alert.reportCount}x)` : ''}
                            </span>
                          )}
                        </div>

                        {alert.errorReason && (
                          <p className="mt-1.5 text-xs font-semibold text-rose-700 dark:text-rose-300">
                            {alert.errorReason}
                          </p>
                        )}

                        <p className="mt-1 break-all font-mono text-[11px] text-slate-600 dark:text-slate-400">
                          Affiliate URL: {alert.affiliateUrl}
                        </p>
                        {alert.finalUrl && alert.finalUrl !== alert.affiliateUrl && (
                          <p className="mt-0.5 break-all font-mono text-[11px] text-slate-500 dark:text-slate-500">
                            Final destination: {alert.finalUrl}
                          </p>
                        )}
                        <p className="mt-1 text-[10px] text-slate-400">
                          Last checked: {new Date(alert.checkedAt).toLocaleString()}
                        </p>
                      </div>

                      <div className="flex shrink-0 flex-wrap items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => {
                            onClose();
                            onEditDealSlug(alert.dealSlug);
                          }}
                          className="inline-flex items-center gap-1 rounded-lg bg-[#741FA2] px-3 py-1.5 text-xs font-bold text-white transition hover:bg-[#54366D] cursor-pointer"
                        >
                          <Pencil className="h-3 w-3" />
                          Edit Link
                        </button>
                        <a
                          href={alert.affiliateUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-semibold text-[#181818] hover:border-[#741FA2] hover:text-[#741FA2] dark:border-purple-900/60 dark:bg-[#231833] dark:text-slate-200"
                        >
                          <ExternalLink className="h-3 w-3" />
                          Test
                        </a>
                        <button
                          type="button"
                          disabled={isBusy}
                          onClick={() => void handleRecheckOne(alert)}
                          className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-semibold text-[#181818] hover:border-[#741FA2] hover:text-[#741FA2] disabled:opacity-50 cursor-pointer dark:border-purple-900/60 dark:bg-[#231833] dark:text-slate-200"
                        >
                          <RefreshCw className={`h-3 w-3 ${isBusy ? 'animate-spin' : ''}`} />
                          Re-check
                        </button>
                        {(alert.status === 'broken' || alert.status === 'warning') && (
                          <button
                            type="button"
                            disabled={isBusy}
                            onClick={() => void handleResolve(alert.dealSlug)}
                            className="inline-flex items-center gap-1 rounded-lg border border-emerald-200 bg-emerald-50 px-2.5 py-1.5 text-xs font-semibold text-emerald-800 hover:bg-emerald-600 hover:text-white disabled:opacity-50 cursor-pointer dark:border-emerald-900 dark:bg-emerald-950/50 dark:text-emerald-300"
                          >
                            <Check className="h-3 w-3" />
                            Resolve
                          </button>
                        )}
                        <button
                          type="button"
                          disabled={isBusy}
                          onClick={() => void handleDelete(alert.dealSlug)}
                          aria-label={`Remove alert for ${alert.dealBrand}`}
                          className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-slate-200 text-slate-400 hover:border-rose-300 hover:text-rose-600 cursor-pointer dark:border-purple-900/60"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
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
