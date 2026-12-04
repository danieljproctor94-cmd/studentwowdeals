import type { LeadRecord, LeadSource, LeadStage } from '../types/deal';

const LEADS_STORAGE_KEY = 'swd_admin_leads_v1';
const DELETED_LEADS_KEY = 'swd_admin_leads_deleted_v1';

export const LEAD_STAGES: {
  id: LeadStage;
  label: string;
  shortLabel: string;
  accentBg: string;
  accentText: string;
  dotColor: string;
  borderColor: string;
}[] = [
  {
    id: 'new',
    label: 'New Lead',
    shortLabel: 'New',
    accentBg: 'bg-[#741FA2]/10 dark:bg-purple-500/20',
    accentText: 'text-[#741FA2] dark:text-purple-200',
    dotColor: 'bg-[#741FA2]',
    borderColor: 'border-t-[#741FA2]',
  },
  {
    id: 'contacted',
    label: 'Contacted',
    shortLabel: 'Contacted',
    accentBg: 'bg-sky-100 dark:bg-sky-950/60',
    accentText: 'text-sky-800 dark:text-sky-200',
    dotColor: 'bg-sky-500',
    borderColor: 'border-t-sky-500',
  },
  {
    id: 'meeting_scheduled',
    label: 'Meeting Scheduled',
    shortLabel: 'Meeting',
    accentBg: 'bg-amber-100 dark:bg-amber-950/60',
    accentText: 'text-amber-800 dark:text-amber-200',
    dotColor: 'bg-amber-500',
    borderColor: 'border-t-amber-500',
  },
  {
    id: 'proposal',
    label: 'Proposal Sent',
    shortLabel: 'Proposal',
    accentBg: 'bg-indigo-100 dark:bg-indigo-950/60',
    accentText: 'text-indigo-800 dark:text-indigo-200',
    dotColor: 'bg-indigo-500',
    borderColor: 'border-t-indigo-500',
  },
  {
    id: 'won',
    label: 'Won',
    shortLabel: 'Won',
    accentBg: 'bg-emerald-100 dark:bg-emerald-950/60',
    accentText: 'text-emerald-800 dark:text-emerald-200',
    dotColor: 'bg-emerald-500',
    borderColor: 'border-t-emerald-500',
  },
  {
    id: 'lost',
    label: 'Lost',
    shortLabel: 'Lost',
    accentBg: 'bg-rose-100 dark:bg-rose-950/60',
    accentText: 'text-rose-800 dark:text-rose-200',
    dotColor: 'bg-rose-500',
    borderColor: 'border-t-rose-500',
  },
];

export const LEAD_SOURCE_META: Record<
  LeadSource,
  { label: string; badgeClass: string }
> = {
  business_enquiry: {
    label: 'Business Form',
    badgeClass:
      'bg-[#741FA2]/12 text-[#741FA2] dark:bg-purple-500/25 dark:text-purple-200',
  },
  contact_form: {
    label: 'Contact Form',
    badgeClass:
      'bg-sky-100 text-sky-800 dark:bg-sky-950/70 dark:text-sky-200',
  },
  local_listing: {
    label: 'Local Listing',
    badgeClass:
      'bg-teal-100 text-teal-800 dark:bg-teal-950/70 dark:text-teal-200',
  },
  manual: {
    label: 'Manual Entry',
    badgeClass:
      'bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-200',
  },
};

export const LEAD_CURRENCIES = ['AUD', 'USD', 'GBP', 'EUR', 'NZD', 'CAD'] as const;

export function formatLeadMoney(amount: number, currency = 'AUD'): string {
  const safeAmount = Number.isFinite(amount) ? amount : 0;
  try {
    return new Intl.NumberFormat('en-AU', {
      style: 'currency',
      currency,
      maximumFractionDigits: 0,
    }).format(safeAmount);
  } catch {
    return `$${Math.round(safeAmount).toLocaleString()}`;
  }
}

export function createLeadId(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }
  return `lead-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
}

export function readLocalLeads(): LeadRecord[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = window.localStorage.getItem(LEADS_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed as LeadRecord[];
  } catch {
    return [];
  }
}

export function writeLocalLeads(leads: LeadRecord[]): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(LEADS_STORAGE_KEY, JSON.stringify(leads));
  } catch {
    // Ignore storage quota errors
  }
}

export function readDeletedLeadIds(): Set<string> {
  if (typeof window === 'undefined') return new Set();
  try {
    const raw = window.localStorage.getItem(DELETED_LEADS_KEY);
    if (!raw) return new Set();
    const parsed = JSON.parse(raw);
    return new Set(Array.isArray(parsed) ? parsed : []);
  } catch {
    return new Set();
  }
}

export function markLeadDeletedLocally(leadId: string, sourceRecordId?: string | null): void {
  if (typeof window === 'undefined') return;
  const set = readDeletedLeadIds();
  set.add(leadId);
  if (sourceRecordId) set.add(sourceRecordId);
  try {
    window.localStorage.setItem(DELETED_LEADS_KEY, JSON.stringify([...set]));
  } catch {
    // ignore
  }
  const existing = readLocalLeads().filter(
    (l) => l.id !== leadId && (!sourceRecordId || l.sourceRecordId !== sourceRecordId),
  );
  writeLocalLeads(existing);
}

export function upsertLocalLead(lead: LeadRecord): LeadRecord[] {
  const existing = readLocalLeads();
  const idx = existing.findIndex(
    (item) =>
      item.id === lead.id ||
      (lead.sourceRecordId && item.sourceRecordId === lead.sourceRecordId),
  );
  const next =
    idx >= 0
      ? existing.map((item, i) => (i === idx ? lead : item))
      : [lead, ...existing];
  writeLocalLeads(next);
  return next;
}

export function mergeLeads(cloudLeads: LeadRecord[], localLeads: LeadRecord[]): LeadRecord[] {
  const deleted = readDeletedLeadIds();
  const byKey = new Map<string, LeadRecord>();

  const keyFor = (l: LeadRecord) =>
    l.sourceRecordId ? `src:${l.sourceRecordId}` : `id:${l.id}`;

  for (const lead of cloudLeads) {
    if (deleted.has(lead.id) || (lead.sourceRecordId && deleted.has(lead.sourceRecordId))) {
      continue;
    }
    byKey.set(keyFor(lead), lead);
  }

  for (const lead of localLeads) {
    if (deleted.has(lead.id) || (lead.sourceRecordId && deleted.has(lead.sourceRecordId))) {
      continue;
    }
    const key = keyFor(lead);
    const prev = byKey.get(key);
    if (!prev) {
      byKey.set(key, lead);
    } else {
      const prevTime = Date.parse(prev.updatedAt || prev.createdAt) || 0;
      const localTime = Date.parse(lead.updatedAt || lead.createdAt) || 0;
      if (localTime > prevTime) {
        byKey.set(key, { ...prev, ...lead, id: prev.id });
      }
    }
  }

  return Array.from(byKey.values()).sort(
    (a, b) => (Date.parse(b.createdAt) || 0) - (Date.parse(a.createdAt) || 0),
  );
}
