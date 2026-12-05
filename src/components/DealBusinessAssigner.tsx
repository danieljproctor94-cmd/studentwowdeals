import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Briefcase,
  Check,
  Plus,
  Search,
  Shield,
  Store,
  UserPlus,
  X,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { fetchAllUserProfiles, updateUserRoleInCloud } from '../lib/api';
import {
  assignDealToBusiness,
  fetchBusinessAssignments,
  removeBusinessDealAssignment,
  SWD_BUSINESS_PORTAL_EVENT,
} from '../lib/businessPortal';
import type { BusinessDealAssignment, UserProfileRecord } from '../types/deal';

interface DealBusinessAssignerProps {
  dealSlug: string;
  dealKind?: string;
  dealBrand: string;
  dealTitle: string;
  compact?: boolean;
  onChanged?: () => void;
}

export function DealBusinessAssigner({
  dealSlug,
  dealKind = 'local',
  dealBrand,
  dealTitle,
  compact = false,
  onChanged,
}: DealBusinessAssignerProps) {
  const { user, pushToast } = useApp();
  const [users, setUsers] = useState<UserProfileRecord[]>([]);
  const [assignments, setAssignments] = useState<BusinessDealAssignment[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [showAllRoles, setShowAllRoles] = useState(false);
  const [busyUserId, setBusyUserId] = useState<string | null>(null);

  const cleanSlug = dealSlug.trim().toLowerCase();

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const [usersRes, assignRes] = await Promise.all([
        fetchAllUserProfiles(),
        fetchBusinessAssignments(),
      ]);
      setUsers(usersRes.users);
      setAssignments(
        assignRes.assignments.filter((a) => a.dealSlug.toLowerCase() === cleanSlug),
      );
    } finally {
      setLoading(false);
    }
  }, [cleanSlug]);

  useEffect(() => {
    if (!cleanSlug) return;
    void load();
    const onUpdate = () => void load();
    window.addEventListener(SWD_BUSINESS_PORTAL_EVENT, onUpdate);
    return () => window.removeEventListener(SWD_BUSINESS_PORTAL_EVENT, onUpdate);
  }, [cleanSlug, load]);

  const assignedUserIds = useMemo(
    () => new Set(assignments.map((a) => a.businessUserId)),
    [assignments],
  );

  const businessUsersCount = useMemo(
    () => users.filter((u) => u.role === 'business').length,
    [users],
  );

  const candidateUsers = useMemo(() => {
    const q = search.trim().toLowerCase();
    return users
      .filter((u) => {
        if (!showAllRoles && businessUsersCount > 0 && u.role !== 'business') {
          return false;
        }
        if (!q) return true;
        const fullName = `${u.firstName} ${u.lastName}`.toLowerCase();
        return fullName.includes(q) || u.email.toLowerCase().includes(q);
      })
      .sort((a, b) => {
        // Business role users first, then alphabetical
        if (a.role !== b.role) {
          if (a.role === 'business') return -1;
          if (b.role === 'business') return 1;
        }
        return a.email.localeCompare(b.email);
      });
  }, [users, search, showAllRoles, businessUsersCount]);

  const handleAssign = async (targetUser: UserProfileRecord) => {
    if (!cleanSlug) {
      pushToast({
        title: 'Save deal slug first',
        description: 'Enter a brand/slug before assigning a business user.',
        variant: 'info',
      });
      return;
    }

    setBusyUserId(targetUser.id);
    try {
      // If user is currently a student, automatically upgrade them to business so they can log in to /business
      let promoted = false;
      if (targetUser.role === 'student') {
        const roleRes = await updateUserRoleInCloud(targetUser.id, 'business');
        promoted = roleRes.ok;
      }

      const displayName =
        [targetUser.firstName, targetUser.lastName].filter(Boolean).join(' ').trim() ||
        targetUser.email;

      await assignDealToBusiness({
        businessUserId: targetUser.id,
        businessEmail: targetUser.email,
        businessName: displayName,
        dealSlug: cleanSlug,
        dealKind,
        dealBrand: dealBrand || cleanSlug,
        dealTitle: dealTitle || dealBrand || cleanSlug,
        assignedBy: user?.id ?? null,
      });

      await load();
      onChanged?.();

      pushToast({
        title: `Assigned ${displayName} to ${dealBrand || cleanSlug}`,
        description: promoted
          ? 'User was also upgraded to the Business role so they can access /business.'
          : 'They can now manage stats, scan WOW IDs, and request edits for this deal.',
        variant: 'success',
      });
    } finally {
      setBusyUserId(null);
    }
  };

  const handleUnassign = async (businessUserId: string, label: string) => {
    setBusyUserId(businessUserId);
    try {
      await removeBusinessDealAssignment(businessUserId, cleanSlug);
      await load();
      onChanged?.();
      pushToast({
        title: `Unassigned ${label}`,
        description: `Removed from ${dealBrand || cleanSlug}.`,
        variant: 'info',
      });
    } finally {
      setBusyUserId(null);
    }
  };

  return (
    <div
      className={`rounded-xl border border-sky-200/80 bg-sky-50/45 dark:border-sky-900/50 dark:bg-sky-950/20 ${
        compact ? 'p-3.5' : 'p-4'
      }`}
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <Store className="h-4 w-4 text-sky-700 dark:text-sky-300" />
          <p className="text-xs font-bold uppercase tracking-wider text-sky-900 dark:text-sky-200">
            Assigned Business Users ({assignments.length})
          </p>
        </div>
        {businessUsersCount > 0 && (
          <label className="inline-flex items-center gap-1.5 text-[11px] font-medium text-sky-800 cursor-pointer dark:text-sky-300">
            <input
              type="checkbox"
              checked={showAllRoles}
              onChange={(e) => setShowAllRoles(e.target.checked)}
              className="h-3.5 w-3.5 accent-[#741FA2]"
            />
            Show all users
          </label>
        )}
      </div>

      <p className="mt-1 text-[11px] text-slate-600 dark:text-slate-400">
        Assigned business accounts can log in at <code className="font-mono">/business</code> to
        scan student WOW IDs, view stats, and request edits for this deal.
      </p>

      {/* Currently Assigned Chips */}
      {assignments.length > 0 && (
        <div className="mt-3 flex flex-wrap gap-2">
          {assignments.map((a) => {
            const label = a.businessName || a.businessEmail || a.businessUserId;
            return (
              <span
                key={a.businessUserId}
                className="inline-flex items-center gap-1.5 rounded-full border border-sky-300 bg-white px-3 py-1 text-xs font-semibold text-sky-900 shadow-2xs dark:border-sky-800 dark:bg-[#1B1226] dark:text-sky-200"
              >
                <Briefcase className="h-3 w-3 text-sky-600 dark:text-sky-300" />
                <span className="max-w-[200px] truncate">{label}</span>
                {a.businessEmail && a.businessName && a.businessName !== a.businessEmail && (
                  <span className="hidden text-[10px] text-slate-400 sm:inline">
                    ({a.businessEmail})
                  </span>
                )}
                <button
                  type="button"
                  disabled={busyUserId === a.businessUserId}
                  onClick={() => void handleUnassign(a.businessUserId, label)}
                  title={`Remove ${label}`}
                  className="ml-0.5 flex h-4 w-4 items-center justify-center rounded-full text-slate-400 hover:bg-rose-100 hover:text-rose-600 cursor-pointer dark:hover:bg-rose-950/60"
                >
                  <X className="h-3 w-3" />
                </button>
              </span>
            );
          })}
        </div>
      )}

      {/* Searchable User List */}
      <div className="mt-3">
        <div className="relative">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder={
              businessUsersCount > 0 && !showAllRoles
                ? 'Search business accounts by name or email...'
                : 'Search any user by name or email (students auto-upgrade to Business)...'
            }
            className="h-9 w-full rounded-[8px] border border-slate-200 bg-white pl-8 pr-3 text-xs text-[#181818] focus:border-[#741FA2] focus:outline-none dark:border-purple-900/60 dark:bg-[#120B1A] dark:text-white"
          />
        </div>

        <div className="mt-2 max-h-44 divide-y divide-slate-100 overflow-y-auto rounded-[9px] border border-slate-200/80 bg-white dark:divide-purple-900/40 dark:border-purple-900/50 dark:bg-[#1B1226]">
          {loading ? (
            <p className="p-3 text-center text-xs text-slate-400">Loading users...</p>
          ) : candidateUsers.length === 0 ? (
            <div className="p-3 text-center text-xs text-slate-500 dark:text-slate-400">
              {businessUsersCount === 0 ? (
                <span>No registered users found yet.</span>
              ) : (
                <span>
                  No matching business users.{' '}
                  {!showAllRoles && (
                    <button
                      type="button"
                      onClick={() => setShowAllRoles(true)}
                      className="font-semibold text-[#741FA2] hover:underline cursor-pointer dark:text-purple-300"
                    >
                      Show all users
                    </button>
                  )}
                </span>
              )}
            </div>
          ) : (
            candidateUsers.slice(0, 30).map((u) => {
              const isAssigned = assignedUserIds.has(u.id);
              const fullName =
                [u.firstName, u.lastName].filter(Boolean).join(' ').trim() || u.email;
              return (
                <div
                  key={u.id}
                  className="flex items-center justify-between gap-2 px-3 py-2 text-xs"
                >
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-1.5">
                      <span className="truncate font-semibold text-[#020202] dark:text-white">
                        {fullName}
                      </span>
                      <span
                        className={`inline-flex shrink-0 items-center gap-0.5 rounded-full px-1.5 py-0.5 text-[9px] font-bold uppercase ${
                          u.role === 'business'
                            ? 'bg-sky-100 text-sky-800 dark:bg-sky-950/60 dark:text-sky-300'
                            : u.role === 'admin'
                              ? 'bg-[#741FA2] text-white'
                              : 'bg-slate-100 text-slate-600 dark:bg-purple-950 dark:text-slate-300'
                        }`}
                      >
                        {u.role === 'admin' && <Shield className="h-2.5 w-2.5" />}
                        {u.role}
                      </span>
                    </div>
                    <p className="truncate text-[11px] text-slate-500 dark:text-slate-400">
                      {u.email}
                    </p>
                  </div>

                  {isAssigned ? (
                    <span className="inline-flex shrink-0 items-center gap-1 rounded-full bg-emerald-50 px-2.5 py-1 text-[11px] font-bold text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300">
                      <Check className="h-3 w-3" />
                      Assigned
                    </span>
                  ) : (
                    <button
                      type="button"
                      disabled={busyUserId === u.id}
                      onClick={() => void handleAssign(u)}
                      className="inline-flex shrink-0 items-center gap-1 rounded-full bg-[#741FA2] px-3 py-1 text-[11px] font-bold text-white transition hover:bg-[#54366D] disabled:opacity-50 cursor-pointer"
                    >
                      {u.role === 'student' ? (
                        <>
                          <UserPlus className="h-3 w-3" />
                          Promote &amp; Assign
                        </>
                      ) : (
                        <>
                          <Plus className="h-3 w-3" />
                          Assign
                        </>
                      )}
                    </button>
                  )}
                </div>
              );
            })
          )}
        </div>
      </div>
    </div>
  );
}
