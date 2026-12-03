import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Lock, Mail } from 'lucide-react';
import { useApp } from '../context/AppContext';

export default function LoginPage() {
  const { verifiedEmail, verifyStudent, clearVerification, pushToast } = useApp();
  const navigate = useNavigate();
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [remember, setRemember] = useState(true);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!username.trim()) return;
    const email = username.includes('@') ? username.trim() : `${username.trim()}@student.edu`;
    verifyStudent(email);
    navigate('/discounts');
  };

  return (
    <div className="mx-auto max-w-md px-4 py-12 sm:px-6">
      <div className="swd-hero-shadow rounded-[9px] bg-white p-8 dark:border dark:border-purple-900/50 dark:bg-[#1B1226]">
        {verifiedEmail ? (
          <div className="text-center">
            <h1 className="text-2xl font-bold text-[#020202] dark:text-white">You&apos;re signed in</h1>
            <p className="mt-2 text-sm text-[#3F3F3F] dark:text-slate-300">
              Logged in as <strong className="text-[#741FA2] dark:text-purple-300">{verifiedEmail}</strong>
            </p>
            <div className="mt-6 flex flex-col gap-3">
              <Link
                to="/discounts"
                className="rounded-full bg-[#741FA2] py-2.5 text-sm font-medium text-white hover:bg-[#54366D]"
              >
                Browse Student Discounts
              </Link>
              <button
                type="button"
                onClick={clearVerification}
                className="rounded-full border border-[#A2A2A2]/40 py-2.5 text-sm font-medium text-[#181818] hover:border-[#741FA2] cursor-pointer dark:text-slate-200"
              >
                Sign Out
              </button>
            </div>
          </div>
        ) : (
          <>
            <h1 className="text-2xl font-bold text-[#020202] dark:text-white">Welcome back!</h1>
            <p className="mt-1 text-sm text-[#3F3F3F] dark:text-slate-300">
              Login to your Wow Deals Account.
            </p>

            <form onSubmit={handleSubmit} className="mt-6 space-y-4">
              <div>
                <label
                  htmlFor="login-email"
                  className="block text-xs font-bold uppercase tracking-wider text-[#181818] dark:text-slate-300"
                >
                  Username or Email Address
                </label>
                <div className="relative mt-1.5">
                  <Mail className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                  <input
                    id="login-email"
                    type="text"
                    required
                    value={username}
                    onChange={(e) => setUsername(e.target.value)}
                    placeholder="you@university.edu"
                    className="h-11 w-full rounded-[8px] border border-[#A2A2A2]/35 bg-[#FAFAFA] pl-10 pr-4 text-sm text-[#181818] focus:border-[#741FA2] focus:bg-white focus:outline-none dark:border-purple-900/60 dark:bg-[#120B1A] dark:text-white"
                  />
                </div>
              </div>

              <div>
                <label
                  htmlFor="login-password"
                  className="block text-xs font-bold uppercase tracking-wider text-[#181818] dark:text-slate-300"
                >
                  Password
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
                Remember Me
              </label>

              <button
                type="submit"
                className="w-full rounded-full bg-[#741FA2] py-3 text-sm font-medium text-white transition hover:bg-[#54366D] cursor-pointer"
              >
                Log In
              </button>
            </form>

            <div className="my-5 flex items-center gap-3 text-xs text-slate-400">
              <span className="h-px flex-1 bg-slate-200 dark:bg-purple-900/50" />
              <span>Or</span>
              <span className="h-px flex-1 bg-slate-200 dark:bg-purple-900/50" />
            </div>

            <div className="space-y-2.5">
              <button
                type="button"
                onClick={() =>
                  pushToast({
                    title: 'Magic login link sent',
                    description: 'Check your email inbox to sign in with one click.',
                    variant: 'info',
                  })
                }
                className="w-full rounded-full border border-[#A2A2A2]/35 bg-white py-2.5 text-sm font-medium text-[#181818] transition hover:border-[#741FA2] hover:text-[#741FA2] cursor-pointer dark:border-purple-900/60 dark:bg-[#231833] dark:text-slate-200"
              >
                Email me a login link
              </button>
              <button
                type="button"
                onClick={() => {
                  verifyStudent('student@google-demo.edu');
                  navigate('/discounts');
                }}
                className="w-full rounded-full border border-[#A2A2A2]/35 bg-white py-2.5 text-sm font-medium text-[#181818] transition hover:border-[#741FA2] hover:text-[#741FA2] cursor-pointer dark:border-purple-900/60 dark:bg-[#231833] dark:text-slate-200"
              >
                Continue with Google
              </button>
            </div>

            <div className="mt-6 flex items-center justify-between text-xs text-[#3F3F3F] dark:text-slate-400">
              <button
                type="button"
                onClick={() =>
                  pushToast({
                    title: 'Password reset link sent',
                    variant: 'info',
                  })
                }
                className="text-[#741FA2] hover:underline cursor-pointer dark:text-purple-300"
              >
                Forgot your password?
              </button>
              <Link to="/join-now" className="font-semibold text-[#741FA2] hover:underline dark:text-purple-300">
                Join Now!
              </Link>
            </div>
          </>
        )}
      </div>
    </div>
  );
}
