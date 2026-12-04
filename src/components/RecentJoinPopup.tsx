import { useEffect, useMemo, useRef, useState } from 'react';
import { CheckCircle2, MapPin, X } from 'lucide-react';
import { fetchRecentJoiners } from '../lib/api';
import { CountryFlag } from './CountryFlag';

interface JoinPopupItem {
  id: string;
  name: string;
  location: string;
  countryCode: string;
  timeAgo: string;
  initials: string;
}

const LOCAL_RECENT_KEY = 'swd_recent_joiners_v1';

const COUNTRY_NAME_TO_CODE: Record<string, string> = {
  australia: 'AU',
  'new zealand': 'NZ',
  'united kingdom': 'GB',
  uk: 'GB',
  'united states': 'US',
  'united states of america': 'US',
  usa: 'US',
  canada: 'CA',
  denmark: 'DK',
  norway: 'NO',
  sweden: 'SE',
  france: 'FR',
  spain: 'ES',
  italy: 'IT',
  germany: 'DE',
  thailand: 'TH',
  singapore: 'SG',
  indonesia: 'ID',
};

const FALLBACK_JOINERS: Omit<JoinPopupItem, 'id' | 'initials'>[] = [
  { name: 'Chloe M.', location: 'Brisbane, Australia', countryCode: 'AU', timeAgo: '2 mins ago' },
  { name: 'Liam T.', location: 'Sydney, Australia', countryCode: 'AU', timeAgo: '4 mins ago' },
  { name: 'Sophie R.', location: 'London, United Kingdom', countryCode: 'GB', timeAgo: '6 mins ago' },
  { name: 'Noah K.', location: 'Melbourne, Australia', countryCode: 'AU', timeAgo: '9 mins ago' },
  { name: 'Hannah W.', location: 'Auckland, New Zealand', countryCode: 'NZ', timeAgo: '11 mins ago' },
  { name: 'Ethan B.', location: 'Gold Coast, Australia', countryCode: 'AU', timeAgo: '14 mins ago' },
  { name: 'Maya P.', location: 'Toronto, Canada', countryCode: 'CA', timeAgo: '17 mins ago' },
  { name: 'Oliver H.', location: 'Manchester, United Kingdom', countryCode: 'GB', timeAgo: '19 mins ago' },
  { name: 'Lucas D.', location: 'Austin, United States', countryCode: 'US', timeAgo: '23 mins ago' },
  { name: 'Freja N.', location: 'Copenhagen, Denmark', countryCode: 'DK', timeAgo: '26 mins ago' },
  { name: 'Lucía G.', location: 'Madrid, Spain', countryCode: 'ES', timeAgo: '29 mins ago' },
  { name: 'Camille L.', location: 'Paris, France', countryCode: 'FR', timeAgo: '34 mins ago' },
  { name: 'Zara S.', location: 'Sunshine Coast, Australia', countryCode: 'AU', timeAgo: '38 mins ago' },
  { name: 'Jack C.', location: 'Perth, Australia', countryCode: 'AU', timeAgo: '42 mins ago' },
];

function getInitials(name: string): string {
  const parts = name.replace(/\./g, '').trim().split(/\s+/).filter(Boolean);
  if (parts.length >= 2) return `${parts[0][0]}${parts[1][0]}`.toUpperCase();
  return (parts[0]?.slice(0, 2) || 'SW').toUpperCase();
}

function resolveCountryCodeFromName(country: string): string {
  const key = country.trim().toLowerCase();
  return COUNTRY_NAME_TO_CODE[key] ?? 'AU';
}

