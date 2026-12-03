import { Link } from 'react-router-dom';
import { Award, CheckCircle2, ExternalLink, Users } from 'lucide-react';

export default function AboutUsPage() {
  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
      <div className="grid gap-8 lg:grid-cols-12">
        {/* Main Content */}
        <div className="space-y-6 lg:col-span-8">
          <div className="swd-hero-shadow rounded-[9px] bg-white p-7 sm:p-10 dark:border dark:border-purple-900/50 dark:bg-[#1B1226]">
            <h1 className="text-3xl font-bold text-[#020202] sm:text-4xl dark:text-white">
              About Us
            </h1>
            <p className="mt-4 text-[15px] leading-[26px] text-[#181818] dark:text-slate-300">
              Founded by <strong>Daniel Proctor</strong> in 2014 at the University of the Sunshine Coast in Queensland, Australia, Student Wow Deals has grown into a global student savings community helping more than <strong>400,000+ student members</strong> save an average of <strong>$1,200 per year</strong> online and in-store.
            </p>

            <h2 className="mt-8 text-2xl font-bold text-[#020202] dark:text-white">Our Journey</h2>
            <p className="mt-3 text-[15px] leading-[26px] text-[#181818] dark:text-slate-300">
              We started with a simple idea on campus: studying is expensive, and students should never have to hunt across dozens of broken coupon sites to save on food, tech, clothes, cinemas, or rent. Today, Student Wow Deals connects primary school, high school, university, TAFE, and online students across Australia, New Zealand, the UK, USA, Canada, Denmark, Spain, and France with verified deals — 100% free forever.
            </p>

            <h2 className="mt-8 text-2xl font-bold text-[#020202] dark:text-white">What We Offer</h2>
            <ul className="mt-3 space-y-2.5 text-[15px] text-[#181818] dark:text-slate-300">
              {[
                '500+ online student discount codes at top global brands like ASOS, Uber Eats, Canva, ASUS & Decathlon.',
                'In-store Local Deal Finder map covering restaurants, gyms, cinemas, bars, and entertainment near campus.',
                'Student accommodation options and local student events curated by region.',
                'Practical student budgeting, saving, and money-making guides on the Wow Deals Blog.',
              ].map((item) => (
                <li key={item} className="flex items-start gap-2.5">
                  <CheckCircle2 className="mt-1 h-4 w-4 shrink-0 text-[#741FA2] dark:text-[#00E5FF]" />
                  <span>{item}</span>
                </li>
              ))}
            </ul>

            <h2 className="mt-8 text-2xl font-bold text-[#020202] dark:text-white">How It Works</h2>
            <p className="mt-3 text-[15px] leading-[26px] text-[#181818] dark:text-slate-300">
              Joining takes seconds and is completely free. Browse online codes or search local deals near your university, reveal your code or flash your student ID in-store, and start saving immediately.{' '}
              <Link to="/how-it-works" className="font-semibold text-[#741FA2] underline dark:text-purple-300">
                Read the full guide
              </Link>
              .
            </p>

            <h2 className="mt-8 text-2xl font-bold text-[#020202] dark:text-white">
              Join Our Community
            </h2>
            <p className="mt-3 text-[15px] leading-[26px] text-[#181818] dark:text-slate-300">
              Want to feature your brand in front of 400,000+ students or submit a local campus offer?
            </p>
            <div className="mt-5 flex flex-wrap gap-3">
              <Link
                to="/advertise"
                className="rounded-full bg-[#741FA2] px-7 py-2.5 text-sm font-medium text-white transition hover:bg-[#54366D]"
              >
                Submit a Deal
              </Link>
              <Link
                to="/join-now"
                className="rounded-full border-2 border-[#741FA2] px-7 py-2 text-sm font-medium text-[#741FA2] transition hover:bg-[#741FA2] hover:text-white dark:border-purple-400 dark:text-purple-300"
              >
                Join Free Today
              </Link>
            </div>
          </div>
        </div>

        {/* Right Founder & Awards Sidebar — matching studentwowdeals.com/about-us */}
        <aside className="space-y-6 lg:col-span-4">
          <div className="swd-card-shadow overflow-hidden rounded-[9px] bg-white p-6 text-center dark:border dark:border-purple-900/50 dark:bg-[#1B1226]">
            <img
              src="/images/daniel-proctor.png"
              alt="Daniel Proctor — CEO & Founder of Student Wow Deals"
              loading="lazy"
              decoding="async"
              className="mx-auto h-72 w-auto rounded-[8px] object-cover"
            />
            <p className="mt-4 text-lg font-bold text-[#020202] dark:text-white">Daniel Proctor</p>
            <p className="text-sm font-medium text-[#741FA2] dark:text-purple-300">
              CEO &amp; Founder, Student Wow Deals
            </p>
            <div className="mt-4 flex justify-center gap-2 text-xs">
              <span className="inline-flex items-center gap-1 rounded-full bg-[#741FA2]/10 px-3 py-1 font-semibold text-[#741FA2] dark:text-purple-200">
                <Users className="h-3.5 w-3.5" /> 400k+ Members
              </span>
              <span className="inline-flex items-center gap-1 rounded-full bg-[#00E5FF]/20 px-3 py-1 font-semibold text-[#020202] dark:text-[#00E5FF]">
                Est. 2014
              </span>
            </div>
            <a
              href="https://danielproctor.com/"
              target="_blank"
              rel="noopener noreferrer"
              className="mt-5 inline-flex w-full items-center justify-center gap-1.5 rounded-full bg-[#741FA2] px-5 py-2.5 text-sm font-medium text-white transition hover:bg-[#54366D]"
            >
              About Daniel Proctor
              <ExternalLink className="h-4 w-4" />
            </a>
          </div>

          <div className="swd-card-shadow rounded-[9px] bg-white p-6 text-center dark:border dark:border-purple-900/50 dark:bg-[#1B1226]">
            <div className="inline-flex items-center gap-1.5 text-sm font-bold text-[#020202] dark:text-white">
              <Award className="h-4 w-4 text-[#741FA2]" />
              Company Awards
            </div>
            <img
              src="/images/awards.jpg"
              alt="Student Wow Deals Awards"
              loading="lazy"
              decoding="async"
              className="mt-4 w-full rounded-[8px] object-cover"
            />
          </div>
        </aside>
      </div>
    </div>
  );
}
