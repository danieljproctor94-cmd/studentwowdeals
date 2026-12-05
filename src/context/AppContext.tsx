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
import { studentVerifySupabase, supabase } from '../lib/supabase';
import {
  fetchCurrentUserRole,
  fetchUserSavedDealIds,
  fetchUserStudentVerification,
  incrementDealVerified,
  removeUserDeal,
  saveUserDeal,
  upsertUserProfile,
} from '../lib/api';
import { detectFallbackCountryFromBrowser } from '../components/CountryFlag';
import { sanitizeSavedIds } from '../lib/savedDeals';
import {
  getInstitutionFromEmail,
  isEducationEmail,
  validateEducationEmail,
} from '../lib/studentEmail';
import { normalizeCountryCode } from '../lib/geoDeals';
import { generateWowId } from '../lib/wowId';
import {
  fetchPendingEditCount,
  SWD_BUSINESS_PORTAL_EVENT,
} from '../lib/businessPortal';

export type StudentVerificationStatus = 'unverified' | 'pending_email' | 'verified';

interface VerifiedStudentProof {
  studentEmail: string;
  verifiedAt: string;
}

interface AppContextValue {
  user: User | null;
  userRole: UserRole;
  isAdmin: boolean;
  savedIds: string[];
  toggleSaveDeal: (deal: Deal) => void;
  clearSavedDeals: () => void;
  isDealSaved: (id: string) => boolean;
  verifiedEmail: string | null;
  studentEmail: string | null;
  pendingStudentEmail: string | null;
  studentVerificationStatus: StudentVerificationStatus;
  isStudentVerified: boolean;
  institutionName: string | null;
  wowId: string | null;
  pendingBusinessEditsCount: number;
  refreshPendingBusinessEdits: () => void;
  signUpWithSupabase: (input: {
    email: string;
    password: string;
    firstName: string;
    lastName: string;
    country: string;
  }) => Promise<{ error?: string }>;
  sendStudentVerificationEmail: (eduEmail: string) => Promise<{ error?: string }>;
  verifyStudentEmailOtp: (eduEmail: string, code: string) => Promise<{ error?: string }>;
  verifyStudentEmailFromLinkToken: (
    accessToken: string,
    expectedEduEmail?: string | null,
  ) => Promise<{ verifiedStudentEmail?: string; error?: string }>;
  resetPendingStudentEmail: () => void;
  signInWithSupabase: (email: string, password: string) => Promise<{ error?: string }>;
  sendMagicLink: (email: string) => Promise<{ error?: string }>;
  sendPasswordReset: (email: string) => Promise<{ error?: string }>;
  verifyStudent: (email: string) => void;
  clearVerification: () => Promise<void>;
  countryCode: string;
  detectedCountryCode: string;
  hasManualCountry: boolean;
  setCountryCode: (code: string) => void;
  resetCountryToDetected: () => void;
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

const PENDING_STUDENT_EMAIL_KEY = 'swd-pending-student-email';
const VERIFIED_STUDENT_MAP_KEY = 'swd-verified-student-map-v2';
const PRODUCTION_SITE_ORIGIN = 'https://studentwowdeals.com';

function getAuthRedirectOrigin(): string {
  if (typeof window === 'undefined') return PRODUCTION_SITE_ORIGIN;
  const host = window.location.hostname.toLowerCase();
  if (host === 'localhost' || host === '127.0.0.1') {
    return window.location.origin;
  }
  return PRODUCTION_SITE_ORIGIN;
}

function readStorage<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    return raw ? (JSON.parse(raw) as T) : fallback;
  } catch {
    return fallback;
  }
}

function readVerifiedProofMap(): Record<string, VerifiedStudentProof> {
  return readStorage<Record<string, VerifiedStudentProof>>(VERIFIED_STUDENT_MAP_KEY, {});
}

