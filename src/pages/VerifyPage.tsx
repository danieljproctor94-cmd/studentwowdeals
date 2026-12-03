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
      <div className="swd-hero-shadow rounded-[9px] bg-white p-8 sm:p-10 dark:border dark:border-purple-900/50 dark:bg-[#1B1226]">
        {verifiedEmail ? (
          <div className="text-center">
            <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-[#741FA2]/10 text-[#741FA2] dark:bg-purple-500/20 dark:text-[#00E5FF]">
              <ShieldCheck className="h-8 w-8" />
            </div>
            <h1 className="mt-5 text-3xl font-bold text-[#020202] dark:text-white">
              Your Student Wow Deals Pass is Active
            </h1>
            <p className="mt-2 text-sm text-[#3F3F3F] dark:text-slate-300">
              Verified for <span className="font-semibold text-[#741FA2] dark:text-purple-300">{verifiedEmail}</span>. All locked student codes and deals are now unlocked.
            </p>

            <div className="mt-8 flex flex-col justify-center gap-3 sm:flex-row">
              <Link
                to="/deals"
                className="inline-flex items-center justify-center gap-2 rounded-full bg-[#741FA2] px-7 py-3 text-sm font-medium text-white transition hover:bg-[#54366D]"
              >
                Explore Unlocked Deals
                <ArrowRight className="h-4 w-4" />
              </Link>
              <button
                type="button"
                onClick={clearVerification}
                className="inline-flex items-center justify-center gap-2 rounded-full border border-[#A2A2A2]/35 bg-white px-6 py-3 text-sm font-medium text-[#181818] transition hover:border-[#741FA2]/40 hover:text-[#741FA2] cursor-pointer dark:border-purple-900/60 dark:bg-[#231833] dark:text-slate-200"
              >
                <LogOut className="h-4 w-4" />
                Switch Student Email
              </button>
            </div>
          </div>
        ) : (
          <div>
            <div className="inline-flex items-center gap-2 rounded-full bg-[#741FA2]/10 px-3.5 py-1 text-xs font-semibold text-[#741FA2] dark:bg-purple-500/20 dark:text-purple-200">
              <GraduationCap className="h-4 w-4" />
              Join Student Wow Deals — Free Forever
            </div>

            <h1 className="mt-4 text-3xl font-bold text-[#020202] dark:text-white">
              Unlock Verified Student Codes
            </h1>
            <p className="mt-2 text-sm leading-relaxed text-[#3F3F3F] dark:text-slate-300">
              Verify once with your university or college email (.edu.au, .edu, .ac.uk, etc.) to reveal single-use student codes and exclusive offers.
            </p>

            <form onSubmit={handleSubmit} className="mt-7 space-y-4">
              <div>
                <label
                  htmlFor="student-university"
                  className="block text-xs font-bold uppercase tracking-wider text-[#181818] dark:text-slate-300"
                >
                  University / College Name (Optional)
                </label>
                <input
                  id="student-university"
                  type="text"
                  value={university}
                  onChange={(e) => setUniversity(e.target.value)}
                  placeholder="e.g. University of Queensland, UQ, Sydney, NYU..."
                  className="mt-1.5 h-12 w-full rounded-full border border-[#A2A2A2]/35 bg-[#FAFAFA] px-5 text-sm text-[#181818] focus:border-[#741FA2] focus:bg-white focus:outline-none dark:border-purple-900/60 dark:bg-[#120B1A] dark:text-white"
                />
              </div>

              <div>
                <label
                  htmlFor="student-email"
                  className="block text-xs font-bold uppercase tracking-wider text-[#181818] dark:text-slate-300"
                >
                  Student Email Address
                </label>
                <div className="relative mt-1.5">
                  <Mail className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-[#3F3F3F] dark:text-slate-400" />
                  <input
                    id="student-email"
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="alex@student.uq.edu.au"
                    className="h-12 w-full rounded-full border border-[#A2A2A2]/35 bg-[#FAFAFA] pl-11 pr-5 text-sm text-[#181818] focus:border-[#741FA2] focus:bg-white focus:outline-none dark:border-purple-900/60 dark:bg-[#120B1A] dark:text-white"
                  />
                </div>
                {error && <p className="mt-1.5 text-xs font-medium text-rose-600">{error}</p>}
              </div>

              <button
                type="submit"
                className="flex h-12 w-full items-center justify-center gap-2 rounded-full bg-[#741FA2] px-6 text-[15px] font-medium text-white shadow-xs transition hover:bg-[#54366D] cursor-pointer"
              >
                <Sparkles className="h-4 w-4" />
                Join Now, It&apos;s Free!
              </button>
            </form>

            <div className="mt-8 grid gap-3 border-t border-slate-200/80 pt-6 sm:grid-cols-3 dark:border-purple-900/50">
              {[
                '100% free — no credit card',
                'Instant code reveal access',
                'Privacy-first, zero spam',
              ].map((perk) => (
                <div
                  key={perk}
                  className="flex items-center gap-2 text-xs font-medium text-[#3F3F3F] dark:text-slate-300"
                >
                  <CheckCircle2 className="h-4 w-4 shrink-0 text-[#23A455]" />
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
