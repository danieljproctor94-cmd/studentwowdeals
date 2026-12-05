import { useEffect, useState } from 'react';
import {
  fetchBlogArticles,
  fetchBrandsAZ,
  fetchCountries,
  fetchDeals,
  fetchLocalListings,
  getCachedBlogArticles,
  getCachedBrandsAZ,
  getCachedCountries,
  getCachedDeals,
  getCachedLocalListings,
} from '../lib/api';
import {
  applyOverridesToDeals,
  DEALS_UPDATED_EVENT,
  mergeCatalogEntriesWithOverrides,
} from '../lib/dealOverrides';
import { DEALS as FALLBACK_DEALS } from '../data/deals';
import { getAllCatalogDeals, type SitemapDealEntry } from '../data/sitemapCatalog';
import {
  BLOG_ARTICLES as FALLBACK_BLOG,
  BRANDS_AZ as FALLBACK_BRANDS,
  COUNTRIES as FALLBACK_COUNTRIES,
  LOCAL_LISTINGS as FALLBACK_LISTINGS,
} from '../data/siteData';
import type { BlogArticle, CountryItem, Deal, LocalListing } from '../types/deal';

function mergeCloudWithFallbackDeals(cloudRows: Deal[]): Deal[] {
  const bySlug = new Map<string, Deal>();
  for (const fallback of FALLBACK_DEALS) {
    bySlug.set(fallback.slug.toLowerCase(), fallback);
  }
  for (const row of cloudRows) {
    bySlug.set(row.slug.toLowerCase(), row);
  }
  return Array.from(bySlug.values());
}

export function useDeals() {
  const [rawDeals, setRawDeals] = useState<Deal[]>(() => {
    const cached = getCachedDeals();
    return cached ? mergeCloudWithFallbackDeals(cached) : FALLBACK_DEALS;
  });
  const [revision, setRevision] = useState(0);
  const [loading, setLoading] = useState<boolean>(() => !getCachedDeals());

  useEffect(() => {
    let active = true;
    fetchDeals()
      .then((rows) => {
        if (!active) return;
        if (rows.length > 0) setRawDeals(mergeCloudWithFallbackDeals(rows));
        setRevision((r) => r + 1);
      })
      .catch(() => {
        // Keep fallback data if network is temporarily unreachable
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    const onUpdated = () => {
      setRevision((r) => r + 1);
      fetchDeals(true)
        .then((rows) => {
          if (rows.length > 0) setRawDeals(mergeCloudWithFallbackDeals(rows));
          setRevision((r) => r + 1);
        })
        .catch(() => {});
    };
    window.addEventListener(DEALS_UPDATED_EVENT, onUpdated);
    window.addEventListener('storage', onUpdated);
    return () => {
      window.removeEventListener(DEALS_UPDATED_EVENT, onUpdated);
      window.removeEventListener('storage', onUpdated);
    };
  }, []);

  // Re-apply local admin overrides whenever rawDeals or revision updates
  const deals = revision >= 0 ? applyOverridesToDeals(rawDeals) : rawDeals;

  return { deals, loading };
}

export function useCatalogDeals(): { entries: SitemapDealEntry[]; deals: Deal[]; loading: boolean } {
  const { deals, loading } = useDeals();
  const [revision, setRevision] = useState(0);

  useEffect(() => {
    const onUpdated = () => setRevision((r) => r + 1);
    window.addEventListener(DEALS_UPDATED_EVENT, onUpdated);
    window.addEventListener('storage', onUpdated);
    return () => {
      window.removeEventListener(DEALS_UPDATED_EVENT, onUpdated);
      window.removeEventListener('storage', onUpdated);
    };
  }, []);

  const entries =
    revision >= 0 ? mergeCatalogEntriesWithOverrides(getAllCatalogDeals(), deals) : getAllCatalogDeals();

  return { entries, deals, loading };
}

export function useLocalListings() {
  const [listings, setListings] = useState<LocalListing[]>(() => {
    const cached = getCachedLocalListings();
    return cached && cached.length > 0 ? cached : FALLBACK_LISTINGS;
  });
  const [loading, setLoading] = useState<boolean>(() => {
    const cached = getCachedLocalListings();
    return !cached || cached.length === 0;
  });

  useEffect(() => {
    let active = true;
    fetchLocalListings()
      .then((rows) => {
        if (active && rows.length > 0) setListings(rows);
      })
      .catch(() => {})
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  return { listings, loading };
}

export function useBlogArticles() {
  const [articles, setArticles] = useState<BlogArticle[]>(() => {
    const cached = getCachedBlogArticles();
    return cached && cached.length > 0 ? cached : FALLBACK_BLOG;
  });
  const [loading, setLoading] = useState<boolean>(() => {
    const cached = getCachedBlogArticles();
    return !cached || cached.length === 0;
  });

  useEffect(() => {
    let active = true;
    fetchBlogArticles()
      .then((rows) => {
        if (active && rows.length > 0) setArticles(rows);
      })
      .catch(() => {})
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  return { articles, loading };
}

export function useBrandsAZ() {
  const [brands, setBrands] = useState<
    Record<string, { name: string; discount: string; slug: string }[]>
  >(() => {
    const cached = getCachedBrandsAZ();
    return cached && Object.keys(cached).length > 0 ? cached : FALLBACK_BRANDS;
  });
  const [loading, setLoading] = useState<boolean>(() => {
    const cached = getCachedBrandsAZ();
    return !cached || Object.keys(cached).length === 0;
  });

  useEffect(() => {
    let active = true;
    fetchBrandsAZ()
      .then((grouped) => {
        if (active && Object.keys(grouped).length > 0) setBrands(grouped);
      })
      .catch(() => {})
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  return { brands, loading };
}

function mergeCloudWithFallbackCountries(cloudRows: CountryItem[]): CountryItem[] {
  const byCode = new Map<string, CountryItem>();
  for (const row of cloudRows) {
    byCode.set(row.code.toLowerCase(), row);
  }
  for (const fallback of FALLBACK_COUNTRIES) {
    const code = fallback.code.toLowerCase();
    if (!byCode.has(code)) {
      byCode.set(code, fallback);
    }
  }
  return Array.from(byCode.values());
}

export function useCountries() {
  const [countries, setCountries] = useState<CountryItem[]>(() => {
    const cached = getCachedCountries();
    return cached && cached.length > 0
      ? mergeCloudWithFallbackCountries(cached)
      : FALLBACK_COUNTRIES;
  });
  const [loading, setLoading] = useState<boolean>(() => {
    const cached = getCachedCountries();
    return !cached || cached.length === 0;
  });

  useEffect(() => {
    let active = true;
    fetchCountries()
      .then((rows) => {
        if (active && rows.length > 0) setCountries(mergeCloudWithFallbackCountries(rows));
      })
      .catch(() => {})
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  return { countries, loading };
}
