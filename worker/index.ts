import { PRODUCTION_ORIGIN, resolveSeoForPath } from '../src/lib/seo';
import {
  CANONICAL_COUNTRY_PATHS,
  CATEGORY_ROUTE_SLUGS,
  ensureTrailingSlash,
  getCategoryPagePath,
  LEGACY_CATEGORY_REDIRECTS,
} from '../src/lib/routes';
import {
  checkAffiliateUrl,
  lookupCatalogAffiliateUrl,
  verifySupabaseAdminJwt,
} from './linkChecker';

const SUPABASE_URL = 'https://eycenwdgvmwcmfwrwcmp.supabase.co';
const SUPABASE_ANON_KEY = 'sb_publishable_DuyndFaHqauOMRrYxnWalQ_C3hH41H0';
const DELETED_REDIRECT_CACHE_TTL_MS = 10_000;

let deletedRedirectCache: { expiresAt: number; map: Map<string, string> } | null = null;

const DEAL_ROUTE_PREFIXES = [
  '/discounts/',
  '/discount/',
  '/uk/',
  '/au/',
  '/nz/',
  '/us/',
  '/ca/',
  '/fr/',
  '/descuento-estudiantes/',
  '/studierabatter/',
  '/th/',
  '/pl/',
];

const PL_RESERVED_SEGMENTS = new Set([
  'discounts',
  'discount',
  'deals',
  'brands',
  'local-deals',
  'country-list',
  'student-accommodation',
  'how-it-works',
  'about-us',
  'advertise',
  'add-listing',
  'student-wow-deals-app',
  'contact',
  'join-now',
  'verify',
  'verify-student-email',
  'login',
  'student-portal',
  'portal',
  'dashboard',
  'wow-id',
  'saved',
  'my-account',
  'terms-and-conditions',
  'privacy-policy',
  'sitemap',
  'blog',
  'jasper-ai',
]);

function extractDealSlugFromPath(pathname: string): { slug: string; isPl: boolean } | null {
  const clean = pathname === '/' ? '/' : pathname.replace(/\/+$/, '');
  const lower = clean.toLowerCase();

  // Check /pl/discounts/:slug and /pl/discount/:slug first
  if (lower.startsWith('/pl/discounts/') || lower.startsWith('/pl/discount/')) {
    const inner = lower.slice(3);
    const prefix = inner.startsWith('/discounts/') ? '/discounts/' : '/discount/';
    const rest = inner.slice(prefix.length);
    if (!rest || rest.includes('/')) return null;
    if (
      prefix === '/discounts/' &&
      (CATEGORY_ROUTE_SLUGS.has(rest) || Boolean(LEGACY_CATEGORY_REDIRECTS[rest]))
    ) {
      return null;
    }
    return { slug: rest, isPl: true };
  }

  for (const prefix of DEAL_ROUTE_PREFIXES) {
    if (!lower.startsWith(prefix)) continue;
    const rest = lower.slice(prefix.length);
    if (!rest || rest.includes('/')) return null;
    if (prefix === '/pl/' && PL_RESERVED_SEGMENTS.has(rest)) {
      return null;
    }
    if (
      prefix === '/discounts/' &&
      (CATEGORY_ROUTE_SLUGS.has(rest) || Boolean(LEGACY_CATEGORY_REDIRECTS[rest]))
    ) {
      return null;
    }
    return { slug: rest, isPl: prefix === '/pl/' };
  }
  return null;
}

