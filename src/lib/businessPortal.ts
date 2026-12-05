import { supabase } from './supabase';
import { trackDealEvent } from './dealAnalytics';
import {
  isValidWowIdFormat,
  normalizeWowId,
  parseWowIdQrPayload,
} from './wowId';
import type {
  BusinessDealAssignment,
  BusinessDealEditRequest,
  DealEditRequestStatus,
  InstoreRedemption,
  ProposedDealChanges,
  RedemptionMethod,
} from '../types/deal';

export const SWD_BUSINESS_PORTAL_EVENT = 'swd-business-portal-updated';

const ASSIGNMENTS_KEY = 'swd_business_assignments_v1';
const EDIT_REQUESTS_KEY = 'swd_business_edit_requests_v1';
const REDEMPTIONS_KEY = 'swd_instore_redemptions_v1';

function broadcastPortalUpdate() {
  if (typeof window === 'undefined') return;
  window.dispatchEvent(new CustomEvent(SWD_BUSINESS_PORTAL_EVENT));
}

function readLocalList<T>(key: string): T[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = window.localStorage.getItem(key);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as T[]) : [];
  } catch {
    return [];
  }
}

function writeLocalList<T>(key: string, items: T[]): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(key, JSON.stringify(items));
  } catch {
    // Ignore quota errors
  }
}