function formatJoinedAgo(iso: string): string {
  const ts = Date.parse(iso);
  if (Number.isNaN(ts)) return 'Just now';
  const diffMins = Math.max(0, Math.floor((Date.now() - ts) / 60000));
  if (diffMins < 1) return 'Just now';
  if (diffMins === 1) return '1 min ago';
  if (diffMins < 60) return `${diffMins} mins ago`;
  const diffHours = Math.floor(diffMins / 60);
  if (diffHours === 1) return '1 hour ago';
  if (diffHours < 24) return `${diffHours} hours ago`;
  const diffDays = Math.floor(diffHours / 24);
  if (diffDays === 1) return 'Yesterday';
  if (diffDays < 14) return `${diffDays} days ago`;
  return 'Recently';
}

export function recordLocalRecentJoiner(firstName: string, lastName: string, country: string): void {
  if (typeof window === 'undefined') return;
  const f = firstName.trim();
  if (!f) return;
  const l = lastName.trim();
  const displayName = l ? `${f} ${l[0].toUpperCase()}.` : f;
  try {
    const raw = window.localStorage.getItem(LOCAL_RECENT_KEY);
    const prev: { displayName: string; country: string; joinedAt: string }[] = raw
      ? JSON.parse(raw)
      : [];
    const next = [
      { displayName, country: country.trim() || 'Australia', joinedAt: new Date().toISOString() },
      ...prev.filter((p) => p.displayName !== displayName),
    ].slice(0, 10);
    window.localStorage.setItem(LOCAL_RECENT_KEY, JSON.stringify(next));
  } catch {
    // Ignore storage errors
  }
}

