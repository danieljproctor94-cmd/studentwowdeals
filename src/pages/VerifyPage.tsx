import { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  AlertCircle,
  AlertTriangle,
  ArrowRight,
  Check,
  CheckCircle2,
  Eye,
  EyeOff,
  GraduationCap,
  Lock,
  LogOut,
  Mail,
  ShieldCheck,
  Sparkles,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { useLocale } from '../hooks/useLocale';
import { CountryFlag } from '../components/CountryFlag';
import { RecentJoinPopup, recordLocalRecentJoiner } from '../components/RecentJoinPopup';
import { ThemedSelect } from '../components/ThemedSelect';
import { StudentEmailVerificationFlow } from '../components/StudentEmailVerificationFlow';

const SIGNUP_COUNTRIES: { code: string; name: string }[] = [
  { code: 'AU', name: 'Australia' },
  { code: 'NZ', name: 'New Zealand' },
  { code: 'GB', name: 'United Kingdom' },
  { code: 'US', name: 'United States of America' },
  { code: 'CA', name: 'Canada' },
  { code: 'DK', name: 'Denmark' },
  { code: 'NO', name: 'Norway' },
  { code: 'SE', name: 'Sweden' },
  { code: 'FR', name: 'France' },
  { code: 'ES', name: 'Spain' },
  { code: 'IT', name: 'Italy' },
  { code: 'DE', name: 'Germany' },
  { code: 'PL', name: 'Poland' },
  { code: 'TH', name: 'Thailand' },
  { code: 'SG', name: 'Singapore' },
  { code: 'ID', name: 'Indonesia' },
];

const BASIC_EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

function resolveCountryName(code: string): string {
  const upper = code.toUpperCase();
  const normalized = upper === 'UK' ? 'GB' : upper;
  const known = SIGNUP_COUNTRIES.find((c) => c.code === normalized);
  if (known) return known.name;
  try {
    const display = new Intl.DisplayNames(['en'], { type: 'region' }).of(normalized);
    if (display && display !== normalized) return display;
  } catch {
    // Ignore Intl errors
  }
  return 'Other';
}

export default function VerifyPage() {
  const {
    verifiedEmail,
    studentEmail: existingStudentEmail,
    studentVerificationStatus,
    isStudentVerified,
    institutionName,
    signUpWithSupabase,
    clearVerification,
    countryCode,
  } = useApp();
  const { isPl, l, t } = useLocale();
  const navigate = useNavigate();

  // Step 1: Register with regular email (creates account in Not Verified status)
  const [firstName, setFirstName] = useState('');
  const [lastName, setLastName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [country, setCountry] = useState(() => resolveCountryName(countryCode));
  const [userEditedCountry, setUserEditedCountry] = useState(false);
  const [agreed, setAgreed] = useState(true);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  // Keep country auto-selected if geo-detection resolves after initial mount
  useEffect(() => {
    if (!userEditedCountry) {
      setCountry(resolveCountryName(countryCode));
    }
  }, [countryCode, userEditedCountry]);

  const countryOptions = useMemo(() => {
    const detectedName = resolveCountryName(countryCode);
    const exists = SIGNUP_COUNTRIES.some((c) => c.name === detectedName);
    const list = [...SIGNUP_COUNTRIES];
    if (!exists && detectedName !== 'Other') {
      list.unshift({ code: countryCode.toUpperCase(), name: detectedName });
    }
    list.push({ code: 'OTHER', name: 'Other' });
    return list;
  }, [countryCode]);

  const selectedFlagCode =
    countryOptions.find((c) => c.name === country)?.code ?? countryCode;

  const handleStep1Register = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = email.trim().toLowerCase();
    if (!firstName.trim() || !lastName.trim()) {
      setError('Please enter both your first and last name.');
      return;
    }
    if (!BASIC_EMAIL_REGEX.test(cleaned)) {
      setError('Please enter a valid regular email address.');
      return;
    }
    if (password.length < 6) {
      setError('Password must be at least 6 characters.');
      return;
    }
    if (!agreed) {
      setError('Please agree to the terms and conditions.');
      return;
    }

    setError('');
    setLoading(true);
    const res = await signUpWithSupabase({
      email: cleaned,
      password,
      firstName,
      lastName,
      country,
    });
    setLoading(false);

    if (res.error) {
      setError(res.error);
      return;
    }

    recordLocalRecentJoiner(firstName, lastName, country);
    setPassword('');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  // Once Step 1 creates an account (verifiedEmail is set), automatically show Step 2 until verified
  const activeStep: 1 | 2 = verifiedEmail ? 2 : 1;

  return (
    <div className="mx-auto max-w-2xl px-4 py-12 sm:px-6 lg:px-8">
      <div className="swd-hero-shadow rounded-[12px] bg-white p-8 sm:p-10 dark:border dark:border-purple-900/50 dark:bg-[#1B1226]">
        {verifiedEmail && isStudentVerified ? (
          <div className="text-center">
            <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-emerald-500/12 text-[#23A455] dark:bg-emerald-500/20 dark:text-emerald-300">
              <ShieldCheck className="h-8 w-8" />
            </div>
            <h1 className="mt-5 text-3xl font-bold text-[#020202] dark:text-white">
              {t('Your Student Account is Verified', 'Twoje konto studenta jest zweryfikowane')}
            </h1>
            <p className="mt-2 text-sm text-[#3F3F3F] dark:text-slate-300">
              {t('Signed in as', 'Zalogowano jako')}{' '}
              <span className="font-semibold text-[#020202] dark:text-white">{verifiedEmail}</span>
              {existingStudentEmail && (
                <>
                  {' '}
                  &middot; {t('Verified student email', 'Zweryfikowany e-mail studenta')}{' '}
                  <span className="font-semibold text-[#741FA2] dark:text-purple-300">
                    {existingStudentEmail}
                  </span>
                </>
              )}
              .
            </p>
            {institutionName && (
              <div className="mt-3 inline-flex items-center gap-1.5 rounded-full bg-[#741FA2]/10 px-3.5 py-1 text-xs font-semibold text-[#741FA2] dark:bg-purple-500/20 dark:text-purple-200">
                <GraduationCap className="h-3.5 w-3.5" />
                {institutionName}
              </div>
            )}

            <div className="mt-8 flex flex-col justify-center gap-3 sm:flex-row">
              <Link
                to={l('/student-portal')}
                className="inline-flex items-center justify-center gap-2 rounded-full bg-[#741FA2] px-7 py-3 text-sm font-semibold text-white transition hover:bg-[#54366D]"
              >
                <Sparkles className="h-4 w-4" />
                {t('Open Student Portal', 'Otwórz Panel Studenta')}
                <ArrowRight className="h-4 w-4" />
              </Link>
              <Link
                to={l('/discounts')}
                className="inline-flex items-center justify-center gap-2 rounded-full border border-[#741FA2]/30 bg-[#741FA2]/5 px-6 py-3 text-sm font-semibold text-[#741FA2] transition hover:bg-[#741FA2]/12 dark:border-purple-500/40 dark:bg-purple-500/15 dark:text-purple-200"
              >
                {t('Browse All Discounts', 'Przeglądaj wszystkie zniżki')}
              </Link>
              <button
                type="button"
                onClick={() => void clearVerification()}
                className="inline-flex items-center justify-center gap-2 rounded-full border border-[#A2A2A2]/35 bg-white px-5 py-3 text-sm font-medium text-[#181818] transition hover:border-[#741FA2]/40 hover:text-[#741FA2] cursor-pointer dark:border-purple-900/60 dark:bg-[#231833] dark:text-slate-200"
              >
                <LogOut className="h-4 w-4" />
                {t('Sign Out', 'Wyloguj się')}
              </button>
            </div>
          </div>
        ) : (
          <div>
            {/* 2-Step Progress Stepper */}
            <div className="mb-7 flex items-center gap-3">
              <div className="flex flex-1 items-center gap-2.5">
                <span
                  className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-xs font-bold transition ${
                    activeStep === 2
                      ? 'bg-[#23A455] text-white'
                      : 'bg-[#741FA2] text-white ring-4 ring-[#741FA2]/15'
                  }`}
                >
                  {activeStep === 2 ? <Check className="h-4 w-4" /> : '1'}
                </span>
                <div className="min-w-0">
                  <p className="text-[11px] font-bold uppercase tracking-wider text-[#741FA2] dark:text-purple-300">
                    {t('Step 1', 'Krok 1')}
                  </p>
                  <p className="truncate text-xs font-semibold text-[#020202] dark:text-white">
                    {t('Create Account', 'Załóż konto')}
                  </p>
                </div>
              </div>

              <div
                className={`h-0.5 w-10 rounded-full transition sm:w-16 ${
                  activeStep === 2 ? 'bg-[#741FA2]' : 'bg-slate-200 dark:bg-purple-900/60'
                }`}
              />

              <div className="flex flex-1 items-center gap-2.5">
                <span
                  className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-xs font-bold transition ${
                    activeStep === 2
                      ? 'bg-[#741FA2] text-white ring-4 ring-[#741FA2]/15'
                      : 'border border-slate-300 bg-slate-50 text-slate-400 dark:border-purple-800 dark:bg-[#120B1A] dark:text-slate-500'
                  }`}
                >
                  2
                </span>
                <div className="min-w-0">
                  <p
                    className={`text-[11px] font-bold uppercase tracking-wider ${
                      activeStep === 2
                        ? 'text-[#741FA2] dark:text-purple-300'
                        : 'text-slate-400 dark:text-slate-500'
                    }`}
                  >
                    {t('Step 2', 'Krok 2')}
                  </p>
                  <p
                    className={`truncate text-xs font-semibold ${
                      activeStep === 2
                        ? 'text-[#020202] dark:text-white'
                        : 'text-slate-500 dark:text-slate-400'
                    }`}
                  >
                    {t('2-Step Student Email Verify', 'Weryfikacja e-maila studenta')}
                  </p>
                </div>
              </div>
            </div>

            {activeStep === 1 ? (
              <>
                <h1 className="text-3xl font-bold text-[#020202] dark:text-white">
                  {t('Join Student Wow Deals Free', 'Dołącz za darmo do Student Wow Deals')}
                </h1>
                <p className="mt-2 text-sm leading-relaxed text-[#3F3F3F] dark:text-slate-300">
                  {isPl ? (
                    <>
                      Najpierw załóż konto za pomocą zwykłego adresu e-mail. W kroku 2 potwierdzisz swój uczelniany adres e-mail, aby odblokować wszystkie zniżki studenckie.
                    </>
                  ) : (
                    <>
                      Register with your regular email first. In Step 2, you&apos;ll enter your
                      official education email and confirm it via email — until confirmed, your account
                      sits as <strong>Not Verified</strong>.
                    </>
                  )}
                </p>

                <form onSubmit={(e) => void handleStep1Register(e)} className="mt-7 space-y-4">
                  <div className="grid gap-4 sm:grid-cols-2">
                    <div>
                      <label
                        htmlFor="join-first"
                        className="block text-xs font-bold uppercase tracking-wider text-[#181818] dark:text-slate-300"
                      >
                        {t('First Name', 'Imię')}
                      </label>
                      <input
                        id="join-first"
                        type="text"
                        required
                        value={firstName}
                        onChange={(e) => setFirstName(e.target.value)}
                        placeholder={t('First Name', 'Imię')}
                        className="mt-1.5 h-11 w-full rounded-[8px] border border-[#A2A2A2]/35 bg-[#FAFAFA] px-4 text-sm text-[#181818] focus:border-[#741FA2] focus:bg-white focus:outline-none dark:border-purple-900/60 dark:bg-[#120B1A] dark:text-white"
                      />
                    </div>
                    <div>
                      <label
                        htmlFor="join-last"
                        className="block text-xs font-bold uppercase tracking-wider text-[#181818] dark:text-slate-300"
                      >
                        {t('Last Name', 'Nazwisko')}
                      </label>
                      <input
                        id="join-last"
                        type="text"
                        required
                        value={lastName}
                        onChange={(e) => setLastName(e.target.value)}
                        placeholder={t('Last Name', 'Nazwisko')}
                        className="mt-1.5 h-11 w-full rounded-[8px] border border-[#A2A2A2]/35 bg-[#FAFAFA] px-4 text-sm text-[#181818] focus:border-[#741FA2] focus:bg-white focus:outline-none dark:border-purple-900/60 dark:bg-[#120B1A] dark:text-white"
                      />
                    </div>
                  </div>

                  <div>
                    <label
                      htmlFor="join-email"
                      className="block text-xs font-bold uppercase tracking-wider text-[#181818] dark:text-slate-300"
                    >
                      {t('Regular / Personal Email Address', 'Prywatny adres e-mail')}
                    </label>
                    <div className="relative mt-1.5">
                      <Mail className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                      <input
                        id="join-email"
                        type="email"
                        required
                        value={email}
                        onChange={(e) => {
                          setEmail(e.target.value);
                          if (error) setError('');
                        }}
                        placeholder={t('alex@gmail.com', 'jan@gmail.com')}
                        className="h-11 w-full rounded-[8px] border border-[#A2A2A2]/35 bg-[#FAFAFA] pl-10 pr-4 text-sm text-[#181818] focus:border-[#741FA2] focus:bg-white focus:outline-none dark:border-purple-900/60 dark:bg-[#120B1A] dark:text-white"
                      />
                    </div>
                    <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                      {t(
                        "Used to log in to your account. Next, you'll verify your official student education email via email.",
                        'Służy do logowania na konto. W kolejnym kroku zweryfikujesz adres uczelniany.',
                      )}
                    </p>
                  </div>

                  <div>
                    <label
                      htmlFor="join-password"
                      className="block text-xs font-bold uppercase tracking-wider text-[#181818] dark:text-slate-300"
                    >
                      {t('Create Password', 'Utwórz hasło')}
                    </label>
                    <div className="relative mt-1.5">
                      <Lock className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                      <input
                        id="join-password"
                        type={showPassword ? 'text' : 'password'}
                        required
                        minLength={6}
                        value={password}
                        onChange={(e) => {
                          setPassword(e.target.value);
                          if (error) setError('');
                        }}
                        placeholder={t('At least 6 characters', 'Minimum 6 znaków')}
                        className="h-11 w-full rounded-[8px] border border-[#A2A2A2]/35 bg-[#FAFAFA] pl-10 pr-11 text-sm text-[#181818] focus:border-[#741FA2] focus:bg-white focus:outline-none dark:border-purple-900/60 dark:bg-[#120B1A] dark:text-white"
                      />
                      <button
                        type="button"
                        onClick={() => setShowPassword((prev) => !prev)}
                        aria-label={showPassword ? 'Hide password' : 'Show password'}
                        className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-[#741FA2] cursor-pointer"
                      >
                        {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                      </button>
                    </div>
                  </div>

                  <div>
                    <label
                      htmlFor="join-country"
                      className="block text-xs font-bold uppercase tracking-wider text-[#181818] dark:text-slate-300"
                    >
                      {t('Select your country', 'Wybierz swój kraj')}
                    </label>
                    <div className="mt-1.5">
                      <ThemedSelect
                        id="join-country"
                        ariaLabel={t('Select your country', 'Wybierz swój kraj')}
                        value={country}
                        onChange={(val) => {
                          setUserEditedCountry(true);
                          setCountry(val);
                        }}
                        variant="field"
                        leftIcon={<CountryFlag code={selectedFlagCode} className="h-5 w-5" />}
                        options={countryOptions.map((c) => ({
                          value: c.name,
                          label: c.name,
                          icon: <CountryFlag code={c.code} className="h-5 w-5" />,
                        }))}
                      />
                    </div>
                  </div>

                  <label className="flex items-start gap-2.5 text-sm text-[#3F3F3F] dark:text-slate-300">
                    <input
                      type="checkbox"
                      checked={agreed}
                      onChange={(e) => setAgreed(e.target.checked)}
                      className="mt-1 h-4 w-4 accent-[#741FA2]"
                    />
                    <span>
                      {t('I agree to the', 'Akceptuję')}{' '}
                      <Link
                        to={l('/terms-and-conditions')}
                        className="font-semibold text-[#741FA2] underline dark:text-purple-300"
                      >
                        {t('terms and conditions', 'regulamin')}
                      </Link>{' '}
                      {t('and', 'oraz')}{' '}
                      <Link
                        to={l('/privacy-policy')}
                        className="font-semibold text-[#741FA2] underline dark:text-purple-300"
                      >
                        {t('privacy policy', 'politykę prywatności')}
                      </Link>
                      .
                    </span>
                  </label>

                  {error && (
                    <div className="flex items-start gap-2 rounded-[9px] border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs font-medium text-rose-700 dark:border-rose-900/60 dark:bg-rose-950/40 dark:text-rose-300">
                      <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
                      <span>{error}</span>
                    </div>
                  )}

                  <button
                    type="submit"
                    disabled={loading}
                    className="inline-flex w-full items-center justify-center gap-2 rounded-full bg-[#741FA2] py-3 text-[15px] font-semibold text-white shadow-xs transition hover:bg-[#54366D] disabled:opacity-60 cursor-pointer"
                  >
                    {loading
                      ? t('Creating Account...', 'Tworzenie konta...')
                      : t('Create Account & Continue to Step 2', 'Załóż konto i przejdź do kroku 2')}
                    <ArrowRight className="h-4 w-4" />
                  </button>
                </form>
              </>
            ) : (
              <>
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="inline-flex items-center gap-1.5 rounded-full bg-amber-100 px-3 py-1 text-xs font-bold text-amber-800 dark:bg-amber-950/60 dark:text-amber-300">
                    <AlertTriangle className="h-3.5 w-3.5" />
                    {t('Account Status: Not Verified', 'Status konta: Niezweryfikowane')}
                  </span>
                  <button
                    type="button"
                    onClick={() => void clearVerification()}
                    className="inline-flex items-center gap-1 text-xs font-semibold text-slate-500 hover:text-rose-600 cursor-pointer dark:text-slate-400"
                  >
                    <LogOut className="h-3.5 w-3.5" />
                    {t('Sign Out', 'Wyloguj się')}
                  </button>
                </div>

                <h1 className="mt-3 text-2xl font-bold text-[#020202] sm:text-3xl dark:text-white">
                  {studentVerificationStatus === 'pending_email'
                    ? t('Confirm Your Student Email', 'Potwierdź swój e-mail studencki')
                    : t('2-Step Verify Your Student Email', 'Zweryfikuj swój e-mail studencki')}
                </h1>
                <p className="mt-1.5 text-sm leading-relaxed text-[#3F3F3F] dark:text-slate-300">
                  {isPl ? (
                    <>
                      Twoje konto (<strong>{verifiedEmail}</strong>) zostało utworzone. Podaj swój uczelniany adres e-mail i kliknij link potwierdzający, aby odblokować zniżki.
                    </>
                  ) : (
                    <>
                      Your account (<strong>{verifiedEmail}</strong>) is created, but sits as{' '}
                      <strong>Not Verified</strong> until you enter an official education email and
                      confirm the verification email we send you.
                    </>
                  )}
                </p>

                <div className="mt-6">
                  <StudentEmailVerificationFlow
                    onVerified={() => navigate(l('/student-portal'))}
                  />
                </div>

                <div className="mt-6 flex flex-wrap items-center justify-between gap-2 border-t border-slate-200/80 pt-5 text-xs text-[#3F3F3F] dark:border-purple-900/50 dark:text-slate-400">
                  <span>{t('Need to verify later?', 'Chcesz zweryfikować później?')}</span>
                  <Link
                    to={l('/student-portal')}
                    className="font-semibold text-[#741FA2] hover:underline dark:text-purple-300"
                  >
                    {t(
                      'Continue to Portal (Unverified — deals stay locked)',
                      'Przejdź do panelu (oferty pozostaną zablokowane)',
                    )}{' '}
                    &rarr;
                  </Link>
                </div>
              </>
            )}

            {activeStep === 1 && (
              <div className="mt-6 flex flex-wrap items-center justify-between gap-2 border-t border-slate-200/80 pt-5 text-sm dark:border-purple-900/50">
                <span className="text-[#3F3F3F] dark:text-slate-300">
                  {t('Already have an account?', 'Masz już konto?')}{' '}
                  <Link
                    to={l('/login')}
                    className="font-semibold text-[#741FA2] hover:underline dark:text-purple-300"
                  >
                    {t('Log in to Student Portal', 'Zaloguj się do Panelu Studenta')}
                  </Link>
                </span>
                <span className="inline-flex items-center gap-1 text-xs font-medium text-[#23A455]">
                  <CheckCircle2 className="h-4 w-4" />
                  {t('100% Free Forever', '100% za darmo na zawsze')}
                </span>
              </div>
            )}
          </div>
        )}
      </div>
      {!verifiedEmail && (
        <RecentJoinPopup
          preferredCountryCode={
            selectedFlagCode && selectedFlagCode !== 'OTHER' ? selectedFlagCode : countryCode
          }
        />
      )}
    </div>
  );
}
