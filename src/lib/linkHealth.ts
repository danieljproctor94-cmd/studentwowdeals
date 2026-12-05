import { supabase } from './supabase';

export type DealLinkAlertStatus = 'broken' | 'warning' | 'healthy' | 'resolved';

export interface DealLinkAlert {
  dealSlug: string;
  dealBrand: string;
  dealTitle: string;
  dealKind: string;
  affiliateUrl: string;
  status: DealLinkAlertStatus;
  httpStatus: number | null;
  finalUrl: string | null;
  errorReason: string;
  reportedBy: 'admin_scan' | 'student_report';
  reportCount: number;
  checkedAt: string;
  resolvedAt: string | null;
  updatedAt: string;
}

export interface LinkScanTarget {
  slug: string;
  brand: string;
  title: string;
  kind: string;
  url: string;
}

interface LinkAlertRow {
  deal_slug: string;
  deal_brand: string;
  deal_title: string;
  deal_kind: string;
  affiliate_url: string;
  status: string;
  http_status: number | null;
  final_url: string | null;
  error_reason: string;
  reported_by: string;
  report_count: number;
  checked_at: string;
  resolved_at: string | null;
  updated_at: string;
}

interface WorkerLinkCheckResult {
  slug: string;
  url: string | null;
  status: 'broken' | 'warning' | 'healthy';
  httpStatus: number | null;
  finalUrl: string | null;
  errorReason: string;
  checkedAt: string;
}

const LOCAL_ALERTS_KEY = 'swd_deal_link_alerts_v1';
export const SWD_LINK_ALERTS_EVENT = 'swd-link-alerts-updated';

function emitLinkAlertsUpdated() {
  if (typeof window !== 'undefined') {
    window.dispatchEvent(new Event(SWD_LINK_ALERTS_EVENT));
  }
}

function readLocalAlerts(): Record<string, DealLinkAlert> {
  if (typeof window === 'undefined') return {};
  try {
    const raw = localStorage.getItem(LOCAL_ALERTS_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw) as Record<string, DealLinkAlert>;
    return parsed && typeof parsed === 'object' ? parsed : {};
  } catch {
    return {};
  }
}

function writeLocalAlerts(map: Record<string, DealLinkAlert>) {
  if (typeof window === 'undefined') return;
  try {
    localStorage.setItem(LOCAL_ALERTS_KEY, JSON.stringify(map));
  } catch {
    // ignore quota errors
  }
}

function upsertLocalAlert(alert: DealLinkAlert) {
  const map = readLocalAlerts();
  map[alert.dealSlug.toLowerCase()] = alert;
  writeLocalAlerts(map);
  emitLinkAlertsUpdated();
}

function mapRow(r: LinkAlertRow): DealLinkAlert {
  const s = r.status;
  const status: DealLinkAlertStatus =
    s === 'broken' || s === 'warning' || s === 'healthy' || s === 'resolved' ? s : 'warning';
  return {
    dealSlug: r.deal_slug.toLowerCase(),
    dealBrand: r.deal_brand,
    dealTitle: r.deal_title,
    dealKind: r.deal_kind || 'online',
    affiliateUrl: r.affiliate_url,
    status,
    httpStatus: typeof r.http_status === 'number' ? r.http_status : null,
    finalUrl: r.final_url ?? null,
    errorReason: r.error_reason ?? '',
    reportedBy: r.reported_by === 'student_report' ? 'student_report' : 'admin_scan',
    reportCount: Number(r.report_count ?? 0) || 0,
    checkedAt: r.checked_at,
    resolvedAt: r.resolved_at ?? null,
    updatedAt: r.updated_at,
  };
}

function isMissingTableError(error: { code?: string; message?: string } | null): boolean {
  if (!error) return false;
  return (
    error.code === '42P01' ||
    error.code === 'PGRST205' ||
    /deal_link_alerts|does not exist|schema cache/i.test(error.message ?? '')
  );
}

/**
 * Fetches all deal link alerts for the Admin Link Health Monitor.
 * Merges Supabase cloud rows with any locally saved scan results.
 */
