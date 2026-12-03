import { Link } from 'react-router-dom';
import { GraduationCap, ShieldCheck } from 'lucide-react';
import { CATEGORIES } from '../data/deals';

export function Footer() {
  return (
    <footer className="cv-auto border-t border-slate-200 bg-white dark:border-slate-800/80 dark:bg-slate-950">
      <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
        <div className="grid gap-8 md:grid-cols-4">
          <div className="md:col-span-2">
            <Link to="/" className="inline-flex items-center gap-2.5">
              <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-indigo-600 to-violet-600 text-white">
                <GraduationCap className="h-5 w-5" />
              </span>
              <span className="text-lg font-extrabold tracking-tight text-slate-900 dark:text-white">
                Student<span className="text-indigo-600 dark:text-indigo-400">Wow</span>Deals
              </span>
            </Link>
            <p className="mt-3 max-w-md text-sm leading-relaxed text-slate-600 dark:text-slate-400">
              Verified student discounts, instant promo codes, and stackable cashback rewards curated for university and college students.
            </p>
            <div className="mt-4 inline-flex items-center gap-1.5 rounded-full bg-emerald-500/10 px-3 py-1 text-xs font-semibold text-emerald-700 dark:text-emerald-300">
              <ShieldCheck className="h-3.5 w-3.5" />
              100% Free Forever for Students
            </div>
          </div>

          <div>
            <h3 className="text-xs font-bold uppercase tracking-wider text-slate-900 dark:text-white">
              Categories
            </h3>
            <ul className="mt-3 space-y-2 text-sm text-slate-600 dark:text-slate-400">
              {CATEGORIES.slice(0, 5).map((cat) => (
                <li key={cat.id}>
                  <Link
                    to={`/deals/${cat.id}`}
                    className="transition hover:text-indigo-600 dark:hover:text-indigo-400"
                  >
                    {cat.name}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          <div>
            <h3 className="text-xs font-bold uppercase tracking-wider text-slate-900 dark:text-white">
              Quick Links
            </h3>
            <ul className="mt-3 space-y-2 text-sm text-slate-600 dark:text-slate-400">
              <li>
                <Link to="/deals" className="transition hover:text-indigo-600 dark:hover:text-indigo-400">
                  Browse All Deals
                </Link>
              </li>
              <li>
                <Link to="/verify" className="transition hover:text-indigo-600 dark:hover:text-indigo-400">
                  Verify Student Status
                </Link>
              </li>
              <li>
                <Link to="/saved" className="transition hover:text-indigo-600 dark:hover:text-indigo-400">
                  Saved Deals
                </Link>
              </li>
            </ul>
          </div>
        </div>

        <div className="mt-10 flex flex-col items-center justify-between gap-3 border-t border-slate-200 pt-6 text-xs text-slate-500 dark:border-slate-800 dark:text-slate-400 sm:flex-row">
          <p>&copy; {new Date().getFullYear()} StudentWowDeals. All rights reserved.</p>
          <p>Built for speed with React, Vite &amp; TypeScript.</p>
        </div>
      </div>
    </footer>
  );
}