function makeLocalId(prefix: string): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }
  return `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
}

// -----------------------------------------------------------------------------
// 1. Business Deal Assignments
// -----------------------------------------------------------------------------

interface AssignmentRow {
  id: string;
  business_user_id: string;
  business_email?: string | null;
  business_name?: string | null;
  deal_slug: string;
  deal_kind: string;
  deal_brand: string;
  deal_title: string;
  created_at: string;
}

function mapAssignment(row: AssignmentRow): BusinessDealAssignment {
  return {
    id: row.id,
    businessUserId: row.business_user_id,
    businessEmail: row.business_email ?? undefined,
    businessName: row.business_name ?? undefined,
    dealSlug: row.deal_slug.toLowerCase(),
    dealKind: row.deal_kind || 'local',
    dealBrand: row.deal_brand,
    dealTitle: row.deal_title,
    createdAt: row.created_at,
  };
}

export async function fetchBusinessAssignments(businessUserId?: string): Promise<{
  assignments: BusinessDealAssignment[];
  cloudReady: boolean;
}> {
  const local = readLocalList<BusinessDealAssignment>(ASSIGNMENTS_KEY);
  const filteredLocal = businessUserId
    ? local.filter((a) => a.businessUserId === businessUserId)
    : local;

  try {
    let query = supabase
      .from('business_deal_assignments')
      .select('*')
      .order('created_at', { ascending: false });
    if (businessUserId) {
      query = query.eq('business_user_id', businessUserId);
    }
    const { data, error } = await query;
    if (error) {
      return { assignments: filteredLocal, cloudReady: false };
    }
    const cloudItems = ((data ?? []) as AssignmentRow[]).map(mapAssignment);
    const seen = new Set(cloudItems.map((a) => `${a.businessUserId}:${a.dealSlug}`));
    const merged = [
      ...cloudItems,
      ...filteredLocal.filter((a) => !seen.has(`${a.businessUserId}:${a.dealSlug}`)),
    ];
    return { assignments: merged, cloudReady: true };
  } catch {
    return { assignments: filteredLocal, cloudReady: false };
  }
}

export async function assignDealToBusiness(input: {
  businessUserId: string;
  businessEmail?: string;
  businessName?: string;
  dealSlug: string;
  dealKind?: string;
  dealBrand: string;
  dealTitle: string;
  assignedBy?: string | null;
}): Promise<{ ok: boolean; cloudSynced: boolean; assignment: BusinessDealAssignment; error?: string }> {
  const cleanSlug = input.dealSlug.trim().toLowerCase();
  const now = new Date().toISOString();
  const localRecord: BusinessDealAssignment = {
    id: makeLocalId('assign'),
    businessUserId: input.businessUserId,
    businessEmail: input.businessEmail,
    businessName: input.businessName,
    dealSlug: cleanSlug,
    dealKind: input.dealKind || 'local',
    dealBrand: input.dealBrand,
    dealTitle: input.dealTitle,
    createdAt: now,
  };

  const prev = readLocalList<BusinessDealAssignment>(ASSIGNMENTS_KEY);
  const next = [
    localRecord,
    ...prev.filter(
      (a) => !(a.businessUserId === input.businessUserId && a.dealSlug === cleanSlug),
    ),
  ];
  writeLocalList(ASSIGNMENTS_KEY, next);
  broadcastPortalUpdate();

  try {
    const { data, error } = await supabase
      .from('business_deal_assignments')
      .upsert(
        {
          business_user_id: input.businessUserId,
          business_email: input.businessEmail ?? null,
          business_name: input.businessName ?? null,
          deal_slug: cleanSlug,
          deal_kind: input.dealKind || 'local',
          deal_brand: input.dealBrand,
          deal_title: input.dealTitle,
          assigned_by: input.assignedBy ?? null,
        },
        { onConflict: 'business_user_id,deal_slug' },
      )
      .select()
      .maybeSingle();

    if (error) {
      return { ok: true, cloudSynced: false, assignment: localRecord, error: error.message };
    }
    const mapped = data ? mapAssignment(data as AssignmentRow) : localRecord;
    return { ok: true, cloudSynced: true, assignment: mapped };
  } catch (err) {
    return {
      ok: true,
      cloudSynced: false,
      assignment: localRecord,
      error: err instanceof Error ? err.message : 'Cloud sync skipped',
    };
  }
}

export async function removeBusinessDealAssignment(
  businessUserId: string,
  dealSlug: string,
): Promise<{ ok: boolean; cloudSynced: boolean }> {
  const cleanSlug = dealSlug.trim().toLowerCase();
  const prev = readLocalList<BusinessDealAssignment>(ASSIGNMENTS_KEY);
  writeLocalList(
    ASSIGNMENTS_KEY,
    prev.filter((a) => !(a.businessUserId === businessUserId && a.dealSlug === cleanSlug)),
  );
  broadcastPortalUpdate();

  try {
    const { error } = await supabase
      .from('business_deal_assignments')
      .delete()
      .eq('business_user_id', businessUserId)
      .eq('deal_slug', cleanSlug);
    return { ok: true, cloudSynced: !error };
  } catch {
    return { ok: true, cloudSynced: false };
  }
}

// -----------------------------------------------------------------------------
// 2. Pending Business Deal Edit Requests (Admin Approval & Alerts)
// -----------------------------------------------------------------------------

interface EditRequestRow {
  id: string;
  business_user_id: string;
  business_email: string;
  business_name: string;
  deal_slug: string;
  deal_kind: string;
  request_type: 'edit' | 'new_deal';
  current_snapshot: ProposedDealChanges | null;
  proposed_changes: ProposedDealChanges | null;
  change_summary: string | null;
  status: DealEditRequestStatus;
  admin_note: string | null;
  reviewed_by: string | null;
  reviewed_at: string | null;
  created_at: string;
  updated_at: string;
}

function mapEditRequest(row: EditRequestRow): BusinessDealEditRequest {
  return {
    id: row.id,
    businessUserId: row.business_user_id,
    businessEmail: row.business_email,
    businessName: row.business_name,
    dealSlug: row.deal_slug.toLowerCase(),
    dealKind: row.deal_kind || 'local',
    requestType: row.request_type === 'new_deal' ? 'new_deal' : 'edit',
    currentSnapshot: row.current_snapshot ?? {},
    proposedChanges: row.proposed_changes ?? {},
    changeSummary: row.change_summary ?? '',
    status: row.status,
    adminNote: row.admin_note ?? null,
    reviewedBy: row.reviewed_by ?? null,
    reviewedAt: row.reviewed_at ?? null,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

export async function fetchDealEditRequests(options?: {
  businessUserId?: string;
  status?: DealEditRequestStatus;
}): Promise<{ requests: BusinessDealEditRequest[]; cloudReady: boolean }> {
  let local = readLocalList<BusinessDealEditRequest>(EDIT_REQUESTS_KEY);
  if (options?.businessUserId) {
    local = local.filter((r) => r.businessUserId === options.businessUserId);
  }
  if (options?.status) {
    local = local.filter((r) => r.status === options.status);
  }

  try {
    let query = supabase
      .from('business_deal_edit_requests')
      .select('*')
      .order('created_at', { ascending: false });
    if (options?.businessUserId) {
      query = query.eq('business_user_id', options.businessUserId);
    }
    if (options?.status) {
      query = query.eq('status', options.status);
    }
    const { data, error } = await query;
    if (error) {
      return { requests: local, cloudReady: false };
    }
    const cloud = ((data ?? []) as EditRequestRow[]).map(mapEditRequest);
    const seen = new Set(cloud.map((r) => r.id));
    const merged = [...cloud, ...local.filter((r) => !seen.has(r.id))].sort(
      (a, b) => Date.parse(b.createdAt) - Date.parse(a.createdAt),
    );
    return { requests: merged, cloudReady: true };
  } catch {
    return { requests: local, cloudReady: false };
  }
}

export async function fetchPendingEditCount(): Promise<number> {
  const { requests } = await fetchDealEditRequests({ status: 'pending' });
  return requests.length;
}

export async function submitBusinessDealEditRequest(input: {
  businessUserId: string;
  businessEmail: string;
  businessName: string;
  dealSlug: string;
  dealKind?: string;
  requestType?: 'edit' | 'new_deal';
  currentSnapshot: ProposedDealChanges;
  proposedChanges: ProposedDealChanges;
  changeSummary: string;
}): Promise<{ ok: boolean; cloudSynced: boolean; request: BusinessDealEditRequest; error?: string }> {
  const now = new Date().toISOString();
  const id = makeLocalId('editreq');
  const record: BusinessDealEditRequest = {
    id,
    businessUserId: input.businessUserId,
    businessEmail: input.businessEmail,
    businessName: input.businessName,
    dealSlug: input.dealSlug.trim().toLowerCase(),
    dealKind: input.dealKind || 'local',
    requestType: input.requestType ?? 'edit',
    currentSnapshot: input.currentSnapshot,
    proposedChanges: input.proposedChanges,
    changeSummary: input.changeSummary.trim(),
    status: 'pending',
    adminNote: null,
    reviewedBy: null,
    reviewedAt: null,
    createdAt: now,
    updatedAt: now,
  };

  try {
    const { data, error } = await supabase
      .from('business_deal_edit_requests')
      .insert({
        business_user_id: record.businessUserId,
        business_email: record.businessEmail,
        business_name: record.businessName,
        deal_slug: record.dealSlug,
        deal_kind: record.dealKind,
        request_type: record.requestType,
        current_snapshot: record.currentSnapshot,
        proposed_changes: record.proposedChanges,
        change_summary: record.changeSummary,
        status: 'pending',
      })
      .select()
      .maybeSingle();

    if (error) {
      const prev = readLocalList<BusinessDealEditRequest>(EDIT_REQUESTS_KEY);
      writeLocalList(EDIT_REQUESTS_KEY, [record, ...prev]);
      broadcastPortalUpdate();
      return { ok: true, cloudSynced: false, request: record, error: error.message };
    }

    const saved = data ? mapEditRequest(data as EditRequestRow) : record;
    const prev = readLocalList<BusinessDealEditRequest>(EDIT_REQUESTS_KEY);
    writeLocalList(EDIT_REQUESTS_KEY, [saved, ...prev.filter((r) => r.id !== saved.id)]);
    broadcastPortalUpdate();
    return { ok: true, cloudSynced: true, request: saved };
  } catch (err) {
    const prev = readLocalList<BusinessDealEditRequest>(EDIT_REQUESTS_KEY);
    writeLocalList(EDIT_REQUESTS_KEY, [record, ...prev]);
    broadcastPortalUpdate();
    return {
      ok: true,
      cloudSynced: false,
      request: record,
      error: err instanceof Error ? err.message : 'Saved locally',
    };
  }
}

export async function reviewDealEditRequest(input: {
  requestId: string;
  decision: 'approved' | 'rejected';
  adminNote?: string;
  reviewerId?: string | null;
}): Promise<{ ok: boolean; cloudSynced: boolean; error?: string }> {
  const now = new Date().toISOString();
  const prev = readLocalList<BusinessDealEditRequest>(EDIT_REQUESTS_KEY);
  const updatedLocal = prev.map((r) =>
    r.id === input.requestId
      ? {
          ...r,
          status: input.decision,
          adminNote: input.adminNote?.trim() || null,
          reviewedBy: input.reviewerId ?? null,
          reviewedAt: now,
          updatedAt: now,
        }
      : r,
  );
  writeLocalList(EDIT_REQUESTS_KEY, updatedLocal);
  broadcastPortalUpdate();

  try {
    const { error } = await supabase
      .from('business_deal_edit_requests')
      .update({
        status: input.decision,
        admin_note: input.adminNote?.trim() || null,
        reviewed_by: input.reviewerId ?? null,
        reviewed_at: now,
        updated_at: now,
      })
      .eq('id', input.requestId);

    if (error) {
      return { ok: true, cloudSynced: false, error: error.message };
    }
    return { ok: true, cloudSynced: true };
  } catch (err) {
    return {
      ok: true,
      cloudSynced: false,
      error: err instanceof Error ? err.message : 'Updated locally',
    };
  }
}

// -----------------------------------------------------------------------------
// 3. In-Store WOW ID QR Redemptions & Tracking
// -----------------------------------------------------------------------------

interface RedemptionRow {
  id: string;
  wow_id: string;
  student_user_id: string | null;
  student_name: string;
  student_institution: string | null;
  business_user_id: string;
  business_name: string;
  deal_slug: string;
  deal_title: string;
  discount_badge: string;
  method: RedemptionMethod;
  notes: string | null;
  redeemed_at: string;
}

function mapRedemption(row: RedemptionRow): InstoreRedemption {
  return {
    id: row.id,
    wowId: row.wow_id,
    studentUserId: row.student_user_id ?? null,
    studentName: row.student_name,
    studentInstitution: row.student_institution ?? null,
    businessUserId: row.business_user_id,
    businessName: row.business_name,
    dealSlug: row.deal_slug.toLowerCase(),
    dealTitle: row.deal_title,
    discountBadge: row.discount_badge,
    method: row.method || 'qr',
    notes: row.notes ?? null,
    redeemedAt: row.redeemed_at,
  };
}

export async function redeemStudentWowId(input: {
  rawScanOrCode: string;
  businessUserId: string;
  businessName: string;
  dealSlug: string;
  dealTitle: string;
  discountBadge: string;
  method: RedemptionMethod;
  notes?: string;
}): Promise<{
  ok: boolean;
  cloudSynced: boolean;
  cloudVerified?: boolean;
  redemption?: InstoreRedemption;
  error?: string;
}> {
  const parsed = parseWowIdQrPayload(input.rawScanOrCode);
  if (!parsed || !isValidWowIdFormat(parsed.wowId)) {
    return {
      ok: false,
      cloudSynced: false,
      error:
        'Unrecognised QR code or WOW ID. Please scan a valid Student Wow Deals WOW ID (e.g. WOW-7K4M9P).',
    };
  }

  const cleanWowId = normalizeWowId(parsed.wowId);
  const cleanSlug = input.dealSlug.trim().toLowerCase();

  // Attempt Supabase Cloud RPC first (verifies student profile & records redemption atomically)
  try {
    const { data, error } = await supabase.rpc('redeem_instore_deal_by_wow_id', {
      target_wow_id: cleanWowId,
      target_deal_slug: cleanSlug,
      target_deal_title: input.dealTitle,
      target_discount_badge: input.discountBadge,
      target_business_name: input.businessName,
      target_method: input.method,
      target_notes: input.notes?.trim() || null,
      fallback_student_name: parsed.studentName ?? null,
      fallback_institution: parsed.institution ?? null,
    });

    if (!error && data && typeof data === 'object') {
      const result = data as {
        ok?: boolean;
        error?: string;
        id?: string;
        wowId?: string;
        studentUserId?: string | null;
        studentName?: string;
        studentInstitution?: string | null;
        redeemedAt?: string;
        cloudVerified?: boolean;
      };

      if (!result.ok) {
        return {
          ok: false,
          cloudSynced: true,
          error: result.error || 'Student WOW ID could not be verified.',
        };
      }

      const redemption: InstoreRedemption = {
        id: result.id ?? makeLocalId('redeem'),
        wowId: result.wowId ?? cleanWowId,
        studentUserId: result.studentUserId ?? null,
        studentName: result.studentName ?? parsed.studentName ?? 'Verified Student',
        studentInstitution: result.studentInstitution ?? parsed.institution ?? null,
        businessUserId: input.businessUserId,
        businessName: input.businessName,
        dealSlug: cleanSlug,
        dealTitle: input.dealTitle,
        discountBadge: input.discountBadge,
        method: input.method,
        notes: input.notes?.trim() || null,
        redeemedAt: result.redeemedAt ?? new Date().toISOString(),
      };

      const prev = readLocalList<InstoreRedemption>(REDEMPTIONS_KEY);
      writeLocalList(REDEMPTIONS_KEY, [redemption, ...prev.filter((r) => r.id !== redemption.id)]);
      trackDealEvent('local', cleanSlug, 'click');
      broadcastPortalUpdate();

      return {
        ok: true,
        cloudSynced: true,
        cloudVerified: Boolean(result.cloudVerified),
        redemption,
      };
    }
  } catch {
    // RPC not installed yet — fall back to local mirror below
  }

  // Local fallback if Supabase SQL migration hasn't been executed yet
  const redemption: InstoreRedemption = {
    id: makeLocalId('redeem'),
    wowId: cleanWowId,
    studentUserId: null,
    studentName: parsed.studentName || 'Verified Student',
    studentInstitution: parsed.institution || 'Verified Education Email',
    businessUserId: input.businessUserId,
    businessName: input.businessName,
    dealSlug: cleanSlug,
    dealTitle: input.dealTitle,
    discountBadge: input.discountBadge,
    method: input.method,
    notes: input.notes?.trim() || null,
    redeemedAt: new Date().toISOString(),
  };

  const prev = readLocalList<InstoreRedemption>(REDEMPTIONS_KEY);
  writeLocalList(REDEMPTIONS_KEY, [redemption, ...prev]);
  trackDealEvent('local', cleanSlug, 'click');
  broadcastPortalUpdate();

  return {
    ok: true,
    cloudSynced: false,
    cloudVerified: false,
    redemption,
  };
}

export async function fetchBusinessRedemptions(businessUserId?: string): Promise<{
  redemptions: InstoreRedemption[];
  cloudReady: boolean;
}> {
  const local = readLocalList<InstoreRedemption>(REDEMPTIONS_KEY);
  const filteredLocal = businessUserId
    ? local.filter((r) => r.businessUserId === businessUserId)
    : local;

  try {
    let query = supabase
      .from('instore_redemptions')
      .select('*')
      .order('redeemed_at', { ascending: false })
      .limit(200);
    if (businessUserId) {
      query = query.eq('business_user_id', businessUserId);
    }
    const { data, error } = await query;
    if (error) {
      return { redemptions: filteredLocal, cloudReady: false };
    }
    const cloud = ((data ?? []) as RedemptionRow[]).map(mapRedemption);
    const seen = new Set(cloud.map((r) => r.id));
    const merged = [...cloud, ...filteredLocal.filter((r) => !seen.has(r.id))].sort(
      (a, b) => Date.parse(b.redeemedAt) - Date.parse(a.redeemedAt),
    );
    return { redemptions: merged, cloudReady: true };
  } catch {
    return { redemptions: filteredLocal, cloudReady: false };
  }
}

export async function fetchStudentRedemptions(
  studentUserId?: string | null,
  wowId?: string | null,
): Promise<InstoreRedemption[]> {
  const normWow = wowId ? normalizeWowId(wowId) : '';
  const local = readLocalList<InstoreRedemption>(REDEMPTIONS_KEY).filter(
    (r) =>
      (studentUserId && r.studentUserId === studentUserId) ||
      (normWow && normalizeWowId(r.wowId) === normWow),
  );

  if (!studentUserId) return local;

  try {
    const { data, error } = await supabase
      .from('instore_redemptions')
      .select('*')
      .eq('student_user_id', studentUserId)
      .order('redeemed_at', { ascending: false })
      .limit(50);

    if (error) return local;
    const cloud = ((data ?? []) as RedemptionRow[]).map(mapRedemption);
    const seen = new Set(cloud.map((r) => r.id));
    return [...cloud, ...local.filter((r) => !seen.has(r.id))].sort(
      (a, b) => Date.parse(b.redeemedAt) - Date.parse(a.redeemedAt),
    );
  } catch {
    return local;
  }
}

// -----------------------------------------------------------------------------
// 4. Copyable Idempotent Supabase Cloud SQL Setup Snippet
// -----------------------------------------------------------------------------

export function buildWowIdAndBusinessSqlSnippet(): string {
  return `-- Student Wow Deals: WOW ID, Business Portal, Pending Edits & QR Redemptions
