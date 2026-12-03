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
import { DEALS as FALLBACK_DEALS } from '../data/deals';
import {
  BLOG_ARTICLES as FALLBACK_BLOG,
  BRANDS_AZ as FALLBACK_BRANDS,
  COUNTRIES as FALLBACK_COUNTRIES,
  LOCAL_LISTINGS as FALLBACK_LISTINGS,
} from '../data/siteData';
import type { BlogArticle, CountryItem, Deal, LocalListing } from '../types/deal';

export function useDeals() {
  const [deals, setDeals] = useState<Deal[]>(() => getCachedDeals() ?? FALLBACK_DEALS);
  const [loading, setLoading] = useState<boolean>(() => !getCachedDeals());

  useEffect(() => {
    let active = true;
    fetchDeals()
      .then((rows) => {
        if (active && rows.length > 0) setDeals(rows);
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

  return { deals, loading };
}

export function useLocalListings() {
  const [listings, setListings] = useState<LocalListing[]>(
    () => getCachedLocalListings() ?? FALLBACK_LISTINGS,
  );
  const [loading, setLoading] = useState<boolean>(() => !getCachedLocalListings());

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
  const [articles, setArticles] = useState<BlogArticle[]>(
    () => getCachedBlogArticles() ?? FALLBACK_BLOG,
  );
  const [loading, setLoading] = useState<boolean>(() => !getCachedBlogArticles());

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
  >(() => getCachedBrandsAZ() ?? FALLBACK_BRANDS);
  const [loading, setLoading] = useState<boolean>(() => !getCachedBrandsAZ());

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

export function useCountries() {
  const [countries, setCountries] = useState<CountryItem[]>(
    () => getCachedCountries() ?? FALLBACK_COUNTRIES,
  );
  const [loading, setLoading] = useState<boolean>(() => !getCachedCountries());

  useEffect(() => {
    let active = true;
    fetchCountries()
      .then((rows) => {
        if (active && rows.length > 0) setCountries(rows);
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
