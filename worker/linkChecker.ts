import { DEALS } from '../src/data/deals';
import { getAffiliateCoupon } from '../src/data/affiliateCoupons';

const SUPABASE_URL = 'https://eycenwdgvmwcmfwrwcmp.supabase.co';
const SUPABASE_ANON_KEY = 'sb_publishable_DuyndFaHqauOMRrYxnWalQ_C3hH41H0';

export type LinkHealthStatus = 'broken' | 'warning' | 'healthy';

export interface LinkCheckResult {
  slug: string;
  url: string;
  status: LinkHealthStatus;
  httpStatus: number | null;
  finalUrl: string | null;
  errorReason: string;
  checkedAt: string;
}

const SOFT_404_PATH_RE =
  /(?:^|\/)(?:404|not-found|page-not-found|error-404|error\/404|expired-offer|broken-link)(?:\/|$|\?|\.)/i;

const PRIVATE_IPV4_RE =
  /^(?:127\.|10\.|0\.|169\.254\.|192\.168\.|172\.(?:1[6-9]|2\d|3[01])\.|100\.(?:6[4-9]|[7-9]\d|1[01]\d|12[0-7])\.)/;

export function isSafeExternalAffiliateUrl(rawUrl: string): { ok: boolean; parsed?: URL; reason?: string } {
  const trimmed = (rawUrl || '').trim();
  if (!trimmed) return { ok: false, reason: 'Missing affiliate URL' };

  let parsed: URL;
  try {
    parsed = new URL(trimmed);
  } catch {
    return { ok: false, reason: 'Malformed URL syntax' };
  }

  if (parsed.protocol !== 'https:' && parsed.protocol !== 'http:') {
    return { ok: false, reason: `Unsupported protocol (${parsed.protocol})` };
  }

  const host = parsed.hostname.toLowerCase();
  if (
    !host ||
    host === 'localhost' ||
    host.endsWith('.localhost') ||
    host.endsWith('.local') ||
    host.endsWith('.internal') ||
    host.startsWith('[') ||
    PRIVATE_IPV4_RE.test(host)
  ) {
    return { ok: false, reason: 'Blocked private or local destination host' };
  }

  // Catch visibly broken embedded affiliate target URLs (e.g. url=https%3A%2F%20%2Fexample.com)
  const embeddedTarget = parsed.searchParams.get('url');
  if (embeddedTarget) {
    let decoded = embeddedTarget;
    try {
      decoded = decodeURIComponent(embeddedTarget);
    } catch {
      // keep raw
    }
    if (/\s/.test(decoded.trim()) || /^https?:\/\s/i.test(decoded.trim())) {
      return { ok: false, reason: 'Malformed affiliate redirect target URL (contains invalid spaces)' };
    }
  }

  return { ok: true, parsed };
}

export function lookupCatalogAffiliateUrl(slug: string): string | null {
  const clean = slug.trim().toLowerCase().replace(/^\/+|\/+$/g, '');
  if (!clean) return null;

  const coupon = getAffiliateCoupon(clean);
  if (coupon?.url && /^https?:\/\//i.test(coupon.url)) {
    return coupon.url;
  }

  const featured = DEALS.find((d) => d.slug.toLowerCase() === clean);
  if (featured?.url && /^https?:\/\//i.test(featured.url)) {
    return featured.url;
  }

  return null;
}

async function fetchHop(
  targetUrl: string,
  method: 'HEAD' | 'GET',
  timeoutMs: number,
): Promise<Response> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const headers: Record<string, string> = {
      'user-agent':
        'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0.0.0 Safari/537.36',
      accept: 'text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8',
      'accept-language': 'en-AU,en;q=0.9',
    };
    if (method === 'GET') {
      headers.range = 'bytes=0-2048';
    }
    return await fetch(targetUrl, {
      method,
      redirect: 'manual',
      headers,
      signal: controller.signal,
    });
  } finally {
    clearTimeout(timer);
  }
}