-- Safe to run multiple times in Supabase Dashboard -> SQL Editor

alter table public.profiles add column if not exists student_email text;
alter table public.profiles add column if not exists student_verified_at timestamptz;
alter table public.profiles add column if not exists wow_id text;

create unique index if not exists idx_profiles_wow_id
  on public.profiles(wow_id)
  where wow_id is not null;

create or replace function public.is_business_or_admin_user()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1 from public.profiles
    where id = auth.uid() and (is_admin = true or role in ('admin', 'business'))
  );
$$;

create table if not exists public.business_deal_assignments (
  id uuid primary key default gen_random_uuid(),
  business_user_id uuid not null references auth.users(id) on delete cascade,
  business_email text,
  business_name text,
  deal_slug text not null,
  deal_kind text not null default 'local',
  deal_brand text not null,
  deal_title text not null,
  assigned_by uuid references auth.users(id) on delete set null,
  created_at timestamptz not null default now(),
  unique (business_user_id, deal_slug)
);

alter table public.business_deal_assignments enable row level security;

drop policy if exists "Admins manage business deal assignments" on public.business_deal_assignments;
create policy "Admins manage business deal assignments" on public.business_deal_assignments
  for all using (public.is_admin_user()) with check (public.is_admin_user());

drop policy if exists "Businesses read own deal assignments" on public.business_deal_assignments;
create policy "Businesses read own deal assignments" on public.business_deal_assignments
  for select using (auth.uid() = business_user_id);

