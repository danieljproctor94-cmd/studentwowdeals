import { useEffect, useRef, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import {
  AlertTriangle,
  ArrowRight,
  CheckCircle2,
  Loader2,
  RefreshCw,
  ShieldCheck,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { useLocale } from '../hooks/useLocale';
import { studentVerifySupabase } from '../lib/supabase';

export default function VerifyStudentEmailCallbackPage() {
  const { verifyStudentEmailFromLinkToken } = useApp();
  const { l, t } = useLocale();
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();

  const [status, setStatus] = useState<'verifying' | 'success' | 'error'>('verifying');
  const [confirmedEmail, setConfirmedEmail] = useState<string>('');
  const [errorMsg, setErrorMsg] = useState<string>('');
  const ranRef = useRef(false);

  useEffect(() => {
    if (ranRef.current) return;
    ranRef.current = true;

    const hashRaw = window.location.hash.startsWith('#')
      ? window.location.hash.slice(1)
      : window.location.hash;
    const hashParams = new URLSearchParams(hashRaw);
    const accessToken = hashParams.get('access_token') ?? searchParams.get('access_token') ?? '';
    const tokenHash = searchParams.get('token_hash') ?? hashParams.get('token_hash') ?? '';
    const otpType = (searchParams.get('type') ?? hashParams.get('type') ?? 'magiclink') as
      | 'magiclink'
      | 'email'
      | 'signup';
    const pkceCode = searchParams.get('code') ?? '';
    const hashError =
      hashParams.get('error_description') ??
      hashParams.get('error') ??
      searchParams.get('error_description');
    const expectedEdu = searchParams.get('edu');

    // Clean sensitive token hash/query from the address bar immediately
    if (window.location.hash || tokenHash || pkceCode) {
      const cleanUrl = expectedEdu
        ? `${window.location.pathname}?edu=${encodeURIComponent(expectedEdu)}`
        : window.location.pathname;
      window.history.replaceState(null, '', cleanUrl);
    }

    if (hashError) {
      setStatus('error');
      setErrorMsg(
        decodeURIComponent(hashError.replace(/\+/g, ' ')) ||
          'This verification link has expired or is invalid. Please try again.',
      );
      return;
    }

    const resolveAccessToken = async (): Promise<string | null> => {
      if (accessToken) return accessToken;
      if (tokenHash) {
        const { data, error } = await studentVerifySupabase.auth.verifyOtp({
          token_hash: tokenHash,
          type: otpType,
        });
        if (!error && data.session?.access_token) {
          return data.session.access_token;
        }
      }
      if (pkceCode) {
        const { data, error } = await studentVerifySupabase.auth.exchangeCodeForSession(pkceCode);
        if (!error && data.session?.access_token) {
          return data.session.access_token;
        }
      }
      return null;
    };

    void resolveAccessToken().then((resolvedToken) => {
      if (!resolvedToken) {
        setStatus('error');
        setErrorMsg(
          'No verification token was found in this link. Your account is still Not Verified — please request a new student verification email.',
        );
        return;
      }

      verifyStudentEmailFromLinkToken(resolvedToken, expectedEdu).then((res) => {
        if (res.error) {
          setStatus('error');
          setErrorMsg(res.error);
          return;
        }
        setConfirmedEmail(res.verifiedStudentEmail ?? expectedEdu ?? '');
        setStatus('success');
        window.setTimeout(() => {
          navigate(l('/student-portal/'), { replace: true });
        }, 2000);
      });
    });
  }, [l, navigate, searchParams, verifyStudentEmailFromLinkToken]);

  return (
    <div className="mx-auto max-w-lg px-4 py-16 sm:px-6">
      <div className="swd-hero-shadow rounded-[14px] bg-white p-8 text-center sm:p-10 dark:border dark:border-purple-900/50 dark:bg-[#1B1226]">
        {status === 'verifying' && (
          <>
            <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-[#741FA2]/10 text-[#741FA2] dark:bg-purple-500/20 dark:text-purple-200">
              <Loader2 className="h-8 w-8 animate-spin" />
            </div>
            <h1 className="mt-5 text-2xl font-bold text-[#020202] dark:text-white">
              {t('Confirming Your Student Email...', 'Potwierdzanie e-maila studenckiego...')}
            </h1>
            <p className="mt-2 text-sm text-[#3F3F3F] dark:text-slate-300">
              {t(
                'Validating your 2-step education email verification link.',
                'Sprawdzamy Twój link weryfikacyjny.',
              )}
            </p>
          </>
        )}

        {status === 'success' && (
          <>
            <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-emerald-500/12 text-[#23A455] dark:bg-emerald-500/20 dark:text-emerald-300">
              <ShieldCheck className="h-8 w-8" />
            </div>
            <span className="mt-4 inline-flex items-center gap-1 rounded-full bg-emerald-100 px-3 py-1 text-xs font-bold text-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300">
              <CheckCircle2 className="h-3.5 w-3.5" />
              {t('Account Verified', 'Konto zweryfikowane')}
            </span>
            <h1 className="mt-3 text-2xl font-bold text-[#020202] dark:text-white">
              {t('Student Email Confirmed!', 'E-mail studencki potwierdzony!')}
            </h1>
            <p className="mt-2 text-sm text-[#3F3F3F] dark:text-slate-300">
              <strong className="text-[#741FA2] dark:text-purple-300">{confirmedEmail}</strong>{' '}
              {t(
                'is now verified. Redirecting you to your Student Portal & exclusive login deals...',
                'został zweryfikowany. Przekierowujemy Cię do Panelu Studenta...',
              )}
            </p>
            <div className="mt-6">
              <Link
                to={l('/student-portal/')}
                className="inline-flex items-center gap-2 rounded-full bg-[#741FA2] px-6 py-3 text-sm font-semibold text-white transition hover:bg-[#54366D]"
              >
                {t('Open Student Portal Now', 'Otwórz Panel Studenta')}
                <ArrowRight className="h-4 w-4" />
              </Link>
            </div>
          </>
        )}

        {status === 'error' && (
          <>
            <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-amber-500/15 text-amber-600 dark:bg-amber-950/50 dark:text-amber-300">
              <AlertTriangle className="h-8 w-8" />
            </div>
            <span className="mt-4 inline-flex items-center gap-1 rounded-full bg-amber-100 px-3 py-1 text-xs font-bold uppercase tracking-wider text-amber-800 dark:bg-amber-950/60 dark:text-amber-300">
              {t('Account Not Verified', 'Konto niezweryfikowane')}
            </span>
            <h1 className="mt-3 text-2xl font-bold text-[#020202] dark:text-white">
              {t('Verification Link Could Not Be Confirmed', 'Nie udało się potwierdzić linku')}
            </h1>
            <p className="mt-2 text-sm text-[#3F3F3F] dark:text-slate-300">{errorMsg}</p>
            <div className="mt-6 flex flex-col justify-center gap-3 sm:flex-row">
              <Link
                to={l('/verify/')}
                className="inline-flex items-center justify-center gap-2 rounded-full bg-[#741FA2] px-6 py-3 text-sm font-semibold text-white transition hover:bg-[#54366D]"
              >
                <RefreshCw className="h-4 w-4" />
                {t('Try Verification Again', 'Spróbuj ponownie')}
              </Link>
              <Link
                to={l('/student-portal/')}
                className="inline-flex items-center justify-center rounded-full border border-slate-200 px-6 py-3 text-sm font-semibold text-[#181818] transition hover:border-[#741FA2] hover:text-[#741FA2] dark:border-purple-900/60 dark:text-slate-200"
              >
                {t('Back to Portal', 'Wróć do panelu')}
              </Link>
            </div>
          </>
        )}
      </div>
    </div>
  );
}