function writeVerifiedProof(accountEmail: string, proof: VerifiedStudentProof) {
  try {
    const map = readVerifiedProofMap();
    map[accountEmail.trim().toLowerCase()] = proof;
    localStorage.setItem(VERIFIED_STUDENT_MAP_KEY, JSON.stringify(map));
  } catch {
    // Ignore storage quota errors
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
  const [localPendingStudentEmail, setLocalPendingStudentEmail] = useState<string | null>(() => {
    try {
      const stored = localStorage.getItem(PENDING_STUDENT_EMAIL_KEY);
      return stored && isEducationEmail(stored) ? stored.trim().toLowerCase() : null;
    } catch {
      return null;
    }
  });
  const [localConfirmedStudent, setLocalConfirmedStudent] = useState<VerifiedStudentProof | null>(
    null,
  );
  const [profileVerification, setProfileVerification] = useState<{
    studentEmail: string | null;
    studentVerifiedAt: string | null;
    wowId: string | null;
  }>({ studentEmail: null, studentVerifiedAt: null, wowId: null });
  const [pendingBusinessEditsCount, setPendingBusinessEditsCount] = useState<number>(0);

  const [detectedCountryCode, setDetectedCountryCode] = useState<string>(() =>
    normalizeCountryCode(detectFallbackCountryFromBrowser()),
  );
  const [hasManualCountry, setHasManualCountry] = useState<boolean>(() => {
    try {
      return Boolean(localStorage.getItem('swd-country'));
    } catch {
      return false;
    }
  });
  const [countryCode, setCountryCodeState] = useState<string>(() => {
    try {
      const saved = localStorage.getItem('swd-country');
      if (saved) return normalizeCountryCode(saved);
    } catch {}
    return normalizeCountryCode(detectFallbackCountryFromBrowser());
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

  // Hydrate confirmed student proof for the active login email if previously verified in this browser
  useEffect(() => {
    if (!verifiedEmail) {
      setLocalConfirmedStudent(null);
      return;
    }
    const proof = readVerifiedProofMap()[verifiedEmail.trim().toLowerCase()];
    if (proof && isEducationEmail(proof.studentEmail) && proof.verifiedAt) {
      setLocalConfirmedStudent(proof);
    } else {
      setLocalConfirmedStudent(null);
    }
  }, [verifiedEmail]);

  const userMeta = (user?.user_metadata ?? {}) as {
    first_name?: string;
    last_name?: string;
    country?: string;
    student_email?: string;
    student_verified?: boolean;
    student_verified_at?: string;
    pending_student_email?: string;
    wow_id?: string;
  };

  // A student email is ONLY considered verified if 2-step email verification actually completed
  const metaConfirmedEdu =
    userMeta.student_verified === true &&
    Boolean(userMeta.student_email) &&
    isEducationEmail(userMeta.student_email)
      ? userMeta.student_email!.trim().toLowerCase()
      : null;

  const profileConfirmedEdu =
    Boolean(profileVerification.studentVerifiedAt) &&
    Boolean(profileVerification.studentEmail) &&
    isEducationEmail(profileVerification.studentEmail)
      ? profileVerification.studentEmail!.trim().toLowerCase()
      : null;

  const primaryConfirmedEdu =
    Boolean(user?.email_confirmed_at) && user?.email && isEducationEmail(user.email)
      ? user.email.trim().toLowerCase()
      : null;

  const localConfirmedEdu =
    localConfirmedStudent &&
    Boolean(localConfirmedStudent.verifiedAt) &&
    isEducationEmail(localConfirmedStudent.studentEmail)
      ? localConfirmedStudent.studentEmail.trim().toLowerCase()
      : null;

  const studentEmail =
    metaConfirmedEdu ?? profileConfirmedEdu ?? primaryConfirmedEdu ?? localConfirmedEdu ?? null;

  const metaPendingEdu =
    userMeta.pending_student_email && isEducationEmail(userMeta.pending_student_email)
      ? userMeta.pending_student_email.trim().toLowerCase()
      : null;

  const pendingStudentEmail = studentEmail
    ? null
    : (metaPendingEdu ?? localPendingStudentEmail ?? null);

  const studentVerificationStatus: StudentVerificationStatus = useMemo(() => {
    if (isAdmin) return 'verified';
    if (verifiedEmail && (userRole === 'student' || userRole === 'admin') && studentEmail) {
      return 'verified';
    }
    if (verifiedEmail && pendingStudentEmail) {
      return 'pending_email';
    }
    return 'unverified';
  }, [isAdmin, verifiedEmail, userRole, studentEmail, pendingStudentEmail]);

  const isStudentVerified = studentVerificationStatus === 'verified';
  const institutionName = getInstitutionFromEmail(studentEmail ?? pendingStudentEmail);
  const wowId = useMemo(() => {
    if (!isStudentVerified || !verifiedEmail) return null;
    const stored = (profileVerification.wowId || userMeta.wow_id || '').trim().toUpperCase();
    if (stored.startsWith('WOW-')) return stored;
    return generateWowId(user?.id ?? verifiedEmail);
  }, [isStudentVerified, verifiedEmail, profileVerification.wowId, userMeta.wow_id, user?.id]);

  // Ensure verified users have their WOW ID persisted to Supabase profiles so businesses can verify scans
  useEffect(() => {
    if (!user || !isStudentVerified || !wowId) return;
    if (profileVerification.wowId === wowId) return;
    const meta = (user.user_metadata ?? {}) as {
      first_name?: string;
      last_name?: string;
      country?: string;
    };
    upsertUserProfile({
      id: user.id,
      firstName: meta.first_name ?? '',
      lastName: meta.last_name ?? '',
      email: user.email ?? '',
      studentEmail: studentEmail ?? undefined,
      wowId,
      country: meta.country ?? 'Australia',
    }).catch(() => {});
  }, [user, isStudentVerified, wowId, profileVerification.wowId, studentEmail]);

  const refreshPendingBusinessEdits = useCallback(() => {
    if (!isAdmin) {
      setPendingBusinessEditsCount(0);
      return;
    }
    fetchPendingEditCount()
      .then((count) => setPendingBusinessEditsCount(count))
      .catch(() => {});
  }, [isAdmin]);

  useEffect(() => {
    refreshPendingBusinessEdits();
    if (!isAdmin) return;
    const onUpdate = () => refreshPendingBusinessEdits();
    window.addEventListener(SWD_BUSINESS_PORTAL_EVENT, onUpdate);
    return () => window.removeEventListener(SWD_BUSINESS_PORTAL_EVENT, onUpdate);
  }, [isAdmin, refreshPendingBusinessEdits]);

  const setCountryCode = useCallback((code: string) => {
    const normalized = normalizeCountryCode(code);
    setCountryCodeState(normalized);
    setHasManualCountry(true);
    try {
      localStorage.setItem('swd-country', normalized);
    } catch {}
  }, []);

  const resetCountryToDetected = useCallback(() => {
    setCountryCodeState(detectedCountryCode);
    setHasManualCountry(false);
    try {
      localStorage.removeItem('swd-country');
    } catch {}
  }, [detectedCountryCode]);

  // Always detect visitor's real country from Cloudflare's /cdn-cgi/trace;
  // apply it as active countryCode unless the user manually chose a different country.
  useEffect(() => {
    let active = true;
    fetch('/cdn-cgi/trace')
      .then((res) => (res.ok ? res.text() : ''))
      .then((text) => {
        if (!active || !text) return;
        const match = text.match(/^loc=([A-Z]{2})$/m);
        if (match && match[1] && match[1] !== 'XX' && match[1] !== 'T1') {
          const detected = normalizeCountryCode(match[1]);
          setDetectedCountryCode(detected);
          let savedManual: string | null = null;
          try {
            savedManual = localStorage.getItem('swd-country');
          } catch {}
          if (!savedManual) {
            setCountryCodeState(detected);
          }
        }
      })
      .catch(() => {
        // Local dev fallback already initialized from browser timezone/locale
      });

    return () => {
      active = false;
    };
  }, []);

  // Hydrate Supabase Auth session & sync cloud saved_deals + verified student email
  useEffect(() => {
    let mounted = true;

    const hydrateUser = (sessionUser: User | null) => {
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

        fetchUserStudentVerification(sessionUser.id)
          .then((res) => {
            if (!mounted) return;
            setProfileVerification(res);

            // Auto-sync verified student email & WOW ID into public.profiles when:
            // (a) user signed up & confirmed directly with a .edu email,
            // (b) user has verified metadata not yet written to profiles, or
            // (c) user completed Step 2 before their Step 1 session became active.
            const loginEmail = sessionUser.email?.trim().toLowerCase() ?? '';
            const meta = (sessionUser.user_metadata ?? {}) as {
              first_name?: string;
              last_name?: string;
              country?: string;
              student_email?: string;
              student_verified?: boolean;
              student_verified_at?: string;
              pending_student_email?: string;
              wow_id?: string;
            };
            const cachedProof = loginEmail ? readVerifiedProofMap()[loginEmail] : undefined;

            const confirmedEdu =
              (meta.student_verified === true && meta.student_email && isEducationEmail(meta.student_email)
                ? meta.student_email.trim().toLowerCase()
                : null) ??
              (sessionUser.email_confirmed_at && loginEmail && isEducationEmail(loginEmail)
                ? loginEmail
                : null) ??
              (cachedProof && isEducationEmail(cachedProof.studentEmail) && cachedProof.verifiedAt
                ? cachedProof.studentEmail.trim().toLowerCase()
                : null);

            if (confirmedEdu && (!res.studentVerifiedAt || !res.wowId || res.studentEmail !== confirmedEdu)) {
              const verifiedAt =
                res.studentVerifiedAt ??
                meta.student_verified_at ??
                cachedProof?.verifiedAt ??
                sessionUser.email_confirmed_at ??
                new Date().toISOString();
              const assignedWowId = res.wowId ?? meta.wow_id ?? generateWowId(sessionUser.id);

              setProfileVerification({
                studentEmail: confirmedEdu,
                studentVerifiedAt: verifiedAt,
                wowId: assignedWowId,
              });

              if (!meta.student_verified || meta.student_email !== confirmedEdu || !meta.wow_id) {
                supabase.auth
                  .updateUser({
                    data: {
                      student_email: confirmedEdu,
                      student_verified: true,
                      student_verified_at: verifiedAt,
                      pending_student_email: null,
                      wow_id: assignedWowId,
                    },
                  })
                  .catch(() => {});
              }

              upsertUserProfile({
                id: sessionUser.id,
                firstName: meta.first_name ?? '',
                lastName: meta.last_name ?? '',
                email: loginEmail,
                studentEmail: confirmedEdu,
                studentVerifiedAt: verifiedAt,
                wowId: assignedWowId,
                country: meta.country ?? 'Australia',
              }).catch(() => {});
            } else if (!res.studentVerifiedAt) {
              const pendingEdu =
                meta.pending_student_email && isEducationEmail(meta.pending_student_email)
                  ? meta.pending_student_email.trim().toLowerCase()
                  : null;
              if (pendingEdu && res.studentEmail !== pendingEdu) {
                upsertUserProfile({
                  id: sessionUser.id,
                  firstName: meta.first_name ?? '',
                  lastName: meta.last_name ?? '',
                  email: loginEmail,
                  studentEmail: pendingEdu,
                  studentVerifiedAt: null,
                  country: meta.country ?? 'Australia',
                }).catch(() => {});
              }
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
        setProfileVerification({ studentEmail: null, studentVerifiedAt: null, wowId: null });
      }
    };

    supabase.auth.getSession().then(({ data }) => {
      if (!mounted) return;
      hydrateUser(data.session?.user ?? null);
    });

    const { data: authSub } = supabase.auth.onAuthStateChange((_event, session) => {
      if (!mounted) return;
      hydrateUser(session?.user ?? null);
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
    }, 3600);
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
        title: 'Account signed in',
        description: `Signed in as ${normalized}. Complete Step 2 with your education email to unlock login deals.`,
        variant: 'info',
      });
    },
    [pushToast],
  );

  // Step 1: Register account with regular email. Account sits as NOT VERIFIED until Step 2 email verification completes.
  const signUpWithSupabase = useCallback(
    async (input: {
      email: string;
      password: string;
      firstName: string;
      lastName: string;
      country: string;
    }) => {
      const normalized = input.email.trim().toLowerCase();
      const signupIsEdu = isEducationEmail(normalized);
      const signupRedirect = signupIsEdu
        ? `${getAuthRedirectOrigin()}/verify-student-email/?edu=${encodeURIComponent(normalized)}`
        : `${getAuthRedirectOrigin()}/verify/`;
      const { data, error } = await supabase.auth.signUp({
        email: normalized,
        password: input.password,
        options: {
          emailRedirectTo: signupRedirect,
          data: {
            first_name: input.firstName.trim(),
            last_name: input.lastName.trim(),
            country: input.country,
            role: 'student',
            student_verified: false,
            student_email: null,
            pending_student_email: signupIsEdu ? normalized : null,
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
          studentEmail: signupIsEdu ? normalized : null,
          studentVerifiedAt: null,
          country: input.country,
          role: 'student',
        }).catch(() => {});
      }
      setLocalVerifiedEmail(normalized);
      setLocalPendingStudentEmail(signupIsEdu ? normalized : null);
      try {
        localStorage.setItem('swd-verified-email', normalized);
        if (signupIsEdu) {
          localStorage.setItem(PENDING_STUDENT_EMAIL_KEY, normalized);
        } else {
          localStorage.removeItem(PENDING_STUDENT_EMAIL_KEY);
        }
      } catch {}
      pushToast({
        title: signupIsEdu
          ? 'Confirmation email sent to your student inbox!'
          : 'Step 1 complete — account created',
        description: signupIsEdu
          ? `Click the confirmation link we just emailed to ${normalized} to verify your student status and unlock all deals.`
          : 'Now verify your official student education email in Step 2 to unlock login deals.',
        variant: signupIsEdu ? 'success' : 'info',
      });
      return {};
    },
    [pushToast],
  );

  // Persist verified student email after real 2-step email OTP or confirmation link succeeds
  const markStudentEmailConfirmed = useCallback(
    async (confirmedEduEmail: string) => {
      const normalizedEdu = confirmedEduEmail.trim().toLowerCase();
      const verifiedAt = new Date().toISOString();

      // Always resolve live Supabase session so callback pages don't race initial React state hydration
      let activeUser = user;
      if (!activeUser) {
        const sessionRes = await supabase.auth.getSession().catch(() => null);
        activeUser = sessionRes?.data.session?.user ?? null;
      }

      const activeAccountEmail = activeUser?.email?.trim().toLowerCase() ?? verifiedEmail;
      const assignedWowId = generateWowId(activeUser?.id ?? activeAccountEmail ?? normalizedEdu);

      if (activeUser) {
        const meta = (activeUser.user_metadata ?? {}) as {
          first_name?: string;
          last_name?: string;
          country?: string;
        };
        const { data } = await supabase.auth.updateUser({
          data: {
            student_email: normalizedEdu,
            student_verified: true,
            student_verified_at: verifiedAt,
            pending_student_email: null,
            wow_id: assignedWowId,
          },
        });
        if (data.user) {
          setUser(data.user);
        }
        await upsertUserProfile({
          id: activeUser.id,
          firstName: meta.first_name ?? '',
          lastName: meta.last_name ?? '',
          email: activeUser.email ?? activeAccountEmail ?? '',
          studentEmail: normalizedEdu,
          studentVerifiedAt: verifiedAt,
          wowId: assignedWowId,
          country: meta.country ?? 'Australia',
        }).catch(() => {});
      }

      const proof: VerifiedStudentProof = {
        studentEmail: normalizedEdu,
        verifiedAt,
      };
      if (activeAccountEmail) {
        writeVerifiedProof(activeAccountEmail, proof);
      }
      setLocalConfirmedStudent(proof);
      setProfileVerification({
        studentEmail: normalizedEdu,
        studentVerifiedAt: verifiedAt,
        wowId: assignedWowId,
      });
      setLocalPendingStudentEmail(null);
      try {
        localStorage.removeItem(PENDING_STUDENT_EMAIL_KEY);
      } catch {}

      pushToast({
        title: 'Student email verified!',
        description: `${normalizedEdu} confirmed — all exclusive login deals are now unlocked.`,
        variant: 'success',
      });
    },
    [pushToast, user, verifiedEmail],
  );

  // Step 2A: Validate education email & send real 2-step verification email (OTP + link) to that student inbox
  const sendStudentVerificationEmail = useCallback(
    async (eduEmail: string) => {
      const eduCheck = validateEducationEmail(eduEmail);
      if (!eduCheck.valid) {
        return { error: eduCheck.error ?? 'Please enter a valid education email address.' };
      }

      const redirectUrl = `${getAuthRedirectOrigin()}/verify-student-email/?edu=${encodeURIComponent(eduCheck.normalized)}`;
      const { error } = await studentVerifySupabase.auth.signInWithOtp({
        email: eduCheck.normalized,
        options: {
          shouldCreateUser: true,
          emailRedirectTo: redirectUrl,
          data: {
            is_edu_verification_alias: true,
          },
        },
      });

      if (error) {
        return {
          error:
            error.message ||
            'Could not send verification email to your student inbox. Please try again shortly.',
        };
      }

      // Account STILL remains NOT VERIFIED until the student confirms the email code or link,
      // but persist the pending .edu email to public.profiles (student_verified_at: null)
      // so Admins can see both the signup email and the pending .edu email under Users.
      if (user) {
        const meta = (user.user_metadata ?? {}) as {
          first_name?: string;
          last_name?: string;
          country?: string;
        };
        const { data } = await supabase.auth.updateUser({
          data: {
            pending_student_email: eduCheck.normalized,
            student_verified: false,
          },
        });
        if (data.user) {
          setUser(data.user);
        }
        upsertUserProfile({
          id: user.id,
          firstName: meta.first_name ?? '',
          lastName: meta.last_name ?? '',
          email: user.email ?? '',
          studentEmail: eduCheck.normalized,
          studentVerifiedAt: null,
          country: meta.country ?? 'Australia',
        }).catch(() => {});
      }

      setLocalPendingStudentEmail(eduCheck.normalized);
      try {
        localStorage.setItem(PENDING_STUDENT_EMAIL_KEY, eduCheck.normalized);
      } catch {}

      pushToast({
        title: 'Verification email sent!',
        description: `Check ${eduCheck.normalized} for your verification link or 6-digit code.`,
        variant: 'info',
      });
      return {};
    },
    [pushToast, user],
  );

  // Step 2B (OTP path): Verify the 6-digit code sent to the student's education email
  const verifyStudentEmailOtp = useCallback(
    async (eduEmail: string, code: string) => {
      const eduCheck = validateEducationEmail(eduEmail);
      if (!eduCheck.valid) {
        return { error: eduCheck.error ?? 'Please enter a valid education email address.' };
      }
      const cleanToken = code.replace(/\s+/g, '').trim();
      if (cleanToken.length < 6) {
        return { error: 'Please enter the 6-digit verification code sent to your student email.' };
      }

      let verifiedOk = false;
      let lastErrorMessage = 'Invalid or expired verification code. Please try again or resend.';

      for (const otpType of ['email', 'magiclink', 'signup'] as const) {
        const { data, error } = await studentVerifySupabase.auth.verifyOtp({
          email: eduCheck.normalized,
          token: cleanToken,
          type: otpType,
        });
        if (!error && data.user) {
          verifiedOk = true;
          break;
        }
        if (error?.message) {
          lastErrorMessage = error.message;
        }
      }

      if (!verifiedOk) {
        return { error: lastErrorMessage };
      }

      await studentVerifySupabase.auth.signOut().catch(() => {});
      await markStudentEmailConfirmed(eduCheck.normalized);
      return {};
    },
    [markStudentEmailConfirmed],
  );

  // Step 2B (Link path): Verify the confirmation link clicked from the student's education email inbox
  const verifyStudentEmailFromLinkToken = useCallback(
    async (accessToken: string, expectedEduEmail?: string | null) => {
      if (!accessToken) {
        return { error: 'Missing verification token. Please request a new student verification email.' };
      }
      const { data, error } = await studentVerifySupabase.auth.getUser(accessToken);
      if (error || !data.user?.email) {
        return {
          error:
            error?.message ||
            'This student verification link has expired or is invalid. Please try again.',
        };
      }

      const confirmedEmail = data.user.email.trim().toLowerCase();
      const eduCheck = validateEducationEmail(confirmedEmail);
      if (!eduCheck.valid) {
        return {
          error:
            eduCheck.error ??
            'The confirmed email address is not a recognised student education email.',
        };
      }

      if (expectedEduEmail && expectedEduEmail.trim().toLowerCase() !== confirmedEmail) {
        return {
          error: 'The verification link email does not match your pending student email. Please try again.',
        };
      }

      await studentVerifySupabase.auth.signOut().catch(() => {});
      await markStudentEmailConfirmed(confirmedEmail);
      return { verifiedStudentEmail: confirmedEmail };
    },
    [markStudentEmailConfirmed],
  );

  const resetPendingStudentEmail = useCallback(() => {
    setLocalPendingStudentEmail(null);
    try {
      localStorage.removeItem(PENDING_STUDENT_EMAIL_KEY);
    } catch {}
    if (user) {
      const meta = (user.user_metadata ?? {}) as {
        first_name?: string;
        last_name?: string;
        country?: string;
      };
      supabase.auth
        .updateUser({
          data: { pending_student_email: null },
        })
        .then(({ data }) => {
          if (data.user) setUser(data.user);
        })
        .catch(() => {});
      if (!profileVerification.studentVerifiedAt) {
        upsertUserProfile({
          id: user.id,
          firstName: meta.first_name ?? '',
          lastName: meta.last_name ?? '',
          email: user.email ?? '',
          studentEmail: null,
          studentVerifiedAt: null,
          country: meta.country ?? 'Australia',
        }).catch(() => {});
      }
    }
  }, [user, profileVerification.studentVerifiedAt]);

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
        options: { emailRedirectTo: `${getAuthRedirectOrigin()}/student-portal/` },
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
        redirectTo: `${getAuthRedirectOrigin()}/login/`,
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
    setLocalPendingStudentEmail(null);
    setLocalConfirmedStudent(null);
    setProfileVerification({ studentEmail: null, studentVerifiedAt: null, wowId: null });
    try {
      localStorage.removeItem('swd-verified-email');
      localStorage.removeItem(PENDING_STUDENT_EMAIL_KEY);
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
      studentEmail,
      pendingStudentEmail,
      studentVerificationStatus,
      isStudentVerified,
      institutionName,
      wowId,
      pendingBusinessEditsCount,
      refreshPendingBusinessEdits,
      signUpWithSupabase,
      sendStudentVerificationEmail,
      verifyStudentEmailOtp,
      verifyStudentEmailFromLinkToken,
      resetPendingStudentEmail,
      signInWithSupabase,
      sendMagicLink,
      sendPasswordReset,
      verifyStudent,
      clearVerification,
      countryCode,
      detectedCountryCode,
      hasManualCountry,
      setCountryCode,
      resetCountryToDetected,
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
      studentEmail,
      pendingStudentEmail,
      studentVerificationStatus,
      isStudentVerified,
      institutionName,
      wowId,
      pendingBusinessEditsCount,
      refreshPendingBusinessEdits,
      signUpWithSupabase,
      sendStudentVerificationEmail,
      verifyStudentEmailOtp,
      verifyStudentEmailFromLinkToken,
      resetPendingStudentEmail,
      signInWithSupabase,
      sendMagicLink,
      sendPasswordReset,
      verifyStudent,
      clearVerification,
      countryCode,
      detectedCountryCode,
      hasManualCountry,
      setCountryCode,
      resetCountryToDetected,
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
