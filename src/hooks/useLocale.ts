import { useCallback, useMemo } from 'react';
import { useLocation } from 'react-router-dom';
import {
  getLocaleFromPathname,
  localizePath,
  stripLocalePrefix,
  translateCategoryName,
  translateDealSubtitle,
  translateDealTitle,
  translateDiscountBadge,
  translateTag,
  type SiteLocale,
} from '../lib/i18n';

export function useLocale() {
  const { pathname } = useLocation();
  const locale: SiteLocale = getLocaleFromPathname(pathname);
  const isPl = locale === 'pl';

  const l = useCallback((path: string) => localizePath(path, locale), [locale]);
  const t = useCallback((en: string, pl: string) => (isPl ? pl : en), [isPl]);

  const unprefixedPath = useMemo(() => stripLocalePrefix(pathname).path, [pathname]);

  return {
    locale,
    isPl,
    l,
    t,
    unprefixedPath,
    tCategory: (categoryId: string, fallback?: string) =>
      translateCategoryName(categoryId, locale, fallback),
    tTag: (tag: string) => translateTag(tag, locale),
    tBadge: (badge: string) => translateDiscountBadge(badge, locale),
    tDealTitle: (title: string, brand: string) => translateDealTitle(title, brand, locale),
    tDealSubtitle: (subtitle: string, brand: string) =>
      translateDealSubtitle(subtitle, brand, locale),
  };
}
