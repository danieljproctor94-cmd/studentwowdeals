import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react';
import type { User } from '@supabase/supabase-js';
import type { Deal, ToastMessage, UserRole } from '../types/deal';
import { supabase } from '../lib/supabase';
import {
  fetchCurrentUserRole,
  fetchUserSavedDealIds,
  incrementDealVerified,
  removeUserDeal,
  saveUserDeal,
  upsertUserProfile,
} from '../lib/api';
import { detectFallbackCountryFromBrowser } from '../components/CountryFlag';
import { sanitizeSavedIds } from '../lib/savedDeals';

interface AppContextValue {
  user: User | null;
  userRole: UserRole;
  isAdmin: boolean;
  savedIds: string[];
  toggleSaveDeal: (deal: Deal) => void;
  clearSavedDeals: () => void;
  isDealSaved: (id: string) => boolean;
  verifiedEmail: string | null;
  signUpWithSupabase: (input: {
    email: string;
    password: string;
    firstName: string;
    lastName: string;
    country: string;
  }) => Promise<{ error?: string }>;
  signInWithSupabase: (email: string, password: string) => Promise<{ error?: string }>;
  sendMagicLink: (email: string) => Promise<{ error?: string }>;
  sendPasswordReset: (email: string) => Promise<{ error?: string }>;
  verifyStudent: (email: string) => void;
  clearVerification: () => Promise<void>;
  countryCode: string;
  setCountryCode: (code: string) => void;
  theme: 'light' | 'dark';
  toggleTheme: () => void;
  activeDeal: Deal | null;
  openDealModal: (deal: Deal) => void;
  closeDealModal: () => void;
  upvotedIds: string[];
  upvoteDeal: (id: string) => void;
  toasts: ToastMessage[];
  pushToast: (toast: Omit<ToastMessage, 'id'>) => void;
  dismissToast: (id: string) => void;
}

const AppContext = createContext<AppContextValue | null>(null);

function readStorage<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    return raw ? (JSON.parse(raw) as T) : fallback;
  } catch {
    return fallback;
  }
}

