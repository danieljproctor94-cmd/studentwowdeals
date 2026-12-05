import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  Bookmark,
  Briefcase,
  Check,
  GraduationCap,
  KeyRound,
  LayoutDashboard,
  LogOut,
  Moon,
  Pencil,
  Settings,
  Shield,
  Sun,
  X,
} from 'lucide-react';
import { useCatalogDeals } from '../hooks/useCloudData';
import { useApp } from '../context/AppContext';
import { useLocale } from '../hooks/useLocale';
import { DealCard } from '../components/DealCard';
import { CountryFlag } from '../components/CountryFlag';
import { ThemedSelect } from '../components/ThemedSelect';
import { supabase } from '../lib/supabase';
import { upsertUserProfile } from '../lib/api';
import { resolveSavedDeals } from '../lib/savedDeals';

const PROFILE_COUNTRIES = [
  { code: 'AU', name: 'Australia' },
  { code: 'NZ', name: 'New Zealand' },
  { code: 'GB', name: 'United Kingdom' },
  { code: 'US', name: 'United States' },
  { code: 'CA', name: 'Canada' },
  { code: 'DK', name: 'Denmark' },
  { code: 'ES', name: 'Spain' },
  { code: 'FR', name: 'France' },
  { code: 'TH', name: 'Thailand' },
  { code: 'PL', name: 'Poland' },
  { code: 'OTHER', name: 'Other' },
];

