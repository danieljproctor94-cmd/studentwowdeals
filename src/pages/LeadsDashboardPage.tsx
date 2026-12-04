import { useCallback, useDeferredValue, useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  AlertTriangle,
  ArrowRight,
  Building2,
  Calendar,
  CalendarClock,
  Check,
  CheckCircle2,
  Clock,
  Cloud,
  Copy,
  Database,
  DollarSign,
  ExternalLink,
  Globe,
  GripVertical,
  Kanban,
  LayoutDashboard,
  List,
  Lock,
  Mail,
  MessageSquare,
  Pencil,
  Phone,
  Plus,
  RefreshCw,
  Search,
  Sparkles,
  Trash2,
  TrendingUp,
  User,
  Users,
  X,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import {
  deleteLeadInCloud,
  fetchAllLeads,
  fetchIsCurrentUserAdmin,
  upsertLeadInCloud,
} from '../lib/api';
import {
  createLeadId,
  formatLeadMoney,
  LEAD_CURRENCIES,
  LEAD_SOURCE_META,
  LEAD_STAGES,
  markLeadDeletedLocally,
  mergeLeads,
  readLocalLeads,
  upsertLocalLead,
} from '../lib/leadsStorage';
import { ThemedSelect } from '../components/ThemedSelect';
import type { LeadRecord, LeadSource, LeadStage } from '../types/deal';

type ViewMode = 'pipeline' | 'list' | 'meetings';

function toLocalDateTimeInput(iso: string | null | undefined): string {
  if (!iso) return '';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '';
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

function fromLocalDateTimeInput(val: string): string | null {
  if (!val.trim()) return null;
  const d = new Date(val);
  return Number.isNaN(d.getTime()) ? null : d.toISOString();
}

function formatRelativeDate(iso: string | null | undefined): string {
  if (!iso) return 'Not contacted yet';
  const ts = Date.parse(iso);
  if (Number.isNaN(ts)) return 'Not contacted yet';
  const diffMs = Date.now() - ts;
  const diffMins = Math.floor(diffMs / 60000);
  if (diffMins < 2) return 'Just now';
  if (diffMins < 60) return `${diffMins}m ago`;
  const diffHours = Math.floor(diffMins / 60);
  if (diffHours < 24) return `${diffHours}h ago`;
  const diffDays = Math.floor(diffHours / 24);
  if (diffDays === 1) return 'Yesterday';
  if (diffDays < 30) return `${diffDays}d ago`;
  return new Date(ts).toLocaleDateString('en-AU', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });
}

function formatMeetingDate(iso: string | null | undefined): {
  label: string;
  status: 'none' | 'overdue' | 'today' | 'upcoming';
} {
  if (!iso) return { label: 'No meeting', status: 'none' };
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return { label: 'No meeting', status: 'none' };

  const now = new Date();
  const isToday =
    d.getFullYear() === now.getFullYear() &&
    d.getMonth() === now.getMonth() &&
    d.getDate() === now.getDate();

  const timeStr = d.toLocaleTimeString('en-AU', {
    hour: 'numeric',
    minute: '2-digit',
  });
  const dateStr = d.toLocaleDateString('en-AU', {
    day: 'numeric',
    month: 'short',
  });

  if (d.getTime() < now.getTime()) {
    return { label: `Overdue · ${dateStr} ${timeStr}`, status: 'overdue' };
  }
  if (isToday) {
    return { label: `Today · ${timeStr}`, status: 'today' };
  }
  return { label: `${dateStr} · ${timeStr}`, status: 'upcoming' };
}

function buildLeadsSqlSnippet(email: string): string {
  const safeEmail = (email || 'info@danielproctor.com').replace(/'/g, "''");
  return `-- Self-contained Lead Pipeline CRM + Auto-Populate Triggers
-- Safe to run multiple times in Supabase Dashboard -> SQL Editor

create table if not exists public.partner_enquiries (
  id uuid primary key default gen_random_uuid(),
  brand_name text not null,
  email text not null,
  offer_details text not null,
  created_at timestamptz not null default now()
);

create table if not exists public.contact_messages (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references auth.users(id) on delete set null,
  email text not null,
  subject text not null,
  message text not null,
  created_at timestamptz not null default now()
);

create table if not exists public.leads (
  id text primary key,
  company_name text not null,
  contact_name text,
  email text,
  phone text,
  website text,
  source text not null default 'manual' check (source in ('business_enquiry', 'contact_form', 'local_listing', 'manual')),
  source_record_id text unique,
  stage text not null default 'new' check (stage in ('new', 'contacted', 'meeting_scheduled', 'proposal', 'won', 'lost')),
  value integer not null default 0,
  currency text not null default 'AUD',
  last_contacted_at timestamptz,
  next_meeting_at timestamptz,
  next_meeting_title text,
  notes text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_leads_stage on public.leads(stage);
create index if not exists idx_leads_next_meeting on public.leads(next_meeting_at);

alter table public.partner_enquiries enable row level security;
alter table public.contact_messages enable row level security;
alter table public.leads enable row level security;

create or replace function public.is_admin_user()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1 from public.profiles
    where id = auth.uid() and (is_admin = true or role = 'admin')
  );
$$;

drop policy if exists "Admins read partner enquiries" on public.partner_enquiries;
create policy "Admins read partner enquiries" on public.partner_enquiries
  for select using (public.is_admin_user());

drop policy if exists "Admins read contact messages" on public.contact_messages;
create policy "Admins read contact messages" on public.contact_messages
  for select using (public.is_admin_user());

drop policy if exists "Admins read leads" on public.leads;
create policy "Admins read leads" on public.leads
  for select using (public.is_admin_user());

drop policy if exists "Admins insert leads" on public.leads;
create policy "Admins insert leads" on public.leads
  for insert with check (public.is_admin_user());

drop policy if exists "Admins update leads" on public.leads;
create policy "Admins update leads" on public.leads
  for update using (public.is_admin_user()) with check (public.is_admin_user());

drop policy if exists "Admins delete leads" on public.leads;
create policy "Admins delete leads" on public.leads
  for delete using (public.is_admin_user());

-- Auto-populate leads whenever a Business Enquiry is submitted
create or replace function public.handle_new_partner_enquiry_lead()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.leads (
    id, company_name, email, source, source_record_id, stage, value, currency, notes, created_at, updated_at
  )
  values (
    'partner-' || new.id::text,
    coalesce(nullif(trim(new.brand_name), ''), 'Business Enquiry'),
    new.email,
    'business_enquiry',
    'partner_enquiry:' || new.id::text,
    'new',
    0,
    'AUD',
    new.offer_details,
    coalesce(new.created_at, now()),
    coalesce(new.created_at, now())
  )
  on conflict (source_record_id) do nothing;
  return new;
end;
$$;

drop trigger if exists on_partner_enquiry_insert_lead on public.partner_enquiries;
create trigger on_partner_enquiry_insert_lead
  after insert on public.partner_enquiries
  for each row execute function public.handle_new_partner_enquiry_lead();

-- Auto-populate leads whenever a Contact Form Message is submitted
create or replace function public.handle_new_contact_message_lead()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.leads (
    id, company_name, contact_name, email, source, source_record_id, stage, value, currency, notes, created_at, updated_at
  )
  values (
    'contact-' || new.id::text,
    coalesce(nullif(trim(new.subject), ''), 'Contact Form Enquiry'),
    split_part(coalesce(new.email, ''), '@', 1),
    new.email,
    'contact_form',
    'contact_message:' || new.id::text,
    'new',
    0,
    'AUD',
    'Subject: ' || coalesce(new.subject, '') || E'\\n\\n' || coalesce(new.message, ''),
    coalesce(new.created_at, now()),
    coalesce(new.created_at, now())
  )
  on conflict (source_record_id) do nothing;
  return new;
end;
$$;

drop trigger if exists on_contact_message_insert_lead on public.contact_messages;
create trigger on_contact_message_insert_lead
  after insert on public.contact_messages
  for each row execute function public.handle_new_contact_message_lead();

-- Backfill existing submissions into public.leads
insert into public.leads (
  id, company_name, email, source, source_record_id, stage, value, currency, notes, created_at, updated_at
)
select
  'partner-' || pe.id::text,
  coalesce(nullif(trim(pe.brand_name), ''), 'Business Enquiry'),
  pe.email,
  'business_enquiry',
  'partner_enquiry:' || pe.id::text,
  'new',
  0,
  'AUD',
  pe.offer_details,
  pe.created_at,
  pe.created_at
from public.partner_enquiries pe
on conflict (source_record_id) do nothing;

insert into public.leads (
  id, company_name, contact_name, email, source, source_record_id, stage, value, currency, notes, created_at, updated_at
)
select
  'contact-' || cm.id::text,
  coalesce(nullif(trim(cm.subject), ''), 'Contact Form Enquiry'),
  split_part(coalesce(cm.email, ''), '@', 1),
  cm.email,
  'contact_form',
  'contact_message:' || cm.id::text,
  'new',
  0,
  'AUD',
  'Subject: ' || coalesce(cm.subject, '') || E'\\n\\n' || coalesce(cm.message, ''),
  cm.created_at,
  cm.created_at
from public.contact_messages cm
on conflict (source_record_id) do nothing;

-- Ensure your admin profile has admin role
update public.profiles
set role = 'admin', is_admin = true
where lower(email) = lower('${safeEmail}');`;
}

function createBlankLead(stage: LeadStage = 'new'): LeadRecord {
  const now = new Date().toISOString();
  return {
    id: createLeadId(),
    companyName: '',
    contactName: '',
    email: '',
    phone: '',
    website: '',
    source: 'manual',
    sourceRecordId: null,
    stage,
    value: 0,
    currency: 'AUD',
    lastContactedAt: null,
    nextMeetingAt: null,
    nextMeetingTitle: '',
    notes: '',
    createdAt: now,
    updatedAt: now,
  };
}

export default function LeadsDashboardPage() {
  const { user, isAdmin, verifiedEmail, pushToast } = useApp();
  const [leads, setLeads] = useState<LeadRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [cloudReady, setCloudReady] = useState(false);
  const [cloudAdminVerified, setCloudAdminVerified] = useState(false);
  const [viewMode, setViewMode] = useState<ViewMode>('pipeline');
  const [searchQuery, setSearchQuery] = useState('');
  const deferredSearch = useDeferredValue(searchQuery.trim().toLowerCase());
  const [sourceFilter, setSourceFilter] = useState<'all' | LeadSource>('all');

  // Drag & drop state
  const [draggingLeadId, setDraggingLeadId] = useState<string | null>(null);
  const [dragOverStage, setDragOverStage] = useState<LeadStage | null>(null);

  // Add/Edit modal state
  const [editingLead, setEditingLead] = useState<LeadRecord | null>(null);
  const [isNewLead, setIsNewLead] = useState(false);
  const [saving, setSaving] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);

  // Cloud SQL modal
  const [showSqlModal, setShowSqlModal] = useState(false);
  const [copiedSql, setCopiedSql] = useState(false);

  const loadLeads = useCallback(async (showFeedback = false) => {
    setLoading(true);
    const localLeads = readLocalLeads();
    const res = await fetchAllLeads();
    setCloudReady(res.cloudReady);
    const merged = mergeLeads(res.leads, localLeads);
    setLeads(merged);
    setLoading(false);
    if (showFeedback) {
      pushToast({
        title: res.cloudReady ? 'Leads synced from Supabase Cloud' : 'Loaded local & form leads',
        description: `${merged.length} lead${merged.length === 1 ? '' : 's'} in your pipeline.`,
        variant: 'info',
      });
    }
  }, [pushToast]);

  useEffect(() => {
    if (!user?.id) {
      setCloudAdminVerified(false);
      return;
    }
    let active = true;
    fetchIsCurrentUserAdmin(user.id).then((res) => {
      if (active) setCloudAdminVerified(res.isAdmin);
    });
    return () => {
      active = false;
    };
  }, [user?.id]);

  useEffect(() => {
    if (!isAdmin && !cloudAdminVerified) return;
    void loadLeads(false);
  }, [isAdmin, cloudAdminVerified, loadLeads]);

  const filteredLeads = useMemo(() => {
    return leads.filter((lead) => {
      if (sourceFilter !== 'all' && lead.source !== sourceFilter) return false;
      if (!deferredSearch) return true;
      const hay = [
        lead.companyName,
        lead.contactName,
        lead.email,
        lead.phone,
        lead.website,
        lead.notes,
        lead.nextMeetingTitle,
      ]
        .join(' ')
        .toLowerCase();
      return hay.includes(deferredSearch);
    });
  }, [leads, sourceFilter, deferredSearch]);

  const leadsByStage = useMemo(() => {
    const grouped: Record<LeadStage, LeadRecord[]> = {
      new: [],
      contacted: [],
      meeting_scheduled: [],
      proposal: [],
      won: [],
      lost: [],
    };
    for (const lead of filteredLeads) {
      grouped[lead.stage].push(lead);
    }
    return grouped;
  }, [filteredLeads]);

  const metrics = useMemo(() => {
    let activePipelineValue = 0;
    let activeCount = 0;
    let wonValue = 0;
    let wonCount = 0;
    let autoCapturedCount = 0;
    const scheduledMeetings: LeadRecord[] = [];

    for (const lead of leads) {
      if (lead.stage === 'won') {
        wonValue += lead.value || 0;
        wonCount += 1;
      } else if (lead.stage !== 'lost') {
        activePipelineValue += lead.value || 0;
        activeCount += 1;
      }
      if (lead.source !== 'manual') {
        autoCapturedCount += 1;
      }
      if (lead.nextMeetingAt) {
        scheduledMeetings.push(lead);
      }
    }

    scheduledMeetings.sort(
      (a, b) => (Date.parse(a.nextMeetingAt || '') || 0) - (Date.parse(b.nextMeetingAt || '') || 0),
    );

    const now = Date.now();
    const upcomingMeetings = scheduledMeetings.filter(
      (l) => (Date.parse(l.nextMeetingAt || '') || 0) >= now,
    );

    return {
      activePipelineValue,
      activeCount,
      wonValue,
      wonCount,
      autoCapturedCount,
      scheduledMeetings,
      upcomingMeetings,
      nextMeeting: upcomingMeetings[0] ?? scheduledMeetings[0] ?? null,
    };
  }, [leads]);

  const persistLead = async (updated: LeadRecord, silent = false) => {
    const stamped: LeadRecord = {
      ...updated,
      updatedAt: new Date().toISOString(),
    };
    upsertLocalLead(stamped);
    setLeads((prev) => {
      const exists = prev.some((l) => l.id === stamped.id);
      return exists ? prev.map((l) => (l.id === stamped.id ? stamped : l)) : [stamped, ...prev];
    });

    const cloudRes = await upsertLeadInCloud(stamped);
    if (cloudRes.ok) {
      setCloudReady(true);
      if (!silent) {
        pushToast({
          title: 'Lead saved to Supabase Cloud',
          description: `${stamped.companyName} updated in pipeline.`,
          variant: 'success',
        });
      }
    } else if (!silent) {
      pushToast({
        title: 'Lead saved locally',
        description: 'Run Cloud SQL once to enable multi-device Supabase CRM sync.',
        variant: 'info',
      });
    }
  };

  const handleMoveStage = async (leadId: string, nextStage: LeadStage) => {
    const target = leads.find((l) => l.id === leadId);
    if (!target || target.stage === nextStage) return;

    const now = new Date().toISOString();
    const updated: LeadRecord = {
      ...target,
      stage: nextStage,
      lastContactedAt:
        nextStage === 'contacted' && !target.lastContactedAt ? now : target.lastContactedAt,
      updatedAt: now,
    };

    const stageLabel = LEAD_STAGES.find((s) => s.id === nextStage)?.label ?? nextStage;
    await persistLead(updated, true);
    pushToast({
      title: `Moved to ${stageLabel}`,
      description: `${updated.companyName} is now in ${stageLabel}.`,
      variant: 'success',
    });
  };

  const handleQuickLogContact = async (lead: LeadRecord, e: React.MouseEvent) => {
    e.stopPropagation();
    const now = new Date().toISOString();
    const updated: LeadRecord = {
      ...lead,
      lastContactedAt: now,
      stage: lead.stage === 'new' ? 'contacted' : lead.stage,
      updatedAt: now,
    };
    await persistLead(updated, true);
    pushToast({
      title: 'Contact logged',
      description: `Marked ${lead.companyName} as contacted just now.`,
      variant: 'success',
    });
  };

  const handleSaveModal = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingLead) return;
    if (!editingLead.companyName.trim()) {
      pushToast({
        title: 'Business or lead name required',
        description: 'Enter a company or lead name before saving.',
        variant: 'info',
      });
      return;
    }

    setSaving(true);
    const cleaned: LeadRecord = {
      ...editingLead,
      companyName: editingLead.companyName.trim(),
      contactName: editingLead.contactName.trim(),
      email: editingLead.email.trim(),
      phone: editingLead.phone.trim(),
      website: editingLead.website.trim(),
      nextMeetingTitle: editingLead.nextMeetingTitle.trim(),
      notes: editingLead.notes.trim(),
      value: Number.isFinite(editingLead.value) ? Math.max(0, Math.round(editingLead.value)) : 0,
      updatedAt: new Date().toISOString(),
    };
    await persistLead(cleaned, false);
    setSaving(false);
    setEditingLead(null);
    setConfirmDelete(false);
  };

  const handleDeleteLead = async () => {
    if (!editingLead) return;
    markLeadDeletedLocally(editingLead.id, editingLead.sourceRecordId);
    setLeads((prev) => prev.filter((l) => l.id !== editingLead.id));
    await deleteLeadInCloud(editingLead.id);
    pushToast({
      title: 'Lead removed',
      description: `${editingLead.companyName} has been deleted from the pipeline.`,
      variant: 'info',
    });
    setEditingLead(null);
    setConfirmDelete(false);
  };

  const openNewLeadModal = (stage: LeadStage = 'new') => {
    setIsNewLead(true);
    setConfirmDelete(false);
    setEditingLead(createBlankLead(stage));
  };

  const openEditLeadModal = (lead: LeadRecord) => {
    setIsNewLead(false);
    setConfirmDelete(false);
    setEditingLead({ ...lead });
  };

  const setMeetingOffsetDays = (days: number) => {
    if (!editingLead) return;
    const target = new Date(Date.now() + days * 24 * 60 * 60 * 1000);
    target.setHours(10, 0, 0, 0);
    setEditingLead({
      ...editingLead,
      nextMeetingAt: target.toISOString(),
      stage:
        editingLead.stage === 'new' || editingLead.stage === 'contacted'
          ? 'meeting_scheduled'
          : editingLead.stage,
    });
  };

  // Auth Gate
  if (!verifiedEmail) {
    return (
      <div className="mx-auto max-w-lg px-4 py-16 text-center sm:px-6">
        <div className="swd-hero-shadow rounded-[14px] border border-white bg-white p-8 dark:border-purple-900/50 dark:bg-[#1B1226]">
          <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-[#741FA2]/10 text-[#741FA2]">
            <Lock className="h-7 w-7" />
          </div>
          <h1 className="mt-4 text-2xl font-bold text-[#020202] dark:text-white">
            Admin Sign-In Required
          </h1>
          <p className="mt-2 text-sm text-[#3F3F3F] dark:text-slate-300">
            Sign in with your administrator account to access the Lead Pipeline Dashboard.
          </p>
          <Link
            to="/admin/login"
            className="mt-6 inline-flex items-center gap-2 rounded-full bg-[#741FA2] px-6 py-2.5 text-sm font-semibold text-white transition hover:bg-[#54366D]"
          >
            Go to Admin Login
            <ArrowRight className="h-4 w-4" />
          </Link>
        </div>
      </div>
    );
  }

  if (!isAdmin && !cloudAdminVerified) {
    return (
      <div className="mx-auto max-w-lg px-4 py-16 text-center sm:px-6">
        <div className="swd-hero-shadow rounded-[14px] border border-white bg-white p-8 dark:border-purple-900/50 dark:bg-[#1B1226]">
          <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-rose-100 text-rose-600 dark:bg-rose-950/60 dark:text-rose-300">
            <AlertTriangle className="h-7 w-7" />
          </div>
          <h1 className="mt-4 text-2xl font-bold text-[#020202] dark:text-white">
            Admin Access Only
          </h1>
          <p className="mt-2 text-sm text-[#3F3F3F] dark:text-slate-300">
            Signed in as <strong>{verifiedEmail}</strong>. Only accounts with the Admin role can view the Lead Pipeline Dashboard.
          </p>
          <Link
            to="/"
            className="mt-6 inline-flex items-center gap-2 rounded-full bg-[#741FA2] px-6 py-2.5 text-sm font-semibold text-white transition hover:bg-[#54366D]"
          >
            Back to Home
          </Link>
        </div>
      </div>
    );
  }

  const sqlText = buildLeadsSqlSnippet(verifiedEmail);

  return (
    <div className="mx-auto max-w-[1440px] px-4 py-8 sm:px-6 lg:px-8">
      {/* Header Bar */}
      <div className="flex flex-col gap-4 border-b border-slate-200/80 pb-6 lg:flex-row lg:items-center lg:justify-between dark:border-purple-900/50">
        <div>
          <div className="flex flex-wrap items-center gap-2.5">
            <h1 className="text-2xl font-bold text-[#020202] sm:text-3xl dark:text-white">
              Lead Pipeline Dashboard
            </h1>
            <button
              type="button"
              onClick={() => setShowSqlModal(true)}
              className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-semibold transition cursor-pointer ${
                cloudReady
                  ? 'bg-emerald-100 text-emerald-800 hover:bg-emerald-200 dark:bg-emerald-950/60 dark:text-emerald-300'
                  : 'bg-amber-100 text-amber-800 hover:bg-amber-200 dark:bg-amber-950/60 dark:text-amber-300'
              }`}
            >
              <Cloud className="h-3.5 w-3.5" />
              {cloudReady ? 'Supabase Cloud Synced' : 'Local Draft Mode · Enable Cloud SQL'}
            </button>
          </div>
          <p className="mt-1 text-sm text-[#3F3F3F] dark:text-slate-300">
            Pipedrive-style sales pipeline auto-populated from Contact &amp; Business Enquiry forms — drag leads across stages, track values, last contact &amp; scheduled meetings.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => openNewLeadModal('new')}
            className="inline-flex items-center gap-1.5 rounded-full bg-[#741FA2] px-5 py-2.5 text-sm font-semibold text-white shadow-xs transition hover:bg-[#54366D] cursor-pointer"
          >
            <Plus className="h-4 w-4" />
            New Lead
          </button>
          <button
            type="button"
            onClick={() => void loadLeads(true)}
            disabled={loading}
            className="inline-flex items-center gap-1.5 rounded-full border border-slate-200 bg-white px-4 py-2 text-xs font-semibold text-[#181818] transition hover:border-[#741FA2] hover:text-[#741FA2] cursor-pointer dark:border-purple-900/60 dark:bg-[#1B1226] dark:text-slate-200"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`} />
            Sync Forms
          </button>
          <button
            type="button"
            onClick={() => setShowSqlModal(true)}
            className="inline-flex items-center gap-1.5 rounded-full border border-slate-200 bg-white px-4 py-2 text-xs font-semibold text-[#181818] transition hover:border-[#741FA2] hover:text-[#741FA2] cursor-pointer dark:border-purple-900/60 dark:bg-[#1B1226] dark:text-slate-200"
          >
            <Database className="h-3.5 w-3.5 text-[#741FA2]" />
            Cloud SQL
          </button>
          <Link
            to="/admin"
            className="inline-flex items-center gap-1.5 rounded-full border border-[#741FA2]/25 bg-[#741FA2]/8 px-4 py-2 text-xs font-semibold text-[#741FA2] transition hover:bg-[#741FA2] hover:text-white dark:border-purple-500/30 dark:bg-purple-500/15 dark:text-purple-200"
          >
            <LayoutDashboard className="h-3.5 w-3.5" />
            Deals Admin
          </Link>
          <Link
            to="/admin/users"
            className="inline-flex items-center gap-1.5 rounded-full border border-[#741FA2]/25 bg-[#741FA2]/8 px-4 py-2 text-xs font-semibold text-[#741FA2] transition hover:bg-[#741FA2] hover:text-white dark:border-purple-500/30 dark:bg-purple-500/15 dark:text-purple-200"
          >
            <Users className="h-3.5 w-3.5" />
            Users &amp; Roles
          </Link>
        </div>
      </div>

      {/* KPI Metrics Row */}
      <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="swd-card-shadow rounded-[12px] border border-white bg-white p-5 dark:border-purple-900/50 dark:bg-[#1B1226]">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
              Active Pipeline Value
            </span>
            <span className="flex h-8 w-8 items-center justify-center rounded-full bg-[#741FA2]/10 text-[#741FA2] dark:bg-purple-500/20 dark:text-purple-200">
              <TrendingUp className="h-4 w-4" />
            </span>
          </div>
          <p className="mt-2 text-2xl font-bold text-[#020202] dark:text-white">
            {formatLeadMoney(metrics.activePipelineValue)}
          </p>
          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
            {metrics.activeCount} active lead{metrics.activeCount === 1 ? '' : 's'} in progress
          </p>
        </div>

        <div className="swd-card-shadow rounded-[12px] border border-white bg-white p-5 dark:border-purple-900/50 dark:bg-[#1B1226]">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
              Won Deals Value
            </span>
            <span className="flex h-8 w-8 items-center justify-center rounded-full bg-emerald-100 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300">
              <DollarSign className="h-4 w-4" />
            </span>
          </div>
          <p className="mt-2 text-2xl font-bold text-emerald-700 dark:text-emerald-300">
            {formatLeadMoney(metrics.wonValue)}
          </p>
          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
            {metrics.wonCount} closed-won partner{metrics.wonCount === 1 ? '' : 's'}
          </p>
        </div>

        <div className="swd-card-shadow rounded-[12px] border border-white bg-white p-5 dark:border-purple-900/50 dark:bg-[#1B1226]">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
              Total Leads Captured
            </span>
            <span className="flex h-8 w-8 items-center justify-center rounded-full bg-sky-100 text-sky-700 dark:bg-sky-950/60 dark:text-sky-300">
              <MessageSquare className="h-4 w-4" />
            </span>
          </div>
          <p className="mt-2 text-2xl font-bold text-[#020202] dark:text-white">
            {leads.length}
          </p>
          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
            {metrics.autoCapturedCount} auto-populated from site forms
          </p>
        </div>

        <div className="swd-card-shadow rounded-[12px] border border-white bg-white p-5 dark:border-purple-900/50 dark:bg-[#1B1226]">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
              Scheduled Meetings
            </span>
            <span className="flex h-8 w-8 items-center justify-center rounded-full bg-amber-100 text-amber-700 dark:bg-amber-950/60 dark:text-amber-300">
              <CalendarClock className="h-4 w-4" />
            </span>
          </div>
          <p className="mt-2 text-2xl font-bold text-[#020202] dark:text-white">
            {metrics.scheduledMeetings.length}
          </p>
          <p className="mt-1 truncate text-xs text-slate-500 dark:text-slate-400">
            {metrics.nextMeeting
              ? `Next: ${metrics.nextMeeting.companyName} (${formatMeetingDate(metrics.nextMeeting.nextMeetingAt).label})`
              : 'No meetings scheduled yet'}
          </p>
        </div>
      </div>

      {/* Filter & View Controls */}
      <div className="mt-6 flex flex-col gap-3 rounded-[12px] border border-slate-200/80 bg-white p-3.5 sm:flex-row sm:items-center sm:justify-between dark:border-purple-900/50 dark:bg-[#1B1226]">
        <div className="flex flex-1 flex-col gap-2.5 sm:flex-row sm:items-center">
          <div className="relative flex-1 sm:max-w-sm">
            <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#741FA2]" />
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search business, contact, email, phone..."
              className="h-10 w-full rounded-full border border-slate-200 bg-[#FAFAFA] pl-10 pr-4 text-sm text-[#181818] focus:border-[#741FA2] focus:bg-white focus:outline-none dark:border-purple-900/60 dark:bg-[#120B1A] dark:text-white"
            />
          </div>

          <div className="w-full sm:w-52">
            <ThemedSelect
              ariaLabel="Filter leads by source"
              value={sourceFilter}
              onChange={(val) => setSourceFilter(val as 'all' | LeadSource)}
              options={[
                { value: 'all', label: 'All Lead Sources' },
                { value: 'business_enquiry', label: 'Business Enquiries' },
                { value: 'contact_form', label: 'Contact Messages' },
                { value: 'local_listing', label: 'Local Listings' },
                { value: 'manual', label: 'Manual Entries' },
              ]}
            />
          </div>
        </div>

        {/* View Switcher */}
        <div className="inline-flex rounded-full border border-slate-200 bg-[#FAFAFA] p-1 dark:border-purple-900/60 dark:bg-[#120B1A]">
          {(
            [
              { id: 'pipeline', label: 'Pipeline', icon: Kanban },
              { id: 'list', label: 'List', icon: List },
              { id: 'meetings', label: 'Meetings', icon: Calendar },
            ] as const
          ).map(({ id, label, icon: Icon }) => (
            <button
              key={id}
              type="button"
              onClick={() => setViewMode(id)}
              className={`inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-semibold transition cursor-pointer ${
                viewMode === id
                  ? 'bg-[#741FA2] text-white shadow-2xs'
                  : 'text-[#3F3F3F] hover:text-[#741FA2] dark:text-slate-300'
              }`}
            >
              <Icon className="h-3.5 w-3.5" />
              <span>{label}</span>
              {id === 'meetings' && metrics.scheduledMeetings.length > 0 && (
                <span
                  className={`rounded-full px-1.5 py-0.2 text-[10px] font-bold ${
                    viewMode === id
                      ? 'bg-white/20 text-white'
                      : 'bg-amber-100 text-amber-800 dark:bg-amber-950/60 dark:text-amber-300'
                  }`}
                >
                  {metrics.scheduledMeetings.length}
                </span>
              )}
            </button>
          ))}
        </div>
      </div>

      {/* Main Workspace */}
      {loading && leads.length === 0 ? (
        <div className="mt-6 grid gap-4 md:grid-cols-3 lg:grid-cols-6">
          {LEAD_STAGES.map((st) => (
            <div
              key={st.id}
              className="h-72 animate-pulse rounded-[12px] border border-slate-200 bg-white dark:border-purple-900/50 dark:bg-[#1B1226]"
            />
          ))}
        </div>
      ) : viewMode === 'pipeline' ? (
        /* PIPEDRIVE-STYLE KANBAN PIPELINE BOARD */
        <div className="mt-6 overflow-x-auto pb-4">
          <div className="grid min-w-[1220px] grid-cols-6 gap-3.5">
            {LEAD_STAGES.map((stage) => {
              const stageLeads = leadsByStage[stage.id];
              const stageTotal = stageLeads.reduce((sum, l) => sum + (l.value || 0), 0);
              const isDropTarget = dragOverStage === stage.id;

              return (
                <div
                  key={stage.id}
                  onDragOver={(e) => {
                    e.preventDefault();
                    if (dragOverStage !== stage.id) setDragOverStage(stage.id);
                  }}
                  onDragLeave={() => {
                    if (dragOverStage === stage.id) setDragOverStage(null);
                  }}
                  onDrop={(e) => {
                    e.preventDefault();
                    const leadId = e.dataTransfer.getData('text/plain') || draggingLeadId;
                    setDragOverStage(null);
                    setDraggingLeadId(null);
                    if (leadId) void handleMoveStage(leadId, stage.id);
                  }}
                  className={`flex min-h-[540px] flex-col rounded-[12px] border border-t-4 bg-[#F7F5FA] transition dark:bg-[#140E1D] ${stage.borderColor} ${
                    isDropTarget
                      ? 'border-[#741FA2] ring-2 ring-[#741FA2]/30'
                      : 'border-slate-200/80 dark:border-purple-900/50'
                  }`}
                >
                  {/* Column Header */}
                  <div className="border-b border-slate-200/70 bg-white/90 px-3.5 py-3 dark:border-purple-900/50 dark:bg-[#1B1226]">
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex min-w-0 items-center gap-2">
                        <span className={`h-2.5 w-2.5 shrink-0 rounded-full ${stage.dotColor}`} />
                        <h2 className="truncate text-sm font-bold text-[#020202] dark:text-white">
                          {stage.label}
                        </h2>
                      </div>
                      <button
                        type="button"
                        onClick={() => openNewLeadModal(stage.id)}
                        title={`Add lead to ${stage.label}`}
                        className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-slate-400 transition hover:bg-[#741FA2]/10 hover:text-[#741FA2] cursor-pointer"
                      >
                        <Plus className="h-3.5 w-3.5" />
                      </button>
                    </div>
                    <div className="mt-1.5 flex items-center justify-between text-xs">
                      <span className="font-semibold text-[#741FA2] dark:text-purple-300">
                        {formatLeadMoney(stageTotal)}
                      </span>
                      <span className="rounded-full bg-slate-100 px-2 py-0.5 text-[11px] font-semibold text-slate-600 dark:bg-purple-950/60 dark:text-slate-300">
                        {stageLeads.length} {stageLeads.length === 1 ? 'deal' : 'deals'}
                      </span>
                    </div>
                  </div>

                  {/* Cards Stack */}
                  <div className="flex-1 space-y-2.5 p-2.5">
                    {stageLeads.length === 0 ? (
                      <button
                        type="button"
                        onClick={() => openNewLeadModal(stage.id)}
                        className="flex w-full flex-col items-center justify-center rounded-[10px] border border-dashed border-slate-300/80 bg-white/50 px-3 py-8 text-center text-xs text-slate-400 transition hover:border-[#741FA2]/50 hover:text-[#741FA2] cursor-pointer dark:border-purple-900/60 dark:bg-[#1B1226]/40"
                      >
                        <Plus className="h-4 w-4" />
                        <span className="mt-1 font-medium">Drop or add lead</span>
                      </button>
                    ) : (
                      stageLeads.map((lead) => {
                        const sourceMeta = LEAD_SOURCE_META[lead.source];
                        const meeting = formatMeetingDate(lead.nextMeetingAt);
                        return (
                          <div
                            key={lead.id}
                            draggable
                            onDragStart={(e) => {
                              setDraggingLeadId(lead.id);
                              e.dataTransfer.setData('text/plain', lead.id);
                              e.dataTransfer.effectAllowed = 'move';
                            }}
                            onDragEnd={() => {
                              setDraggingLeadId(null);
                              setDragOverStage(null);
                            }}
                            onClick={() => openEditLeadModal(lead)}
                            className={`group cursor-pointer rounded-[10px] border border-slate-200/80 bg-white p-3 shadow-2xs transition hover:-translate-y-0.5 hover:border-[#741FA2]/50 hover:shadow-md dark:border-purple-900/60 dark:bg-[#1B1226] ${
                              draggingLeadId === lead.id ? 'opacity-50' : ''
                            }`}
                          >
                            {/* Top Row: Company + Grip */}
                            <div className="flex items-start justify-between gap-2">
                              <div className="min-w-0 flex-1">
                                <span
                                  className={`inline-block rounded-full px-2 py-0.5 text-[10px] font-bold ${sourceMeta.badgeClass}`}
                                >
                                  {sourceMeta.label}
                                </span>
                                <h3 className="mt-1.5 line-clamp-2 text-sm font-bold leading-snug text-[#020202] group-hover:text-[#741FA2] dark:text-white dark:group-hover:text-purple-300">
                                  {lead.companyName}
                                </h3>
                              </div>
                              <GripVertical className="mt-0.5 h-4 w-4 shrink-0 text-slate-300 group-hover:text-[#741FA2]/60" />
                            </div>

                            {/* Contact Details */}
                            {(lead.contactName || lead.email) && (
                              <div className="mt-2 space-y-0.5 text-xs text-[#3F3F3F] dark:text-slate-300">
                                {lead.contactName && (
                                  <p className="flex items-center gap-1.5 truncate font-medium">
                                    <User className="h-3 w-3 shrink-0 text-slate-400" />
                                    <span className="truncate">{lead.contactName}</span>
                                  </p>
                                )}
                                {lead.email && (
                                  <p className="flex items-center gap-1.5 truncate text-[11px] text-slate-500 dark:text-slate-400">
                                    <Mail className="h-3 w-3 shrink-0 text-slate-400" />
                                    <span className="truncate">{lead.email}</span>
                                  </p>
                                )}
                              </div>
                            )}

                            {/* Value Pill */}
                            <div className="mt-2.5 flex items-center justify-between gap-2">
                              <span className="inline-flex items-center gap-1 rounded-[7px] bg-[#741FA2]/10 px-2 py-0.5 text-xs font-bold text-[#741FA2] dark:bg-purple-500/20 dark:text-purple-200">
                                {formatLeadMoney(lead.value, lead.currency)}
                              </span>
                              <button
                                type="button"
                                onClick={(e) => void handleQuickLogContact(lead, e)}
                                title="Mark contacted today"
                                className="inline-flex items-center gap-1 rounded-full border border-slate-200 px-2 py-0.5 text-[10px] font-semibold text-slate-600 transition hover:border-emerald-500 hover:bg-emerald-50 hover:text-emerald-700 cursor-pointer dark:border-purple-900/60 dark:text-slate-300"
                              >
                                <Check className="h-2.5 w-2.5" />
                                Log
                              </button>
                            </div>

                            {/* Last Contacted & Future Meeting Footer */}
                            <div className="mt-2.5 space-y-1.5 border-t border-slate-100 pt-2 text-[11px] dark:border-purple-900/50">
                              <div className="flex items-center gap-1.5 text-slate-500 dark:text-slate-400">
                                <Clock className="h-3 w-3 shrink-0" />
                                <span className="truncate">
                                  Last: {formatRelativeDate(lead.lastContactedAt)}
                                </span>
                              </div>
                              {meeting.status !== 'none' && (
                                <div
                                  className={`flex items-center gap-1.5 rounded-[6px] px-2 py-1 font-semibold ${
                                    meeting.status === 'overdue'
                                      ? 'bg-rose-50 text-rose-700 dark:bg-rose-950/50 dark:text-rose-300'
                                      : meeting.status === 'today'
                                        ? 'bg-emerald-50 text-emerald-700 dark:bg-emerald-950/50 dark:text-emerald-300'
                                        : 'bg-amber-50 text-amber-800 dark:bg-amber-950/50 dark:text-amber-200'
                                  }`}
                                >
                                  <Calendar className="h-3 w-3 shrink-0" />
                                  <span className="truncate">{meeting.label}</span>
                                </div>
                              )}
                            </div>
                          </div>
                        );
                      })
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      ) : viewMode === 'list' ? (
        /* TABLE / LIST VIEW */
        <div className="swd-card-shadow mt-6 overflow-hidden rounded-[12px] border border-white bg-white dark:border-purple-900/50 dark:bg-[#1B1226]">
          <div className="overflow-x-auto">
            <table className="w-full min-w-[920px] text-left text-sm">
              <thead>
                <tr className="border-b border-slate-100 bg-[#FAF7FC] text-xs font-bold uppercase tracking-wider text-slate-500 dark:border-purple-900/50 dark:bg-[#140E1D] dark:text-slate-400">
                  <th className="px-4 py-3">Business &amp; Source</th>
                  <th className="px-4 py-3">Contact Details</th>
                  <th className="px-4 py-3">Stage</th>
                  <th className="px-4 py-3">Value</th>
                  <th className="px-4 py-3">Last Contacted</th>
                  <th className="px-4 py-3">Next Meeting</th>
                  <th className="px-4 py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-purple-900/40">
                {filteredLeads.length === 0 ? (
                  <tr>
                    <td colSpan={7} className="px-6 py-12 text-center text-sm text-slate-500">
                      No leads match your current filter. Click <strong>New Lead</strong> to add one.
                    </td>
                  </tr>
                ) : (
                  filteredLeads.map((lead) => {
                    const sourceMeta = LEAD_SOURCE_META[lead.source];
                    const meeting = formatMeetingDate(lead.nextMeetingAt);
                    return (
                      <tr
                        key={lead.id}
                        className="transition hover:bg-[#FAF7FC]/70 dark:hover:bg-purple-950/25"
                      >
                        <td className="px-4 py-3.5">
                          <p className="font-bold text-[#020202] dark:text-white">
                            {lead.companyName}
                          </p>
                          <span
                            className={`mt-1 inline-block rounded-full px-2 py-0.5 text-[10px] font-bold ${sourceMeta.badgeClass}`}
                          >
                            {sourceMeta.label}
                          </span>
                        </td>
                        <td className="px-4 py-3.5 text-xs">
                          <p className="font-semibold text-[#181818] dark:text-slate-200">
                            {lead.contactName || '—'}
                          </p>
                          {lead.email && (
                            <a
                              href={`mailto:${lead.email}`}
                              className="block text-[#741FA2] hover:underline dark:text-purple-300"
                            >
                              {lead.email}
                            </a>
                          )}
                          {lead.phone && (
                            <a
                              href={`tel:${lead.phone}`}
                              className="block text-slate-500 hover:underline dark:text-slate-400"
                            >
                              {lead.phone}
                            </a>
                          )}
                        </td>
                        <td className="px-4 py-3.5 w-44">
                          <ThemedSelect
                            ariaLabel={`Stage for ${lead.companyName}`}
                            value={lead.stage}
                            onChange={(val) => void handleMoveStage(lead.id, val as LeadStage)}
                            options={LEAD_STAGES.map((s) => ({ value: s.id, label: s.label }))}
                          />
                        </td>
                        <td className="px-4 py-3.5 font-bold text-[#741FA2] dark:text-purple-300">
                          {formatLeadMoney(lead.value, lead.currency)}
                        </td>
                        <td className="px-4 py-3.5 text-xs text-slate-600 dark:text-slate-300">
                          {formatRelativeDate(lead.lastContactedAt)}
                        </td>
                        <td className="px-4 py-3.5 text-xs">
                          {meeting.status === 'none' ? (
                            <span className="text-slate-400">Not scheduled</span>
                          ) : (
                            <div>
                              <span
                                className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 font-semibold ${
                                  meeting.status === 'overdue'
                                    ? 'bg-rose-100 text-rose-700 dark:bg-rose-950/60 dark:text-rose-300'
                                    : meeting.status === 'today'
                                      ? 'bg-emerald-100 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300'
                                      : 'bg-amber-100 text-amber-800 dark:bg-amber-950/60 dark:text-amber-200'
                                }`}
                              >
                                {meeting.label}
                              </span>
                              {lead.nextMeetingTitle && (
                                <p className="mt-1 truncate text-[11px] text-slate-500">
                                  {lead.nextMeetingTitle}
                                </p>
                              )}
                            </div>
                          )}
                        </td>
                        <td className="px-4 py-3.5 text-right">
                          <div className="inline-flex items-center gap-1.5">
                            <button
                              type="button"
                              onClick={(e) => void handleQuickLogContact(lead, e)}
                              className="rounded-full border border-slate-200 px-2.5 py-1 text-xs font-semibold text-slate-600 transition hover:border-emerald-500 hover:text-emerald-700 cursor-pointer dark:border-purple-900/60 dark:text-slate-300"
                            >
                              Log Contact
                            </button>
                            <button
                              type="button"
                              onClick={() => openEditLeadModal(lead)}
                              className="inline-flex items-center gap-1 rounded-full bg-[#741FA2]/10 px-3 py-1 text-xs font-semibold text-[#741FA2] transition hover:bg-[#741FA2] hover:text-white cursor-pointer dark:bg-purple-500/20 dark:text-purple-200"
                            >
                              <Pencil className="h-3 w-3" />
                              Edit
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        </div>
      ) : (
        /* SCHEDULED MEETINGS & FOLLOW-UPS AGENDA */
        <div className="mt-6 space-y-3">
          {metrics.scheduledMeetings.length === 0 ? (
            <div className="swd-card-shadow rounded-[12px] border border-white bg-white p-12 text-center dark:border-purple-900/50 dark:bg-[#1B1226]">
              <CalendarClock className="mx-auto h-10 w-10 text-[#741FA2]/40" />
              <h2 className="mt-3 text-lg font-bold text-[#020202] dark:text-white">
                No Meetings Scheduled Yet
              </h2>
              <p className="mt-1 text-sm text-[#3F3F3F] dark:text-slate-300">
                Open any lead card or add a new lead to schedule a future call, demo, or partnership follow-up.
              </p>
              <button
                type="button"
                onClick={() => openNewLeadModal('meeting_scheduled')}
                className="mt-5 inline-flex items-center gap-1.5 rounded-full bg-[#741FA2] px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-[#54366D] cursor-pointer"
              >
                <Plus className="h-4 w-4" />
                Schedule a Meeting Lead
              </button>
            </div>
          ) : (
            metrics.scheduledMeetings.map((lead) => {
              const meeting = formatMeetingDate(lead.nextMeetingAt);
              const stageMeta = LEAD_STAGES.find((s) => s.id === lead.stage);
              return (
                <div
                  key={lead.id}
                  onClick={() => openEditLeadModal(lead)}
                  className="swd-card-shadow flex cursor-pointer flex-col gap-4 rounded-[12px] border border-white bg-white p-5 transition hover:border-[#741FA2]/45 sm:flex-row sm:items-center sm:justify-between dark:border-purple-900/50 dark:bg-[#1B1226]"
                >
                  <div className="flex items-start gap-4">
                    <div
                      className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-[10px] ${
                        meeting.status === 'overdue'
                          ? 'bg-rose-100 text-rose-600 dark:bg-rose-950/60 dark:text-rose-300'
                          : meeting.status === 'today'
                            ? 'bg-emerald-100 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300'
                            : 'bg-amber-100 text-amber-700 dark:bg-amber-950/60 dark:text-amber-300'
                      }`}
                    >
                      <CalendarClock className="h-6 w-6" />
                    </div>
                    <div>
                      <div className="flex flex-wrap items-center gap-2">
                        <span
                          className={`rounded-full px-2.5 py-0.5 text-xs font-bold ${
                            meeting.status === 'overdue'
                              ? 'bg-rose-100 text-rose-700 dark:bg-rose-950/60 dark:text-rose-300'
                              : meeting.status === 'today'
                                ? 'bg-emerald-100 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300'
                                : 'bg-amber-100 text-amber-800 dark:bg-amber-950/60 dark:text-amber-200'
                          }`}
                        >
                          {meeting.label}
                        </span>
                        {stageMeta && (
                          <span
                            className={`rounded-full px-2.5 py-0.5 text-xs font-bold ${stageMeta.accentBg} ${stageMeta.accentText}`}
                          >
                            {stageMeta.label}
                          </span>
                        )}
                      </div>
                      <h3 className="mt-1.5 text-base font-bold text-[#020202] dark:text-white">
                        {lead.nextMeetingTitle || `Meeting with ${lead.companyName}`}
                      </h3>
                      <p className="mt-0.5 text-xs text-[#3F3F3F] dark:text-slate-300">
                        <strong>{lead.companyName}</strong>
                        {lead.contactName ? ` · ${lead.contactName}` : ''}
                        {lead.email ? ` · ${lead.email}` : ''}
                        {lead.phone ? ` · ${lead.phone}` : ''}
                      </p>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-2.5 sm:shrink-0">
                    <span className="rounded-full bg-[#741FA2]/10 px-3 py-1 text-xs font-bold text-[#741FA2] dark:bg-purple-500/20 dark:text-purple-200">
                      {formatLeadMoney(lead.value, lead.currency)}
                    </span>
                    <button
                      type="button"
                      onClick={(e) => void handleQuickLogContact(lead, e)}
                      className="rounded-full border border-slate-200 px-3.5 py-1.5 text-xs font-semibold text-[#181818] transition hover:border-emerald-500 hover:bg-emerald-50 hover:text-emerald-700 cursor-pointer dark:border-purple-900/60 dark:text-slate-200"
                    >
                      Mark Contacted
                    </button>
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        openEditLeadModal(lead);
                      }}
                      className="rounded-full bg-[#741FA2] px-3.5 py-1.5 text-xs font-semibold text-white transition hover:bg-[#54366D] cursor-pointer"
                    >
                      Reschedule / Edit
                    </button>
                  </div>
                </div>
              );
            })
          )}
        </div>
      )}

      {/* ADD / EDIT LEAD MODAL */}
      {editingLead && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4 backdrop-blur-xs"
          onClick={() => setEditingLead(null)}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="swd-hero-shadow max-h-[92vh] w-full max-w-2xl overflow-y-auto rounded-[16px] border border-white bg-white p-6 sm:p-7 dark:border-purple-900/60 dark:bg-[#1B1226]"
          >
            <div className="flex items-start justify-between gap-4 border-b border-slate-100 pb-4 dark:border-purple-900/50">
              <div>
                <p className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-[#741FA2] dark:text-purple-300">
                  <Sparkles className="h-3.5 w-3.5" />
                  {isNewLead ? 'Create New Lead' : 'Lead & Activity Details'}
                </p>
                <h2 className="mt-1 text-xl font-bold text-[#020202] dark:text-white">
                  {isNewLead ? 'Add Interested Business' : editingLead.companyName || 'Edit Lead'}
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setEditingLead(null)}
                aria-label="Close modal"
                className="flex h-8 w-8 items-center justify-center rounded-full border border-slate-200 text-slate-500 transition hover:border-[#741FA2] hover:text-[#741FA2] cursor-pointer dark:border-purple-900/60"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <form onSubmit={handleSaveModal} className="mt-5 space-y-5">
              {/* Business & Contact Details */}
              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-[#181818] dark:text-slate-300">
                    <Building2 className="h-3.5 w-3.5 text-[#741FA2]" />
                    Business / Lead Name *
                  </label>
                  <input
                    type="text"
                    required
                    value={editingLead.companyName}
                    onChange={(e) =>
                      setEditingLead({ ...editingLead, companyName: e.target.value })
                    }
                    placeholder="e.g. Boost Juice Australia"
                    className="mt-1.5 h-11 w-full rounded-[9px] border border-slate-200 bg-[#FAFAFA] px-3.5 text-sm text-[#181818] focus:border-[#741FA2] focus:bg-white focus:outline-none dark:border-purple-900/60 dark:bg-[#120B1A] dark:text-white"
                  />
                </div>
                <div>
                  <label className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-[#181818] dark:text-slate-300">
                    <User className="h-3.5 w-3.5 text-[#741FA2]" />
                    Contact Person
                  </label>
                  <input
                    type="text"
                    value={editingLead.contactName}
                    onChange={(e) =>
                      setEditingLead({ ...editingLead, contactName: e.target.value })
                    }
                    placeholder="e.g. Sarah Mitchell (Marketing)"
                    className="mt-1.5 h-11 w-full rounded-[9px] border border-slate-200 bg-[#FAFAFA] px-3.5 text-sm text-[#181818] focus:border-[#741FA2] focus:bg-white focus:outline-none dark:border-purple-900/60 dark:bg-[#120B1A] dark:text-white"
                  />
                </div>
              </div>

              <div className="grid gap-4 sm:grid-cols-3">
                <div>
                  <label className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-[#181818] dark:text-slate-300">
                    <Mail className="h-3.5 w-3.5 text-[#741FA2]" />
                    Email
                  </label>
                  <input
                    type="email"
                    value={editingLead.email}
                    onChange={(e) => setEditingLead({ ...editingLead, email: e.target.value })}
                    placeholder="partners@brand.com"
                    className="mt-1.5 h-11 w-full rounded-[9px] border border-slate-200 bg-[#FAFAFA] px-3.5 text-sm text-[#181818] focus:border-[#741FA2] focus:bg-white focus:outline-none dark:border-purple-900/60 dark:bg-[#120B1A] dark:text-white"
                  />
                </div>
                <div>
                  <label className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-[#181818] dark:text-slate-300">
                    <Phone className="h-3.5 w-3.5 text-[#741FA2]" />
                    Phone
                  </label>
                  <input
                    type="tel"
                    value={editingLead.phone}
                    onChange={(e) => setEditingLead({ ...editingLead, phone: e.target.value })}
                    placeholder="+61 400 123 456"
                    className="mt-1.5 h-11 w-full rounded-[9px] border border-slate-200 bg-[#FAFAFA] px-3.5 text-sm text-[#181818] focus:border-[#741FA2] focus:bg-white focus:outline-none dark:border-purple-900/60 dark:bg-[#120B1A] dark:text-white"
                  />
                </div>
                <div>
                  <label className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-[#181818] dark:text-slate-300">
                    <Globe className="h-3.5 w-3.5 text-[#741FA2]" />
                    Website
                  </label>
                  <div className="mt-1.5 flex items-center gap-1.5">
                    <input
                      type="text"
                      value={editingLead.website}
                      onChange={(e) =>
                        setEditingLead({ ...editingLead, website: e.target.value })
                      }
                      placeholder="https://brand.com"
                      className="h-11 w-full rounded-[9px] border border-slate-200 bg-[#FAFAFA] px-3.5 text-sm text-[#181818] focus:border-[#741FA2] focus:bg-white focus:outline-none dark:border-purple-900/60 dark:bg-[#120B1A] dark:text-white"
                    />
                    {editingLead.website && (
                      <a
                        href={
                          editingLead.website.startsWith('http')
                            ? editingLead.website
                            : `https://${editingLead.website}`
                        }
                        target="_blank"
                        rel="noopener noreferrer"
                        className="flex h-11 w-11 shrink-0 items-center justify-center rounded-[9px] border border-slate-200 text-[#741FA2] hover:bg-[#741FA2]/10 dark:border-purple-900/60"
                      >
                        <ExternalLink className="h-4 w-4" />
                      </a>
                    )}
                  </div>
                </div>
              </div>

              {/* Pipeline Stage, Value, Currency & Source */}
              <div className="grid gap-4 rounded-[12px] border border-[#741FA2]/15 bg-[#FAF7FC] p-4 sm:grid-cols-2 lg:grid-cols-4 dark:border-purple-900/50 dark:bg-[#140E1D]">
                <div>
                  <label className="block text-xs font-bold uppercase tracking-wider text-[#181818] dark:text-slate-300">
                    Pipeline Stage
                  </label>
                  <div className="mt-1.5">
                    <ThemedSelect
                      ariaLabel="Pipeline stage"
                      value={editingLead.stage}
                      onChange={(val) =>
                        setEditingLead({ ...editingLead, stage: val as LeadStage })
                      }
                      options={LEAD_STAGES.map((s) => ({ value: s.id, label: s.label }))}
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-bold uppercase tracking-wider text-[#181818] dark:text-slate-300">
                    Lead Value
                  </label>
                  <div className="relative mt-1.5">
                    <DollarSign className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#741FA2]" />
                    <input
                      type="number"
                      min={0}
                      step={50}
                      value={editingLead.value}
                      onChange={(e) =>
                        setEditingLead({
                          ...editingLead,
                          value: Number(e.target.value) || 0,
                        })
                      }
                      placeholder="2500"
                      className="h-10 w-full rounded-[9px] border border-slate-200 bg-white pl-8 pr-3 text-sm font-semibold text-[#181818] focus:border-[#741FA2] focus:outline-none dark:border-purple-900/60 dark:bg-[#1B1226] dark:text-white"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-bold uppercase tracking-wider text-[#181818] dark:text-slate-300">
                    Currency
                  </label>
                  <div className="mt-1.5">
                    <ThemedSelect
                      ariaLabel="Currency"
                      value={editingLead.currency}
                      onChange={(val) => setEditingLead({ ...editingLead, currency: val })}
                      options={LEAD_CURRENCIES.map((c) => ({ value: c, label: c }))}
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-bold uppercase tracking-wider text-[#181818] dark:text-slate-300">
                    Lead Source
                  </label>
                  <div className="mt-1.5">
                    <ThemedSelect
                      ariaLabel="Lead source"
                      value={editingLead.source}
                      onChange={(val) =>
                        setEditingLead({ ...editingLead, source: val as LeadSource })
                      }
                      options={[
                        { value: 'manual', label: 'Manual Entry' },
                        { value: 'business_enquiry', label: 'Business Form' },
                        { value: 'contact_form', label: 'Contact Form' },
                        { value: 'local_listing', label: 'Local Listing' },
                      ]}
                    />
                  </div>
                </div>
              </div>

              {/* Last Contacted & Future Scheduled Meetings */}
              <div className="grid gap-4 sm:grid-cols-2">
                <div className="rounded-[12px] border border-slate-200/80 bg-[#FAFAFA] p-4 dark:border-purple-900/50 dark:bg-[#120B1A]">
                  <div className="flex items-center justify-between gap-2">
                    <label className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-[#181818] dark:text-slate-300">
                      <Clock className="h-3.5 w-3.5 text-[#741FA2]" />
                      Last Contacted
                    </label>
                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() =>
                          setEditingLead({
                            ...editingLead,
                            lastContactedAt: new Date().toISOString(),
                          })
                        }
                        className="rounded-full bg-[#741FA2]/10 px-2.5 py-0.5 text-[11px] font-semibold text-[#741FA2] hover:bg-[#741FA2] hover:text-white cursor-pointer dark:bg-purple-500/20 dark:text-purple-200"
                      >
                        Set Now
                      </button>
                      {editingLead.lastContactedAt && (
                        <button
                          type="button"
                          onClick={() =>
                            setEditingLead({ ...editingLead, lastContactedAt: null })
                          }
                          className="text-[11px] font-medium text-slate-400 hover:text-rose-500 cursor-pointer"
                        >
                          Clear
                        </button>
                      )}
                    </div>
                  </div>
                  <input
                    type="datetime-local"
                    value={toLocalDateTimeInput(editingLead.lastContactedAt)}
                    onChange={(e) =>
                      setEditingLead({
                        ...editingLead,
                        lastContactedAt: fromLocalDateTimeInput(e.target.value),
                      })
                    }
                    className="mt-2.5 h-10 w-full rounded-[8px] border border-slate-200 bg-white px-3 text-sm text-[#181818] focus:border-[#741FA2] focus:outline-none dark:border-purple-900/60 dark:bg-[#1B1226] dark:text-white"
                  />
                </div>

                <div className="rounded-[12px] border border-amber-200/80 bg-amber-50/50 p-4 dark:border-amber-900/40 dark:bg-amber-950/15">
                  <div className="flex items-center justify-between gap-2">
                    <label className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-amber-900 dark:text-amber-200">
                      <CalendarClock className="h-3.5 w-3.5 text-amber-600" />
                      Next Scheduled Meeting
                    </label>
                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        onClick={() => setMeetingOffsetDays(2)}
                        className="rounded-full bg-amber-100 px-2 py-0.5 text-[10px] font-bold text-amber-900 hover:bg-amber-200 cursor-pointer dark:bg-amber-900/50 dark:text-amber-200"
                      >
                        +2d
                      </button>
                      <button
                        type="button"
                        onClick={() => setMeetingOffsetDays(7)}
                        className="rounded-full bg-amber-100 px-2 py-0.5 text-[10px] font-bold text-amber-900 hover:bg-amber-200 cursor-pointer dark:bg-amber-900/50 dark:text-amber-200"
                      >
                        +1w
                      </button>
                      {editingLead.nextMeetingAt && (
                        <button
                          type="button"
                          onClick={() =>
                            setEditingLead({
                              ...editingLead,
                              nextMeetingAt: null,
                              nextMeetingTitle: '',
                            })
                          }
                          className="ml-1 text-[11px] font-medium text-slate-400 hover:text-rose-500 cursor-pointer"
                        >
                          Clear
                        </button>
                      )}
                    </div>
                  </div>
                  <input
                    type="datetime-local"
                    value={toLocalDateTimeInput(editingLead.nextMeetingAt)}
                    onChange={(e) =>
                      setEditingLead({
                        ...editingLead,
                        nextMeetingAt: fromLocalDateTimeInput(e.target.value),
                      })
                    }
                    className="mt-2.5 h-10 w-full rounded-[8px] border border-amber-200 bg-white px-3 text-sm text-[#181818] focus:border-[#741FA2] focus:outline-none dark:border-purple-900/60 dark:bg-[#1B1226] dark:text-white"
                  />
                  <input
                    type="text"
                    value={editingLead.nextMeetingTitle}
                    onChange={(e) =>
                      setEditingLead({ ...editingLead, nextMeetingTitle: e.target.value })
                    }
                    placeholder="Meeting agenda (e.g. Student campaign pricing call)"
                    className="mt-2 h-9 w-full rounded-[8px] border border-amber-200/80 bg-white px-3 text-xs text-[#181818] focus:border-[#741FA2] focus:outline-none dark:border-purple-900/60 dark:bg-[#1B1226] dark:text-white"
                  />
                </div>
              </div>

              {/* Notes & Form Message */}
              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-[#181818] dark:text-slate-300">
                  Enquiry Message &amp; Sales Notes
                </label>
                <textarea
                  rows={4}
                  value={editingLead.notes}
                  onChange={(e) => setEditingLead({ ...editingLead, notes: e.target.value })}
                  placeholder="Record deal terms, budget, target campuses, or follow-up notes..."
                  className="mt-1.5 w-full rounded-[9px] border border-slate-200 bg-[#FAFAFA] p-3.5 text-sm text-[#181818] focus:border-[#741FA2] focus:bg-white focus:outline-none dark:border-purple-900/60 dark:bg-[#120B1A] dark:text-white"
                />
              </div>

              {/* Footer Actions */}
              <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 pt-4 dark:border-purple-900/50">
                {!isNewLead ? (
                  confirmDelete ? (
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => void handleDeleteLead()}
                        className="rounded-full bg-rose-600 px-4 py-2 text-xs font-semibold text-white hover:bg-rose-700 cursor-pointer"
                      >
                        Confirm Delete
                      </button>
                      <button
                        type="button"
                        onClick={() => setConfirmDelete(false)}
                        className="rounded-full border border-slate-200 px-3 py-2 text-xs font-semibold text-slate-600 cursor-pointer"
                      >
                        Cancel
                      </button>
                    </div>
                  ) : (
                    <button
                      type="button"
                      onClick={() => setConfirmDelete(true)}
                      className="inline-flex items-center gap-1.5 rounded-full border border-rose-200 px-3.5 py-2 text-xs font-semibold text-rose-600 transition hover:bg-rose-50 cursor-pointer dark:border-rose-900/60 dark:text-rose-400"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                      Delete Lead
                    </button>
                  )
                ) : (
                  <span />
                )}

                <div className="flex items-center gap-2.5">
                  <button
                    type="button"
                    onClick={() => setEditingLead(null)}
                    className="rounded-full border border-slate-200 px-5 py-2.5 text-sm font-semibold text-[#181818] transition hover:bg-slate-50 cursor-pointer dark:border-purple-900/60 dark:text-slate-200"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={saving}
                    className="inline-flex items-center gap-1.5 rounded-full bg-[#741FA2] px-6 py-2.5 text-sm font-semibold text-white shadow-xs transition hover:bg-[#54366D] disabled:opacity-60 cursor-pointer"
                  >
                    <CheckCircle2 className="h-4 w-4" />
                    {saving ? 'Saving...' : isNewLead ? 'Add to Pipeline' : 'Save Changes'}
                  </button>
                </div>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* CLOUD SQL SETUP MODAL */}
      {showSqlModal && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4 backdrop-blur-xs"
          onClick={() => setShowSqlModal(false)}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="swd-hero-shadow max-h-[90vh] w-full max-w-3xl overflow-y-auto rounded-[16px] border border-white bg-white p-6 sm:p-7 dark:border-purple-900/60 dark:bg-[#1B1226]"
          >
            <div className="flex items-start justify-between gap-4">
              <div>
                <h2 className="text-xl font-bold text-[#020202] dark:text-white">
                  Enable Supabase Lead Pipeline Auto-Sync
                </h2>
                <p className="mt-1 text-sm text-[#3F3F3F] dark:text-slate-300">
                  Run this once in Supabase Dashboard &rarr; SQL Editor to create the{' '}
                  <code className="rounded bg-slate-100 px-1.5 py-0.5 text-xs dark:bg-purple-950/60">
                    public.leads
                  </code>{' '}
                  table and auto-populate triggers for all Contact &amp; Business Enquiries.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setShowSqlModal(false)}
                className="flex h-8 w-8 items-center justify-center rounded-full border border-slate-200 text-slate-500 hover:border-[#741FA2] hover:text-[#741FA2] cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="mt-4 flex items-center justify-between gap-2">
              <span className="text-xs font-medium text-slate-500">
                Click the box or use the button to copy only the SQL script:
              </span>
              <button
                type="button"
                onClick={() => {
                  navigator.clipboard.writeText(sqlText);
                  setCopiedSql(true);
                  setTimeout(() => setCopiedSql(false), 2000);
                }}
                className="inline-flex items-center gap-1.5 rounded-full bg-[#741FA2] px-4 py-1.5 text-xs font-semibold text-white hover:bg-[#54366D] cursor-pointer"
              >
                {copiedSql ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
                {copiedSql ? 'Copied SQL!' : 'Copy SQL'}
              </button>
            </div>

            <textarea
              readOnly
              value={sqlText}
              onClick={(e) => e.currentTarget.select()}
              rows={15}
              className="mt-3 w-full rounded-[10px] border border-slate-200 bg-slate-950 p-4 font-mono text-xs leading-relaxed text-emerald-300 focus:outline-none dark:border-purple-900/60"
            />
          </div>
        </div>
      )}
    </div>
  );
}