export async function fetchAllDealLinkAlertsForAdmin(): Promise<{
  alerts: DealLinkAlert[];
  cloudReady: boolean;
  error?: string;
}> {
  const localMap = readLocalAlerts();
  try {
    const { data, error } = await supabase
      .from('deal_link_alerts')
      .select('*')
      .order('checked_at', { ascending: false });

    if (error) {
      const localList = Object.values(localMap).sort(
        (a, b) => Date.parse(b.checkedAt) - Date.parse(a.checkedAt),
      );
      if (isMissingTableError(error)) {
        return { alerts: localList, cloudReady: false };
      }
      return { alerts: localList, cloudReady: false, error: error.message };
    }

    const merged = new Map<string, DealLinkAlert>();
    for (const [slug, item] of Object.entries(localMap)) {
      merged.set(slug.toLowerCase(), item);
    }
    for (const row of (data ?? []) as LinkAlertRow[]) {
      const mapped = mapRow(row);
      merged.set(mapped.dealSlug, mapped);
    }

    const sorted = Array.from(merged.values()).sort((a, b) => {
      const rank = (s: DealLinkAlertStatus) =>
        s === 'broken' ? 0 : s === 'warning' ? 1 : s === 'resolved' ? 2 : 3;
      const diff = rank(a.status) - rank(b.status);
      if (diff !== 0) return diff;
      return Date.parse(b.checkedAt) - Date.parse(a.checkedAt);
    });

    return { alerts: sorted, cloudReady: true };
  } catch (err) {
    const localList = Object.values(localMap).sort(
      (a, b) => Date.parse(b.checkedAt) - Date.parse(a.checkedAt),
    );
    return {
      alerts: localList,
      cloudReady: false,
      error: err instanceof Error ? err.message : 'Unable to load link alerts.',
    };
  }
}

export async function fetchActiveLinkAlertCounts(): Promise<{
  broken: number;
  warning: number;
  totalActive: number;
}> {
  const { alerts } = await fetchAllDealLinkAlertsForAdmin();
  let broken = 0;
  let warning = 0;
  for (const a of alerts) {
    if (a.status === 'broken') broken++;
    else if (a.status === 'warning') warning++;
  }
  return { broken, warning, totalActive: broken + warning };
}

/**
 * Checks link health for a single public Deal Detail page.
 * 1. Checks persisted alert in Supabase / local cache.
 * 2. Runs a live edge-cached check via GET /api/link-health?slug=<slug> (SSRF-safe)
 *    so any 404 or dead affiliate link automatically shows a warning right away.
 */
