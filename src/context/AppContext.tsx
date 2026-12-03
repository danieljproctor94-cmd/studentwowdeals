import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react';
import type { Deal, ToastMessage } from '../types/deal';

interface AppContextValue {
  savedIds: string[];
  toggleSaveDeal: (deal: Deal) => void;
  isDealSaved: (id: string) => boolean;
  verifiedEmail: string | null;
  verifyStudent: (email: string) => void;
  clearVerification: () => void;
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
  const [savedIds, setSavedIds] = useState<string[]>(() =>
    readStorage<string[]>('swd-saved-deals', ['apple-edu-mac', 'spotify-student']),
  );
  const [upvotedIds, setUpvotedIds] = useState<string[]>(() =>
    readStorage<string[]>('swd-upvoted-deals', []),
  );
  const [verifiedEmail, setVerifiedEmail] = useState<string | null>(() => {
    try {
      return localStorage.getItem('swd-verified-email');
    } catch {
      return null;
    }
  });
  const [theme, setTheme] = useState<'light' | 'dark'>(() => {
    if (typeof document !== 'undefined' && document.documentElement.classList.contains('dark')) {
      return 'dark';
    }
    return 'light';
  });
  const [activeDeal, setActiveDeal] = useState<Deal | null>(null);
  const [toasts, setToasts] = useState<ToastMessage[]>([]);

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

  const pushToast = useCallback(
    (toast: Omit<ToastMessage, 'id'>) => {
      const id = `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
      setToasts((prev) => [...prev.slice(-2), { ...toast, id }]);
      window.setTimeout(() => {
        setToasts((prev) => prev.filter((item) => item.id !== id));
      }, 3200);
    },
    [],
  );

  const toggleSaveDeal = useCallback(
    (deal: Deal) => {
      setSavedIds((prev) => {
        const exists = prev.includes(deal.id);
        pushToast({
          title: exists ? `Removed ${deal.brand}` : `Saved ${deal.brand}`,
          description: exists
            ? 'Removed from your saved deals.'
            : 'Added to your Saved Deals list.',
          variant: exists ? 'info' : 'success',
        });
        return exists ? prev.filter((id) => id !== deal.id) : [deal.id, ...prev];
      });
    },
    [pushToast],
  );

  const isDealSaved = useCallback(
    (id: string) => savedIds.includes(id),
    [savedIds],
  );

  const verifyStudent = useCallback(
    (email: string) => {
      const normalized = email.trim().toLowerCase();
      setVerifiedEmail(normalized);
      try {
        localStorage.setItem('swd-verified-email', normalized);
      } catch {
        // Ignore storage errors
      }
      pushToast({
        title: 'Student status verified!',
        description: `Exclusive codes unlocked for ${normalized}`,
        variant: 'success',
      });
    },
    [pushToast],
  );

  const clearVerification = useCallback(() => {
    setVerifiedEmail(null);
    try {
      localStorage.removeItem('swd-verified-email');
    } catch {
      // Ignore storage errors
    }
    pushToast({
      title: 'Signed out of student pass',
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
        pushToast({
          title: 'Thanks for confirming!',
          description: 'Your feedback helps other students trust this offer.',
          variant: 'success',
        });
        return [...prev, id];
      });
    },
    [pushToast],
  );

  const value = useMemo<AppContextValue>(
    () => ({
      savedIds,
      toggleSaveDeal,
      isDealSaved,
      verifiedEmail,
      verifyStudent,
      clearVerification,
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
      savedIds,
      toggleSaveDeal,
      isDealSaved,
      verifiedEmail,
      verifyStudent,
      clearVerification,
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