export default function SavedPage() {
  const {
    user,
    userRole,
    isAdmin,
    verifiedEmail,
    studentEmail,
    isStudentVerified,
    savedIds,
    clearSavedDeals,
    theme,
    toggleTheme,
    sendPasswordReset,
    clearVerification,
    pushToast,
  } = useApp();
  const { l, t } = useLocale();
  const { entries: catalogEntries, deals } = useCatalogDeals();

  const meta = (user?.user_metadata ?? {}) as {
    first_name?: string;
    last_name?: string;
    country?: string;
  };

  const [editingProfile, setEditingProfile] = useState(false);
  const [firstName, setFirstName] = useState(meta.first_name ?? '');
  const [lastName, setLastName] = useState(meta.last_name ?? '');
  const [country, setCountry] = useState(meta.country ?? 'Australia');
  const [savingProfile, setSavingProfile] = useState(false);

  useEffect(() => {
    setFirstName(meta.first_name ?? '');
    setLastName(meta.last_name ?? '');
    setCountry(meta.country ?? 'Australia');
  }, [meta.first_name, meta.last_name, meta.country]);

  const savedDeals = useMemo(
    () => resolveSavedDeals(savedIds, deals, catalogEntries),
    [savedIds, deals, catalogEntries],
  );

  const emailPrefix = (verifiedEmail ?? '').split('@')[0] || 'Account';
  const fullName = [firstName.trim(), lastName.trim()].filter(Boolean).join(' ');
  const displayName = fullName || (isAdmin ? 'Admin' : emailPrefix);
  const avatarInitials = (() => {
    const f = firstName.trim();
    const l = lastName.trim();
    if (f && l) return `${f[0]}${l[0]}`.toUpperCase();
    if (f) return f.slice(0, 2).toUpperCase();
    return (emailPrefix.replace(/[^a-zA-Z0-9]/g, '').slice(0, 2) || 'SW').toUpperCase();
  })();

  const selectedFlagCode =
    PROFILE_COUNTRIES.find((c) => c.name === country)?.code ?? 'AU';

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user || !verifiedEmail) return;
    setSavingProfile(true);
    try {
      const { error } = await supabase.auth.updateUser({
        data: {
          first_name: firstName.trim(),
          last_name: lastName.trim(),
          country,
        },
      });
      if (error) throw error;

      await upsertUserProfile({
        id: user.id,
        firstName: firstName.trim(),
        lastName: lastName.trim(),
        email: verifiedEmail,
        country,
      }).catch(() => {});

      setEditingProfile(false);
      pushToast({
        title: 'Profile updated!',
        description: 'Your name and preferences have been saved.',
        variant: 'success',
      });
    } catch (err) {
      pushToast({
        title: 'Unable to update profile',
        description: err instanceof Error ? err.message : 'Please try again.',
        variant: 'warning',
      });
    } finally {
      setSavingProfile(false);
    }
  };

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
      {/* User Profile & Account Settings Card (for ALL signed-in users) */}
      {verifiedEmail && (
        <section className="swd-card-shadow mb-10 rounded-[12px] border border-slate-200/80 bg-white p-6 dark:border-purple-900/50 dark:bg-[#1B1226]">
          <div className="flex flex-col gap-5 lg:flex-row lg:items-center lg:justify-between">
            <div className="flex items-center gap-4">
              <span className="relative flex h-14 w-14 shrink-0 items-center justify-center rounded-full bg-[#741FA2] text-lg font-bold text-white shadow-sm">
                {avatarInitials}
                <span
                  className={`absolute bottom-0 right-0 h-3.5 w-3.5 rounded-full ring-2 ring-white dark:ring-[#1B1226] ${
                    isAdmin ? 'bg-[#00E5FF]' : 'bg-emerald-400'
                  }`}
                />
              </span>
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="inline-flex items-center gap-1 text-xs font-bold uppercase tracking-wider text-[#741FA2] dark:text-purple-300">
                    <Settings className="h-3.5 w-3.5" />
                    {t('My Profile & Settings', 'Mój profil i ustawienia')}
                  </span>
                  {isAdmin || userRole === 'admin' ? (
                    <span className="inline-flex items-center gap-1 rounded-full bg-[#741FA2] px-2.5 py-0.5 text-[11px] font-bold text-white">
                      <Shield className="h-3 w-3" />
                      Admin
                    </span>
                  ) : userRole === 'business' ? (
                    <span className="inline-flex items-center gap-1 rounded-full bg-sky-100 px-2.5 py-0.5 text-[11px] font-bold text-sky-800 dark:bg-sky-950/60 dark:text-sky-300">
                      <Briefcase className="h-3 w-3" />
                      {t('Business', 'Partner')}
                    </span>
                  ) : isStudentVerified ? (
                    <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2.5 py-0.5 text-[11px] font-bold text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300">
                      <GraduationCap className="h-3 w-3" />
                      {t('Verified Student', 'Zweryfikowany student')}
                    </span>
                  ) : (
                    <Link
                      to={l('/verify')}
                      className="inline-flex items-center gap-1 rounded-full bg-amber-100 px-2.5 py-0.5 text-[11px] font-bold text-amber-800 hover:bg-amber-200 dark:bg-amber-950/60 dark:text-amber-300"
                    >
                      <GraduationCap className="h-3 w-3" />
                      {t('Not Verified · Verify Now', 'Niezweryfikowane · Zweryfikuj')}
                    </Link>
                  )}
                </div>
                <h2 className="mt-0.5 truncate text-xl font-bold text-[#020202] dark:text-white">
                  {displayName}
                </h2>
                <p className="truncate text-sm text-[#3F3F3F] dark:text-slate-300">
                  {verifiedEmail}
                  {studentEmail && studentEmail !== verifiedEmail ? ` · ${studentEmail}` : ''}
                  {country ? ` · ${country}` : ''}
                </p>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2.5">
              <Link
                to={l('/student-portal')}
                className="inline-flex items-center gap-1.5 rounded-full bg-[#741FA2] px-4 py-2.5 text-xs font-semibold text-white shadow-xs transition hover:bg-[#54366D]"
              >
                <GraduationCap className="h-4 w-4 text-[#00E5FF]" />
                {t('Student Portal', 'Panel Studenta')}
              </Link>

              {isAdmin && (
                <Link
                  to="/admin"
                  className="inline-flex items-center gap-1.5 rounded-full border border-[#741FA2]/35 bg-[#741FA2]/10 px-4 py-2.5 text-xs font-semibold text-[#741FA2] shadow-xs transition hover:bg-[#741FA2] hover:text-white dark:border-purple-500/40 dark:bg-purple-500/20 dark:text-purple-200"
                >
                  <LayoutDashboard className="h-4 w-4" />
                  Edit Deals
                </Link>
              )}

              {user && (
                <button
                  type="button"
                  onClick={() => setEditingProfile((prev) => !prev)}
                  className="inline-flex items-center gap-1.5 rounded-full border border-[#741FA2]/30 bg-[#741FA2]/5 px-4 py-2.5 text-xs font-semibold text-[#741FA2] transition hover:bg-[#741FA2]/12 cursor-pointer dark:border-purple-500/40 dark:bg-purple-500/15 dark:text-purple-200"
                >
                  {editingProfile ? <X className="h-4 w-4" /> : <Pencil className="h-4 w-4" />}
                  {editingProfile ? t('Cancel Edit', 'Anuluj edycję') : t('Edit Profile', 'Edytuj profil')}
                </button>
              )}

              <button
                type="button"
                onClick={toggleTheme}
                className="inline-flex items-center gap-1.5 rounded-full border border-slate-200 bg-white px-4 py-2.5 text-xs font-semibold text-[#181818] transition hover:border-[#741FA2] hover:text-[#741FA2] cursor-pointer dark:border-purple-900/60 dark:bg-[#231833] dark:text-slate-200"
              >
                {theme === 'dark' ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
                {theme === 'dark' ? t('Light Mode', 'Tryb jasny') : t('Dark Mode', 'Tryb ciemny')}
              </button>

              {user && (
                <button
                  type="button"
                  onClick={() => void sendPasswordReset(verifiedEmail)}
                  className="inline-flex items-center gap-1.5 rounded-full border border-slate-200 bg-white px-4 py-2.5 text-xs font-semibold text-[#181818] transition hover:border-[#741FA2] hover:text-[#741FA2] cursor-pointer dark:border-purple-900/60 dark:bg-[#231833] dark:text-slate-200"
                >
                  <KeyRound className="h-4 w-4" />
                  {t('Reset Password', 'Zmień hasło')}
                </button>
              )}

              <button
                type="button"
                onClick={() => void clearVerification()}
                className="inline-flex items-center gap-1.5 rounded-full border border-slate-200 bg-white px-4 py-2.5 text-xs font-semibold text-rose-600 transition hover:border-rose-300 hover:bg-rose-50 cursor-pointer dark:border-purple-900/60 dark:bg-[#231833] dark:text-rose-400"
              >
                <LogOut className="h-4 w-4" />
                {t('Sign Out', 'Wyloguj się')}
              </button>
            </div>
          </div>

          {!isStudentVerified && !isAdmin && (
            <div className="mt-5 flex flex-wrap items-center justify-between gap-3 rounded-[10px] border border-amber-300/80 bg-amber-50/90 px-4 py-3 text-xs text-amber-950 dark:border-amber-700/60 dark:bg-amber-950/35 dark:text-amber-100">
              <div>
                <p className="font-bold">
                  {t('Account Status: Not Verified', 'Status konta: Niezweryfikowane')}
                </p>
                <p className="mt-0.5 text-amber-900/90 dark:text-amber-200/90">
                  {t(
                    'Enter your official student education email and complete 2-step email verification to unlock exclusive login deals.',
                    'Podaj swój uczelniany adres e-mail i dokończ weryfikację, aby odblokować ekskluzywne kody studenckie.',
                  )}
                </p>
              </div>
              <Link
                to={l('/verify')}
                className="inline-flex shrink-0 items-center gap-1.5 rounded-full bg-amber-600 px-4 py-2 text-xs font-bold text-white transition hover:bg-amber-700"
              >
                {t('Verify Student Email', 'Zweryfikuj e-mail studenta')}
                <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            </div>
          )}

          {/* Inline Profile Editor for All Logged-In Users */}
          {editingProfile && user && (
            <form
              onSubmit={(e) => void handleSaveProfile(e)}
              className="mt-6 grid gap-4 border-t border-slate-100 pt-5 sm:grid-cols-3 dark:border-purple-900/50"
            >
              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-slate-600 dark:text-slate-300">
                  First Name
                </label>
                <input
                  type="text"
                  value={firstName}
                  onChange={(e) => setFirstName(e.target.value)}
                  placeholder="Alex"
                  className="mt-1.5 h-10 w-full rounded-[10px] border border-[#A2A2A2]/35 bg-[#FAFAFA] px-3 text-sm text-[#181818] focus:border-[#741FA2] focus:bg-white focus:outline-none dark:border-purple-900/60 dark:bg-[#120B1A] dark:text-white"
                />
              </div>

              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-slate-600 dark:text-slate-300">
                  Last Name
                </label>
                <input
                  type="text"
                  value={lastName}
                  onChange={(e) => setLastName(e.target.value)}
                  placeholder="Taylor"
                  className="mt-1.5 h-10 w-full rounded-[10px] border border-[#A2A2A2]/35 bg-[#FAFAFA] px-3 text-sm text-[#181818] focus:border-[#741FA2] focus:bg-white focus:outline-none dark:border-purple-900/60 dark:bg-[#120B1A] dark:text-white"
                />
              </div>

              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-slate-600 dark:text-slate-300">
                  Country
                </label>
                <ThemedSelect
                  ariaLabel="Profile country"
                  value={country}
                  onChange={setCountry}
                  variant="field"
                  size="sm"
                  className="mt-1.5"
                  leftIcon={<CountryFlag code={selectedFlagCode} className="h-4 w-4" />}
                  options={PROFILE_COUNTRIES.map((c) => ({
                    value: c.name,
                    label: c.name,
                    icon: <CountryFlag code={c.code} className="h-4 w-4" />,
                  }))}
                />
              </div>

              <div className="flex justify-end gap-2 sm:col-span-3">
                <button
                  type="button"
                  onClick={() => setEditingProfile(false)}
                  className="rounded-full border border-slate-200 px-4 py-2 text-xs font-semibold text-[#181818] cursor-pointer dark:border-purple-900/60 dark:text-slate-200"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={savingProfile}
                  className="inline-flex items-center gap-1.5 rounded-full bg-[#741FA2] px-5 py-2 text-xs font-semibold text-white shadow-xs transition hover:bg-[#54366D] disabled:opacity-60 cursor-pointer"
                >
                  <Check className="h-3.5 w-3.5" />
                  {savingProfile ? 'Saving...' : 'Save Profile'}
                </button>
              </div>
            </form>
          )}
        </section>
      )}

      <div className="flex flex-col gap-3 border-b border-slate-200/80 pb-6 sm:flex-row sm:items-end sm:justify-between dark:border-purple-900/50">
        <div>
          <div className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-[#741FA2] dark:text-purple-300">
            <Bookmark className="h-4 w-4" />
            {t('Personal Watchlist', 'Twoja lista okazji')}
          </div>
          <h1 className="mt-1 text-3xl font-bold text-[#020202] dark:text-white">
            {t('Saved Deals', 'Zapisane okazje')} ({savedDeals.length})
          </h1>
          <p className="mt-1 text-sm text-[#3F3F3F] dark:text-slate-300">
            {t(
              'Bookmark offers you want to redeem later. Saved automatically on this device.',
              'Zapisuj zniżki, z których chcesz skorzystać później.',
            )}
          </p>
        </div>

        {savedDeals.length > 0 && (
          <button
            type="button"
            onClick={clearSavedDeals}
            className="inline-flex shrink-0 items-center gap-1.5 self-start rounded-full border border-slate-200 bg-white px-4 py-2 text-xs font-semibold text-slate-600 transition hover:border-rose-300 hover:bg-rose-50 hover:text-rose-600 cursor-pointer sm:self-auto dark:border-purple-900/60 dark:bg-[#231833] dark:text-slate-300"
          >
            <X className="h-3.5 w-3.5" />
            {t('Clear All', 'Wyczyść wszystkie')}
          </button>
        )}
      </div>

      {savedDeals.length > 0 ? (
        <div className="mt-7 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {savedDeals.map((deal) => (
            <DealCard key={deal.id} deal={deal} />
          ))}
        </div>
      ) : (
        <div className="swd-card-shadow mt-10 rounded-[9px] bg-white p-12 text-center dark:border dark:border-purple-900/50 dark:bg-[#1B1226]">
          <Bookmark className="mx-auto h-10 w-10 text-[#741FA2]/40" />
          <h2 className="mt-4 text-lg font-bold text-[#020202] dark:text-white">
            {t('No saved deals yet', 'Brak zapisanych okazji')}
          </h2>
          <p className="mt-1 text-sm text-[#3F3F3F] dark:text-slate-300">
            {t(
              'Tap the bookmark icon on any deal card to keep it handy for checkout.',
              'Kliknij ikonę zakładki przy wybranej ofercie, aby mieć ją zawsze pod ręką.',
            )}
          </p>
          <Link
            to={l('/discounts')}
            className="mt-6 inline-flex items-center gap-2 rounded-full bg-[#741FA2] px-6 py-2.5 text-sm font-medium text-white transition hover:bg-[#54366D]"
          >
            {t('Browse Deals', 'Przeglądaj zniżki')}
            <ArrowRight className="h-4 w-4" />
          </Link>
        </div>
      )}
    </div>
  );
}
