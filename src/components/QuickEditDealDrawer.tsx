import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  CheckCircle2,
  ExternalLink,
  Globe,
  Image as ImageIcon,
  Lock,
  MapPin,
  Pencil,
  Sparkles,
  Tag,
  X,
} from 'lucide-react';
import { CATEGORIES } from '../data/deals';
import { useApp } from '../context/AppContext';
import { invalidateDealsCache, upsertDealInCloud } from '../lib/api';
import {
  adminRecordToDeal,
  DEAL_URL_SECTIONS,
  getDealPathForKind,
  getDealSectionMeta,
  notifyDealsUpdated,
  saveLocalDealOverride,
  type AdminDealRecord,
  type DealKind,
} from '../lib/dealOverrides';
import { CountryFlag } from './CountryFlag';
import { ThemedSelect } from './ThemedSelect';
import { DealBusinessAssigner } from './DealBusinessAssigner';
import type { CategoryId } from '../types/deal';

interface QuickEditDealDrawerProps {
  open: boolean;
  initialRecord: AdminDealRecord;
  onClose: () => void;
  onSaved?: (savedRecord: AdminDealRecord, newPath: string) => void;
}

export function QuickEditDealDrawer({
  open,
  initialRecord,
  onClose,
  onSaved,
}: QuickEditDealDrawerProps) {
  const { pushToast } = useApp();
  const [draft, setDraft] = useState<AdminDealRecord>(initialRecord);
  const [highlightsText, setHighlightsText] = useState('');
  const [termsText, setTermsText] = useState('');
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!open) return;
    setDraft(initialRecord);
    setHighlightsText((initialRecord.highlights ?? []).join('\n'));
    setTermsText((initialRecord.terms ?? []).join('\n'));
  }, [open, initialRecord]);

  useEffect(() => {
    if (!open) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [open, onClose]);

  if (!open) return null;

  const selectedSection = getDealSectionMeta(draft.kind);

  const handleKindChange = (nextKind: DealKind) => {
    const nextSection = getDealSectionMeta(nextKind);
    setDraft((prev) => ({
      ...prev,
      kind: nextKind,
      type: nextKind === 'local' ? 'local' : prev.type === 'local' ? 'code' : prev.type,
      location:
        nextKind !== 'local' && nextSection.countryName && !prev.location
          ? nextSection.countryName
          : prev.location,
    }));
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!draft.brand.trim() || !draft.title.trim()) {
      pushToast({
        title: 'Brand and Title required',
        description: 'Please enter both a brand name and deal title.',
        variant: 'info',
      });
      return;
    }

    setSaving(true);
    const cleanedHighlights = highlightsText
      .split(/\r?\n/)
      .map((s) => s.trim())
      .filter(Boolean);
    const cleanedTerms = termsText
      .split(/\r?\n/)
      .map((s) => s.trim())
      .filter(Boolean);

    const pctMatch = draft.discountBadge.match(/(\d+)/);
    const parsedDiscountValue = pctMatch
      ? Number(pctMatch[1])
      : Number.isFinite(draft.discountValue)
        ? draft.discountValue
        : 15;

    const updatedRecord: AdminDealRecord = {
      ...draft,
      brand: draft.brand.trim(),
      title: draft.title.trim(),
      subtitle: draft.subtitle.trim(),
      discountBadge: draft.discountBadge.trim() || 'Student Deal',
      discountValue: parsedDiscountValue,
      code: draft.code?.trim() || undefined,
      url: draft.url.trim() || getDealPathForKind(draft.kind, draft.slug),
      location: draft.location?.trim() || undefined,
      logoUrl: draft.logoUrl?.trim() || undefined,
      coverUrl: draft.coverUrl?.trim() || undefined,
      highlights: cleanedHighlights,
      terms: cleanedTerms,
      updatedAt: new Date().toISOString(),
    };

    // 1. Apply locally immediately so the page updates on the fly
    saveLocalDealOverride(updatedRecord);
    invalidateDealsCache();

    // 2. Persist globally to Supabase Cloud
    const cloudDeal = adminRecordToDeal(updatedRecord);
    const cloudRes = await upsertDealInCloud(cloudDeal);
    notifyDealsUpdated();

    setSaving(false);

    if (cloudRes.ok) {
      pushToast({
        title: 'Deal saved live!',
        description: `${updatedRecord.brand} updated in Supabase Cloud & on this page.`,
        variant: 'success',
      });
    } else {
      pushToast({
        title: 'Saved locally on this device',
        description: cloudRes.error
          ? `Cloud sync note: ${cloudRes.error}`
          : 'Run Cloud SQL in /admin to enable global Supabase writes.',
        variant: 'info',
      });
    }

    const nextPath = getDealPathForKind(updatedRecord.kind, updatedRecord.slug);
    onSaved?.(updatedRecord, nextPath);
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end bg-slate-950/55 backdrop-blur-xs"
      onClick={onClose}
    >
      <aside
        role="dialog"
        aria-modal="true"
        aria-label="Quick edit deal"
        onClick={(e) => e.stopPropagation()}
        className="flex h-full w-full max-w-xl flex-col bg-white shadow-2xl dark:bg-[#1B1226]"
      >
        {/* Sticky Drawer Header */}
        <div className="flex items-center justify-between gap-3 border-b border-slate-100 bg-[#FAF7FC] px-6 py-4 dark:border-purple-900/50 dark:bg-[#140E1D]">
          <div className="min-w-0">
            <p className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-[#741FA2] dark:text-purple-300">
              <Pencil className="h-3.5 w-3.5" />
              Admin Quick Edit
            </p>
            <h2 className="mt-0.5 truncate text-lg font-bold text-[#020202] dark:text-white">
              {draft.brand || 'Edit Deal'}
            </h2>
          </div>

          <div className="flex items-center gap-2">
            <Link
              to="/admin"
              className="hidden items-center gap-1 rounded-full border border-[#741FA2]/25 bg-white px-3 py-1.5 text-xs font-semibold text-[#741FA2] transition hover:bg-[#741FA2] hover:text-white sm:inline-flex dark:border-purple-800 dark:bg-[#1B1226] dark:text-purple-200"
            >
              <span>Full Admin</span>
              <ExternalLink className="h-3 w-3" />
            </Link>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close quick editor"
              className="flex h-9 w-9 items-center justify-center rounded-full border border-slate-200 bg-white text-slate-500 transition hover:border-[#741FA2] hover:text-[#741FA2] cursor-pointer dark:border-purple-900/60 dark:bg-[#1B1226] dark:text-slate-300"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>

        {/* Scrollable Form Body */}
        <form onSubmit={handleSave} className="flex flex-1 flex-col overflow-hidden">
          <div className="flex-1 space-y-4 overflow-y-auto px-6 py-5">
            {/* Brand & Discount Badge */}
            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-[#181818] dark:text-slate-300">
                  Brand Name *
                </label>
                <input
                  type="text"
                  required
                  value={draft.brand}
                  onChange={(e) => setDraft({ ...draft, brand: e.target.value })}
                  className="mt-1.5 h-10 w-full rounded-[9px] border border-slate-200 bg-[#FAFAFA] px-3.5 text-sm text-[#181818] focus:border-[#741FA2] focus:bg-white focus:outline-none dark:border-purple-900/60 dark:bg-[#120B1A] dark:text-white"
                />
              </div>
              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-[#181818] dark:text-slate-300">
                  Discount Badge *
                </label>
                <input
                  type="text"
                  required
                  value={draft.discountBadge}
                  onChange={(e) => setDraft({ ...draft, discountBadge: e.target.value })}
                  placeholder="e.g. 20% Off, $10 Meal"
                  className="mt-1.5 h-10 w-full rounded-[9px] border border-slate-200 bg-[#FAFAFA] px-3.5 text-sm text-[#181818] focus:border-[#741FA2] focus:bg-white focus:outline-none dark:border-purple-900/60 dark:bg-[#120B1A] dark:text-white"
                />
              </div>
            </div>

            {/* Title & Subtitle */}
            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-[#181818] dark:text-slate-300">
                Deal Title *
              </label>
              <input
                type="text"
                required
                value={draft.title}
                onChange={(e) => setDraft({ ...draft, title: e.target.value })}
                className="mt-1.5 h-10 w-full rounded-[9px] border border-slate-200 bg-[#FAFAFA] px-3.5 text-sm text-[#181818] focus:border-[#741FA2] focus:bg-white focus:outline-none dark:border-purple-900/60 dark:bg-[#120B1A] dark:text-white"
              />
            </div>

            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-[#181818] dark:text-slate-300">
                Subtitle / Summary
              </label>
              <textarea
                rows={2}
                value={draft.subtitle}
                onChange={(e) => setDraft({ ...draft, subtitle: e.target.value })}
                className="mt-1.5 w-full rounded-[9px] border border-slate-200 bg-[#FAFAFA] p-3 text-sm text-[#181818] focus:border-[#741FA2] focus:bg-white focus:outline-none dark:border-purple-900/60 dark:bg-[#120B1A] dark:text-white"
              />
            </div>

            {/* Promo Code & Outbound URL */}
            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-[#181818] dark:text-slate-300">
                  Promo Code
                </label>
                <input
                  type="text"
                  value={draft.code ?? ''}
                  onChange={(e) => setDraft({ ...draft, code: e.target.value })}
                  placeholder="Leave blank for in-store / auto"
                  className="mt-1.5 h-10 w-full rounded-[9px] border border-slate-200 bg-[#FAFAFA] px-3.5 font-mono text-sm text-[#181818] focus:border-[#741FA2] focus:bg-white focus:outline-none dark:border-purple-900/60 dark:bg-[#120B1A] dark:text-white"
                />
              </div>
              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-[#181818] dark:text-slate-300">
                  Partner / Affiliate URL
                </label>
                <input
                  type="text"
                  value={draft.url}
                  onChange={(e) => setDraft({ ...draft, url: e.target.value })}
                  placeholder="https://brand.com/student"
                  className="mt-1.5 h-10 w-full rounded-[9px] border border-slate-200 bg-[#FAFAFA] px-3.5 text-sm text-[#181818] focus:border-[#741FA2] focus:bg-white focus:outline-none dark:border-purple-900/60 dark:bg-[#120B1A] dark:text-white"
                />
              </div>
            </div>

            {/* Category & URL Section */}
            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-[#181818] dark:text-slate-300">
                  Category
                </label>
                <div className="mt-1.5">
                  <ThemedSelect
                    ariaLabel="Deal category"
                    value={draft.category}
                    onChange={(val) => setDraft({ ...draft, category: val as CategoryId })}
                    size="sm"
                    leftIcon={<Tag className="h-3.5 w-3.5" />}
                    options={CATEGORIES.map((c) => ({ value: c.id, label: c.name }))}
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-[#181818] dark:text-slate-300">
                  URL Section / Country
                </label>
                <div className="mt-1.5">
                  <ThemedSelect
                    ariaLabel="URL section or country"
                    value={draft.kind}
                    onChange={(val) => handleKindChange(val as DealKind)}
                    size="sm"
                    leftIcon={
                      selectedSection.countryFlagCode ? (
                        <CountryFlag code={selectedSection.countryFlagCode} className="h-4 w-4" />
                      ) : draft.kind === 'local' ? (
                        <MapPin className="h-3.5 w-3.5" />
                      ) : (
                        <Globe className="h-3.5 w-3.5" />
                      )
                    }
                    options={DEAL_URL_SECTIONS.map((s) => ({
                      value: s.kind,
                      label: s.label,
                      icon: s.countryFlagCode ? (
                        <CountryFlag code={s.countryFlagCode} className="h-4 w-4" />
                      ) : s.kind === 'local' ? (
                        <MapPin className="h-3.5 w-3.5 text-[#741FA2]" />
                      ) : (
                        <Globe className="h-3.5 w-3.5 text-slate-400" />
                      ),
                    }))}
                  />
                </div>
              </div>
            </div>

            {/* Location / Map Suburb */}
            <div>
              <label className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-[#181818] dark:text-slate-300">
                <MapPin className="h-3.5 w-3.5 text-[#741FA2]" />
                Location / Map Address
              </label>
              <input
                type="text"
                value={draft.location ?? ''}
                onChange={(e) => setDraft({ ...draft, location: e.target.value })}
                placeholder="e.g. Maroochydore, QLD (auto-updates Google Map)"
                className="mt-1.5 h-10 w-full rounded-[9px] border border-slate-200 bg-[#FAFAFA] px-3.5 text-sm text-[#181818] focus:border-[#741FA2] focus:bg-white focus:outline-none dark:border-purple-900/60 dark:bg-[#120B1A] dark:text-white"
              />
            </div>

            {/* Logo & Cover URLs */}
            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-[#181818] dark:text-slate-300">
                  <ImageIcon className="h-3.5 w-3.5 text-[#741FA2]" />
                  Logo Image URL
                </label>
                <input
                  type="text"
                  value={draft.logoUrl ?? ''}
                  onChange={(e) => setDraft({ ...draft, logoUrl: e.target.value })}
                  placeholder="/images/logo-... or https://..."
                  className="mt-1.5 h-10 w-full rounded-[9px] border border-slate-200 bg-[#FAFAFA] px-3.5 text-xs text-[#181818] focus:border-[#741FA2] focus:bg-white focus:outline-none dark:border-purple-900/60 dark:bg-[#120B1A] dark:text-white"
                />
              </div>
              <div>
                <label className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-[#181818] dark:text-slate-300">
                  <ImageIcon className="h-3.5 w-3.5 text-[#741FA2]" />
                  Cover Banner URL
                </label>
                <input
                  type="text"
                  value={draft.coverUrl ?? ''}
                  onChange={(e) => setDraft({ ...draft, coverUrl: e.target.value })}
                  placeholder="/images/feat-... or https://..."
                  className="mt-1.5 h-10 w-full rounded-[9px] border border-slate-200 bg-[#FAFAFA] px-3.5 text-xs text-[#181818] focus:border-[#741FA2] focus:bg-white focus:outline-none dark:border-purple-900/60 dark:bg-[#120B1A] dark:text-white"
                />
              </div>
            </div>

            {/* Featured Flags */}
            <div className="flex flex-wrap gap-4 rounded-[10px] border border-slate-100 bg-[#FAF7FC] px-4 py-3 dark:border-purple-900/50 dark:bg-[#140E1D]">
              <label className="inline-flex items-center gap-2 text-xs font-semibold text-[#181818] cursor-pointer dark:text-slate-200">
                <input
                  type="checkbox"
                  checked={draft.featuredCode}
                  onChange={(e) => setDraft({ ...draft, featuredCode: e.target.checked })}
                  className="h-4 w-4 accent-[#741FA2]"
                />
                <Sparkles className="h-3.5 w-3.5 text-[#741FA2]" />
                Featured Online
              </label>
              <label className="inline-flex items-center gap-2 text-xs font-semibold text-[#181818] cursor-pointer dark:text-slate-200">
                <input
                  type="checkbox"
                  checked={draft.featuredLocal}
                  onChange={(e) => setDraft({ ...draft, featuredLocal: e.target.checked })}
                  className="h-4 w-4 accent-[#741FA2]"
                />
                Featured Local
              </label>
              <label className="inline-flex items-center gap-2 text-xs font-semibold text-[#181818] cursor-pointer dark:text-slate-200">
                <input
                  type="checkbox"
                  checked={draft.trending}
                  onChange={(e) => setDraft({ ...draft, trending: e.target.checked })}
                  className="h-4 w-4 accent-[#741FA2]"
                />
                Trending
              </label>
              <label className="inline-flex items-center gap-2 text-xs font-semibold text-[#741FA2] cursor-pointer dark:text-purple-200">
                <input
                  type="checkbox"
                  checked={draft.requiresVerification}
                  onChange={(e) =>
                    setDraft({ ...draft, requiresVerification: e.target.checked })
                  }
                  className="h-4 w-4 accent-[#741FA2]"
                />
                <Lock className="h-3.5 w-3.5" />
                Verified Students Only
              </label>
            </div>

            {/* Highlights & Terms */}
            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-[#181818] dark:text-slate-300">
                  Highlights <span className="font-normal text-slate-400">(1 per line)</span>
                </label>
                <textarea
                  rows={3}
                  value={highlightsText}
                  onChange={(e) => setHighlightsText(e.target.value)}
                  placeholder="Verified student offer&#10;Instant checkout discount"
                  className="mt-1.5 w-full rounded-[9px] border border-slate-200 bg-[#FAFAFA] p-3 text-xs text-[#181818] focus:border-[#741FA2] focus:bg-white focus:outline-none dark:border-purple-900/60 dark:bg-[#120B1A] dark:text-white"
                />
              </div>
              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-[#181818] dark:text-slate-300">
                  Terms &amp; Eligibility <span className="font-normal text-slate-400">(1 per line)</span>
                </label>
                <textarea
                  rows={3}
                  value={termsText}
                  onChange={(e) => setTermsText(e.target.value)}
                  placeholder="Valid for verified students&#10;Excludes gift cards"
                  className="mt-1.5 w-full rounded-[9px] border border-slate-200 bg-[#FAFAFA] p-3 text-xs text-[#181818] focus:border-[#741FA2] focus:bg-white focus:outline-none dark:border-purple-900/60 dark:bg-[#120B1A] dark:text-white"
                />
              </div>
            </div>

            {/* Assign Business Users */}
            <DealBusinessAssigner
              dealSlug={draft.slug}
              dealKind={draft.kind}
              dealBrand={draft.brand}
              dealTitle={draft.title}
              compact
            />
          </div>

          {/* Sticky Footer */}
          <div className="flex items-center justify-between gap-3 border-t border-slate-100 bg-white px-6 py-4 dark:border-purple-900/50 dark:bg-[#1B1226]">
            <button
              type="button"
              onClick={onClose}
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
              {saving ? 'Saving...' : 'Save Changes'}
            </button>
          </div>
        </form>
      </aside>
    </div>
  );
}