async function lookupDeletedDealRedirect(
  slug: string,
  bypassCache = false,
): Promise<string | null> {
  const cleanSlug = slug.trim().toLowerCase();
  if (!cleanSlug) return null;

  const now = Date.now();
  if (!bypassCache && deletedRedirectCache && deletedRedirectCache.expiresAt > now) {
    return deletedRedirectCache.map.get(cleanSlug) ?? null;
  }

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 1500);
  try {
    const res = await fetch(
      `${SUPABASE_URL}/rest/v1/deals?select=slug,category,url&type=eq.deleted_redirect`,
      {
        method: 'GET',
        headers: {
          apikey: SUPABASE_ANON_KEY,
          authorization: `Bearer ${SUPABASE_ANON_KEY}`,
          accept: 'application/json',
        },
        signal: controller.signal,
      },
    );
    if (!res.ok) {
      return deletedRedirectCache?.map.get(cleanSlug) ?? null;
    }
    const rows = (await res.json()) as Array<{
      slug?: string;
      category?: string;
      url?: string;
    }>;
    const nextMap = new Map<string, string>();
    if (Array.isArray(rows)) {
      for (const row of rows) {
        const key = (row.slug ?? '').trim().toLowerCase();
        if (!key) continue;
        const rawUrl = (row.url ?? '').trim();
        const safeTarget =
          rawUrl.startsWith('/') && !rawUrl.startsWith('//')
            ? ensureTrailingSlash(rawUrl)
            : getCategoryPagePath(row.category);
        nextMap.set(key, safeTarget);
      }
    }
    deletedRedirectCache = {
      expiresAt: Date.now() + DELETED_REDIRECT_CACHE_TTL_MS,
      map: nextMap,
    };
    return nextMap.get(cleanSlug) ?? null;
  } catch {
    return deletedRedirectCache?.map.get(cleanSlug) ?? null;
  } finally {
    clearTimeout(timer);
  }
}

interface AssetsFetcher {
  fetch(request: Request | string): Promise<Response>;
}

interface Env {
  ASSETS: AssetsFetcher;
}

const PRIVATE_NO_STORE_PREFIXES = [
  '/admin',
  '/business',
  '/student-portal',
  '/portal',
  '/dashboard',
  '/verify',
  '/login',
  '/my-account',
  '/saved',
];

const STATIC_FILE_RE =
  /\.(?:js|mjs|css|map|png|jpe?g|gif|webp|avif|svg|ico|woff2?|ttf|eot|xml|txt|json|webmanifest|pdf|kml)$/i;

const CONTENT_SECURITY_POLICY = [
  "default-src 'self'",
  "script-src 'self' 'unsafe-inline' https://static.cloudflareinsights.com",
  "style-src 'self' 'unsafe-inline' https://fonts.googleapis.com",
  "font-src 'self' data: https://fonts.gstatic.com",
  "img-src 'self' data: blob: https:",
  "media-src 'self' blob:",
  "connect-src 'self' https://eycenwdgvmwcmfwrwcmp.supabase.co wss://eycenwdgvmwcmfwrwcmp.supabase.co https://cloudflareinsights.com",
  'frame-src https://maps.google.com https://www.google.com',
  "object-src 'none'",
  "base-uri 'self'",
  "form-action 'self'",
  "frame-ancestors 'none'",
  'upgrade-insecure-requests',
].join('; ');

function applyHtmlSecurityHeaders(headers: Headers): void {
  headers.set('strict-transport-security', 'max-age=31536000; includeSubDomains; preload');
  headers.set('content-security-policy', CONTENT_SECURITY_POLICY);
  headers.set('x-content-type-options', 'nosniff');
  headers.set('x-frame-options', 'DENY');
  headers.set('referrer-policy', 'strict-origin-when-cross-origin');
  headers.set('permissions-policy', 'camera=(self), microphone=(), geolocation=(self), payment=(), usb=()');
  headers.set('cross-origin-opener-policy', 'same-origin-allow-popups');
}

function normalizeSafePath(pathname: string): string {
  const collapsed = pathname.replace(/\/{2,}/g, '/');
  return collapsed.startsWith('/') ? collapsed : `/${collapsed}`;
}

function escapeAttr(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/"/g, '&quot;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
}

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
}

