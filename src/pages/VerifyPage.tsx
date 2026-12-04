import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, CheckCircle2, Lock, LogOut, Mail, ShieldCheck } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { CountryFlag } from '../components/CountryFlag';
import { RecentJoinPopup, recordLocalRecentJoiner } from '../components/RecentJoinPopup';
import { ThemedSelect } from '../components/ThemedSelect';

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
  { code: 'TH', name: 'Thailand' },
  { code: 'SG', name: 'Singapore' },
  { code: 'ID', name: 'Indonesia' },
];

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
  const { verifiedEmail, signUpWithSupabase, clearVerification, countryCode } = useApp();
  const [firstName, setFirstName] = useState('');
  const [lastName, setLastName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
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

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = email.trim().toLowerCase();
    if (!cleaned || !cleaned.includes('@') || !cleaned.includes('.')) {
      setError('Please enter a valid email address.');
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
    setFirstName('');
    setLastName('');
    setEmail('');
    setPassword('');
  };

  return (
    <div className="mx-auto max-w-2xl px-4 py-12 sm:px-6 lg:px-8">
      <div className="swd-hero-shadow rounded-[9px] bg-white p-8 sm:p-10 dark:border dark:border-purple-900/50 dark:bg-[#1B1226]">
        {verifiedEmail ? (
          <div className="text-center">
            <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-[#741FA2]/10 text-[#741FA2] dark:bg-purple-500/20 dark:text-[#00E5FF]">
              <ShieldCheck className="h-8 w-8" />
            </div>
            <h1 className="mt-5 text-3xl font-bold text-[#020202] dark:text-white">
              Your Student Wow Deals Account is Active
            </h1>
            <p className="mt-2 text-sm text-[#3F3F3F] dark:text-slate-300">
              Verified for{' '}
              <span className="font-semibold text-[#741FA2] dark:text-purple-300">
                {verifiedEmail}
              </span>
              . All locked student codes and deals are now unlocked and synced with Supabase Cloud.
            </p>

            <div className="mt-8 flex flex-col justify-center gap-3 sm:flex-row">
              <Link
                to="/discounts"
                className="inline-flex items-center justify-center gap-2 rounded-full bg-[#741FA2] px-7 py-3 text-sm font-medium text-white transition hover:bg-[#54366D]"
              >
                Explore All Discounts
                <ArrowRight className="h-4 w-4" />
              </Link>
              <button
                type="button"
                onClick={() => void clearVerification()}
                className="inline-flex items-center justify-center gap-2 rounded-full border border-[#A2A2A2]/35 bg-white px-6 py-3 text-sm font-medium text-[#181818] transition hover:border-[#741FA2]/40 hover:text-[#741FA2] cursor-pointer dark:border-purple-900/60 dark:bg-[#231833] dark:text-slate-200"
              >
                <LogOut className="h-4 w-4" />
                Sign Out
              </button>
            </div>
          </div>
        ) : (
          <div>
            <h1 className="text-3xl font-bold text-[#020202] dark:text-white">
              Get the best student discounts, freebies &amp; guides!
            </h1>
            <p className="mt-2 text-sm leading-relaxed text-[#3F3F3F] dark:text-slate-300">
              Join over 400,000+ students saving online and in-store — 100% free forever.
            </p>

            <form onSubmit={handleSubmit} className="mt-7 space-y-4">
              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label
                    htmlFor="join-first"
                    className="block text-xs font-bold uppercase tracking-wider text-[#181818] dark:text-slate-300"
                  >
                    First Name
                  </label>
                  <input
                    id="join-first"
                    type="text"
                    required
                    value={firstName}
                    onChange={(e) => setFirstName(e.target.value)}
                    placeholder="First Name"
                    className="mt-1.5 h-11 w-full rounded-[8px] border border-[#A2A2A2]/35 bg-[#FAFAFA] px-4 text-sm text-[#181818] focus:border-[#741FA2] focus:bg-white focus:outline-none dark:border-purple-900/60 dark:bg-[#120B1A] dark:text-white"
                  />
                </div>
                <div>
                  <label
                    htmlFor="join-last"
                    className="block text-xs font-bold uppercase tracking-wider text-[#181818] dark:text-slate-300"
                  >
                    Last Name
                  </label>
                  <input
                    id="join-last"
                    type="text"
                    required
                    value={lastName}
                    onChange={(e) => setLastName(e.target.value)}
                    placeholder="Last Name"
                    className="mt-1.5 h-11 w-full rounded-[8px] border border-[#A2A2A2]/35 bg-[#FAFAFA] px-4 text-sm text-[#181818] focus:border-[#741FA2] focus:bg-white focus:outline-none dark:border-purple-900/60 dark:bg-[#120B1A] dark:text-white"
                  />
                </div>
              </div>

              <div>
                <label
                  htmlFor="join-email"
                  className="block text-xs font-bold uppercase tracking-wider text-[#181818] dark:text-slate-300"
                >
                  Your Personal or Student Email
                </label>
                <div className="relative mt-1.5">
                  <Mail className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                  <input
                    id="join-email"
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="alex@email.com"
                    className="h-11 w-full rounded-[8px] border border-[#A2A2A2]/35 bg-[#FAFAFA] pl-10 pr-4 text-sm text-[#181818] focus:border-[#741FA2] focus:bg-white focus:outline-none dark:border-purple-900/60 dark:bg-[#120B1A] dark:text-white"
                  />
                </div>
              </div>

              <div>
                <label
                  htmlFor="join-password"
                  className="block text-xs font-bold uppercase tracking-wider text-[#181818] dark:text-slate-300"
                >
                  Create Password
                </label>
                <div className="relative mt-1.5">
                  <Lock className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                  <input
                    id="join-password"
                    type="password"
                    required
                    minLength={6}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="At least 6 characters"
                    className="h-11 w-full rounded-[8px] border border-[#A2A2A2]/35 bg-[#FAFAFA] pl-10 pr-4 text-sm text-[#181818] focus:border-[#741FA2] focus:bg-white focus:outline-none dark:border-purple-900/60 dark:bg-[#120B1A] dark:text-white"
                  />
                </div>
              </div>

              <div>
                <label
                  htmlFor="join-country"
                  className="block text-xs font-bold uppercase tracking-wider text-[#181818] dark:text-slate-300"
                >
                  Select your country
                </label>
                <div className="mt-1.5">
                  <ThemedSelect
                    id="join-country"
                    ariaLabel="Select your country"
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
                  I agree to the{' '}
                  <Link
                    to="/terms-and-conditions"
                    className="font-semibold text-[#741FA2] underline dark:text-purple-300"
                  >
                    terms and conditions
                  </Link>{' '}
                  and{' '}
                  <Link
                    to="/privacy-policy"
                    className="font-semibold text-[#741FA2] underline dark:text-purple-300"
                  >
                    privacy policy
                  </Link>
                  .
                </span>
              </label>

              {error && <p className="text-xs font-medium text-rose-600">{error}</p>}

              <button
                type="submit"
                disabled={loading}
                className="w-full rounded-full bg-[#741FA2] py-3 text-[16px] font-medium text-white shadow-xs transition hover:bg-[#54366D] disabled:opacity-60 cursor-pointer"
              >
                {loading ? 'Creating Account...' : 'Join Now!'}
              </button>
            </form>

            <div className="mt-6 flex flex-wrap items-center justify-between gap-2 border-t border-slate-200/80 pt-5 text-sm dark:border-purple-900/50">
              <span className="text-[#3F3F3F] dark:text-slate-300">
                Already have an account?{' '}
                <Link
                  to="/login"
                  className="font-semibold text-[#741FA2] hover:underline dark:text-purple-300"
                >
                  Log in
                </Link>
              </span>
              <span className="inline-flex items-center gap-1 text-xs font-medium text-[#23A455]">
                <CheckCircle2 className="h-4 w-4" />
                100% Free Forever
              </span>
            </div>
          </div>
        )}
      </div>
      {!verifiedEmail && <RecentJoinPopup preferredCountryCode={selectedFlagCode || countryCode} />}
    </div>
  );
}