export async function checkPublicDealLinkHealth(input: {
  slug: string;
  brand: string;
  title: string;
  kind: string;
  affiliateUrl: string;
}): Promise<DealLinkAlert | null> {
  const slug = input.slug.trim().toLowerCase();
  if (!slug) return null;

  // 1. Check persisted Supabase alert first
  try {
    const { data, error } = await supabase
      .from('deal_link_alerts')
      .select('*')
      .eq('deal_slug', slug)
      .in('status', ['broken', 'warning'])
      .maybeSingle();

    if (!error && data) {
      const mapped = mapRow(data as LinkAlertRow);
      // Only show persisted alert if it matches the deal's current URL (if admin updated URL, re-check live)
      if (mapped.affiliateUrl === input.affiliateUrl) {
        return mapped;
      }
    }
  } catch {
    // ignore if table not migrated yet
  }

  // 2. Check local cache (e.g. from admin scan in this browser)
  const localHit = readLocalAlerts()[slug];
  if (
    localHit &&
    (localHit.status === 'broken' || localHit.status === 'warning') &&
    localHit.affiliateUrl === input.affiliateUrl
  ) {
    return localHit;
  }

  // 3. Live SSRF-safe Worker check (edge-cached 6h) for automatic 404 / broken link detection
  if (!/^https?:\/\//i.test(input.affiliateUrl)) return null;
  try {
    const res = await fetch(`/api/link-health?slug=${encodeURIComponent(slug)}`, {
      method: 'GET',
      headers: { accept: 'application/json' },
    });
    if (!res.ok) return null;
    const data = (await res.json()) as WorkerLinkCheckResult;
    if (data.status === 'broken') {
      const liveAlert: DealLinkAlert = {
        dealSlug: slug,
        dealBrand: input.brand,
        dealTitle: input.title,
        dealKind: input.kind,
        affiliateUrl: data.url || input.affiliateUrl,
        status: 'broken',
        httpStatus: data.httpStatus,
        finalUrl: data.finalUrl,
        errorReason: data.errorReason || 'Affiliate link returned a 404 or unreachable error',
        reportedBy: 'admin_scan',
        reportCount: 0,
        checkedAt: data.checkedAt || new Date().toISOString(),
        resolvedAt: null,
        updatedAt: data.checkedAt || new Date().toISOString(),
      };
      upsertLocalAlert(liveAlert);
      return liveAlert;
    }
  } catch {
    // Ignore when running on Vite dev server without Worker routes
  }

  return null;
}

/**
 * Allows students or visitors to report a broken / 404 affiliate link on a deal page.
 */
export async function reportBrokenDealLink(input: {
  slug: string;
  brand: string;
  title: string;
  kind: string;
  affiliateUrl: string;
  reason?: string;
}): Promise<{ ok: boolean }> {
  const slug = input.slug.trim().toLowerCase();
  const reason = (input.reason || 'Reported broken or 404 by student').trim();
  const now = new Date().toISOString();

  const existing = readLocalAlerts()[slug];
  upsertLocalAlert({
    dealSlug: slug,
    dealBrand: input.brand,
    dealTitle: input.title,
    dealKind: input.kind,
    affiliateUrl: input.affiliateUrl,
    status: existing?.status === 'broken' ? 'broken' : 'warning',
    httpStatus: existing?.httpStatus ?? null,
    finalUrl: existing?.finalUrl ?? null,
    errorReason: existing?.status === 'broken' ? existing.errorReason : reason,
    reportedBy: existing?.status === 'broken' ? existing.reportedBy : 'student_report',
    reportCount: (existing?.reportCount ?? 0) + 1,
    checkedAt: now,
    resolvedAt: null,
    updatedAt: now,
  });

  try {
    await supabase.rpc('report_broken_deal_link', {
      p_deal_slug: slug,
      p_deal_brand: input.brand,
      p_deal_title: input.title,
      p_deal_kind: input.kind,
      p_affiliate_url: input.affiliateUrl,
      p_reason: reason,
    });
  } catch {
    // Local fallback already persisted
  }

  return { ok: true };
}

/**
 * Admin-authenticated batch scanner calling POST /api/admin/check-links on our Cloudflare Worker.
 */
export async function scanAffiliateLinksBatch(
  targets: LinkScanTarget[],
): Promise<{ alerts: DealLinkAlert[]; error?: string }> {
  if (targets.length === 0) return { alerts: [] };

  const { data: sessionData } = await supabase.auth.getSession();
  const token = sessionData.session?.access_token;
  if (!token) {
    return { alerts: [], error: 'Admin Supabase session required to run live affiliate link checks.' };
  }

  try {
    const res = await fetch('/api/admin/check-links', {
      method: 'POST',
      headers: {
        'content-type': 'application/json',
        authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({
        items: targets.map((t) => ({ slug: t.slug, url: t.url })),
      }),
    });

    if (!res.ok) {
      const errJson = (await res.json().catch(() => ({}))) as { error?: string };
      return {
        alerts: [],
        error: errJson.error || `Link checker returned HTTP ${res.status}`,
      };
    }

    const json = (await res.json()) as { results?: WorkerLinkCheckResult[] };
    const results = json.results ?? [];
    const bySlug = new Map(targets.map((t) => [t.slug.toLowerCase(), t]));
    const localMap = readLocalAlerts();
    const mappedAlerts: DealLinkAlert[] = [];

    for (const r of results) {
      const slug = r.slug.toLowerCase();
      const target = bySlug.get(slug);
      if (!target) continue;
      const prev = localMap[slug];
      const alert: DealLinkAlert = {
        dealSlug: slug,
        dealBrand: target.brand,
        dealTitle: target.title,
        dealKind: target.kind,
        affiliateUrl: target.url,
        status: r.status,
        httpStatus: r.httpStatus,
        finalUrl: r.finalUrl,
        errorReason: r.errorReason,
        reportedBy: 'admin_scan',
        reportCount: prev?.reportCount ?? 0,
        checkedAt: r.checkedAt || new Date().toISOString(),
        resolvedAt: r.status === 'healthy' ? new Date().toISOString() : null,
        updatedAt: new Date().toISOString(),
      };
      localMap[slug] = alert;
      mappedAlerts.push(alert);
    }

    writeLocalAlerts(localMap);
    emitLinkAlertsUpdated();

    // Persist results to Supabase cloud if table exists
    if (mappedAlerts.length > 0) {
      const rows = mappedAlerts.map((a) => ({
        deal_slug: a.dealSlug,
        deal_brand: a.dealBrand,
        deal_title: a.dealTitle,
        deal_kind: a.dealKind,
        affiliate_url: a.affiliateUrl,
        status: a.status,
        http_status: a.httpStatus,
        final_url: a.finalUrl,
        error_reason: a.errorReason,
        reported_by: a.reportedBy,
        report_count: a.reportCount,
        checked_at: a.checkedAt,
        resolved_at: a.resolvedAt,
        updated_at: a.updatedAt,
      }));
      await supabase
        .from('deal_link_alerts')
        .upsert(rows, { onConflict: 'deal_slug' })
        .then(() => {}, () => {});
    }

    return { alerts: mappedAlerts };
  } catch (err) {
    return {
      alerts: [],
      error: err instanceof Error ? err.message : 'Unable to reach affiliate link checker API.',
    };
  }
}

export async function resolveDealLinkAlert(dealSlug: string): Promise<void> {
  const slug = dealSlug.trim().toLowerCase();
  const now = new Date().toISOString();
  const localMap = readLocalAlerts();
  if (localMap[slug]) {
    localMap[slug] = {
      ...localMap[slug],
      status: 'resolved',
      resolvedAt: now,
      updatedAt: now,
    };
    writeLocalAlerts(localMap);
    emitLinkAlertsUpdated();
  }

  await supabase
    .from('deal_link_alerts')
    .update({ status: 'resolved', resolved_at: now, updated_at: now })
    .eq('deal_slug', slug)
    .then(() => {}, () => {});
}

export async function deleteDealLinkAlert(dealSlug: string): Promise<void> {
  const slug = dealSlug.trim().toLowerCase();
  const localMap = readLocalAlerts();
  if (localMap[slug]) {
    delete localMap[slug];
    writeLocalAlerts(localMap);
    emitLinkAlertsUpdated();
  }

  await supabase
    .from('deal_link_alerts')
    .delete()
    .eq('deal_slug', slug)
    .then(() => {}, () => {});
}

export const DEAL_LINK_ALERTS_SQL = `-- Student Wow Deals: Affiliate Link Health & 404 Alert System
-- Safe to run once in Supabase Dashboard -> SQL Editor

create table if not exists public.deal_link_alerts (
  deal_slug text primary key,
  deal_brand text not null,
  deal_title text not null,
  deal_kind text not null default 'online',
  affiliate_url text not null,
  status text not null check (status in ('broken', 'warning', 'healthy', 'resolved')),
  http_status integer,
  final_url text,
  error_reason text not null default '',
  reported_by text not null default 'admin_scan' check (reported_by in ('admin_scan', 'student_report')),
  report_count integer not null default 0 check (report_count >= 0),
  checked_at timestamptz not null default now(),
  resolved_at timestamptz,
  updated_at timestamptz not null default now()
);

create index if not exists deal_link_alerts_active_idx
  on public.deal_link_alerts (status, checked_at desc)
  where status in ('broken', 'warning');

alter table public.deal_link_alerts enable row level security;

drop policy if exists "Public reads active deal link alerts" on public.deal_link_alerts;
create policy "Public reads active deal link alerts"
  on public.deal_link_alerts for select to anon
  using (status in ('broken', 'warning'));

drop policy if exists "Authenticated reads active or admin reads all deal link alerts" on public.deal_link_alerts;
create policy "Authenticated reads active or admin reads all deal link alerts"
  on public.deal_link_alerts for select to authenticated
  using (status in ('broken', 'warning') or (select private.is_admin_user()));

drop policy if exists "Admins insert deal link alerts" on public.deal_link_alerts;
create policy "Admins insert deal link alerts"
  on public.deal_link_alerts for insert to authenticated
  with check ((select private.is_admin_user()));

drop policy if exists "Admins update deal link alerts" on public.deal_link_alerts;
create policy "Admins update deal link alerts"
  on public.deal_link_alerts for update to authenticated
  using ((select private.is_admin_user()))
  with check ((select private.is_admin_user()));

drop policy if exists "Admins delete deal link alerts" on public.deal_link_alerts;
create policy "Admins delete deal link alerts"
  on public.deal_link_alerts for delete to authenticated
  using ((select private.is_admin_user()));`;
