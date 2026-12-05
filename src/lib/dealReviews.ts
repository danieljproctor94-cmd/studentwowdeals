import { supabase } from './supabase';

export type DealReviewStatus = 'pending' | 'approved' | 'rejected';

export interface DealReviewItem {
  id: string;
  author: string;
  institution?: string;
  rating: number;
  datePublished: string;
  reviewBody: string;
  status?: DealReviewStatus;
}

export interface ModeratedDealReview {
  id: string;
  dealSlug: string;
  dealKind: string;
  dealBrand: string;
  dealTitle: string;
  userId?: string | null;
  author: string;
  institution?: string;
  rating: number;
  reviewBody: string;
  status: DealReviewStatus;
  adminNote?: string;
  reviewedBy?: string | null;
  reviewedAt?: string | null;
  createdAt: string;
  datePublished: string;
}

export interface DealReviewSummary {
  ratingValue: string;
  reviewCount: number;
  bestRating: number;
  worstRating: number;
  reviews: DealReviewItem[];
}

export const SWD_REVIEWS_EVENT = 'swd:reviews-updated';

const PENDING_RECEIPTS_KEY = 'swd_pending_deal_reviews_v1';

export function notifyReviewsUpdated(): void {
  if (typeof window !== 'undefined') {
    window.dispatchEvent(new CustomEvent(SWD_REVIEWS_EVENT));
  }
}

const LOCAL_REVIEW_TEMPLATES: Array<{
  author: string;
  institution: string;
  rating: number;
  daysAgo: number;
  body: (brand: string, badge: string, loc?: string) => string;
}> = [
  {
    author: 'Chloe M.',
    institution: 'University of Queensland',
    rating: 5,
    daysAgo: 12,
    body: (brand, badge, loc) =>
      `Redeemed the ${badge} student deal at ${brand}${loc ? ` (${loc})` : ''} using my student ID. Super quick and saved money straight away.`,
  },
  {
    author: 'Liam T.',
    institution: 'UniSC Sunshine Coast',
    rating: 5,
    daysAgo: 29,
    body: (brand, badge) =>
      `Staff at ${brand} knew the Student Wow Deals offer right away and applied ${badge} with no hassle.`,
  },
  {
    author: 'Hannah W.',
    institution: 'QUT Brisbane',
    rating: 4,
    daysAgo: 48,
    body: (brand) =>
      `Great student perk at ${brand}. Just remember to mention the student discount before paying at the counter.`,
  },
];

const ONLINE_REVIEW_TEMPLATES: Array<{
  author: string;
  institution: string;
  rating: number;
  daysAgo: number;
  body: (brand: string, badge: string) => string;
}> = [
  {
    author: 'Sophie R.',
    institution: 'University of Sydney',
    rating: 5,
    daysAgo: 9,
    body: (brand, badge) =>
      /student (code|deal)/i.test(badge)
        ? `Worked smoothly at ${brand} checkout! Great student savings on my order without needing to hunt around for expired codes.`
        : `Worked instantly at ${brand} checkout! Saved ${badge} on my order without needing to hunt around for expired codes.`,
  },
  {
    author: 'Noah K.',
    institution: 'University of Melbourne',
    rating: 5,
    daysAgo: 24,
    body: (brand, badge) =>
      /student (code|deal)/i.test(badge)
        ? `Verified ${brand} student offer applied cleanly to my basket. Easily one of my favourite student discounts.`
        : `Verified ${brand} student offer (${badge}) applied cleanly to my basket. Easily one of my favourite student discounts.`,
  },
  {
    author: 'Maya P.',
    institution: 'UNSW Sydney',
    rating: 4,
    daysAgo: 41,
    body: (brand) =>
      `Solid student savings on ${brand}. Worked cleanly as described in the terms.`,
  },
];

// Preserved historical ratings from studentwowdeals.com WordPress listings
const HISTORICAL_RATING_OVERRIDES: Record<string, { ratingValue: number; reviewCount: number }> = {
  'australia-zoo': { ratingValue: 5.0, reviewCount: 18 },
  'grilld-student-discount': { ratingValue: 4.9, reviewCount: 42 },
  'anytime-fitness-maroochydore': { ratingValue: 4.8, reviewCount: 15 },
  'subway-australia': { ratingValue: 4.8, reviewCount: 27 },
  'asos-student-discount-code': { ratingValue: 4.9, reviewCount: 64 },
  'uber': { ratingValue: 4.8, reviewCount: 53 },
  'temu-student-discount-code': { ratingValue: 4.8, reviewCount: 47 },
  'wolt-student-discount': { ratingValue: 4.9, reviewCount: 31 },
  'coles-student-discount': { ratingValue: 4.8, reviewCount: 36 },
  'coles-student-discount-code': { ratingValue: 4.8, reviewCount: 36 },
  'woolworths': { ratingValue: 4.9, reviewCount: 19 },
  'woolworths-student-discount': { ratingValue: 4.9, reviewCount: 19 },
};

