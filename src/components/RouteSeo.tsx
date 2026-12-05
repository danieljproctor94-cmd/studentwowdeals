import { useEffect } from 'react';
import { useLocation } from 'react-router-dom';

function upsertMeta(attr: 'name' | 'property', key: string, content: string) {
  let el = document.head.querySelector<HTMLMetaElement>(`meta[${attr}="${key}"]`);
  if (!el) {
    el = document.createElement('meta');
    el.setAttribute(attr, key);
    document.head.appendChild(el);
  }
  el.setAttribute('content', content);
}

function upsertLink(rel: string, href: string) {
  let el = document.head.querySelector<HTMLLinkElement>(`link[rel="${rel}"]:not([hreflang])`);
  if (!el) {
    el = document.createElement('link');
    el.setAttribute('rel', rel);
    document.head.appendChild(el);
  }
  el.setAttribute('href', href);
}

export function RouteSeo() {
  const { pathname } = useLocation();

  useEffect(() => {
    let cancelled = false;
    import('../lib/seo')
      .then(({ PRODUCTION_ORIGIN, resolveSeoForPath }) => {
        if (cancelled) return;
        const seo = resolveSeoForPath(pathname, PRODUCTION_ORIGIN);

        document.title = seo.title;
        document.documentElement.lang = seo.htmlLang ?? 'en';
        upsertMeta('name', 'description', seo.description);
        upsertMeta('name', 'robots', seo.robots);
        upsertLink('canonical', seo.canonical);

        // Open Graph
        upsertMeta('property', 'og:locale', seo.ogLocale ?? 'en_US');
        upsertMeta('property', 'og:type', seo.ogType);
        upsertMeta('property', 'og:title', seo.title);
        upsertMeta('property', 'og:description', seo.description);
        upsertMeta('property', 'og:url', seo.canonical);
        upsertMeta('property', 'og:site_name', 'Student Wow Deals');
        upsertMeta('property', 'article:publisher', 'https://www.facebook.com/studentwowdeals/');
        upsertMeta('property', 'og:image', seo.ogImage);
        upsertMeta('property', 'og:image:secure_url', seo.ogImage);
        upsertMeta('property', 'og:image:alt', seo.ogImageAlt);

        // Twitter Card
        upsertMeta('name', 'twitter:card', 'summary_large_image');
        upsertMeta('name', 'twitter:title', seo.title);
        upsertMeta('name', 'twitter:description', seo.description);
        upsertMeta('name', 'twitter:image', seo.ogImage);

        // Hreflang alternates
        document.head
          .querySelectorAll('link[rel="alternate"][hreflang]')
          .forEach((node) => node.remove());
        if (seo.hreflangs) {
          for (const alt of seo.hreflangs) {
            const link = document.createElement('link');
            link.setAttribute('rel', 'alternate');
            link.setAttribute('hreflang', alt.hreflang);
            link.setAttribute('href', alt.href);
            document.head.appendChild(link);
          }
        }

        // Schema.org JSON-LD @graph
        let script = document.head.querySelector<HTMLScriptElement>('#swd-schema-jsonld');
        if (!script) {
          script = document.createElement('script');
          script.id = 'swd-schema-jsonld';
          script.type = 'application/ld+json';
          document.head.appendChild(script);
        }
        script.textContent = JSON.stringify(seo.jsonLd);
      })
      .catch(() => {
        // Ignore dynamic chunk import failures offline
      });

    return () => {
      cancelled = true;
    };
  }, [pathname]);

  return null;
}
