import { useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  CheckCircle2,
  GraduationCap,
  LogOut,
  Mail,
  ShieldCheck,
  Sparkles,
} from 'lucide-react';
import { useApp } from '../context/AppContext';

export default function VerifyPage() {
  const { verifiedEmail, verifyStudent, clearVerification } = useApp();
  const [email, setEmail] = useState('');
  const [university, setUniversity] = useState('');
  const [error, setError] = useState('');

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = email.trim().toLowerCase();
    if (!cleaned || !cleaned.includes('@') || !cleaned.includes('.')) {
      setError('Please enter a valid academic email address.');
      return;
    }
    setError('');
    verifyStudent(cleaned);
    setEmail('');
    setUniversity('');
  };

  return (
    <div className="mx-auto max-w-3xl px-4 py-12 sm:px-6 lg:px-8">
      <div className="rounded-3xl border border-slate-200 bg-white p-8 shadow-sm sm:p-10 dark:border-slate-800 dark:bg-slate-900">
        {verifiedEmail ? (
          <div className="text-center">
            <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl bg-emerald-500/15 text-emerald-600 dark:text-emerald-400">
              <ShieldCheck className="h-8 w-8" />
            </div>
            <h1 className="mt-5 text-3xl font-extrabold text-slate-900 dark:text-white">
              Your Student Pass is Active
            </h1>
            <p className="mt-2 text-sm text-slate-600 dark:text-slate-400">
              Verified for <span className="font-semibold text-slate-900 dark:text-white">{verifiedEmail}</span>. All locked promo codes and student exclusives are now unlocked.
            </p>

            <div className="mt-8 flex flex-col justify-center gap-3 sm:flex-row">
              <Link
                to="/deals"
                className="inline-flex items-center justify-center gap-2 rounded-xl bg-indigo-600 px-6 py-3 text-sm font-semibold text-white transition hover:bg-indigo-500"
              >
                Explore Unlocked Deals
                <ArrowRight className="h-4 w-4" />
              </Link>
              <button
                type="button"
                onClick={clearVerification}
                className="inline-flex items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white px-5 py-3 text-sm font-semibold text-slate-700 transition hover:bg-slate-50 cursor-pointer dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
              >
                <LogOut className="h-4 w-4" />
                Switch Student Email
              </button>
            </div>
          </div>
        ) : (
          <div>
            <div className="inline-flex items-center gap-2 rounded-full bg-indigo-50 px-3.5 py-1 text-xs font-semibold text-indigo-700 dark:bg-indigo-500/15 dark:text-indigo-300">
              <GraduationCap className="h-4 w-4" />
              Instant Academic Verification
            </div>

            <h1 className="mt-4 text-3xl font-extrabold text-slate-900 dark:text-white">
              Unlock Verified Student Promo Codes
            </h1>
            <p className="mt-2 text-sm leading-relaxed text-slate-600 dark:text-slate-400">
              Verify once with your university or college email (.edu, .ac.uk, .edu.au, etc.) to reveal single-use student codes and boosted cashback offers.
            </p>

            <form onSubmit={handleSubmit} className="mt-7 space-y-4">
              <div>
                <label
                  htmlFor="student-university"
                  className="block text-xs font-bold uppercase tracking-wider text-slate-700 dark:text-slate-300"
                >
                  University / College Name (Optional)
                </label>
                <input
                  id="student-university"
                  type="text"
                  value={university}
                  onChange={(e) => setUniversity(e.target.value)}
                  placeholder="e.g. University of Sydney, NYU, UCL..."
                  className="mt-1.5 h-12 w-full rounded-xl border border-slate-200 bg-slate-50 px-4 text-sm text-slate-900 focus:border-indigo-400 focus:bg-white focus:outline-none dark:border-slate-800 dark:bg-slate-950 dark:text-white"
                />
              </div>

              <div>
                <label
                  htmlFor="student-email"
                  className="block text-xs font-bold uppercase tracking-wider text-slate-700 dark:text-slate-300"
                >
                  Student Email Address
                </label>
                <div className="relative mt-1.5">
                  <Mail className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                  <input
                    id="student-email"
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="alex@university.edu"
                    className="h-12 w-full rounded-xl border border-slate-200 bg-slate-50 pl-10 pr-4 text-sm text-slate-900 focus:border-indigo-400 focus:bg-white focus:outline-none dark:border-slate-800 dark:bg-slate-950 dark:text-white"
                  />
                </div>
                {error && <p className="mt-1.5 text-xs font-medium text-rose-600">{error}</p>}
              </div>

              <button
                type="submit"
                className="flex h-12 w-full items-center justify-center gap-2 rounded-xl bg-indigo-600 px-6 text-sm font-semibold text-white shadow-xs transition hover:bg-indigo-500 cursor-pointer"
              >
                <Sparkles className="h-4 w-4" />
                Verify &amp; Unlock All Deals
              </button>
            </form>

            <div className="mt-8 grid gap-3 border-t border-slate-200 pt-6 sm:grid-cols-3 dark:border-slate-800">
              {[
                '100% free — no credit card',
                'Instant code reveal access',
                'Privacy-first, zero spam',
              ].map((perk) => (
                <div
                  key={perk}
                  className="flex items-center gap-2 text-xs font-medium text-slate-600 dark:text-slate-400"
                >
                  <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-500" />
                  <span>{perk}</span>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
