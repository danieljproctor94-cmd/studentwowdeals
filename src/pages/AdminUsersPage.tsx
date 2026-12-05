import { useCallback, useDeferredValue, useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  AlertTriangle,
  ArrowRight,
  Briefcase,
  Check,
  CheckCircle2,
  Clock,
  Cloud,
  Copy,
  Database,
  GraduationCap,
  Kanban,
  LayoutDashboard,
  Lock,
  Mail,
  Plus,
  QrCode,
  RefreshCw,
  Search,
  Shield,
  Store,
  Trash2,
  Users,
  X,
  XCircle,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { useCatalogDeals } from '../hooks/useCloudData';
import {
  fetchAllUserProfiles,
  fetchIsCurrentUserAdmin,
  updateUserRoleInCloud,
} from '../lib/api';
import {
  assignDealToBusiness,
  fetchBusinessAssignments,
  removeBusinessDealAssignment,
} from '../lib/businessPortal';
import { getInstitutionFromEmail, isEducationEmail } from '../lib/studentEmail';
import { ThemedSelect } from '../components/ThemedSelect';
import type { BusinessDealAssignment, UserProfileRecord, UserRole } from '../types/deal';

type VerificationFilter = 'all' | 'verified' | 'pending' | 'unverified';

function getUserVerificationState(u: UserProfileRecord): {
  status: 'verified' | 'pending' | 'unverified';
  eduEmail: string | null;
  institution: string | null;
  isPrimaryEdu: boolean;
} {
  const storedEdu = u.studentEmail?.trim().toLowerCase() || null;
  const primaryIsEdu = isEducationEmail(u.email);
  const eduEmail = storedEdu ?? (primaryIsEdu ? u.email.trim().toLowerCase() : null);
  const institution = eduEmail ? getInstitutionFromEmail(eduEmail) : null;

  if (u.studentVerifiedAt) {
    return {
      status: 'verified',
      eduEmail,
      institution,
      isPrimaryEdu: !storedEdu && primaryIsEdu,
    };
  }
  if (eduEmail) {
    return {
      status: 'pending',
      eduEmail,
      institution,
      isPrimaryEdu: !storedEdu && primaryIsEdu,
    };
  }
  return {
    status: 'unverified',
    eduEmail: null,
    institution: null,
    isPrimaryEdu: false,
  };
}

function buildUsersRoleSqlSnippet(email: string): string {
  const safeEmail = (email || 'info@danielproctor.com').replace(/'/g, "''");
  return `-- Student Wow Deals: Self-Contained Users & Roles Cloud Setup
-- Supports 3 roles: admin, business, student (all Join Now forms default to student)
-- Safe to run multiple times in Supabase Dashboard -> SQL Editor

create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  first_name text,
  last_name text,
  email text not null,
  country text default 'Australia',
  role text not null default 'student' check (role in ('admin', 'business', 'student')),
  is_admin boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table public.profiles add column if not exists is_admin boolean not null default false;
alter table public.profiles add column if not exists role text not null default 'student';

do $$
begin
  if not exists (
    select 1 from pg_constraint where conname = 'profiles_role_check'
  ) then
    alter table public.profiles
      add constraint profiles_role_check check (role in ('admin', 'business', 'student'));
  end if;
end $$;

update public.profiles set role = 'admin' where is_admin = true and role <> 'admin';

alter table public.profiles enable row level security;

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

create or replace function public.handle_new_auth_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.profiles (id, first_name, last_name, email, country, role, is_admin)
  values (
    new.id,
    nullif(trim(coalesce(new.raw_user_meta_data->>'first_name', '')), ''),
    nullif(trim(coalesce(new.raw_user_meta_data->>'last_name', '')), ''),
    coalesce(new.email, ''),
    coalesce(nullif(trim(coalesce(new.raw_user_meta_data->>'country', '')), ''), 'Australia'),
    'student',
    false
  )
  on conflict (id) do update set
    email = excluded.email,
    first_name = coalesce(excluded.first_name, public.profiles.first_name),
    last_name = coalesce(excluded.last_name, public.profiles.last_name);
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_auth_user();

create or replace function public.protect_profile_role()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if (new.role is distinct from old.role or new.is_admin is distinct from old.is_admin)
     and auth.uid() is not null
     and not public.is_admin_user() then
    new.role := old.role;
    new.is_admin := old.is_admin;
  end if;
  new.is_admin := (new.role = 'admin');
  return new;
end;
$$;

drop trigger if exists protect_profile_role_trigger on public.profiles;
create trigger protect_profile_role_trigger
  before update on public.profiles
  for each row execute function public.protect_profile_role();

drop policy if exists "Users read own profile" on public.profiles;
create policy "Users read own profile" on public.profiles for select using (auth.uid() = id);

drop policy if exists "Admins read all profiles" on public.profiles;
create policy "Admins read all profiles" on public.profiles
  for select using (public.is_admin_user());

drop policy if exists "Users insert own profile" on public.profiles;
create policy "Users insert own profile" on public.profiles for insert with check (auth.uid() = id);

drop policy if exists "Users update own profile" on public.profiles;
create policy "Users update own profile" on public.profiles for update using (auth.uid() = id);

drop policy if exists "Admins update all profiles" on public.profiles;
create policy "Admins update all profiles" on public.profiles
  for update using (public.is_admin_user()) with check (public.is_admin_user());

insert into public.profiles (id, first_name, last_name, email, country, role, is_admin)
select
  u.id,
  nullif(trim(coalesce(u.raw_user_meta_data->>'first_name', '')), ''),
  nullif(trim(coalesce(u.raw_user_meta_data->>'last_name', '')), ''),
  coalesce(u.email, ''),
  coalesce(nullif(trim(coalesce(u.raw_user_meta_data->>'country', '')), ''), 'Australia'),
  case when lower(coalesce(u.email, '')) = lower('${safeEmail}') then 'admin' else 'student' end,
  lower(coalesce(u.email, '')) = lower('${safeEmail}')
from auth.users u
on conflict (id) do update set
  email = excluded.email,
  role = case when lower(excluded.email) = lower('${safeEmail}') then 'admin' else public.profiles.role end,
  is_admin = case when lower(excluded.email) = lower('${safeEmail}') then true else (public.profiles.role = 'admin') end;`;
}

export default function AdminUsersPage() {
  const { user, isAdmin, verifiedEmail, pushToast } = useApp();

  const [cloudAdminVerified, setCloudAdminVerified] = useState(false);
  const [usersList, setUsersList] = useState<UserProfileRecord[]>([]);
  const [usersLoading, setUsersLoading] = useState(true);
  const [usersError, setUsersError] = useState<string | null>(null);
  const [roleColumnReady, setRoleColumnReady] = useState(true);
  const [userSearch, setUserSearch] = useState('');
  const [roleFilter, setRoleFilter] = useState<'all' | UserRole>('all');
  const [verificationFilter, setVerificationFilter] = useState<VerificationFilter>('all');
  const [updatingRoleId, setUpdatingRoleId] = useState<string | null>(null);
  const [showSqlModal, setShowSqlModal] = useState(false);
  const [copiedSql, setCopiedSql] = useState(false);
  const [assignments, setAssignments] = useState<BusinessDealAssignment[]>([]);
  const [assigningUser, setAssigningUser] = useState<UserProfileRecord | null>(null);
  const [dealSearch, setDealSearch] = useState('');
  const [assignBusySlug, setAssignBusySlug] = useState<string | null>(null);
  const { entries: catalogEntries, deals: catalogDeals } = useCatalogDeals();

  const deferredUserSearch = useDeferredValue(userSearch.trim().toLowerCase());

  const loadUsers = useCallback(async () => {
    setUsersLoading(true);
    setUsersError(null);
    const res = await fetchAllUserProfiles();
    setUsersList(res.users);
    setRoleColumnReady(res.roleColumnReady);
    if (res.error) setUsersError(res.error);
    setUsersLoading(false);
  }, []);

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

  const loadAssignments = useCallback(async () => {
    const res = await fetchBusinessAssignments();
    setAssignments(res.assignments);
  }, []);

  useEffect(() => {
    if (!isAdmin && !cloudAdminVerified) return;
    void loadUsers();
    void loadAssignments();
  }, [isAdmin, cloudAdminVerified, loadUsers, loadAssignments]);

  const assignableDeals = useMemo(() => {
    const map = new Map<string, { slug: string; brand: string; title: string; kind: string }>();
    for (const d of catalogDeals) {
      map.set(d.slug.toLowerCase(), {
        slug: d.slug,
        brand: d.brand,
        title: d.title,
        kind: d.type === 'local' ? 'local' : 'online',
      });
    }
    for (const e of catalogEntries) {
      const k = e.slug.toLowerCase();
      if (!map.has(k)) {
        map.set(k, { slug: e.slug, brand: e.brand, title: e.title, kind: e.kind });
      }
    }
    return Array.from(map.values()).sort((a, b) => {
      if (a.kind !== b.kind) return a.kind === 'local' ? -1 : 1;
      return a.brand.localeCompare(b.brand);
    });
  }, [catalogDeals, catalogEntries]);

  const handleAssignDeal = async (
    targetUser: UserProfileRecord,
    deal: { slug: string; brand: string; title: string; kind: string },
  ) => {
    setAssignBusySlug(deal.slug);
    const displayName =
      [targetUser.firstName, targetUser.lastName].filter(Boolean).join(' ').trim() ||
      targetUser.email;
    await assignDealToBusiness({
      businessUserId: targetUser.id,
      businessEmail: targetUser.email,
      businessName: displayName,
      dealSlug: deal.slug,
      dealKind: deal.kind,
      dealBrand: deal.brand,
      dealTitle: deal.title,
      assignedBy: user?.id ?? null,
    });
    await loadAssignments();
    setAssignBusySlug(null);
    pushToast({
      title: `Linked ${deal.brand} to ${displayName}`,
      description: 'They can now scan student WOW IDs & request edits for this deal.',
      variant: 'success',
    });
  };

  const handleUnassignDeal = async (targetUser: UserProfileRecord, dealSlug: string) => {
    setAssignBusySlug(dealSlug);
    await removeBusinessDealAssignment(targetUser.id, dealSlug);
    await loadAssignments();
    setAssignBusySlug(null);
    pushToast({
      title: 'Removed deal assignment',
      variant: 'info',
    });
  };

  const userStats = useMemo(() => {
    let admin = 0;
    let business = 0;
    let student = 0;
    let verified = 0;
    let pending = 0;
    let unverified = 0;
    for (const u of usersList) {
      if (u.role === 'admin') admin++;
      else if (u.role === 'business') business++;
      else student++;
      const v = getUserVerificationState(u);
      if (v.status === 'verified') verified++;
      else if (v.status === 'pending') pending++;
      else unverified++;
    }
    return { total: usersList.length, admin, business, student, verified, pending, unverified };
  }, [usersList]);

  const filteredUsers = useMemo(() => {
    return usersList.filter((u) => {
      if (roleFilter !== 'all' && u.role !== roleFilter) return false;
      const v = getUserVerificationState(u);
      if (verificationFilter !== 'all' && v.status !== verificationFilter) return false;
      if (!deferredUserSearch) return true;
      const fullName = `${u.firstName} ${u.lastName}`.toLowerCase();
      return (
        fullName.includes(deferredUserSearch) ||
        u.email.toLowerCase().includes(deferredUserSearch) ||
        (v.eduEmail?.includes(deferredUserSearch) ?? false) ||
        (v.institution?.toLowerCase().includes(deferredUserSearch) ?? false) ||
        (u.wowId?.toLowerCase().includes(deferredUserSearch) ?? false) ||
        u.country.toLowerCase().includes(deferredUserSearch) ||
        u.role.toLowerCase().includes(deferredUserSearch) ||
        v.status.includes(deferredUserSearch)
      );
    });
  }, [usersList, roleFilter, verificationFilter, deferredUserSearch]);

  const handleChangeUserRole = async (targetUser: UserProfileRecord, nextRole: UserRole) => {
    if (targetUser.role === nextRole) return;
    if (targetUser.id === user?.id && nextRole !== 'admin') {
      pushToast({
        title: 'Cannot remove your own Admin role',
        description: 'Have another Admin change your role so you do not lock yourself out.',
        variant: 'warning',
      });
      return;
    }

    setUpdatingRoleId(targetUser.id);
    const res = await updateUserRoleInCloud(targetUser.id, nextRole);
    setUpdatingRoleId(null);

    if (!res.ok) {
      pushToast({
        title: 'Could not update role in Supabase',
        description:
          res.error || 'Run the updated Cloud SQL once in Supabase SQL Editor to enable role editing.',
        variant: 'warning',
      });
      return;
    }

    setUsersList((prev) =>
      prev.map((u) =>
        u.id === targetUser.id
          ? { ...u, role: nextRole, isAdmin: nextRole === 'admin' }
          : u,
      ),
    );

    const roleLabel =
      nextRole === 'admin' ? 'Admin' : nextRole === 'business' ? 'Business' : 'Student';
    pushToast({
      title: `Updated role to ${roleLabel}`,
      description: `${targetUser.email} is now assigned the ${roleLabel} role.`,
      variant: 'success',
    });
  };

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
            Sign in with your administrator account to manage Users &amp; Roles.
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
            Signed in as <strong>{verifiedEmail}</strong>. Only accounts with the Admin role can view Users &amp; Roles.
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

  const sqlText = buildUsersRoleSqlSnippet(verifiedEmail);

  return (
    <div className="min-h-screen bg-[#F8F6FB] pb-16 dark:bg-[#120B1A]">
      {/* Top Admin Header */}
      <div className="border-b border-slate-200/80 bg-white dark:border-purple-900/50 dark:bg-[#1B1226]">
        <div className="mx-auto flex max-w-7xl flex-col gap-4 px-4 py-5 sm:flex-row sm:items-center sm:justify-between sm:px-6 lg:px-8">
          <div>
            <div className="flex flex-wrap items-center gap-2.5">
              <span className="inline-flex h-8 w-8 items-center justify-center rounded-lg bg-[#741FA2] text-white">
                <Users className="h-4 w-4" />
              </span>
              <h1 className="text-xl font-bold text-[#020202] sm:text-2xl dark:text-white">
                Users &amp; Roles
              </h1>
              {roleColumnReady && !usersError ? (
                <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2.5 py-1 text-xs font-semibold text-emerald-700 ring-1 ring-emerald-200 dark:bg-emerald-950/50 dark:text-emerald-300 dark:ring-emerald-900">
                  <Cloud className="h-3.5 w-3.5" />
                  Supabase Cloud Synced
                </span>
              ) : (
                <button
                  type="button"
                  onClick={() => setShowSqlModal(true)}
                  className="inline-flex items-center gap-1 rounded-full bg-amber-50 px-2.5 py-1 text-xs font-semibold text-amber-800 ring-1 ring-amber-200 transition hover:bg-amber-100 cursor-pointer dark:bg-amber-950/50 dark:text-amber-300 dark:ring-amber-900"
                >
                  <Database className="h-3.5 w-3.5" />
                  Enable Roles SQL
                </button>
              )}
            </div>
            <p className="mt-1 text-xs text-[#3F3F3F] dark:text-slate-400">
              Manage all registered accounts and assign Admin, Business, or Student roles. All main Join Now signups default to Student.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <Link
              to="/admin"
              className="inline-flex items-center gap-1.5 rounded-full border border-[#741FA2]/25 bg-[#741FA2]/8 px-3.5 py-2 text-xs font-semibold text-[#741FA2] transition hover:bg-[#741FA2] hover:text-white dark:border-purple-500/30 dark:bg-purple-500/15 dark:text-purple-200"
            >
              <LayoutDashboard className="h-3.5 w-3.5" />
              Deals Admin
            </Link>
            <Link
              to="/admin/leads"
              className="inline-flex items-center gap-1.5 rounded-full border border-[#741FA2]/25 bg-[#741FA2]/8 px-3.5 py-2 text-xs font-semibold text-[#741FA2] transition hover:bg-[#741FA2] hover:text-white dark:border-purple-500/30 dark:bg-purple-500/15 dark:text-purple-200"
            >
              <Kanban className="h-3.5 w-3.5" />
              Lead Dashboard
            </Link>
            <button
              type="button"
              onClick={() => setShowSqlModal(true)}
              className="inline-flex items-center gap-1.5 rounded-full border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-[#181818] transition hover:border-[#741FA2] hover:text-[#741FA2] cursor-pointer dark:border-purple-900/60 dark:bg-[#231833] dark:text-slate-200"
            >
              <Database className="h-3.5 w-3.5" />
              Cloud SQL
            </button>
          </div>
        </div>
      </div>

      <div className="mx-auto max-w-7xl px-4 pt-6 sm:px-6 lg:px-8">
        {/* Role & Verification Breakdown KPI Cards */}
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
          <div className="rounded-xl border border-slate-200/80 bg-white p-4 shadow-2xs dark:border-purple-900/50 dark:bg-[#1B1226]">
            <p className="text-xs font-medium text-slate-500 dark:text-slate-400">Total Users</p>
            <p className="mt-1 text-2xl font-bold text-[#020202] dark:text-white">
              {userStats.total}
            </p>
          </div>
          <div className="rounded-xl border border-slate-200/80 bg-white p-4 shadow-2xs dark:border-purple-900/50 dark:bg-[#1B1226]">
            <p className="inline-flex items-center gap-1 text-xs font-medium text-slate-500 dark:text-slate-400">
              <CheckCircle2 className="h-3.5 w-3.5 text-[#23A455]" />
              Verified (.edu)
            </p>
            <p className="mt-1 text-2xl font-bold text-[#23A455] dark:text-emerald-300">
              {userStats.verified}
            </p>
          </div>
          <div className="rounded-xl border border-slate-200/80 bg-white p-4 shadow-2xs dark:border-purple-900/50 dark:bg-[#1B1226]">
            <p className="inline-flex items-center gap-1 text-xs font-medium text-slate-500 dark:text-slate-400">
              <GraduationCap className="h-3.5 w-3.5 text-emerald-600" />
              Students
            </p>
            <p className="mt-1 text-2xl font-bold text-emerald-700 dark:text-emerald-300">
              {userStats.student}
            </p>
          </div>
          <div className="rounded-xl border border-slate-200/80 bg-white p-4 shadow-2xs dark:border-purple-900/50 dark:bg-[#1B1226]">
            <p className="inline-flex items-center gap-1 text-xs font-medium text-slate-500 dark:text-slate-400">
              <Briefcase className="h-3.5 w-3.5 text-sky-600" />
              Business
            </p>
            <p className="mt-1 text-2xl font-bold text-sky-700 dark:text-sky-300">
              {userStats.business}
            </p>
          </div>
          <div className="rounded-xl border border-slate-200/80 bg-white p-4 shadow-2xs dark:border-purple-900/50 dark:bg-[#1B1226]">
            <p className="inline-flex items-center gap-1 text-xs font-medium text-slate-500 dark:text-slate-400">
              <Shield className="h-3.5 w-3.5 text-[#741FA2]" />
              Admins
            </p>
            <p className="mt-1 text-2xl font-bold text-[#741FA2] dark:text-purple-300">
              {userStats.admin}
            </p>
          </div>
        </div>

        {(!roleColumnReady || usersError) && (
          <div className="mt-4 flex flex-col gap-3 rounded-xl border border-amber-200 bg-amber-50 p-4 text-xs text-amber-900 sm:flex-row sm:items-center sm:justify-between dark:border-amber-900/60 dark:bg-amber-950/40 dark:text-amber-200">
            <div className="flex items-start gap-2.5">
              <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-600" />
              <div>
                <p className="font-bold">Run the updated Cloud SQL once to enable all-users directory &amp; roles</p>
                <p className="mt-0.5 opacity-90">
                  This adds the <code>role</code> column (Admin / Business / Student), auto-syncs all existing signups, and grants Admins read/edit permissions on <code>public.profiles</code>.
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => setShowSqlModal(true)}
              className="inline-flex shrink-0 items-center gap-1.5 rounded-full bg-[#741FA2] px-4 py-2 text-xs font-semibold text-white hover:bg-[#54366D] cursor-pointer"
            >
              <Database className="h-3.5 w-3.5" />
              Open Cloud SQL
            </button>
          </div>
        )}

        {/* Users Search & Role Filter Toolbar */}
        <div className="mt-5 flex flex-col gap-3 rounded-xl border border-slate-200/80 bg-white p-4 shadow-2xs sm:flex-row sm:items-center dark:border-purple-900/50 dark:bg-[#1B1226]">
          <div className="relative flex-1">
            <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              type="search"
              value={userSearch}
              onChange={(e) => setUserSearch(e.target.value)}
              placeholder="Search users by name, signup email, .edu email, university, or WOW ID..."
              className="h-10 w-full rounded-[10px] border border-slate-200 bg-[#FAFAFA] pl-10 pr-9 text-sm text-[#181818] focus:border-[#741FA2] focus:bg-white focus:outline-none dark:border-purple-900/60 dark:bg-[#120B1A] dark:text-white"
            />
            {userSearch && (
              <button
                type="button"
                onClick={() => setUserSearch('')}
                aria-label="Clear user search"
                className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded-full p-1 text-slate-400 hover:text-slate-700 cursor-pointer"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <ThemedSelect
              ariaLabel="Filter users by verification status"
              value={verificationFilter}
              onChange={(val) => setVerificationFilter(val as VerificationFilter)}
              variant="field"
              size="sm"
              menuAlign="right"
              className="min-w-[190px]"
              options={[
                { value: 'all', label: 'All Verification', badge: userStats.total },
                { value: 'verified', label: 'Verified (.edu)', badge: userStats.verified },
                { value: 'pending', label: 'Pending .edu', badge: userStats.pending },
                { value: 'unverified', label: 'Not Verified', badge: userStats.unverified },
              ]}
            />

            <ThemedSelect
              ariaLabel="Filter users by role"
              value={roleFilter}
              onChange={(val) => setRoleFilter(val as 'all' | UserRole)}
              variant="field"
              size="sm"
              menuAlign="right"
              className="min-w-[190px]"
              options={[
                { value: 'all', label: 'All Roles', badge: userStats.total },
                { value: 'admin', label: 'Admin', badge: userStats.admin },
                { value: 'business', label: 'Business', badge: userStats.business },
                { value: 'student', label: 'Student', badge: userStats.student },
              ]}
            />

            <button
              type="button"
              onClick={() => void loadUsers()}
              disabled={usersLoading}
              className="inline-flex h-10 items-center gap-1.5 rounded-[10px] border border-slate-200 bg-white px-3.5 text-xs font-semibold text-[#181818] transition hover:border-[#741FA2] hover:text-[#741FA2] disabled:opacity-50 cursor-pointer dark:border-purple-900/60 dark:bg-[#231833] dark:text-slate-200"
            >
              <RefreshCw className={`h-3.5 w-3.5 ${usersLoading ? 'animate-spin' : ''}`} />
              Refresh
            </button>
          </div>
        </div>

        {/* Users Table */}
        <div className="mt-5 overflow-visible rounded-xl border border-slate-200/80 bg-white shadow-2xs dark:border-purple-900/50 dark:bg-[#1B1226]">
          <div className="flex items-center justify-between border-b border-slate-100 px-4 py-3 text-xs text-slate-500 dark:border-purple-900/40 dark:text-slate-400">
            <span>
              Showing <strong className="text-[#181818] dark:text-white">{filteredUsers.length}</strong>{' '}
              {filteredUsers.length === 1 ? 'user' : 'users'}
            </span>
            <span>All main Join Now signups default to the Student role</span>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full min-w-[960px] text-left text-sm">
              <thead>
                <tr className="border-b border-slate-100 bg-slate-50/80 text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:border-purple-900/40 dark:bg-[#150E20] dark:text-slate-400">
                  <th className="px-4 py-3">User &amp; Signup Email</th>
                  <th className="px-4 py-3">Student Email (.edu)</th>
                  <th className="px-4 py-3">Verification</th>
                  <th className="px-4 py-3">Country</th>
                  <th className="px-4 py-3">Joined</th>
                  <th className="px-4 py-3">Role</th>
                  <th className="px-4 py-3 text-right">Assign Role</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-purple-900/40">
                {usersLoading && usersList.length === 0 ? (
                  <tr>
                    <td colSpan={7} className="px-4 py-12 text-center text-sm text-slate-500">
                      Loading users...
                    </td>
                  </tr>
                ) : filteredUsers.length === 0 ? (
                  <tr>
                    <td colSpan={7} className="px-4 py-12 text-center text-sm text-slate-500">
                      No users found.
                    </td>
                  </tr>
                ) : (
                  filteredUsers.map((u) => {
                    const name = [u.firstName, u.lastName].filter(Boolean).join(' ').trim();
                    const displayName = name || u.email.split('@')[0] || 'User';
                    const initials = (
                      (u.firstName && u.lastName
                        ? u.firstName[0] + u.lastName[0]
                        : displayName.replace(/[^a-zA-Z0-9]/g, '').slice(0, 2)) || 'SW'
                    ).toUpperCase();
                    const avatarColor =
                      u.role === 'admin'
                        ? 'bg-[#741FA2] text-white'
                        : u.role === 'business'
                          ? 'bg-sky-600 text-white'
                          : 'bg-emerald-600 text-white';
                    const joinedDate = u.createdAt
                      ? new Date(u.createdAt).toLocaleDateString('en-US', {
                          month: 'short',
                          day: 'numeric',
                          year: 'numeric',
                        })
                      : '—';
                    const verification = getUserVerificationState(u);
                    const verifiedDate = u.studentVerifiedAt
                      ? new Date(u.studentVerifiedAt).toLocaleDateString('en-US', {
                          month: 'short',
                          day: 'numeric',
                          year: 'numeric',
                        })
                      : null;

                    return (
                      <tr
                        key={u.id}
                        className="transition hover:bg-[#FAF7FC]/80 dark:hover:bg-purple-950/30"
                      >
                        <td className="px-4 py-3">
                          <div className="flex items-center gap-3">
                            <span
                              className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-xs font-bold shadow-2xs ${avatarColor}`}
                            >
                              {initials}
                            </span>
                            <div className="min-w-0">
                              <div className="flex items-center gap-1.5">
                                <span className="truncate font-semibold text-[#020202] dark:text-white">
                                  {displayName}
                                </span>
                                {u.id === user?.id && (
                                  <span className="rounded-full bg-slate-100 px-2 py-0.5 text-[10px] font-bold text-slate-600 dark:bg-purple-950 dark:text-slate-300">
                                    You
                                  </span>
                                )}
                              </div>
                              <p className="truncate text-xs text-slate-500 dark:text-slate-400">
                                {u.email}
                              </p>
                              {u.wowId && (
                                <span className="mt-0.5 inline-flex items-center gap-1 rounded-full bg-[#741FA2]/10 px-2 py-0.5 font-mono text-[10px] font-bold text-[#741FA2] dark:bg-purple-500/20 dark:text-[#00E5FF]">
                                  <QrCode className="h-2.5 w-2.5" />
                                  {u.wowId}
                                </span>
                              )}
                              {assignments.filter((a) => a.businessUserId === u.id).length > 0 && (
                                <div className="mt-1 flex flex-wrap gap-1">
                                  {assignments
                                    .filter((a) => a.businessUserId === u.id)
                                    .map((a) => (
                                      <span
                                        key={a.dealSlug}
                                        className="inline-flex items-center gap-1 rounded-full bg-sky-100 px-2 py-0.5 text-[10px] font-semibold text-sky-800 dark:bg-sky-950/60 dark:text-sky-300"
                                      >
                                        <Store className="h-2.5 w-2.5" />
                                        {a.dealBrand}
                                      </span>
                                    ))}
                                </div>
                              )}
                            </div>
                          </div>
                        </td>

                        <td className="px-4 py-3">
                          {verification.eduEmail ? (
                            <div className="min-w-0 max-w-[240px]">
                              <p className="flex items-center gap-1.5 truncate text-xs font-semibold text-[#181818] dark:text-white">
                                <Mail className="h-3.5 w-3.5 shrink-0 text-[#741FA2] dark:text-purple-300" />
                                <span className="truncate" title={verification.eduEmail}>
                                  {verification.eduEmail}
                                </span>
                              </p>
                              {verification.institution && (
                                <p className="mt-0.5 truncate text-[11px] text-slate-500 dark:text-slate-400">
                                  {verification.institution}
                                  {verification.isPrimaryEdu ? ' (Primary)' : ''}
                                </p>
                              )}
                            </div>
                          ) : (
                            <span className="text-xs italic text-slate-400 dark:text-slate-500">
                              Not submitted
                            </span>
                          )}
                        </td>

                        <td className="whitespace-nowrap px-4 py-3">
                          {verification.status === 'verified' ? (
                            <div>
                              <span className="inline-flex items-center gap-1 rounded-full bg-emerald-100 px-2.5 py-1 text-xs font-bold text-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300">
                                <CheckCircle2 className="h-3.5 w-3.5 text-[#23A455]" />
                                Verified
                              </span>
                              {verifiedDate && (
                                <p className="mt-0.5 text-[10px] text-slate-500 dark:text-slate-400">
                                  {verifiedDate}
                                </p>
                              )}
                            </div>
                          ) : verification.status === 'pending' ? (
                            <div>
                              <span className="inline-flex items-center gap-1 rounded-full bg-amber-100 px-2.5 py-1 text-xs font-bold text-amber-800 dark:bg-amber-950/60 dark:text-amber-300">
                                <Clock className="h-3.5 w-3.5" />
                                Pending .edu
                              </span>
                              <p className="mt-0.5 text-[10px] text-amber-700/80 dark:text-amber-300/80">
                                Awaiting confirmation
                              </p>
                            </div>
                          ) : u.role === 'student' ? (
                            <span className="inline-flex items-center gap-1 rounded-full bg-rose-50 px-2.5 py-1 text-xs font-bold text-rose-700 ring-1 ring-rose-200 dark:bg-rose-950/40 dark:text-rose-300 dark:ring-rose-900">
                              <XCircle className="h-3.5 w-3.5" />
                              Not Verified
                            </span>
                          ) : (
                            <span className="inline-flex items-center gap-1 rounded-full bg-slate-100 px-2.5 py-1 text-xs font-semibold text-slate-600 dark:bg-purple-950/60 dark:text-slate-300">
                              Not Required
                            </span>
                          )}
                        </td>

                        <td className="whitespace-nowrap px-4 py-3 text-xs text-[#3F3F3F] dark:text-slate-300">
                          {u.country || 'Australia'}
                        </td>

                        <td className="whitespace-nowrap px-4 py-3 text-xs text-slate-500 dark:text-slate-400">
                          {joinedDate}
                        </td>

                        <td className="whitespace-nowrap px-4 py-3">
                          {u.role === 'admin' ? (
                            <span className="inline-flex items-center gap-1 rounded-full bg-[#741FA2] px-2.5 py-1 text-xs font-bold text-white">
                              <Shield className="h-3 w-3" />
                              Admin
                            </span>
                          ) : u.role === 'business' ? (
                            <span className="inline-flex items-center gap-1 rounded-full bg-sky-100 px-2.5 py-1 text-xs font-bold text-sky-800 dark:bg-sky-950/60 dark:text-sky-300">
                              <Briefcase className="h-3 w-3" />
                              Business
                            </span>
                          ) : (
                            <span className="inline-flex items-center gap-1 rounded-full bg-emerald-100 px-2.5 py-1 text-xs font-bold text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300">
                              <GraduationCap className="h-3 w-3" />
                              Student
                            </span>
                          )}
                        </td>

                        <td className="whitespace-nowrap px-4 py-3 text-right">
                          <div className="inline-flex items-center justify-end gap-2">
                            {(u.role === 'business' || u.role === 'admin') && (
                              <button
                                type="button"
                                onClick={() => {
                                  setAssigningUser(u);
                                  setDealSearch('');
                                }}
                                className="inline-flex h-9 items-center gap-1 rounded-[9px] border border-sky-300 bg-sky-50 px-2.5 text-xs font-bold text-sky-800 transition hover:bg-sky-600 hover:text-white cursor-pointer dark:border-sky-800 dark:bg-sky-950/50 dark:text-sky-300"
                              >
                                <Store className="h-3.5 w-3.5" />
                                Deals (
                                {assignments.filter((a) => a.businessUserId === u.id).length})
                              </button>
                            )}
                            <div className="inline-block w-36">
                              <ThemedSelect
                              ariaLabel={`Role for ${u.email}`}
                              value={u.role}
                              onChange={(val) =>
                                void handleChangeUserRole(u, val as UserRole)
                              }
                              variant="field"
                              size="sm"
                              menuAlign="right"
                              buttonClassName={
                                updatingRoleId === u.id ? 'opacity-60 pointer-events-none' : ''
                              }
                              options={[
                                {
                                  value: 'admin',
                                  label: 'Admin',
                                  icon: <Shield className="h-3.5 w-3.5 text-[#741FA2]" />,
                                },
                                {
                                  value: 'business',
                                  label: 'Business',
                                  icon: <Briefcase className="h-3.5 w-3.5 text-sky-600" />,
                                },
                                {
                                  value: 'student',
                                  label: 'Student',
                                  icon: <GraduationCap className="h-3.5 w-3.5 text-emerald-600" />,
                                },
                              ]}
                            />
                            </div>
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
      </div>

      {/* Cloud SQL Setup Modal */}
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
                  Enable Supabase Users &amp; Roles Setup
                </h2>
                <p className="mt-1 text-sm text-[#3F3F3F] dark:text-slate-300">
                  Run this once in Supabase Dashboard &rarr; SQL Editor to sync all users into{' '}
                  <code className="rounded bg-slate-100 px-1.5 py-0.5 text-xs dark:bg-purple-950/60">
                    public.profiles
                  </code>{' '}
                  and enable Admin / Business / Student role switching.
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
                Click inside the box or press Copy SQL:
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
      {/* Assign Business Deals Modal */}
      {assigningUser && (
        <div
          className="fixed inset-0 z-[70] flex items-center justify-center bg-black/65 p-4 backdrop-blur-xs"
          onClick={() => setAssigningUser(null)}
        >
          <div
            className="flex max-h-[88vh] w-full max-w-2xl flex-col overflow-hidden rounded-[16px] bg-white shadow-2xl dark:border dark:border-purple-900/60 dark:bg-[#1B1226]"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-3 border-b border-slate-100 px-6 py-4 dark:border-purple-900/40">
              <div>
                <h3 className="flex items-center gap-2 text-lg font-bold text-[#020202] dark:text-white">
                  <Store className="h-5 w-5 text-[#741FA2]" />
                  Assign In-Store Deals to {assigningUser.email}
                </h3>
                <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
                  Linked deals appear in this business&apos;s portal for QR redemption scanning,
                  stats tracking, and edit requests.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setAssigningUser(null)}
                className="flex h-8 w-8 items-center justify-center rounded-full bg-slate-100 text-slate-500 cursor-pointer dark:bg-purple-950/60"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto p-6 space-y-5">
              {/* Currently Assigned */}
              <div>
                <p className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                  Currently Linked Deals (
                  {assignments.filter((a) => a.businessUserId === assigningUser.id).length})
                </p>
                {assignments.filter((a) => a.businessUserId === assigningUser.id).length === 0 ? (
                  <p className="mt-2 rounded-lg border border-dashed border-slate-200 p-3 text-xs text-slate-500 dark:border-purple-900/50">
                    No deals linked yet. Search below to assign an in-store deal.
                  </p>
                ) : (
                  <div className="mt-2 space-y-2">
                    {assignments
                      .filter((a) => a.businessUserId === assigningUser.id)
                      .map((a) => (
                        <div
                          key={a.dealSlug}
                          className="flex items-center justify-between gap-3 rounded-xl border border-emerald-200 bg-emerald-50/50 px-3.5 py-2.5 text-xs dark:border-emerald-900/50 dark:bg-emerald-950/25"
                        >
                          <div className="min-w-0">
                            <p className="truncate font-bold text-[#020202] dark:text-white">
                              {a.dealBrand}
                            </p>
                            <p className="truncate text-slate-500 dark:text-slate-400">
                              {a.dealTitle}
                            </p>
                          </div>
                          <button
                            type="button"
                            disabled={assignBusySlug === a.dealSlug}
                            onClick={() => void handleUnassignDeal(assigningUser, a.dealSlug)}
                            className="inline-flex shrink-0 items-center gap-1 rounded-full border border-rose-200 bg-white px-2.5 py-1 text-[11px] font-bold text-rose-600 hover:bg-rose-600 hover:text-white cursor-pointer dark:border-rose-900 dark:bg-[#1B1226]"
                          >
                            <Trash2 className="h-3 w-3" />
                            Remove
                          </button>
                        </div>
                      ))}
                  </div>
                )}
              </div>

              {/* Search & Assign */}
              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                  Add Deal to Business Account
                </label>
                <div className="relative mt-1.5">
                  <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                  <input
                    type="text"
                    value={dealSearch}
                    onChange={(e) => setDealSearch(e.target.value)}
                    placeholder="Search local in-store deals by brand or title..."
                    className="h-10 w-full rounded-[9px] border border-slate-200 bg-[#FAFAFA] pl-9 pr-3.5 text-xs text-[#181818] focus:border-[#741FA2] focus:bg-white focus:outline-none dark:border-purple-900/60 dark:bg-[#120B1A] dark:text-white"
                  />
                </div>
                <div className="mt-2.5 max-h-60 divide-y divide-slate-100 overflow-y-auto rounded-xl border border-slate-200/80 dark:divide-purple-900/40 dark:border-purple-900/50">
                  {assignableDeals
                    .filter((d) => {
                      const q = dealSearch.trim().toLowerCase();
                      if (!q) return true;
                      return (
                        d.brand.toLowerCase().includes(q) ||
                        d.title.toLowerCase().includes(q) ||
                        d.slug.toLowerCase().includes(q)
                      );
                    })
                    .slice(0, 40)
                    .map((d) => {
                      const alreadyLinked = assignments.some(
                        (a) =>
                          a.businessUserId === assigningUser.id &&
                          a.dealSlug.toLowerCase() === d.slug.toLowerCase(),
                      );
                      return (
                        <div
                          key={d.slug}
                          className="flex items-center justify-between gap-3 px-3.5 py-2.5 text-xs"
                        >
                          <div className="min-w-0">
                            <div className="flex items-center gap-1.5">
                              <span className="truncate font-bold text-[#020202] dark:text-white">
                                {d.brand}
                              </span>
                              <span className="rounded-full bg-slate-100 px-1.5 py-0.5 text-[9px] font-bold uppercase text-slate-500 dark:bg-purple-950 dark:text-slate-300">
                                {d.kind}
                              </span>
                            </div>
                            <p className="truncate text-slate-500 dark:text-slate-400">{d.title}</p>
                          </div>
                          {alreadyLinked ? (
                            <span className="inline-flex shrink-0 items-center gap-1 text-[11px] font-bold text-emerald-600">
                              <Check className="h-3.5 w-3.5" />
                              Linked
                            </span>
                          ) : (
                            <button
                              type="button"
                              disabled={assignBusySlug === d.slug}
                              onClick={() => void handleAssignDeal(assigningUser, d)}
                              className="inline-flex shrink-0 items-center gap-1 rounded-full bg-[#741FA2] px-3 py-1 text-[11px] font-bold text-white hover:bg-[#54366D] cursor-pointer"
                            >
                              <Plus className="h-3 w-3" />
                              Link
                            </button>
                          )}
                        </div>
                      );
                    })}
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