export function AppProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [userRole, setUserRole] = useState<UserRole>('student');
  const [isAdmin, setIsAdmin] = useState<boolean>(false);
  const [savedIds, setSavedIds] = useState<string[]>(() =>
    sanitizeSavedIds(readStorage<string[]>('swd-saved-deals', [])),
  );
  const [upvotedIds, setUpvotedIds] = useState<string[]>(() =>
    readStorage<string[]>('swd-upvoted-deals', []),
  );
  const [localVerifiedEmail, setLocalVerifiedEmail] = useState<string | null>(() => {
    try {
      return localStorage.getItem('swd-verified-email');
    } catch {
      return null;
    }
  });
  const [countryCode, setCountryCodeState] = useState<string>(() => {
    try {
      const saved = localStorage.getItem('swd-country');
      if (saved) return saved.toUpperCase();
    } catch {}
    return detectFallbackCountryFromBrowser();
  });
  const [theme, setTheme] = useState<'light' | 'dark'>(() => {
    if (typeof document !== 'undefined' && document.documentElement.classList.contains('dark')) {
      return 'dark';
    }
    return 'light';
  });
  const [activeDeal, setActiveDeal] = useState<Deal | null>(null);
  const [toasts, setToasts] = useState<ToastMessage[]>([]);

  const verifiedEmail = user?.email ?? localVerifiedEmail;

  const setCountryCode = useCallback((code: string) => {
    const normalized = code.trim().toUpperCase();
    setCountryCodeState(normalized);
    try {
      localStorage.setItem('swd-country', normalized);
    } catch {}
  }, []);

  // Auto-detect browsing country from Cloudflare's /cdn-cgi/trace if user hasn't manually overridden
  useEffect(() => {
    try {
      if (localStorage.getItem('swd-country')) return;
    } catch {}

    let active = true;
    fetch('/cdn-cgi/trace')
      .then((res) => (res.ok ? res.text() : ''))
      .then((text) => {
        if (!active || !text) return;
        const match = text.match(/^loc=([A-Z]{2})$/m);
        if (match && match[1] && match[1] !== 'XX' && match[1] !== 'T1') {
          setCountryCodeState(match[1]);
        }
      })
      .catch(() => {
        // Local dev fallback already initialized from browser timezone/locale
      });

    return () => {
      active = false;
    };
  }, []);

  // Hydrate Supabase Auth session & sync cloud saved_deals
  useEffect(() => {
    let mounted = true;

    supabase.auth.getSession().then(({ data }) => {
      if (!mounted) return;
      const sessionUser = data.session?.user ?? null;
      setUser(sessionUser);
      if (sessionUser) {
        fetchCurrentUserRole(sessionUser.id)
          .then((res) => {
            if (mounted) {
              setUserRole(res.role);
              setIsAdmin(res.isAdmin);
            }
          })
          .catch(() => {});
        fetchUserSavedDealIds(sessionUser.id)
          .then((cloudIds) => {
            if (mounted && cloudIds.length > 0) setSavedIds(sanitizeSavedIds(cloudIds));
          })
          .catch(() => {});
      } else {
        setUserRole('student');
        setIsAdmin(false);
      }
    });

    const { data: authSub } = supabase.auth.onAuthStateChange((_event, session) => {
      if (!mounted) return;
      const nextUser = session?.user ?? null;
      setUser(nextUser);
      if (nextUser) {
        fetchCurrentUserRole(nextUser.id)
          .then((res) => {
            if (mounted) {
              setUserRole(res.role);
              setIsAdmin(res.isAdmin);
            }
          })
          .catch(() => {});
        fetchUserSavedDealIds(nextUser.id)
          .then((cloudIds) => {
            if (mounted && cloudIds.length > 0) setSavedIds(sanitizeSavedIds(cloudIds));
          })
          .catch(() => {});
      } else {
        setUserRole('student');
        setIsAdmin(false);
      }
    });

    return () => {
      mounted = false;
      authSub.subscription.unsubscribe();
    };
  }, []);

  useEffect(() => {
    try {
      localStorage.setItem('swd-saved-deals', JSON.stringify(savedIds));
    } catch {
      // Ignore storage quota errors
    }
  }, [savedIds]);

  useEffect(() => {
    try {
      localStorage.setItem('swd-upvoted-deals', JSON.stringify(upvotedIds));
    } catch {
      // Ignore storage quota errors
    }
  }, [upvotedIds]);

  useEffect(() => {
    const root = document.documentElement;
    if (theme === 'dark') {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
    try {
      localStorage.setItem('swd-theme', theme);
    } catch {
      // Ignore storage errors
    }
  }, [theme]);

  const dismissToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((item) => item.id !== id));
  }, []);

  const pushToast = useCallback((toast: Omit<ToastMessage, 'id'>) => {
    const id = `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
    setToasts((prev) => [...prev.slice(-2), { ...toast, id }]);
    window.setTimeout(() => {
      setToasts((prev) => prev.filter((item) => item.id !== id));
    }, 3200);
  }, []);

  const toggleSaveDeal = useCallback(
    (deal: Deal) => {
      setSavedIds((prev) => {
        const exists = prev.includes(deal.id);
        if (user) {
          const op = exists
            ? removeUserDeal(user.id, deal.id)
            : saveUserDeal(user.id, deal.id);
          op.catch(() => {});
        }
        pushToast({
          title: exists ? `Removed ${deal.brand}` : `Saved ${deal.brand}`,
          description: exists
            ? 'Removed from your saved deals.'
            : user
              ? 'Synced to your Supabase cloud watchlist.'
              : 'Added to your Saved Deals list.',
          variant: exists ? 'info' : 'success',
        });
        return exists ? prev.filter((id) => id !== deal.id) : [deal.id, ...prev];
      });
    },
    [pushToast, user],
  );

  const clearSavedDeals = useCallback(() => {
    setSavedIds((prev) => {
      if (user) {
        for (const id of prev) {
          removeUserDeal(user.id, id).catch(() => {});
        }
      }
      return [];
    });
    pushToast({
      title: 'Cleared saved deals',
      description: 'Your watchlist is now empty.',
      variant: 'info',
    });
  }, [pushToast, user]);

  const isDealSaved = useCallback((id: string) => savedIds.includes(id), [savedIds]);

  const verifyStudent = useCallback(
    (email: string) => {
      const normalized = email.trim().toLowerCase();
      setLocalVerifiedEmail(normalized);
      try {
        localStorage.setItem('swd-verified-email', normalized);
      } catch {
        // Ignore storage errors
      }
      pushToast({
        title: 'Welcome to Student Wow Deals!',
        description: `Signed in as ${normalized}. All student codes are unlocked.`,
        variant: 'success',
      });
    },
    [pushToast],
  );

  const signUpWithSupabase = useCallback(
    async (input: {
      email: string;
      password: string;
      firstName: string;
      lastName: string;
      country: string;
    }) => {
      const normalized = input.email.trim().toLowerCase();
      const { data, error } = await supabase.auth.signUp({
        email: normalized,
        password: input.password,
        options: {
          data: {
            first_name: input.firstName.trim(),
            last_name: input.lastName.trim(),
            country: input.country,
            role: 'student',
          },
        },
      });
      if (error) {
        return { error: error.message };
      }
      if (data.user) {
        upsertUserProfile({
          id: data.user.id,
          firstName: input.firstName.trim(),
          lastName: input.lastName.trim(),
          email: normalized,
          country: input.country,
          role: 'student',
        }).catch(() => {});
      }
      setLocalVerifiedEmail(normalized);
      try {
        localStorage.setItem('swd-verified-email', normalized);
      } catch {}
      pushToast({
        title: 'Account created in Supabase!',
        description: data.session
          ? `Welcome ${input.firstName}! All student codes are unlocked.`
          : 'Check your email to confirm your account — codes unlocked for this session.',
        variant: 'success',
      });
      return {};
    },
    [pushToast],
  );

  const signInWithSupabase = useCallback(
    async (email: string, password: string) => {
      const normalized = email.trim().toLowerCase();
      const { error } = await supabase.auth.signInWithPassword({
        email: normalized,
        password,
      });
      if (error) {
        return { error: error.message };
      }
      pushToast({
        title: 'Signed in!',
        description: `Welcome back, ${normalized}.`,
        variant: 'success',
      });
      return {};
    },
    [pushToast],
  );

  const sendMagicLink = useCallback(
    async (email: string) => {
      const normalized = email.trim().toLowerCase();
      const { error } = await supabase.auth.signInWithOtp({
        email: normalized,
        options: { emailRedirectTo: window.location.origin },
      });
      if (error) return { error: error.message };
      pushToast({
        title: 'Magic login link sent',
        description: `Check ${normalized} to sign in with one click.`,
        variant: 'success',
      });
      return {};
    },
    [pushToast],
  );

  const sendPasswordReset = useCallback(
    async (email: string) => {
      const normalized = email.trim().toLowerCase();
      const { error } = await supabase.auth.resetPasswordForEmail(normalized, {
        redirectTo: `${window.location.origin}/login`,
      });
      if (error) return { error: error.message };
      pushToast({
        title: 'Password reset sent',
        description: `Check ${normalized} for your reset link.`,
        variant: 'info',
      });
      return {};
    },
    [pushToast],
  );

  const clearVerification = useCallback(async () => {
    await supabase.auth.signOut().catch(() => {});
    setUser(null);
    setLocalVerifiedEmail(null);
    try {
      localStorage.removeItem('swd-verified-email');
    } catch {
      // Ignore storage errors
    }
    pushToast({
      title: 'Signed out',
      variant: 'info',
    });
  }, [pushToast]);

  const toggleTheme = useCallback(() => {
    setTheme((prev) => (prev === 'dark' ? 'light' : 'dark'));
  }, []);

  const openDealModal = useCallback((deal: Deal) => {
    setActiveDeal(deal);
  }, []);

  const closeDealModal = useCallback(() => {
    setActiveDeal(null);
  }, []);

  const upvoteDeal = useCallback(
    (id: string) => {
      setUpvotedIds((prev) => {
        if (prev.includes(id)) return prev;
        incrementDealVerified(id)
          .then((nextCount) => {
            if (typeof nextCount === 'number') {
              setActiveDeal((curr) =>
                curr && curr.id === id ? { ...curr, verifiedCount: nextCount } : curr,
              );
            }
          })
          .catch(() => {});
        pushToast({
          title: 'Thanks for confirming!',
          description: 'Verification recorded in Supabase.',
          variant: 'success',
        });
        return [...prev, id];
      });
    },
    [pushToast],
  );

  const value = useMemo<AppContextValue>(
    () => ({
      user,
      userRole,
      isAdmin,
      savedIds,
      toggleSaveDeal,
      clearSavedDeals,
      isDealSaved,
      verifiedEmail,
      signUpWithSupabase,
      signInWithSupabase,
      sendMagicLink,
      sendPasswordReset,
      verifyStudent,
      clearVerification,
      countryCode,
      setCountryCode,
      theme,
      toggleTheme,
      activeDeal,
      openDealModal,
      closeDealModal,
      upvotedIds,
      upvoteDeal,
      toasts,
      pushToast,
      dismissToast,
    }),
    [
      user,
      userRole,
      isAdmin,
      savedIds,
      toggleSaveDeal,
      clearSavedDeals,
      isDealSaved,
      verifiedEmail,
      signUpWithSupabase,
      signInWithSupabase,
      sendMagicLink,
      sendPasswordReset,
      verifyStudent,
      clearVerification,
      countryCode,
      setCountryCode,
      theme,
      toggleTheme,
      activeDeal,
      openDealModal,
      closeDealModal,
      upvotedIds,
      upvoteDeal,
      toasts,
      pushToast,
      dismissToast,
    ],
  );

  return <AppContext.Provider value={value}>{children}</AppContext.Provider>;
}

export function useApp() {
  const ctx = useContext(AppContext);
  if (!ctx) {
    throw new Error('useApp must be used inside AppProvider');
  }
  return ctx;
}