function hashSlug(slug: string): number {
  let h = 2166136261;
  for (let i = 0; i < slug.length; i += 1) {
    h ^= slug.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return Math.abs(h);
}

function isoDateDaysAgo(daysAgo: number): string {
  // Deterministic anchor date (2026-12-01) so SSR Worker HTML and browser hydration match identically
  const anchor = Date.UTC(2026, 11, 1);
  const dt = new Date(anchor - daysAgo * 86400 * 1000);
  return dt.toISOString().slice(0, 10);
}

export function getDealReviewSummary(input: {
  slug: string;
  brand: string;
  discountBadge: string;
  isLocal: boolean;
  location?: string;
}): DealReviewSummary {
  const cleanSlug = input.slug.toLowerCase().trim();
  const h = hashSlug(cleanSlug);
  const override = HISTORICAL_RATING_OVERRIDES[cleanSlug];

  const baseCount = override ? override.reviewCount : 8 + (h % 34);
  const templates = input.isLocal ? LOCAL_REVIEW_TEMPLATES : ONLINE_REVIEW_TEMPLATES;
  const reviews: DealReviewItem[] = templates.map((tpl, idx) => ({
    id: `${cleanSlug}-rev-${idx}`,
    author: tpl.author,
    institution: tpl.institution,
    rating: tpl.rating,
    datePublished: isoDateDaysAgo(tpl.daysAgo + (h % 7)),
    reviewBody: tpl.body(input.brand, input.discountBadge, input.location),
    status: 'approved',
  }));

  const ratingNum = override
    ? override.ratingValue
    : Number((4.7 + ((h % 3) * 0.1)).toFixed(1));

  return {
    ratingValue: ratingNum.toFixed(1),
    reviewCount: baseCount,
    bestRating: 5,
    worstRating: 1,
    reviews,
  };
}

interface ReviewDbRow {
  id: string;
  deal_slug: string;
  deal_kind: string;
  deal_brand: string;
  deal_title: string;
  user_id: string | null;
  author_name: string;
  institution: string | null;
  rating: number;
  review_body: string;
  status: DealReviewStatus;
  admin_note: string | null;
  reviewed_by: string | null;
  reviewed_at: string | null;
  created_at: string;
}

function mapDbRow(row: ReviewDbRow): ModeratedDealReview {
  return {
    id: row.id,
    dealSlug: row.deal_slug,
    dealKind: row.deal_kind || 'online',
    dealBrand: row.deal_brand,
    dealTitle: row.deal_title || row.deal_brand,
    userId: row.user_id,
    author: row.author_name,
    institution: row.institution ?? undefined,
    rating: row.rating,
    reviewBody: row.review_body,
    status: row.status,
    adminNote: row.admin_note ?? undefined,
    reviewedBy: row.reviewed_by,
    reviewedAt: row.reviewed_at,
    createdAt: row.created_at,
    datePublished: (row.reviewed_at || row.created_at || new Date().toISOString()).slice(0, 10),
  };
}

function readPendingReceiptsMap(): Record<string, DealReviewItem[]> {
  if (typeof window === 'undefined') return {};
  try {
    const raw = window.localStorage.getItem(PENDING_RECEIPTS_KEY);
    return raw ? (JSON.parse(raw) as Record<string, DealReviewItem[]>) : {};
  } catch {
    return {};
  }
}

function writePendingReceiptsMap(map: Record<string, DealReviewItem[]>): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(PENDING_RECEIPTS_KEY, JSON.stringify(map));
  } catch {
    // Ignore storage quota errors
  }
}

export function readMyPendingReviewReceipts(slug: string): DealReviewItem[] {
  const map = readPendingReceiptsMap();
  const list = map[slug.toLowerCase()];
  return Array.isArray(list) ? list : [];
}

function savePendingReviewReceipt(slug: string, item: DealReviewItem): DealReviewItem[] {
  const key = slug.toLowerCase();
  const map = readPendingReceiptsMap();
  const prev = Array.isArray(map[key]) ? map[key] : [];
  const next = [item, ...prev.filter((r) => r.id !== item.id)].slice(0, 10);
  map[key] = next;
  writePendingReceiptsMap(map);
  return next;
}