function resolveLegacyRedirect(pathname: string): string | null {
  const clean = pathname === '/' ? '/' : pathname.replace(/\/+$/, '');
  const lower = clean.toLowerCase();

  // Keep blogs strictly in English: /pl/blog and /pl/blog/* -> /blog/*
  if (lower === '/pl/blog' || lower.startsWith('/pl/blog/')) {
    return ensureTrailingSlash(lower.slice(3));
  }
  // Handle legacy /pl/deals and /pl/discounts/<legacy-cat>
  if (lower === '/pl/deals') return '/pl/discounts/';
  if (lower.startsWith('/pl/deals/')) {
    const slug = lower.slice('/pl/deals/'.length);
    const mapped = LEGACY_CATEGORY_REDIRECTS[slug];
    return mapped ? `/pl${mapped}` : `/pl/discounts/${slug}/`;
  }
  if (lower.startsWith('/pl/discounts/')) {
    const slug = lower.slice('/pl/discounts/'.length);
    if (LEGACY_CATEGORY_REDIRECTS[slug]) return `/pl${LEGACY_CATEGORY_REDIRECTS[slug]}`;
  }

  if (lower === '/deals') return '/discounts/';
  if (lower === '/blog/category/budgeting') return '/blog/category/student-banking/';
  if (lower === '/blog/student-budget-guide') return '/blog/budget-tips-for-students/';
  if (lower.startsWith('/deals/')) {
    const slug = lower.slice('/deals/'.length);
    return LEGACY_CATEGORY_REDIRECTS[slug] ?? `/discounts/${slug}/`;
  }
  if (lower.startsWith('/discounts/')) {
    const slug = lower.slice('/discounts/'.length);
    if (LEGACY_CATEGORY_REDIRECTS[slug]) return LEGACY_CATEGORY_REDIRECTS[slug];
  }
  if (lower.startsWith('/country/')) {
    const code = lower.slice('/country/'.length);
    return CANONICAL_COUNTRY_PATHS[code] ?? '/country-list/';
  }
  return null;
}

function jsonResponse(data: unknown, status = 200, cacheControl = 'no-store'): Response {
  return new Response(JSON.stringify(data), {
    status,
    headers: {
      'content-type': 'application/json; charset=utf-8',
      'cache-control': cacheControl,
      'x-content-type-options': 'nosniff',
      'referrer-policy': 'strict-origin-when-cross-origin',
    },
  });
}