function readLocalRecentJoiners(): { displayName: string; country: string; joinedAt: string }[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = window.localStorage.getItem(LOCAL_RECENT_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

interface RecentJoinPopupProps {
  preferredCountryCode?: string;
}

export function RecentJoinPopup({ preferredCountryCode = 'AU' }: RecentJoinPopupProps) {
  const [liveJoiners, setLiveJoiners] = useState<JoinPopupItem[]>([]);
  const [dismissed, setDismissed] = useState(false);
  const [visible, setVisible] = useState(false);
  const [activeIndex, setActiveIndex] = useState(0);
  const pausedRef = useRef(false);

  // Load real recent joiners from Supabase RPC + local recent signups
  useEffect(() => {
    let active = true;
    const localRows = readLocalRecentJoiners();
    fetchRecentJoiners(10).then((cloudRows) => {
      if (!active) return;
      const combined = [...localRows, ...cloudRows];
      const seen = new Set<string>();
      const mapped: JoinPopupItem[] = [];
      for (const row of combined) {
        const key = `${row.displayName.toLowerCase()}|${row.country.toLowerCase()}`;
        if (seen.has(key)) continue;
        seen.add(key);
        mapped.push({
          id: `live-${key}`,
          name: row.displayName,
          location: row.country,
          countryCode: resolveCountryCodeFromName(row.country),
          timeAgo: formatJoinedAgo(row.joinedAt),
          initials: getInitials(row.displayName),
        });
      }
      setLiveJoiners(mapped);
    });
    return () => {
      active = false;
    };
  }, []);

  // Build ordered queue: prioritize real recent signups, then region-matched students, then global
  const items = useMemo<JoinPopupItem[]>(() => {
    const normCode = preferredCountryCode.toUpperCase() === 'UK' ? 'GB' : preferredCountryCode.toUpperCase();
    const fallbackMapped: JoinPopupItem[] = FALLBACK_JOINERS.map((entry, idx) => ({
      ...entry,
      id: `fallback-${idx}`,
      initials: getInitials(entry.name),
    }));

    const localMatch = fallbackMapped.filter((i) => i.countryCode === normCode);
    const others = fallbackMapped.filter((i) => i.countryCode !== normCode);
    return [...liveJoiners, ...localMatch, ...others];
  }, [liveJoiners, preferredCountryCode]);

  // Smooth show/hide cycle (2.2s initial delay -> 5.8s visible -> 4.2s hidden -> next member)
  useEffect(() => {
    if (dismissed || items.length === 0) return;

    let showTimer: ReturnType<typeof setTimeout> | undefined;
    let hideTimer: ReturnType<typeof setTimeout> | undefined;
    let cancelled = false;

    const runCycle = (delayMs: number) => {
      showTimer = setTimeout(() => {
        if (cancelled) return;
        setVisible(true);

        const scheduleHide = () => {
          hideTimer = setTimeout(() => {
            if (cancelled) return;
            if (pausedRef.current) {
              scheduleHide();
              return;
            }
            setVisible(false);
            showTimer = setTimeout(() => {
              if (cancelled) return;
              setActiveIndex((prev) => (prev + 1) % items.length);
              runCycle(3200);
            }, 400);
          }, 5800);
        };

        scheduleHide();
      }, delayMs);
    };

    runCycle(2200);

    return () => {
      cancelled = true;
      if (showTimer) clearTimeout(showTimer);
      if (hideTimer) clearTimeout(hideTimer);
    };
  }, [dismissed, items.length]);

  if (dismissed || items.length === 0) return null;

  const current = items[activeIndex % items.length];

  return (
    <aside
      aria-live="polite"
      aria-label="Recent member signup"
      onMouseEnter={() => {
        pausedRef.current = true;
      }}
      onMouseLeave={() => {
        pausedRef.current = false;
      }}
      className={`fixed bottom-5 left-4 right-4 z-40 sm:left-5 sm:right-auto sm:w-[328px] transition-all duration-400 ease-out ${
        visible
          ? 'pointer-events-auto translate-y-0 opacity-100'
          : 'pointer-events-none translate-y-4 opacity-0'
      }`}
    >
      <div className="swd-hero-shadow relative flex items-center gap-3.5 rounded-[14px] border border-[#741FA2]/15 bg-white/95 p-3.5 pr-9 backdrop-blur-md dark:border-purple-800/60 dark:bg-[#1B1226]/95">
        {/* Dismiss button */}
        <button
          type="button"
          onClick={() => setDismissed(true)}
          aria-label="Close recent signup notification"
          className="absolute right-2.5 top-2.5 flex h-6 w-6 items-center justify-center rounded-full text-slate-400 transition hover:bg-slate-100 hover:text-[#741FA2] cursor-pointer dark:hover:bg-purple-950/60 dark:hover:text-purple-200"
        >
          <X className="h-3.5 w-3.5" />
        </button>

        {/* Avatar with Country Flag Badge */}
        <div className="relative shrink-0">
          <span className="flex h-11 w-11 items-center justify-center rounded-full bg-gradient-to-br from-[#741FA2] to-[#54366D] text-sm font-bold text-white shadow-xs">
            {current.initials}
          </span>
          <span className="absolute -bottom-0.5 -right-0.5 flex h-5 w-5 items-center justify-center rounded-full bg-white p-0.5 shadow-xs ring-1 ring-slate-200/80 dark:bg-[#1B1226] dark:ring-purple-900">
            <CountryFlag code={current.countryCode} className="h-4 w-4" />
          </span>
        </div>

        {/* Member Name, Location & Live Timestamp */}
        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-1.5">
            <p className="truncate text-sm font-bold text-[#020202] dark:text-white">
              {current.name}
            </p>
            <CheckCircle2 className="h-3.5 w-3.5 shrink-0 text-[#23A455]" />
          </div>
          <p className="mt-0.5 flex items-center gap-1 truncate text-xs font-medium text-[#3F3F3F] dark:text-slate-300">
            <MapPin className="h-3 w-3 shrink-0 text-[#741FA2] dark:text-purple-300" />
            <span className="truncate">{current.location}</span>
          </p>
          <p className="mt-1 flex items-center gap-1.5 text-[11px] text-slate-500 dark:text-slate-400">
            <span className="inline-block h-1.5 w-1.5 rounded-full bg-[#23A455]" />
            <span className="truncate">Joined Student Wow Deals · {current.timeAgo}</span>
          </p>
        </div>
      </div>
    </aside>
  );
}
