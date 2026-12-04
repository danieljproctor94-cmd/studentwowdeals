import { useMemo } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  Bookmark,
  KeyRound,
  LayoutDashboard,
  LogOut,
  Moon,
  Settings,
  Shield,
  Sun,
} from 'lucide-react';
import { useDeals } from '../hooks/useCloudData';
import { useApp } from '../context/AppContext';
import { DealCard } from '../components/DealCard';

export default function SavedPage() {
  const {
    user,
    isAdmin,
    verifiedEmail,
    savedIds,
    theme,
    toggleTheme,
    sendPasswordReset,
    clearVerification,
  } = useApp();
  const { deals } = useDeals();

  const savedDeals = useMemo(
    () => deals.filter((deal) => savedIds.includes(deal.id)),
    [deals, savedIds],
  );

  const metaFirst = (user?.user_metadata as { first_name?: string } | undefined)?.first_name?.trim();
  const emailPrefix = (verifiedEmail ?? '').split('@')[0] || 'Account';
  const displayName = metaFirst || (isAdmin ? 'Admin' : emailPrefix);
  const avatarInitials = (
    (metaFirst || emailPrefix).replace(/[^a-zA-Z0-9]/g, '').slice(0, 2) || 'SW'
  ).toUpperCase();

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
      {/* Account Settings Card (shown when signed in) */}
      {verifiedEmail && (
        <section className="swd-card-shadow mb-10 rounded-[12px] border border-slate-200/80 bg-white p-6 dark:border-purple-900/50 dark:bg-[#1B1226]">
          <div className="flex flex-col gap-5 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-center gap-4">
              <span className="flex h-14 w-14 shrink-0 items-center justify-center rounded-full bg-[#741FA2] text-lg font-bold text-white shadow-sm">
                {avatarInitials}
              </span>
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="inline-flex items-center gap-1 text-xs font-bold uppercase tracking-wider text-[#741FA2] dark:text-purple-300">
                    <Settings className="h-3.5 w-3.5" />
                    Account Settings
                  </span>
                  {isAdmin && (
                    <span className="inline-flex items-center gap-1 rounded-full bg-[#741FA2] px-2.5 py-0.5 text-[11px] font-bold text-white">
                      <Shield className="h-3 w-3" />
                      Admin
                    </span>
                  )}
                </div>
                <h2 className="mt-0.5 truncate text-xl font-bold text-[#020202] dark:text-white">
                  {displayName}
                </h2>
                <p className="truncate text-sm text-[#3F3F3F] dark:text-slate-300">
                  {verifiedEmail}
                </p>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2.5">
              {user && (
                <Link
                  to="/admin"
                  className="inline-flex items-center gap-1.5 rounded-full bg-[#741FA2] px-4 py-2.5 text-sm font-semibold text-white shadow-xs transition hover:bg-[#54366D]"
                >
                  <LayoutDashboard className="h-4 w-4" />
                  Edit Deals
                </Link>
              )}

              <button
                type="button"
                onClick={toggleTheme}
                className="inline-flex items-center gap-1.5 rounded-full border border-slate-200 bg-white px-4 py-2.5 text-xs font-semibold text-[#181818] transition hover:border-[#741FA2] hover:text-[#741FA2] cursor-pointer dark:border-purple-900/60 dark:bg-[#231833] dark:text-slate-200"
              >
                {theme === 'dark' ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
                {theme === 'dark' ? 'Light Mode' : 'Dark Mode'}
              </button>

              {user && (
                <button
                  type="button"
                  onClick={() => void sendPasswordReset(verifiedEmail)}
                  className="inline-flex items-center gap-1.5 rounded-full border border-slate-200 bg-white px-4 py-2.5 text-xs font-semibold text-[#181818] transition hover:border-[#741FA2] hover:text-[#741FA2] cursor-pointer dark:border-purple-900/60 dark:bg-[#231833] dark:text-slate-200"
                >
                  <KeyRound className="h-4 w-4" />
                  Reset Password
                </button>
              )}

              <button
                type="button"
                onClick={() => void clearVerification()}
                className="inline-flex items-center gap-1.5 rounded-full border border-slate-200 bg-white px-4 py-2.5 text-xs font-semibold text-rose-600 transition hover:border-rose-300 hover:bg-rose-50 cursor-pointer dark:border-purple-900/60 dark:bg-[#231833] dark:text-rose-400"
              >
                <LogOut className="h-4 w-4" />
                Sign Out
              </button>
            </div>
          </div>
        </section>
      )}

      <div className="border-b border-slate-200/80 pb-6 dark:border-purple-900/50">
        <div className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-[#741FA2] dark:text-purple-300">
          <Bookmark className="h-4 w-4" />
          Personal Watchlist
        </div>
        <h1 className="mt-1 text-3xl font-bold text-[#020202] dark:text-white">
          Saved Deals ({savedDeals.length})
        </h1>
        <p className="mt-1 text-sm text-[#3F3F3F] dark:text-slate-300">
          Bookmark offers you want to redeem later. Saved automatically on this device.
        </p>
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
            No saved deals yet
          </h2>
          <p className="mt-1 text-sm text-[#3F3F3F] dark:text-slate-300">
            Tap the bookmark icon on any deal card to keep it handy for checkout.
          </p>
          <Link
            to="/discounts"
            className="mt-6 inline-flex items-center gap-2 rounded-full bg-[#741FA2] px-6 py-2.5 text-sm font-medium text-white transition hover:bg-[#54366D]"
          >
            Browse Deals
            <ArrowRight className="h-4 w-4" />
          </Link>
        </div>
      )}
    </div>
  );
}