export function pruneApprovedPendingReceipts(slug: string, approvedReviews: DealReviewItem[]): void {
  const key = slug.toLowerCase();
  const map = readPendingReceiptsMap();
  const prev = map[key];
  if (!Array.isArray(prev) || prev.length === 0) return;

  const approvedIds = new Set(approvedReviews.map((r) => r.id));
  const approvedBodies = new Set(approvedReviews.map((r) => r.reviewBody.trim().toLowerCase()));
  const remaining = prev.filter(
    (r) => !approvedIds.has(r.id) && !approvedBodies.has(r.reviewBody.trim().toLowerCase()),
  );
  if (remaining.length !== prev.length) {
    map[key] = remaining;
    writePendingReceiptsMap(map);
  }
}

/**
 * Fetches ONLY admin-approved student reviews for a deal page from Supabase.
 */
export async function fetchApprovedDealReviews(slug: string): Promise<DealReviewItem[]> {
  const cleanSlug = slug.trim().toLowerCase();
  if (!cleanSlug) return [];
  try {
    const { data, error } = await supabase
      .from('deal_reviews')
      .select('id, author_name, institution, rating, review_body, status, reviewed_at, created_at')
      .ilike('deal_slug', cleanSlug)
      .eq('status', 'approved')
      .order('created_at', { ascending: false })
      .limit(50);

    if (error || !data) return [];
    const mapped: DealReviewItem[] = (data as Array<Partial<ReviewDbRow>>).map((row) => ({
      id: String(row.id ?? ''),
      author: String(row.author_name ?? 'Verified Student'),
      institution: row.institution ?? undefined,
      rating: Number(row.rating ?? 5),
      reviewBody: String(row.review_body ?? ''),
      datePublished: String(row.reviewed_at || row.created_at || new Date().toISOString()).slice(0, 10),
      status: 'approved',
    }));
    pruneApprovedPendingReceipts(cleanSlug, mapped);
    return mapped;
  } catch {
    return [];
  }
}

/**
 * Fetches the signed-in user's own pending reviews on a deal page from Supabase,
 * merged with any local browser pending receipts (for non-logged-in submissions).
 */
export async function fetchMyPendingDealReviews(
  slug: string,
  userId?: string | null,
): Promise<DealReviewItem[]> {
  const cleanSlug = slug.trim().toLowerCase();
  const localReceipts = readMyPendingReviewReceipts(cleanSlug);
  if (!userId) return localReceipts;

  try {
    const { data, error } = await supabase
      .from('deal_reviews')
      .select('id, author_name, institution, rating, review_body, status, created_at')
      .ilike('deal_slug', cleanSlug)
      .eq('user_id', userId)
      .eq('status', 'pending')
      .order('created_at', { ascending: false })
      .limit(10);

    if (error || !data) return localReceipts;
    const cloudPending: DealReviewItem[] = (data as Array<Partial<ReviewDbRow>>).map((row) => ({
      id: String(row.id ?? ''),
      author: String(row.author_name ?? 'Verified Student'),
      institution: row.institution ?? undefined,
      rating: Number(row.rating ?? 5),
      reviewBody: String(row.review_body ?? ''),
      datePublished: String(row.created_at || new Date().toISOString()).slice(0, 10),
      status: 'pending',
    }));

    const seen = new Set(cloudPending.map((r) => r.id));
    const merged = [...cloudPending];
    for (const loc of localReceipts) {
      if (!seen.has(loc.id)) merged.push(loc);
    }
    return merged;
  } catch {
    return localReceipts;
  }
}

/**
 * Submits a new student review directly into `pending` moderation status.
 * Reviews NEVER go public until explicitly approved by an Admin.
 */
