import { supabase } from './supabase';

export type DealAnalyticsEventType = 'impression' | 'click' | 'code_copy' | 'save';

export interface DailyDealBucket {
  impressions: number;
  clicks: number;
}

export interface DealAnalyticsStats {
  dealKey: string;
  slug: string;
  kind: string;
  impressions: number;
  clicks: number;
  codeCopies: number;
  saves: number;
  daily: Record<string, DailyDealBucket>;
  lastEventAt: string | null;
}

const STORAGE_KEY = 'swd_deal_analytics_v1';
const RECENT_IMPRESSION_TTL_MS = 2500;
const recentImpressionMap = new Map<string, number>();

export function buildDealAnalyticsKey(kind: string, slug: string): string {
  const cleanKind = (kind || 'online').toLowerCase().trim();
  const cleanSlug = (slug || '').toLowerCase().trim();
  return `${cleanKind}:${cleanSlug}`;
}

export function getLocalDateKey(date = new Date()): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function getLastNDaysKeys(days = 7): { key: string; label: string }[] {
  const result: { key: string; label: string }[] = [];
  const today = new Date();
  for (let i = days - 1; i >= 0; i -= 1) {
    const dt = new Date(today);
    dt.setDate(today.getDate() - i);
    result.push({
      key: getLocalDateKey(dt),
      label: dt.toLocaleDateString('en-AU', { weekday: 'short' }),
    });
  }
  return result;
}

export function emptyDealAnalytics(kind: string, slug: string): DealAnalyticsStats {
  return {
    dealKey: buildDealAnalyticsKey(kind, slug),
    slug: slug.toLowerCase(),
    kind: kind.toLowerCase(),
    impressions: 0,
    clicks: 0,
    codeCopies: 0,
    saves: 0,
    daily: {},
    lastEventAt: null,
  };
}

export function readLocalDealAnalytics(): Record<string, DealAnalyticsStats> {
  if (typeof window === 'undefined') return {};
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw);
    if (!parsed || typeof parsed !== 'object') return {};
    return parsed as Record<string, DealAnalyticsStats>;
  } catch {
    return {};
  }
}

function writeLocalDealAnalytics(map: Record<string, DealAnalyticsStats>): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(map));
  } catch {
    // Ignore storage quota errors
  }
}

export function trackDealEvent(
  kind: string,
  slug: string,
  eventType: DealAnalyticsEventType,
): void {
  if (!slug || typeof window === 'undefined') return;

  const dealKey = buildDealAnalyticsKey(kind, slug);

  // Deduplicate immediate StrictMode double-renders for impressions
  if (eventType === 'impression') {
    const now = Date.now();
    const last = recentImpressionMap.get(dealKey) ?? 0;
    if (now - last < RECENT_IMPRESSION_TTL_MS) return;
    recentImpressionMap.set(dealKey, now);
  }

  const todayKey = getLocalDateKey();
  const nowIso = new Date().toISOString();
  const store = readLocalDealAnalytics();
  const current = store[dealKey] ?? emptyDealAnalytics(kind, slug);
  const daily = { ...(current.daily ?? {}) };
  const todayBucket = daily[todayKey] ?? { impressions: 0, clicks: 0 };

  const next: DealAnalyticsStats = {
    ...current,
    dealKey,
    slug: slug.toLowerCase(),
    kind: kind.toLowerCase(),
    impressions: current.impressions + (eventType === 'impression' ? 1 : 0),
    clicks: current.clicks + (eventType === 'click' ? 1 : 0),
    codeCopies: current.codeCopies + (eventType === 'code_copy' ? 1 : 0),
    saves: current.saves + (eventType === 'save' ? 1 : 0),
    daily: {
      ...daily,
      [todayKey]: {
        impressions: todayBucket.impressions + (eventType === 'impression' ? 1 : 0),
        clicks: todayBucket.clicks + (eventType === 'click' ? 1 : 0),
      },
    },
    lastEventAt: nowIso,
  };

  store[dealKey] = next;
  writeLocalDealAnalytics(store);

  // Fire-and-forget sync to Supabase Cloud RPC (safe if SQL migration hasn't run yet)
  void Promise.resolve(
    supabase.rpc('track_deal_event', {
      target_deal_key: dealKey,
      target_slug: slug.toLowerCase(),
      target_kind: kind.toLowerCase(),
      event_type: eventType,
    }),
  ).catch(() => {
    // Ignore when RPC is not installed yet; local tracking still works
  });
}

