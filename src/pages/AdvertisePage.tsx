import { useState } from 'react';
import { Award, CheckCircle2, Globe, Megaphone, Target } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { submitPartnerEnquiry } from '../lib/api';

export default function AdvertisePage() {
  const { pushToast } = useApp();
  const [brandName, setBrandName] = useState('');
  const [contactName, setContactName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [offerDetails, setOfferDetails] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!brandName.trim() || !email.trim()) return;
    setSubmitting(true);
    try {
      await submitPartnerEnquiry({
        brandName: brandName.trim(),
        contactName: contactName.trim(),
        email: email.trim(),
        phone: phone.trim(),
        offerDetails: offerDetails.trim(),
      });
      setSubmitted(true);
      pushToast({
        title: 'Partnership enquiry saved!',
        description: 'Stored in Supabase Cloud — our partnerships team will reply shortly.',
        variant: 'success',
      });
    } catch (err) {
      pushToast({
        title: 'Submission error',
        description: err instanceof Error ? err.message : 'Please try again.',
        variant: 'info',
      });
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
      {/* Hero */}
      <div className="swd-hero-shadow rounded-[9px] bg-white p-8 sm:p-12 dark:border dark:border-purple-900/50 dark:bg-[#1B1226]">
        <div className="max-w-3xl">
          <span className="inline-block rounded-full bg-[#741FA2]/10 px-3.5 py-1 text-xs font-semibold text-[#741FA2] dark:text-purple-200">
            Student Marketing &amp; Brand Partnerships
          </span>
          <h1 className="mt-3 text-3xl font-bold text-[#020202] sm:text-4xl dark:text-white">
            Advertise To Students
          </h1>
          <p className="mt-3 text-[15px] leading-[26px] text-[#181818] dark:text-slate-300">
            Reach over <strong>400,000+ active students</strong> across Australia, United Kingdom, Denmark, Spain, New Zealand, USA, France, Germany, Norway, and Sweden. Promote your student discount, local store offer, campus event, or accommodation directly where students search every day.
          </p>
        </div>

        {/* Why Advertise with Us? — 3 Pillars */}
        <div className="mt-10 grid gap-6 md:grid-cols-3">
          {[
            {
              icon: Target,
              title: 'Targeted Reach',
              desc: 'Connect directly with verified high school, university, and college students actively looking to spend and save.',
            },
            {
              icon: Megaphone,
              title: 'Effective Promotions',
              desc: 'Drive measurable online conversions with tracked promo codes and boost foot traffic via our Local Deal Finder map.',
            },
            {
              icon: Globe,
              title: 'Multi-Platform Exposure',
              desc: 'Get featured across our website, email newsletters, student blog guides, Facebook, and Instagram channels.',
            },
          ].map(({ icon: Icon, title, desc }) => (
            <div key={title} className="rounded-[9px] bg-[#FAFAFA] p-6 dark:bg-[#120B1A]">
              <Icon className="h-7 w-7 text-[#741FA2] dark:text-[#00E5FF]" />
              <h2 className="mt-3 text-lg font-bold text-[#020202] dark:text-white">{title}</h2>
              <p className="mt-1.5 text-sm leading-relaxed text-[#3F3F3F] dark:text-slate-300">
                {desc}
              </p>
            </div>
          ))}
        </div>
      </div>

      {/* Partner Logos & Testimonials */}
      <section className="mt-10 grid gap-6 lg:grid-cols-12">
        <div className="swd-card-shadow rounded-[9px] bg-white p-7 lg:col-span-7 dark:border dark:border-purple-900/50 dark:bg-[#1B1226]">
          <h2 className="text-2xl font-bold text-[#020202] dark:text-white">
            Trusted by Leading Student Brands
          </h2>
          <div className="mt-6 grid grid-cols-3 gap-4">
            {[
              { name: "Grill'd Healthy Burgers", img: '/images/partner-grilld.png' },
              { name: 'Anytime Fitness', img: '/images/partner-anytime.jpg' },
              { name: 'Subway', img: '/images/partner-subway.jpg' },
            ].map((partner) => (
              <div
                key={partner.name}
                className="flex flex-col items-center justify-center rounded-[8px] border border-slate-100 bg-white p-4 shadow-2xs"
              >
                <img
                  src={partner.img}
                  alt={partner.name}
                  loading="lazy"
                  decoding="async"
                  className="h-16 w-auto object-contain"
                />
                <span className="mt-2 text-center text-xs font-semibold text-[#181818]">
                  {partner.name}
                </span>
              </div>
            ))}
          </div>

          <div className="mt-7 flex items-center gap-4 rounded-[8px] bg-[#FAFAFA] p-4 dark:bg-[#120B1A]">
            <Award className="h-8 w-8 shrink-0 text-[#741FA2]" />
            <div>
              <p className="text-sm font-bold text-[#020202] dark:text-white">
                Award-Winning Student Platform
              </p>
              <p className="text-xs text-[#3F3F3F] dark:text-slate-300">
                Recognised for student entrepreneurship and helping 400,000+ members save since 2014.
              </p>
            </div>
          </div>
          <img
            src="/images/awards.jpg"
            alt="Student Wow Deals Company Awards"
            loading="lazy"
            decoding="async"
            className="mt-4 h-44 w-full rounded-[8px] object-cover"
          />
        </div>

        {/* Submit a Deal / Enquiry Form */}
        <div className="swd-card-shadow rounded-[9px] bg-white p-7 lg:col-span-5 dark:border dark:border-purple-900/50 dark:bg-[#1B1226]">
          <h2 className="text-2xl font-bold text-[#020202] dark:text-white">
            Submit a Deal or Enquire
          </h2>
          <p className="mt-1.5 text-sm text-[#3F3F3F] dark:text-slate-300">
            Share your student offer, event, or campaign goals and we&apos;ll help get it live.
          </p>

          {submitted ? (
            <div className="mt-6 rounded-[9px] bg-[#23A455]/10 p-6 text-center">
              <CheckCircle2 className="mx-auto h-10 w-10 text-[#23A455]" />
              <h3 className="mt-3 text-lg font-bold text-[#020202] dark:text-white">
                Thanks for reaching out!
              </h3>
              <p className="mt-1 text-sm text-[#3F3F3F] dark:text-slate-300">
                We&apos;ve received your submission for <strong>{brandName}</strong>.
              </p>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="mt-5 space-y-4">
              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-[#181818] dark:text-slate-300">
                  Brand / Business Name
                </label>
                <input
                  type="text"
                  required
                  value={brandName}
                  onChange={(e) => setBrandName(e.target.value)}
                  placeholder="e.g. Campus Coffee Co."
                  className="mt-1.5 h-11 w-full rounded-[8px] border border-[#A2A2A2]/35 bg-[#FAFAFA] px-4 text-sm text-[#181818] focus:border-[#741FA2] focus:bg-white focus:outline-none dark:border-purple-900/60 dark:bg-[#120B1A] dark:text-white"
                />
              </div>
              <div className="grid gap-3.5 sm:grid-cols-2">
                <div>
                  <label className="block text-xs font-bold uppercase tracking-wider text-[#181818] dark:text-slate-300">
                    Contact Name
                  </label>
                  <input
                    type="text"
                    value={contactName}
                    onChange={(e) => setContactName(e.target.value)}
                    placeholder="e.g. Alex Taylor"
                    className="mt-1.5 h-11 w-full rounded-[8px] border border-[#A2A2A2]/35 bg-[#FAFAFA] px-4 text-sm text-[#181818] focus:border-[#741FA2] focus:bg-white focus:outline-none dark:border-purple-900/60 dark:bg-[#120B1A] dark:text-white"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold uppercase tracking-wider text-[#181818] dark:text-slate-300">
                    Phone <span className="font-normal text-slate-400">(optional)</span>
                  </label>
                  <input
                    type="tel"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    placeholder="+61 400 000 000"
                    className="mt-1.5 h-11 w-full rounded-[8px] border border-[#A2A2A2]/35 bg-[#FAFAFA] px-4 text-sm text-[#181818] focus:border-[#741FA2] focus:bg-white focus:outline-none dark:border-purple-900/60 dark:bg-[#120B1A] dark:text-white"
                  />
                </div>
              </div>
              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-[#181818] dark:text-slate-300">
                  Work Email
                </label>
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="marketing@brand.com"
                  className="mt-1.5 h-11 w-full rounded-[8px] border border-[#A2A2A2]/35 bg-[#FAFAFA] px-4 text-sm text-[#181818] focus:border-[#741FA2] focus:bg-white focus:outline-none dark:border-purple-900/60 dark:bg-[#120B1A] dark:text-white"
                />
              </div>
              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-[#181818] dark:text-slate-300">
                  Deal / Campaign Details
                </label>
                <textarea
                  rows={4}
                  required
                  value={offerDetails}
                  onChange={(e) => setOfferDetails(e.target.value)}
                  placeholder="Tell us about your student discount, target countries, or promo code..."
                  className="mt-1.5 w-full rounded-[8px] border border-[#A2A2A2]/35 bg-[#FAFAFA] p-3.5 text-sm text-[#181818] focus:border-[#741FA2] focus:bg-white focus:outline-none dark:border-purple-900/60 dark:bg-[#120B1A] dark:text-white"
                />
              </div>
              <button
                type="submit"
                disabled={submitting}
                className="w-full rounded-full bg-[#741FA2] py-3 text-sm font-medium text-white transition hover:bg-[#54366D] disabled:opacity-60 cursor-pointer"
              >
                {submitting ? 'Submitting...' : 'Submit Deal Enquiry'}
              </button>
            </form>
          )}
        </div>
      </section>
    </div>
  );
}
