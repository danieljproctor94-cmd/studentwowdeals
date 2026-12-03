import { useState } from 'react';
import { Building2, Calendar, CheckCircle2, Tag } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { submitLocalListing } from '../lib/api';

const LISTING_TYPES = [
  {
    id: 'deals',
    title: 'Deals',
    desc: 'Share an in-store or online student discount, meal combo, or promo code.',
    icon: Tag,
  },
  {
    id: 'event',
    title: 'Event',
    desc: 'Promote a student night, O-Week festival, workshop, or discounted ticket offer.',
    icon: Calendar,
  },
  {
    id: 'rent',
    title: 'Rent',
    desc: 'List student accommodation, shared rooms, or campus apartments.',
    icon: Building2,
  },
] as const;

export default function AddListingPage() {
  const { pushToast } = useApp();
  const [selectedType, setSelectedType] = useState<'deals' | 'event' | 'rent' | null>(null);
  const [title, setTitle] = useState('');
  const [location, setLocation] = useState('');
  const [details, setDetails] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [done, setDone] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedType) return;
    setSubmitting(true);
    try {
      await submitLocalListing({
        listingType: selectedType === 'event' ? 'events' : selectedType,
        title: title.trim(),
        brand: title.trim(),
        category:
          selectedType === 'rent'
            ? 'Student Accommodation'
            : selectedType === 'event'
              ? 'Fun & Leisure'
              : 'Fast Food',
        location: location.trim(),
        details: details.trim(),
      });
      setDone(true);
      pushToast({
        title: 'Saved to Supabase Cloud!',
        description: 'Your listing is now stored and live in Local Deals.',
        variant: 'success',
      });
    } catch (err) {
      pushToast({
        title: 'Could not save listing',
        description: err instanceof Error ? err.message : 'Please try again.',
        variant: 'info',
      });
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="mx-auto max-w-5xl px-4 py-12 sm:px-6 lg:px-8">
      <div className="text-center">
        <h1 className="text-3xl font-bold text-[#020202] sm:text-4xl dark:text-white">
          Choose listing type
        </h1>
        <p className="mt-2 text-[15px] text-[#3F3F3F] dark:text-slate-300">
          Add a local student deal, event, or student accommodation listing to Student Wow Deals.
        </p>
      </div>

      <div className="mt-8 grid gap-6 md:grid-cols-3">
        {LISTING_TYPES.map(({ id, title: cardTitle, desc, icon: Icon }) => {
          const active = selectedType === id;
          return (
            <div
              key={id}
              className={`swd-card-shadow flex flex-col items-center rounded-[9px] border bg-white p-7 text-center transition dark:bg-[#1B1226] ${
                active
                  ? 'border-[#741FA2] ring-2 ring-[#741FA2]/20'
                  : 'border-white dark:border-purple-900/50'
              }`}
            >
              <div className="flex h-14 w-14 items-center justify-center rounded-full bg-[#741FA2]/10 text-[#741FA2] dark:bg-purple-500/20 dark:text-[#00E5FF]">
                <Icon className="h-7 w-7" />
              </div>
              <h2 className="mt-4 text-xl font-bold text-[#020202] dark:text-white">{cardTitle}</h2>
              <p className="mt-2 flex-1 text-sm leading-relaxed text-[#3F3F3F] dark:text-slate-300">
                {desc}
              </p>
              <button
                type="button"
                onClick={() => {
                  setSelectedType(id);
                  setDone(false);
                }}
                className="mt-6 w-full rounded-full bg-[#741FA2] px-5 py-2.5 text-sm font-medium text-white transition hover:bg-[#54366D] cursor-pointer"
              >
                Choose type
              </button>
            </div>
          );
        })}
      </div>

      {selectedType && (
        <div className="swd-hero-shadow mt-8 rounded-[9px] bg-white p-7 sm:p-9 dark:border dark:border-purple-900/50 dark:bg-[#1B1226]">
          {done ? (
            <div className="py-6 text-center">
              <CheckCircle2 className="mx-auto h-12 w-12 text-[#23A455]" />
              <h2 className="mt-3 text-2xl font-bold text-[#020202] dark:text-white">
                Listing Submitted!
              </h2>
              <p className="mt-1 text-sm text-[#3F3F3F] dark:text-slate-300">
                Our moderation team will review &ldquo;{title}&rdquo; and publish it to the Local Deal Finder.
              </p>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-4">
              <h2 className="text-xl font-bold capitalize text-[#020202] dark:text-white">
                Submit a new {selectedType} listing
              </h2>
              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label className="block text-xs font-bold uppercase tracking-wider text-[#181818] dark:text-slate-300">
                    Listing Title
                  </label>
                  <input
                    type="text"
                    required
                    value={title}
                    onChange={(e) => setTitle(e.target.value)}
                    placeholder="e.g. 20% Off Student Burgers"
                    className="mt-1.5 h-11 w-full rounded-[8px] border border-[#A2A2A2]/35 bg-[#FAFAFA] px-4 text-sm text-[#181818] focus:border-[#741FA2] focus:bg-white focus:outline-none dark:border-purple-900/60 dark:bg-[#120B1A] dark:text-white"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold uppercase tracking-wider text-[#181818] dark:text-slate-300">
                    Location / Suburb
                  </label>
                  <input
                    type="text"
                    required
                    value={location}
                    onChange={(e) => setLocation(e.target.value)}
                    placeholder="e.g. Brisbane QLD, Sydney NSW"
                    className="mt-1.5 h-11 w-full rounded-[8px] border border-[#A2A2A2]/35 bg-[#FAFAFA] px-4 text-sm text-[#181818] focus:border-[#741FA2] focus:bg-white focus:outline-none dark:border-purple-900/60 dark:bg-[#120B1A] dark:text-white"
                  />
                </div>
              </div>
              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-[#181818] dark:text-slate-300">
                  Description &amp; Redemption Instructions
                </label>
                <textarea
                  rows={4}
                  required
                  value={details}
                  onChange={(e) => setDetails(e.target.value)}
                  placeholder="Describe the student offer and how students redeem it..."
                  className="mt-1.5 w-full rounded-[8px] border border-[#A2A2A2]/35 bg-[#FAFAFA] p-3.5 text-sm text-[#181818] focus:border-[#741FA2] focus:bg-white focus:outline-none dark:border-purple-900/60 dark:bg-[#120B1A] dark:text-white"
                />
              </div>
              <button
                type="submit"
                disabled={submitting}
                className="rounded-full bg-[#741FA2] px-8 py-3 text-sm font-medium text-white transition hover:bg-[#54366D] disabled:opacity-60 cursor-pointer"
              >
                {submitting ? 'Saving to Cloud...' : 'Submit Listing'}
              </button>
            </form>
          )}
        </div>
      )}
    </div>
  );
}