interface DealAnalyticsRow {
  deal_key: string;
  deal_slug: string;
  deal_kind: string;
  impressions: number;
  clicks: number;
  code_copies: number;
  saves: number;
  daily_stats: Record<string, { impressions?: number; clicks?: number }> | null;
  last_event_at: string | null;
}

function mergeDailyBuckets(
  a: Record<string, DailyDealBucket>,
  b: Record<string, DailyDealBucket>,
): Record<string, DailyDealBucket> {
  const keys = new Set([...Object.keys(a), ...Object.keys(b)]);
  const merged: Record<string, DailyDealBucket> = {};
  for (const k of keys) {
    merged[k] = {
      impressions: Math.max(a[k]?.impressions ?? 0, b[k]?.impressions ?? 0),
      clicks: Math.max(a[k]?.clicks ?? 0, b[k]?.clicks ?? 0),
    };
  }
  return merged;
}

export async function fetchAllDealAnalytics(): Promise<{
  statsByKey: Record<string, DealAnalyticsStats>;
  cloudReady: boolean;
}> {
  const localMap = readLocalDealAnalytics();
  const merged: Record<string, DealAnalyticsStats> = { ...localMap };

  try {
    const { data, error } = await supabase
      .from('deal_analytics')
      .select(
        'deal_key, deal_slug, deal_kind, impressions, clicks, code_copies, saves, daily_stats, last_event_at',
      );

    if (error) {
      return { statsByKey: merged, cloudReady: false };
    }

    for (const row of (data ?? []) as DealAnalyticsRow[]) {
      const cloudDaily: Record<string, DailyDealBucket> = {};
      if (row.daily_stats && typeof row.daily_stats === 'object') {
        for (const [day, val] of Object.entries(row.daily_stats)) {
          cloudDaily[day] = {
            impressions: Number(val?.impressions ?? 0) || 0,
            clicks: Number(val?.clicks ?? 0) || 0,
          };
        }
      }

      const local = merged[row.deal_key];
      const cloudLast = row.last_event_at ?? null;
      const localLast = local?.lastEventAt ?? null;
      const latest =
        cloudLast && localLast
          ? Date.parse(cloudLast) >= Date.parse(localLast)
            ? cloudLast
            : localLast
          : cloudLast || localLast;

      merged[row.deal_key] = {
        dealKey: row.deal_key,
        slug: row.deal_slug,
        kind: row.deal_kind,
        impressions: Math.max(Number(row.impressions ?? 0) || 0, local?.impressions ?? 0),
        clicks: Math.max(Number(row.clicks ?? 0) || 0, local?.clicks ?? 0),
        codeCopies: Math.max(Number(row.code_copies ?? 0) || 0, local?.codeCopies ?? 0),
        saves: Math.max(Number(row.saves ?? 0) || 0, local?.saves ?? 0),
        daily: mergeDailyBuckets(cloudDaily, local?.daily ?? {}),
        lastEventAt: latest,
      };
    }

    return { statsByKey: merged, cloudReady: true };
  } catch {
    return { statsByKey: merged, cloudReady: false };
  }
}

export function getAnalyticsForDeal(
  statsByKey: Record<string, DealAnalyticsStats>,
  kind: string,
  slug: string,
): DealAnalyticsStats {
  const exactKey = buildDealAnalyticsKey(kind, slug);
  if (statsByKey[exactKey]) return statsByKey[exactKey];
  // Fallback: check matching slug across online/local if kind changed
  const cleanSlug = slug.toLowerCase();
  const bySlug = Object.values(statsByKey).find((s) => s.slug === cleanSlug);
  return bySlug ?? emptyDealAnalytics(kind, slug);
}

export function computeCtr(impressions: number, clicks: number): string {
  if (impressions <= 0) return '0.0%';
  return `${((clicks / impressions) * 100).toFixed(1)}%`;
}
