import { PRODUCTION_ORIGIN, resolveSeoForPath } from '../src/lib/seo';
import {
  CANONICAL_COUNTRY_PATHS,
  ensureTrailingSlash,
  LEGACY_CATEGORY_REDIRECTS,
} from '../src/lib/routes';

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

export default {
  async fetch(request: Request, env: Env): Promise<Response> {
    const url = new URL(request.url);
    const hostname = url.hostname.toLowerCase();
    const isStaticAsset =
      url.pathname.startsWith('/assets/') ||
      url.pathname.startsWith('/images/') ||
      url.pathname.startsWith('/cdn-cgi/') ||
      STATIC_FILE_RE.test(url.pathname);

    // 0. Canonical apex redirect: www.studentwowdeals.com -> https://studentwowdeals.com
    if (hostname === 'www.studentwowdeals.com') {
      const targetPath = isStaticAsset
        ? `${url.pathname}${url.search}`
        : `${ensureTrailingSlash(resolveLegacyRedirect(url.pathname) ?? url.pathname)}${url.search}`;
      return Response.redirect(`${PRODUCTION_ORIGIN}${targetPath}`, 301);
    }

    // 1. Fast-path static files (JS, CSS, images, XML sitemaps, robots.txt, manifest)
    if (isStaticAsset) {
      return env.ASSETS.fetch(request);
    }

    const isStagingHost = hostname.endsWith('.workers.dev');
    const redirectOrigin = isStagingHost ? url.origin : PRODUCTION_ORIGIN;

    // 2. Permanent 301 redirects for legacy/mismatched slugs (straight to trailing-slash URL)
    const redirectTarget = resolveLegacyRedirect(url.pathname);
    if (redirectTarget) {
      return Response.redirect(new URL(redirectTarget, redirectOrigin).toString(), 301);
    }

    // 2b. Permanent 301 redirect enforcing trailing slash on all non-root page URLs
    if (url.pathname !== '/' && !url.pathname.endsWith('/')) {
      return Response.redirect(
        `${redirectOrigin}${url.pathname}/${url.search}`,
        301,
      );
    }

    // 3. Fetch SPA HTML shell and inject exact per-route SEO meta + Schema.org JSON-LD @graph
    const htmlRequest = new Request(new URL('/index.html', url.origin), {
      method: 'GET',
      headers: request.headers,
    });
    const assetResponse = await env.ASSETS.fetch(htmlRequest);
    const seo = resolveSeoForPath(url.pathname, PRODUCTION_ORIGIN);
    const effectiveRobots = isStagingHost ? 'noindex, nofollow' : seo.robots;
    const safeJsonLd = JSON.stringify(seo.jsonLd).replace(/<\/script/gi, '<\\/script');

    const hreflangTags = (seo.hreflangs ?? [])
      .map(
        (alt) =>
          `<link rel="alternate" hreflang="${escapeAttr(alt.hreflang)}" href="${escapeAttr(alt.href)}" />`,
      )
      .join('\n    ');

    const injectedHead = `
    <meta name="description" content="${escapeAttr(seo.description)}" />
    <meta name="robots" content="${escapeAttr(effectiveRobots)}" />
    <link rel="canonical" href="${escapeAttr(seo.canonical)}" />
    ${hreflangTags}
    <meta property="og:locale" content="en_US" />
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
    const lowerPath = url.pathname.toLowerCase();
    const isPrivateRoute = PRIVATE_NO_STORE_PREFIXES.some((prefix) => lowerPath.startsWith(prefix));
    headers.set(
      'cache-control',
      isPrivateRoute
        ? 'private, no-store'
        : 'public, max-age=0, s-maxage=300, stale-while-revalidate=600',
    );

    return new Response(transformed.body, {
      status: seo.statusCode,
      headers,
    });
  },
};
