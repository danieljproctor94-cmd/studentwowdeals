import { useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { ArrowRight, GraduationCap, Lock, Mail, Sparkles, Store } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { useLocale } from '../hooks/useLocale';

export default function LoginPage() {
  const { l, t } = useLocale();
  const {
    userRole,
    isAdmin,
    verifiedEmail,
    isStudentVerified,
    signInWithSupabase,
    sendMagicLink,
    sendPasswordReset,
    clearVerification,
  } = useApp();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const redirectTarget = searchParams.get('redirect') || '/student-portal';
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [remember, setRemember] = useState(true);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email.trim() || !password) return;
    setError('');
    setLoading(true);
    const res = await signInWithSupabase(email, password);
    setLoading(false);
    if (res.error) {
      setError(res.error);
      return;
    }
    navigate(l(redirectTarget.startsWith('/') ? redirectTarget : '/student-portal'));
  };

  const handleMagicLink = async () => {
    if (!email.trim() || !email.includes('@')) {
      setError(
        t(
          'Enter your email address above first to receive a login link.',
          'Najpierw wpisz swój adres e-mail powyżej, aby otrzymać link logowania.',
        ),
      );
      return;
    }
    setError('');
    setLoading(true);
    const res = await sendMagicLink(email);
    setLoading(false);
    if (res.error) setError(res.error);
  };

  const handleReset = async () => {
    if (!email.trim() || !email.includes('@')) {
      setError(
        t(
          'Enter your email address above first to reset your password.',
          'Najpierw wpisz swój adres e-mail powyżej, aby zresetować hasło.',
        ),
      );
      return;
    }
    setError('');
    const res = await sendPasswordReset(email);
    if (res.error) setError(res.error);
  };

  return (
    <div className="mx-auto max-w-md px-4 py-12 sm:px-6">
      <div className="swd-hero-shadow rounded-[9px] bg-white p-8 dark:border dark:border-purple-900/50 dark:bg-[#1B1226]">
        {verifiedEmail ? (
          <div className="text-center">
            <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-[#741FA2]/10 text-[#741FA2] dark:bg-purple-500/20 dark:text-purple-200">
              <GraduationCap className="h-7 w-7" />
            </div>
            <h1 className="mt-4 text-2xl font-bold text-[#020202] dark:text-white">
              {t("You're signed in", 'Jesteś zalogowany')}
            </h1>
            <p className="mt-2 text-sm text-[#3F3F3F] dark:text-slate-300">
              {t('Logged in as', 'Zalogowano jako')}{' '}
              <strong className="text-[#741FA2] dark:text-purple-300">{verifiedEmail}</strong>
            </p>
            <div className="mt-6 flex flex-col gap-3">
              {(userRole === 'business' || isAdmin) && (
                <Link
                  to="/business"
                  className="inline-flex items-center justify-center gap-2 rounded-full bg-sky-600 py-2.5 text-sm font-semibold text-white transition hover:bg-sky-700"
                >
                  <Store className="h-4 w-4" />
                  {t('Open Business Portal & QR Scanner', 'Otwórz Panel Partnera i skaner QR')}
                  <ArrowRight className="h-4 w-4" />
                </Link>
              )}
              <Link
                to={l('/student-portal')}
                className="inline-flex items-center justify-center gap-2 rounded-full bg-[#741FA2] py-2.5 text-sm font-semibold text-white transition hover:bg-[#54366D]"
              >
                <Sparkles className="h-4 w-4" />
                {isStudentVerified
                  ? t('Open Student Portal', 'Otwórz Panel Studenta')
                  : t('Verify Student Email & Enter Portal', 'Zweryfikuj e-mail studenta i wejdź do panelu')}
                <ArrowRight className="h-4 w-4" />
              </Link>
              <Link
                to={l('/discounts')}
                className="rounded-full border border-[#741FA2]/30 bg-[#741FA2]/5 py-2.5 text-sm font-semibold text-[#741FA2] transition hover:bg-[#741FA2]/12 dark:border-purple-500/40 dark:bg-purple-500/15 dark:text-purple-200"
              >
                {t('Browse Student Discounts', 'Przeglądaj zniżki studenckie')}
              </Link>
              <button
                type="button"
                onClick={() => void clearVerification()}
                className="rounded-full border border-[#A2A2A2]/40 py-2.5 text-sm font-medium text-[#181818] hover:border-[#741FA2] cursor-pointer dark:text-slate-200"
              >
                {t('Sign Out', 'Wyloguj się')}
              </button>
            </div>
          </div>
        ) : (
          <>
            <div className="inline-flex items-center gap-1.5 rounded-full bg-[#741FA2]/10 px-3 py-1 text-xs font-bold text-[#741FA2] dark:bg-purple-500/20 dark:text-purple-200">
              <GraduationCap className="h-3.5 w-3.5" />
              {t('Student Login Portal', 'Logowanie dla studentów')}
            </div>
            <h1 className="mt-3 text-2xl font-bold text-[#020202] dark:text-white">
              {t('Welcome back!', 'Witaj ponownie!')}
            </h1>
            <p className="mt-1 text-sm text-[#3F3F3F] dark:text-slate-300">
              {t(
                'Log in with your account email to access your dashboard & exclusive login deals.',
                'Zaloguj się na swoje konto, aby przejść do panelu i ekskluzywnych kodów studenckich.',
              )}
            </p>

            <form onSubmit={handleSubmit} className="mt-6 space-y-4">
              <div>
                <label
                  htmlFor="login-email"
                  className="block text-xs font-bold uppercase tracking-wider text-[#181818] dark:text-slate-300"
                >
                  {t('Email Address', 'Adres e-mail')}
                </label>
                <div className="relative mt-1.5">
                  <Mail className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                  <input
                    id="login-email"
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder={t('alex@gmail.com', 'jan@gmail.com')}
                    className="h-11 w-full rounded-[8px] border border-[#A2A2A2]/35 bg-[#FAFAFA] pl-10 pr-4 text-sm text-[#181818] focus:border-[#741FA2] focus:bg-white focus:outline-none dark:border-purple-900/60 dark:bg-[#120B1A] dark:text-white"
                  />
                </div>
              </div>

              <div>
                <label
                  htmlFor="login-password"
                  className="block text-xs font-bold uppercase tracking-wider text-[#181818] dark:text-slate-300"
                >
                  {t('Password', 'Hasło')}
                </label>
                <div className="relative mt-1.5">
                  <Lock className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                  <input
                    id="login-password"
                    type="password"
                    required
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="••••••••"
                    className="h-11 w-full rounded-[8px] border border-[#A2A2A2]/35 bg-[#FAFAFA] pl-10 pr-4 text-sm text-[#181818] focus:border-[#741FA2] focus:bg-white focus:outline-none dark:border-purple-900/60 dark:bg-[#120B1A] dark:text-white"
                  />
                </div>
              </div>

              <label className="flex items-center gap-2 text-sm text-[#3F3F3F] dark:text-slate-300">
                <input
                  type="checkbox"
                  checked={remember}
                  onChange={(e) => setRemember(e.target.checked)}
                  className="h-4 w-4 accent-[#741FA2]"
                />
                {t('Remember Me', 'Zapamiętaj mnie')}
              </label>

              {error && <p className="text-xs font-medium text-rose-600">{error}</p>}

              <button
                type="submit"
                disabled={loading}
                className="w-full rounded-full bg-[#741FA2] py-3 text-sm font-medium text-white transition hover:bg-[#54366D] disabled:opacity-60 cursor-pointer"
              >
                {loading ? t('Signing In...', 'Logowanie...') : t('Log In', 'Zaloguj się')}
              </button>
            </form>

            <div className="my-5 flex items-center gap-3 text-xs text-slate-400">
              <span className="h-px flex-1 bg-slate-200 dark:bg-purple-900/50" />
              <span>{t('Or', 'Lub')}</span>
              <span className="h-px flex-1 bg-slate-200 dark:bg-purple-900/50" />
            </div>

            <button
              type="button"
              disabled={loading}
              onClick={() => void handleMagicLink()}
              className="w-full rounded-full border border-[#A2A2A2]/35 bg-white py-2.5 text-sm font-medium text-[#181818] transition hover:border-[#741FA2] hover:text-[#741FA2] cursor-pointer dark:border-purple-900/60 dark:bg-[#231833] dark:text-slate-200"
            >
              {t('Email me a login link', 'Wyślij link logowania na e-mail')}
            </button>

            <div className="mt-6 flex items-center justify-between text-xs text-[#3F3F3F] dark:text-slate-400">
              <button
                type="button"
                onClick={() => void handleReset()}
                className="text-[#741FA2] hover:underline cursor-pointer dark:text-purple-300"
              >
                {t('Forgot your password?', 'Nie pamiętasz hasła?')}
              </button>
              <Link
                to={l('/join-now')}
                className="font-semibold text-[#741FA2] hover:underline dark:text-purple-300"
              >
                {t('Join Now!', 'Dołącz za darmo!')}
              </Link>
            </div>

            <div className="mt-5 border-t border-slate-100 pt-4 text-center text-xs text-slate-500 dark:border-purple-900/50 dark:text-slate-400">
              {t('Partner business managing an in-store deal?', 'Jesteś partnerem biznesowym?')}{' '}
              <Link
                to="/business/login"
                className="font-semibold text-[#741FA2] hover:underline dark:text-purple-300"
              >
                {t('Business Portal Login', 'Logowanie do Panelu Partnera')} &rarr;
              </Link>
            </div>
          </>
        )}
      </div>
    </div>
  );
}