export default {
  async fetch(request: Request, env: Env): Promise<Response> {
    const url = new URL(request.url);
    const hostname = url.hostname.toLowerCase();
    const safePathname = normalizeSafePath(url.pathname);

    // API 1: Public SSRF-safe single-deal affiliate link health check (only checks trusted catalog URLs; cached 6h)
    if (safePathname === '/api/link-health' || safePathname === '/api/link-health/') {
      if (request.method !== 'GET') {
        return jsonResponse({ error: 'Method Not Allowed' }, 405);
      }
      const slug = (url.searchParams.get('slug') ?? '').trim().toLowerCase();
      if (!slug || slug.length > 160 || !/^[a-z0-9-]+$/.test(slug)) {
        return jsonResponse({ error: 'Invalid deal slug' }, 400);
      }

      const officialUrl = lookupCatalogAffiliateUrl(slug);
      if (!officialUrl) {
        return jsonResponse({
          slug,
          url: null,
          status: 'healthy',
          httpStatus: null,
          finalUrl: null,
          errorReason: '',
          checkedAt: new Date().toISOString(),
        }, 200, 'public, max-age=3600');
      }

      const cache = (caches as unknown as { default?: Cache }).default;
      const cacheKey = new Request(`https://studentwowdeals.com/api/link-health?slug=${encodeURIComponent(slug)}`);
      const bypassCache = url.searchParams.get('refresh') === '1';
      if (cache && !bypassCache) {
        const cached = await cache.match(cacheKey);
        if (cached) return cached;
      }

      const result = await checkAffiliateUrl(slug, officialUrl);
      const response = jsonResponse(result, 200, 'public, max-age=21600');
      if (cache) {
        await cache.put(cacheKey, response.clone()).catch(() => {});
      }
      return response;
    }

    // API 2: Admin-authenticated batch affiliate link scanner (SSRF-hardened, max 12 URLs/batch)
    if (safePathname === '/api/admin/check-links' || safePathname === '/api/admin/check-links/') {
      if (request.method !== 'POST') {
        return jsonResponse({ error: 'Method Not Allowed' }, 405);
      }

      const auth = await verifySupabaseAdminJwt(request.headers.get('authorization'));
      if (!auth.ok) {
        return jsonResponse({ error: auth.error ?? 'Unauthorized' }, auth.status);
      }

      let body: { items?: Array<{ slug?: string; url?: string }> };
      try {
        body = (await request.json()) as { items?: Array<{ slug?: string; url?: string }> };
      } catch {
        return jsonResponse({ error: 'Invalid JSON request body' }, 400);
      }

      const rawItems = Array.isArray(body?.items) ? body.items.slice(0, 12) : [];
      if (rawItems.length === 0) {
        return jsonResponse({ results: [] }, 200);
      }

      const results = await Promise.all(
        rawItems.map((item) => {
          const slug = String(item?.slug ?? '').trim().toLowerCase().slice(0, 160);
          const targetUrl = String(item?.url ?? '').trim().slice(0, 1000);
          return checkAffiliateUrl(slug, targetUrl);
        }),
      );

      return jsonResponse({ results }, 200, 'no-store');
    }

    if (request.method !== 'GET' && request.method !== 'HEAD') {
      return new Response('Method Not Allowed', {
        status: 405,
        headers: {
          allow: 'GET, HEAD',
          'x-content-type-options': 'nosniff',
        },
      });
    }

    const isStaticAsset =
      safePathname.startsWith('/assets/') ||
      safePathname.startsWith('/images/') ||
      safePathname.startsWith('/cdn-cgi/') ||
      STATIC_FILE_RE.test(safePathname);

    // 0. Canonical apex redirect: www.studentwowdeals.com -> https://studentwowdeals.com
    if (hostname === 'www.studentwowdeals.com') {
      const targetPath = isStaticAsset
        ? `${safePathname}${url.search}`
        : `${ensureTrailingSlash(resolveLegacyRedirect(safePathname) ?? safePathname)}${url.search}`;
      return Response.redirect(`${PRODUCTION_ORIGIN}${targetPath}`, 301);
    }

    // 1. Fast-path static files (JS, CSS, images, XML sitemaps, robots.txt, manifest)
    if (isStaticAsset) {
      const assetRes = await env.ASSETS.fetch(request);
      const contentType = assetRes.headers.get('content-type') ?? '';
      // Never serve SPA index.html as a fake JS/CSS/image file when an old hashed chunk no longer exists
      if (
        (safePathname.startsWith('/assets/') || safePathname.startsWith('/images/')) &&
        contentType.includes('text/html')
      ) {
        return new Response('Not Found', {
          status: 404,
          headers: {
            'content-type': 'text/plain; charset=utf-8',
            'cache-control': 'no-store',
            'x-content-type-options': 'nosniff',
          },
        });
      }
      const assetHeaders = new Headers(assetRes.headers);
      assetHeaders.set('x-content-type-options', 'nosniff');
      assetHeaders.set('referrer-policy', 'strict-origin-when-cross-origin');
      if (safePathname.startsWith('/assets/') && assetRes.status === 200) {
        assetHeaders.set('cache-control', 'public, max-age=31536000, immutable');
      }
      return new Response(assetRes.body, {
        status: assetRes.status,
        statusText: assetRes.statusText,
        headers: assetHeaders,
      });
    }

    const isStagingHost = hostname.endsWith('.workers.dev');
    const redirectOrigin = isStagingHost ? url.origin : PRODUCTION_ORIGIN;

    // 2. Permanent 301 redirects for legacy/mismatched slugs (straight to trailing-slash URL)
    const redirectTarget = resolveLegacyRedirect(safePathname);
    if (redirectTarget) {
      return Response.redirect(
        new URL(normalizeSafePath(redirectTarget), redirectOrigin).toString(),
        301,
      );
    }

    // 2a. Permanent 301 redirect for admin-deleted deals -> corresponding category page (single-hop)
    const dealMatch = extractDealSlugFromPath(safePathname);
    if (dealMatch) {
      const bypassCache = url.searchParams.get('verify_redirect') === '1';
      const deletedCategoryTarget = await lookupDeletedDealRedirect(dealMatch.slug, bypassCache);
      if (deletedCategoryTarget) {
        const localizedTarget =
          dealMatch.isPl && !deletedCategoryTarget.startsWith('/pl/')
            ? `/pl${deletedCategoryTarget}`
            : deletedCategoryTarget;
        return new Response(null, {
          status: 301,
          headers: {
            location: new URL(normalizeSafePath(localizedTarget), redirectOrigin).toString(),
            'cache-control': 'no-cache, max-age=0',
            'x-swd-redirect-reason': 'deleted-deal-category-301',
          },
        });
      }
    }

    // 2b. Permanent 301 redirect enforcing trailing slash & collapsed slashes on all non-root page URLs
    if (
      url.pathname !== safePathname ||
      (safePathname !== '/' && !safePathname.endsWith('/'))
    ) {
      const trailingPath = safePathname === '/' ? '/' : ensureTrailingSlash(safePathname);
      return Response.redirect(
        `${redirectOrigin}${trailingPath}${url.search}`,
        301,
      );
    }

    // 3. Fetch SPA HTML shell and inject exact per-route SEO meta + Schema.org JSON-LD @graph
    const htmlRequest = new Request(new URL('/index.html', url.origin), {
      method: 'GET',
      headers: request.headers,
    });
    const assetResponse = await env.ASSETS.fetch(htmlRequest);
    const seo = resolveSeoForPath(safePathname, PRODUCTION_ORIGIN);
    const effectiveRobots = isStagingHost ? 'noindex, nofollow' : seo.robots;
    const safeJsonLd = JSON.stringify(seo.jsonLd).replace(/<\/script/gi, '<\\/script');

    const hreflangTags = (seo.hreflangs ?? [])
      .map(
        (alt) =>
          `<link rel="alternate" hreflang="${escapeAttr(alt.hreflang)}" href="${escapeAttr(alt.href)}" />`,
      )
      .join('\n    ');

    const htmlLang = seo.htmlLang ?? 'en';
    const ogLocale = seo.ogLocale ?? 'en_US';

    const injectedHead = `
    <meta name="description" content="${escapeAttr(seo.description)}" />
    <meta name="robots" content="${escapeAttr(effectiveRobots)}" />
    <link rel="canonical" href="${escapeAttr(seo.canonical)}" />
    ${hreflangTags}
    <meta property="og:locale" content="${escapeAttr(ogLocale)}" />
    <meta property="og:type" content="${escapeAttr(seo.ogType)}" />
    <meta property="og:title" content="${escapeAttr(seo.title)}" />
    <meta property="og:description" content="${escapeAttr(seo.description)}" />
    <meta property="og:url" content="${escapeAttr(seo.canonical)}" />
    <meta property="og:site_name" content="Student Wow Deals" />
    <meta property="article:publisher" content="https://www.facebook.com/studentwowdeals/" />
    <meta property="og:image" content="${escapeAttr(seo.ogImage)}" />
    <meta property="og:image:secure_url" content="${escapeAttr(seo.ogImage)}" />
    <meta property="og:image:alt" content="${escapeAttr(seo.ogImageAlt)}" />
    <meta name="twitter:card" content="summary_large_image" />
    <meta name="twitter:title" content="${escapeAttr(seo.title)}" />
    <meta name="twitter:description" content="${escapeAttr(seo.description)}" />
    <meta name="twitter:image" content="${escapeAttr(seo.ogImage)}" />
    <script id="swd-schema-jsonld" type="application/ld+json">${safeJsonLd}</script>`;

    const rewriter = new HTMLRewriter()
      .on('html', {
        element(el) {
          el.setAttribute('lang', htmlLang);
        },
      })
      .on('title', {
        element(el) {
          el.setInnerContent(escapeHtml(seo.title), { html: true });
        },
      })
      .on('meta[data-swd-seo], link[data-swd-seo], script#swd-schema-jsonld', {
        element(el) {
          el.remove();
        },
      })
      .on('head', {
        element(el) {
          el.append(injectedHead, { html: true });
        },
      });

    const transformed = rewriter.transform(assetResponse);
    const headers = new Headers(transformed.headers);
    headers.set('content-type', 'text/html; charset=utf-8');
    headers.set('x-robots-tag', effectiveRobots);
    applyHtmlSecurityHeaders(headers);
    const lowerPath = safePathname.toLowerCase();
    const strippedLowerPath = lowerPath.startsWith('/pl/') ? lowerPath.slice(3) : lowerPath;
    const isPrivateRoute = PRIVATE_NO_STORE_PREFIXES.some(
      (prefix) => lowerPath.startsWith(prefix) || strippedLowerPath.startsWith(prefix),
    );
    // Never cache SPA HTML across deployments — hashed JS/CSS bundle names change every deploy
    headers.set(
      'cache-control',
      isPrivateRoute ? 'private, no-store' : 'no-cache, no-store, must-revalidate',
    );
    headers.set('cdn-cache-control', 'no-store');

    return new Response(transformed.body, {
      status: seo.statusCode,
      headers,
    });
  },
};