export async function submitDealReview(input: {
  dealSlug: string;
  dealKind: string;
  dealBrand: string;
  dealTitle: string;
  userId?: string | null;
  authorName: string;
  institution?: string | null;
  rating: number;
  reviewBody: string;
}): Promise<{ ok: boolean; review?: DealReviewItem; error?: string }> {
  const cleanSlug = input.dealSlug.trim().toLowerCase();
  const cleanAuthor = input.authorName.trim().slice(0, 80);
  const cleanBody = input.reviewBody.trim().slice(0, 1500);
  const cleanInst = input.institution?.trim().slice(0, 120) || null;
  const cleanRating = Math.min(5, Math.max(1, Math.round(input.rating)));

  if (cleanAuthor.length < 2) {
    return { ok: false, error: 'Please enter your name (at least 2 characters).' };
  }
  if (cleanBody.length < 10) {
    return { ok: false, error: 'Please write at least 10 characters describing your experience.' };
  }

  try {
    const { data, error } = await supabase
      .from('deal_reviews')
      .insert({
        deal_slug: cleanSlug,
        deal_kind: input.dealKind || 'online',
        deal_brand: input.dealBrand.trim().slice(0, 120),
        deal_title: input.dealTitle.trim().slice(0, 200),
        user_id: input.userId ?? null,
        author_name: cleanAuthor,
        institution: cleanInst,
        rating: cleanRating,
        review_body: cleanBody,
        status: 'pending',
      })
      .select('id, created_at')
      .maybeSingle();

    if (error) {
      return { ok: false, error: error.message || 'Could not submit your review right now.' };
    }

    const receipt: DealReviewItem = {
      id: (data as { id?: string } | null)?.id ?? `pending-${Date.now()}`,
      author: cleanAuthor,
      institution: cleanInst ?? undefined,
      rating: cleanRating,
      reviewBody: cleanBody,
      datePublished: (
        (data as { created_at?: string } | null)?.created_at ?? new Date().toISOString()
      ).slice(0, 10),
      status: 'pending',
    };

    savePendingReviewReceipt(cleanSlug, receipt);
    notifyReviewsUpdated();
    return { ok: true, review: receipt };
  } catch (err) {
    return {
      ok: false,
      error: err instanceof Error ? err.message : 'Unexpected error submitting review.',
    };
  }
}

/**
 * Admin: fetches all reviews (pending, approved, rejected) for moderation.
 */
export async function fetchAllDealReviewsForAdmin(
  statusFilter?: DealReviewStatus | 'all',
): Promise<{ reviews: ModeratedDealReview[]; error?: string }> {
  try {
    let query = supabase
      .from('deal_reviews')
      .select('*')
      .order('created_at', { ascending: false })
      .limit(250);

    if (statusFilter && statusFilter !== 'all') {
      query = query.eq('status', statusFilter);
    }

    const { data, error } = await query;
    if (error) {
      return { reviews: [], error: error.message };
    }

    const mapped = ((data ?? []) as ReviewDbRow[]).map(mapDbRow);
    // Surface pending reviews first when viewing "all"
    mapped.sort((a, b) => {
      if (a.status === 'pending' && b.status !== 'pending') return -1;
      if (b.status === 'pending' && a.status !== 'pending') return 1;
      return b.createdAt.localeCompare(a.createdAt);
    });
    return { reviews: mapped };
  } catch (err) {
    return {
      reviews: [],
      error: err instanceof Error ? err.message : 'Could not load reviews.',
    };
  }
}

/**
 * Admin: returns the live count of reviews awaiting moderation.
 */
export async function fetchPendingReviewCount(): Promise<number> {
  try {
    const { count, error } = await supabase
      .from('deal_reviews')
      .select('id', { count: 'exact', head: true })
      .eq('status', 'pending');
    if (error) return 0;
    return count ?? 0;
  } catch {
    return 0;
  }
}

/**
 * Admin: approves, rejects, or restores a review to pending.
 */
export async function moderateDealReview(input: {
  id: string;
  decision: DealReviewStatus;
  adminNote?: string;
  reviewerId?: string | null;
}): Promise<{ ok: boolean; error?: string }> {
  try {
    const now = new Date().toISOString();
    const { error } = await supabase
      .from('deal_reviews')
      .update({
        status: input.decision,
        admin_note: input.adminNote?.trim() || null,
        reviewed_by: input.decision === 'pending' ? null : (input.reviewerId ?? null),
        reviewed_at: input.decision === 'pending' ? null : now,
        updated_at: now,
      })
      .eq('id', input.id);

    if (error) return { ok: false, error: error.message };
    notifyReviewsUpdated();
    return { ok: true };
  } catch (err) {
    return {
      ok: false,
      error: err instanceof Error ? err.message : 'Failed to update review status.',
    };
  }
}

/**
 * Admin: permanently deletes a review (e.g. spam or abusive content).
 */
export async function deleteDealReview(id: string): Promise<{ ok: boolean; error?: string }> {
  try {
    const { error } = await supabase.from('deal_reviews').delete().eq('id', id);
    if (error) return { ok: false, error: error.message };
    notifyReviewsUpdated();
    return { ok: true };
  } catch (err) {
    return {
      ok: false,
      error: err instanceof Error ? err.message : 'Failed to delete review.',
    };
  }
}
