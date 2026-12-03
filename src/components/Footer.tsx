import { Link } from 'react-router-dom';
import { ShieldCheck } from 'lucide-react';
import { CATEGORIES } from '../data/deals';
import { BrandLogo } from './BrandLogo';

export function Footer() {
  return (
    <footer className="cv-auto bg-[#741FA2] text-white">
      <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
        <div className="grid gap-8 md:grid-cols-4">
          <div className="md:col-span-2">
            <Link to="/" className="inline-flex items-center text-white">
              <BrandLogo />
            </Link>
            <p className="mt-3 max-w-md text-[15px] leading-relaxed text-white/90">
              Find the best local Student Discounts, Student Codes, Events &amp; Deals from your favourite brands around the world.
            </p>
            <div className="mt-4 inline-flex items-center gap-1.5 rounded-full bg-white/15 px-3.5 py-1.5 text-xs font-semibold text-white">
              <ShieldCheck className="h-3.5 w-3.5 text-[#00E5FF]" />
              100% Free for Students Worldwide
            </div>
          </div>

          <div>
            <h3 className="text-sm font-bold uppercase tracking-wider text-white">
              Categories
            </h3>
            <ul className="mt-3 space-y-2 text-[15px] text-white/90">
              {CATEGORIES.slice(0, 5).map((cat) => (
                <li key={cat.id}>
                  <Link
                    to={`/deals/${cat.id}`}
                    className="transition hover:text-[#00E5FF] hover:underline"
                  >
                    {cat.name}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          <div>
            <h3 className="text-sm font-bold uppercase tracking-wider text-white">
              Quick Links
            </h3>
            <ul className="mt-3 space-y-2 text-[15px] text-white/90">
              <li>
                <Link to="/deals" className="transition hover:text-[#00E5FF] hover:underline">
                  All Student Deals
                </Link>
              </li>
              <li>
                <Link to="/verify" className="transition hover:text-[#00E5FF] hover:underline">
                  Join Now, It&apos;s Free!
                </Link>
              </li>
              <li>
                <Link to="/saved" className="transition hover:text-[#00E5FF] hover:underline">
                  Saved Deals
                </Link>
              </li>
            </ul>
          </div>
        </div>

        <div className="mt-10 flex flex-col items-center justify-between gap-3 border-t border-white/20 pt-6 text-sm text-white/85 sm:flex-row">
          <p>&copy; {new Date().getFullYear()} Student Wow Deals. All rights reserved.</p>
          <p>Fast, optimised React front end.</p>
        </div>
      </div>
    </footer>
  );
}