drop policy if exists "Businesses read assigned deal analytics" on public.deal_analytics;
create policy "Businesses read assigned deal analytics" on public.deal_analytics
  for select using (
    exists (
      select 1 from public.business_deal_assignments bda
      where bda.business_user_id = auth.uid()
        and lower(bda.deal_slug) = lower(public.deal_analytics.deal_slug)
    )
  );

create table if not exists public.business_deal_edit_requests (
  id uuid primary key default gen_random_uuid(),
  business_user_id uuid not null references auth.users(id) on delete cascade,
  business_email text not null,
  business_name text not null,
  deal_slug text not null,
  deal_kind text not null default 'local',
  request_type text not null default 'edit' check (request_type in ('edit', 'new_deal')),
  current_snapshot jsonb not null default '{}'::jsonb,
  proposed_changes jsonb not null default '{}'::jsonb,
  change_summary text not null default '',
  status text not null default 'pending' check (status in ('pending', 'approved', 'rejected')),
  admin_note text,
  reviewed_by uuid references auth.users(id) on delete set null,
  reviewed_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table public.business_deal_edit_requests enable row level security;

drop policy if exists "Admins manage all edit requests" on public.business_deal_edit_requests;
create policy "Admins manage all edit requests" on public.business_deal_edit_requests
  for all using (public.is_admin_user()) with check (public.is_admin_user());

drop policy if exists "Businesses read own edit requests" on public.business_deal_edit_requests;
create policy "Businesses read own edit requests" on public.business_deal_edit_requests
  for select using (auth.uid() = business_user_id);

drop policy if exists "Businesses submit edit requests" on public.business_deal_edit_requests;
create policy "Businesses submit edit requests" on public.business_deal_edit_requests
  for insert with check (auth.uid() = business_user_id and status = 'pending');

create table if not exists public.instore_redemptions (
  id uuid primary key default gen_random_uuid(),
  wow_id text not null,
  student_user_id uuid references auth.users(id) on delete set null,
  student_name text not null,
  student_institution text,
  business_user_id uuid not null references auth.users(id) on delete cascade,
  business_name text not null,
  deal_slug text not null,
  deal_title text not null,
  discount_badge text not null default 'Student Deal',
  method text not null default 'qr' check (method in ('qr', 'manual', 'nfc')),
  notes text,
  redeemed_at timestamptz not null default now()
);

alter table public.instore_redemptions enable row level security;

drop policy if exists "Admins read all redemptions" on public.instore_redemptions;
create policy "Admins read all redemptions" on public.instore_redemptions
  for select using (public.is_admin_user());

drop policy if exists "Businesses read own redemptions" on public.instore_redemptions;
create policy "Businesses read own redemptions" on public.instore_redemptions
  for select using (auth.uid() = business_user_id);

drop policy if exists "Businesses insert own redemptions" on public.instore_redemptions;
create policy "Businesses insert own redemptions" on public.instore_redemptions
  for insert with check (auth.uid() = business_user_id and public.is_business_or_admin_user());

drop policy if exists "Students read own redemptions" on public.instore_redemptions;
create policy "Students read own redemptions" on public.instore_redemptions
  for select using (auth.uid() = student_user_id);

create or replace function public.redeem_instore_deal_by_wow_id(
  target_wow_id text,
  target_deal_slug text,
  target_deal_title text,
  target_discount_badge text,
  target_business_name text,
  target_method text default 'qr',
  target_notes text default null,
  fallback_student_name text default null,
  fallback_institution text default null
)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  caller_id uuid := auth.uid();
  clean_wow_id text := upper(trim(coalesce(target_wow_id, '')));
  clean_method text := case when target_method in ('qr', 'manual', 'nfc') then target_method else 'qr' end;
  student_rec record;
  resolved_name text;
  resolved_inst text;
  inserted_id uuid;
  inserted_at timestamptz;
begin
  if caller_id is null or not public.is_business_or_admin_user() then
    return jsonb_build_object('ok', false, 'error', 'Only authorised business or admin accounts can scan and redeem WOW IDs.');
  end if;

  if clean_wow_id = '' then
    return jsonb_build_object('ok', false, 'error', 'Invalid or empty WOW ID.');
  end if;

  select p.id, p.first_name, p.last_name, p.student_email, p.student_verified_at, p.role, p.is_admin
  into student_rec
  from public.profiles p
  where upper(p.wow_id) = clean_wow_id
  limit 1;

  if student_rec.id is not null then
    if student_rec.student_verified_at is null and student_rec.role <> 'admin' and coalesce(student_rec.is_admin, false) = false then
      return jsonb_build_object('ok', false, 'error', 'This student account is not yet verified.');
    end if;
    resolved_name := trim(coalesce(student_rec.first_name, '') || ' ' || coalesce(student_rec.last_name, ''));
    if resolved_name = '' then
      resolved_name := coalesce(nullif(trim(fallback_student_name), ''), 'Verified Student');
    end if;
    resolved_inst := coalesce(
      nullif(trim(fallback_institution), ''),
      nullif(split_part(coalesce(student_rec.student_email, ''), '@', 2), ''),
      'Verified Student'
    );
  else
    if nullif(trim(fallback_student_name), '') is null then
      return jsonb_build_object('ok', false, 'error', 'No verified student found for WOW ID ' || clean_wow_id || '.');
    end if;
    resolved_name := trim(fallback_student_name);
    resolved_inst := coalesce(nullif(trim(fallback_institution), ''), 'Verified Student');
  end if;

  insert into public.instore_redemptions (
    wow_id, student_user_id, student_name, student_institution,
    business_user_id, business_name, deal_slug, deal_title, discount_badge, method, notes
  )
  values (
    clean_wow_id, student_rec.id, resolved_name, resolved_inst,
    caller_id, coalesce(nullif(trim(target_business_name), ''), 'Partner Business'),
    lower(trim(target_deal_slug)), coalesce(nullif(trim(target_deal_title), ''), target_deal_slug),
    coalesce(nullif(trim(target_discount_badge), ''), 'Student Deal'),
    clean_method, nullif(trim(coalesce(target_notes, '')), '')
  )
  returning id, redeemed_at into inserted_id, inserted_at;

  update public.deals
  set verified_count = verified_count + 1
  where lower(slug) = lower(trim(target_deal_slug));

  return jsonb_build_object(
    'ok', true,
    'id', inserted_id,
    'wowId', clean_wow_id,
    'studentUserId', student_rec.id,
    'studentName', resolved_name,
    'studentInstitution', resolved_inst,
    'redeemedAt', inserted_at,
    'cloudVerified', (student_rec.id is not null)
  );
end;
$$;

grant execute on function public.redeem_instore_deal_by_wow_id(text, text, text, text, text, text, text, text, text) to authenticated;
`;
}
