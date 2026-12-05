/**
 * Client-side security helpers: strict URL validation and DOM-based HTML sanitization.
 */

const BLOCKED_TAGS = new Set([
  'script',
  'iframe',
  'object',
  'embed',
  'applet',
  'form',
  'input',
  'button',
  'textarea',
  'select',
  'option',
  'meta',
  'link',
  'base',
  'style',
  'svg',
  'math',
  'template',
  'noscript',
]);

const URL_ATTRS = new Set(['href', 'src', 'xlink:href', 'action', 'formaction', 'poster']);

/**
 * Validates that a URL is strictly http(s) or a safe single-slash relative path.
 * Blocks javascript:, data:, vbscript:, and protocol-relative //evil.com URLs.
 */
export function sanitizeSafeUrl(
  rawUrl: string | null | undefined,
  options?: { allowRelative?: boolean; allowMailto?: boolean },
): string | null {
  if (!rawUrl) return null;
  const trimmed = rawUrl.trim();
  if (!trimmed) return null;

  // Strip control characters that could smuggle schemes
  const cleaned = trimmed.replace(/[\u0000-\u001F\u007F]/g, '');

  if (options?.allowRelative && cleaned.startsWith('/') && !cleaned.startsWith('//')) {
    return cleaned;
  }

  try {
    const parsed = new URL(cleaned);
    const protocol = parsed.protocol.toLowerCase();
    if (protocol === 'https:' || protocol === 'http:') {
      return parsed.toString();
    }
    if (options?.allowMailto && protocol === 'mailto:') {
      return parsed.toString();
    }
    return null;
  } catch {
    return null;
  }
}

/**
 * Sanitizes HTML strings before rendering via dangerouslySetInnerHTML:
 * - Removes dangerous tags (<script>, <iframe>, <object>, <form>, <style>, etc.)
 * - Strips all inline event handlers (on*) and srcdoc attributes
 * - Validates every href/src attribute against safe http(s)/mailto/relative schemes
 * - Enforces rel="noopener noreferrer" on all target="_blank" links
 */
export function sanitizeHtmlContent(rawHtml: string): string {
  if (!rawHtml) return '';
  if (typeof window === 'undefined' || typeof DOMParser === 'undefined') {
    return rawHtml.replace(/<script\b[^>]*>[\s\S]*?<\/script>/gi, '');
  }

  const parser = new DOMParser();
  const doc = parser.parseFromString(rawHtml, 'text/html');

  const walk = (root: Element) => {
    const children = Array.from(root.children);
    for (const el of children) {
      const tag = el.tagName.toLowerCase();
      if (BLOCKED_TAGS.has(tag)) {
        el.remove();
        continue;
      }

      for (const attr of Array.from(el.attributes)) {
        const name = attr.name.toLowerCase();
        const value = attr.value;

        if (name.startsWith('on') || name === 'srcdoc') {
          el.removeAttribute(attr.name);
          continue;
        }

        if (URL_ATTRS.has(name)) {
          const isAnchor = tag === 'a';
          const safe = sanitizeSafeUrl(value, {
            allowRelative: true,
            allowMailto: isAnchor,
          });
          if (!safe && !value.trim().startsWith('#')) {
            el.removeAttribute(attr.name);
          }
        }
      }

      if (tag === 'img') {
        const src = el.getAttribute('src') ?? '';
        if (/studentwowdeals\.com\/(?:blog\/)?wp-content\//i.test(src)) {
          const parent = el.parentElement;
          el.remove();
          if (parent && parent.tagName.toLowerCase() === 'figure' && parent.children.length === 0) {
            parent.remove();
          }
          continue;
        }
      }

      if (tag === 'a' && el.getAttribute('target')?.toLowerCase() === '_blank') {
        const existingRel = (el.getAttribute('rel') ?? '').toLowerCase().split(/\s+/).filter(Boolean);
        const relSet = new Set(existingRel);
        relSet.add('noopener');
        relSet.add('noreferrer');
        el.setAttribute('rel', Array.from(relSet).join(' '));
      }

      walk(el);
    }
  };

  walk(doc.body);
  return doc.body.innerHTML;
}
