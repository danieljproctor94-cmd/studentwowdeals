import { Link } from 'react-router-dom';
import { Bell, MapPin, ShieldCheck, Smartphone } from 'lucide-react';

export default function AppDownloadPage() {
  return (
    <div className="mx-auto max-w-5xl px-4 py-12 sm:px-6 lg:px-8">
      <div className="swd-hero-shadow overflow-hidden rounded-[9px] bg-white p-8 sm:p-12 dark:border dark:border-purple-900/50 dark:bg-[#1B1226]">
        <div className="grid items-center gap-8 md:grid-cols-12">
          <div className="md:col-span-7">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-[#741FA2]/10 px-3.5 py-1 text-xs font-semibold text-[#741FA2] dark:text-purple-200">
              <Smartphone className="h-3.5 w-3.5" />
              iOS &amp; Android
            </span>
            <h1 className="mt-3 text-3xl font-bold text-[#020202] sm:text-4xl dark:text-white">
              Download the Student Wow Deals App
            </h1>
            <p className="mt-3 text-[15px] leading-[26px] text-[#3F3F3F] dark:text-slate-300">
              Carry 500+ online student promo codes and the Local Deal Finder map in your pocket. Get instant alerts for flash campus offers and freebies near you.
            </p>

            <div className="mt-6 flex flex-wrap gap-3">
              <Link
                to="/join-now"
                className="rounded-full bg-[#741FA2] px-7 py-3 text-sm font-medium text-white transition hover:bg-[#54366D]"
              >
                Get Started Free
              </Link>
              <Link
                to="/local-deals"
                className="rounded-full border-2 border-[#741FA2] px-6 py-2.5 text-sm font-medium text-[#741FA2] transition hover:bg-[#741FA2] hover:text-white dark:border-purple-400 dark:text-purple-300"
              >
                Use Web Deal Finder
              </Link>
            </div>
          </div>

          <div className="space-y-3 md:col-span-5">
            {[
              { icon: MapPin, title: 'Nearby In-Store Deals', desc: 'Spot student discounts around your campus.' },
              { icon: Bell, title: 'Flash Code Alerts', desc: 'Never miss limited-time 20%–40% boosted codes.' },
              { icon: ShieldCheck, title: '100% Free Forever', desc: 'No subscription fees for students.' },
            ].map(({ icon: Icon, title, desc }) => (
              <div key={title} className="flex items-start gap-3 rounded-[9px] bg-[#FAFAFA] p-4 dark:bg-[#120B1A]">
                <Icon className="mt-0.5 h-5 w-5 shrink-0 text-[#741FA2] dark:text-[#00E5FF]" />
                <div>
                  <p className="text-sm font-bold text-[#020202] dark:text-white">{title}</p>
                  <p className="text-xs text-[#3F3F3F] dark:text-slate-300">{desc}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