export async function checkAffiliateUrl(slug: string, rawUrl: string): Promise<LinkCheckResult> {
  const checkedAt = new Date().toISOString();
  const safety = isSafeExternalAffiliateUrl(rawUrl);
  if (!safety.ok || !safety.parsed) {
    return {
      slug,
      url: rawUrl,
      status: 'broken',
      httpStatus: null,
      finalUrl: null,
      errorReason: safety.reason || 'Invalid affiliate URL',
      checkedAt,
    };
  }

  let currentUrl = safety.parsed.toString();
  const maxRedirects = 5;

  for (let hop = 0; hop <= maxRedirects; hop++) {
    let res: Response;
    try {
      res = await fetchHop(currentUrl, 'HEAD', 6500);
      // Many retailers block HEAD with 405/403/400/501 — retry with lightweight GET
      if (res.status === 405 || res.status === 501 || res.status === 403 || res.status === 400) {
        try {
          await res.body?.cancel();
        } catch {}
        res = await fetchHop(currentUrl, 'GET', 6500);
      }
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err ?? 'Network error');
      const isTimeout = /abort|timeout/i.test(msg);
      return {
        slug,
        url: rawUrl,
        status: 'broken',
        httpStatus: null,
        finalUrl: currentUrl,
        errorReason: isTimeout
          ? 'Connection timed out (unresponsive destination)'
          : `Unreachable destination (${msg.slice(0, 120)})`,
        checkedAt,
      };
    }

    const status = res.status;
    const location = res.headers.get('location');
    try {
      await res.body?.cancel();
    } catch {}

    // Handle 3xx redirects safely hop-by-hop (SSRF-safe on every redirect)
    if (status >= 300 && status < 400 && location) {
      if (hop === maxRedirects) {
        return {
          slug,
          url: rawUrl,
          status: 'broken',
          httpStatus: status,
          finalUrl: currentUrl,
          errorReason: 'Too many redirects (redirect loop)',
          checkedAt,
        };
      }
      let nextUrl: string;
      try {
        nextUrl = new URL(location, currentUrl).toString();
      } catch {
        return {
          slug,
          url: rawUrl,
          status: 'broken',
          httpStatus: status,
          finalUrl: currentUrl,
          errorReason: 'Invalid redirect target URL',
          checkedAt,
        };
      }
      const nextSafe = isSafeExternalAffiliateUrl(nextUrl);
      if (!nextSafe.ok) {
        return {
          slug,
          url: rawUrl,
          status: 'broken',
          httpStatus: status,
          finalUrl: nextUrl,
          errorReason: nextSafe.reason || 'Unsafe redirect target',
          checkedAt,
        };
      }
      currentUrl = nextUrl;
      continue;
    }

    // Soft-404 URL check even if destination returned 200
    let finalPath = '';
    try {
      finalPath = new URL(currentUrl).pathname;
    } catch {}

    if (status === 404 || status === 410) {
      return {
        slug,
        url: rawUrl,
        status: 'broken',
        httpStatus: status,
        finalUrl: currentUrl,
        errorReason: status === 404 ? '404 Not Found — affiliate landing page does not exist' : '410 Gone — offer page permanently removed',
        checkedAt,
      };
    }

    if (status >= 500 || status === 400 || status === 451) {
      return {
        slug,
        url: rawUrl,
        status: 'broken',
        httpStatus: status,
        finalUrl: currentUrl,
        errorReason: `HTTP ${status} error at destination`,
        checkedAt,
      };
    }

    if (status === 403 || status === 429) {
      return {
        slug,
        url: rawUrl,
        status: 'warning',
        httpStatus: status,
        finalUrl: currentUrl,
        errorReason:
          status === 403
            ? 'HTTP 403 (bot protection or blocked affiliate link — verify manually)'
            : 'HTTP 429 (rate limited — re-check shortly)',
        checkedAt,
      };
    }

    if (SOFT_404_PATH_RE.test(finalPath)) {
      return {
        slug,
        url: rawUrl,
        status: 'broken',
        httpStatus: 404,
        finalUrl: currentUrl,
        errorReason: `Redirected to a 404 / expired page (${finalPath})`,
        checkedAt,
      };
    }

    if (status >= 200 && status < 400) {
      return {
        slug,
        url: rawUrl,
        status: 'healthy',
        httpStatus: status,
        finalUrl: currentUrl,
        errorReason: '',
        checkedAt,
      };
    }

    return {
      slug,
      url: rawUrl,
      status: 'warning',
      httpStatus: status,
      finalUrl: currentUrl,
      errorReason: `Unexpected HTTP ${status} response`,
      checkedAt,
    };
  }

  return {
    slug,
    url: rawUrl,
    status: 'broken',
    httpStatus: null,
    finalUrl: currentUrl,
    errorReason: 'Redirect limit exceeded',
    checkedAt,
  };
}

export async function verifySupabaseAdminJwt(authHeader: string | null): Promise<{
  ok: boolean;
  status: number;
  error?: string;
}> {
  if (!authHeader || !/^Bearer\s+.+/i.test(authHeader)) {
    return { ok: false, status: 401, error: 'Missing admin Authorization token.' };
  }

  const token = authHeader.replace(/^Bearer\s+/i, '').trim();
  if (!token || token.length < 20) {
    return { ok: false, status: 401, error: 'Invalid Authorization token.' };
  }

  try {
    const userRes = await fetch(`${SUPABASE_URL}/auth/v1/user`, {
      headers: {
        apikey: SUPABASE_ANON_KEY,
        Authorization: `Bearer ${token}`,
      },
    });
    if (!userRes.ok) {
      return { ok: false, status: 401, error: 'Session expired or invalid.' };
    }
    const userJson = (await userRes.json()) as { id?: string };
    if (!userJson.id) {
      return { ok: false, status: 401, error: 'Unrecognized user session.' };
    }

    const profRes = await fetch(
      `${SUPABASE_URL}/rest/v1/profiles?id=eq.${encodeURIComponent(userJson.id)}&select=role,is_admin`,
      {
        headers: {
          apikey: SUPABASE_ANON_KEY,
          Authorization: `Bearer ${token}`,
        },
      },
    );
    if (!profRes.ok) {
      return { ok: false, status: 403, error: 'Unable to verify admin privileges.' };
    }
    const rows = (await profRes.json()) as Array<{ role?: string; is_admin?: boolean }>;
    const row = rows[0];
    if (!row || (row.role !== 'admin' && !row.is_admin)) {
      return { ok: false, status: 403, error: 'Admin role required.' };
    }

    return { ok: true, status: 200 };
  } catch {
    return { ok: false, status: 500, error: 'Could not reach authentication service.' };
  }
}
