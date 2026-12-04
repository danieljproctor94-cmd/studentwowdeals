import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Building2, CheckCircle2, Mail, MapPin } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { submitContactMessage } from '../lib/api';

export default function ContactPage() {
  const { user, verifiedEmail, pushToast } = useApp();
  const [subject, setSubject] = useState('');
  const [message, setMessage] = useState('');
  const [sending, setSending] = useState(false);
  const [sent, setSent] = useState(false);

  const handleSend = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!verifiedEmail) return;
    setSending(true);
    try {
      const meta = (user?.user_metadata ?? {}) as { first_name?: string; last_name?: string };
      const fullName = [meta.first_name, meta.last_name].filter(Boolean).join(' ').trim();
      await submitContactMessage({
        userId: user?.id ?? null,
        contactName: fullName || verifiedEmail.split('@')[0],
        email: verifiedEmail,
        subject: subject.trim(),
        message: message.trim(),
      });
      setSent(true);
      pushToast({
        title: 'Message sent!',
        description: 'Saved in Supabase Cloud — our support team will reply soon.',
        variant: 'success',
      });
    } catch (err) {
      pushToast({
        title: 'Could not send message',
        description: err instanceof Error ? err.message : 'Please try again.',
        variant: 'info',
      });
    } finally {
      setSending(false);
    }
  };

  return (
    <div className="mx-auto max-w-5xl px-4 py-12 sm:px-6 lg:px-8">
      <div className="text-center">
        <h1 className="text-3xl font-bold text-[#020202] sm:text-4xl dark:text-white">
          Contact Us
        </h1>
        <p className="mt-2 text-lg font-medium text-[#741FA2] dark:text-purple-300">
          We&apos;d LOVE to hear from you!
        </p>
      </div>

      <div className="mt-9 grid gap-6 md:grid-cols-12">
        {/* Send us a message card */}
        <div className="swd-card-shadow rounded-[9px] bg-white p-7 md:col-span-7 dark:border dark:border-purple-900/50 dark:bg-[#1B1226]">
          <h2 className="text-xl font-bold text-[#020202] dark:text-white">Send us a message.</h2>

          {!verifiedEmail ? (
            <div className="mt-4">
              <p className="text-[15px] leading-relaxed text-[#3F3F3F] dark:text-slate-300">
                To contact us, you must first be a user of Student Wow Deals.
              </p>
              <div className="mt-6 flex flex-wrap gap-3">
                <Link
                  to="/join-now"
                  className="rounded-full bg-[#741FA2] px-7 py-2.5 text-sm font-medium text-white transition hover:bg-[#54366D]"
                >
                  Join Now!
                </Link>
                <Link
                  to="/login"
                  className="rounded-full border-2 border-[#741FA2] px-7 py-2 text-sm font-medium text-[#741FA2] transition hover:bg-[#741FA2] hover:text-white dark:border-purple-400 dark:text-purple-300"
                >
                  Log In
                </Link>
              </div>
            </div>
          ) : sent ? (
            <div className="mt-6 rounded-[9px] bg-[#23A455]/10 p-6 text-center">
              <CheckCircle2 className="mx-auto h-10 w-10 text-[#23A455]" />
              <p className="mt-3 font-bold text-[#020202] dark:text-white">Message received!</p>
              <p className="mt-1 text-sm text-[#3F3F3F] dark:text-slate-300">
                We&apos;ll reply to {verifiedEmail} shortly.
              </p>
            </div>
          ) : (
            <form onSubmit={handleSend} className="mt-5 space-y-4">
              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-[#181818] dark:text-slate-300">
                  Subject
                </label>
                <input
                  type="text"
                  required
                  value={subject}
                  onChange={(e) => setSubject(e.target.value)}
                  placeholder="Student ambassador program, broken code, or question..."
                  className="mt-1.5 h-11 w-full rounded-[8px] border border-[#A2A2A2]/35 bg-[#FAFAFA] px-4 text-sm text-[#181818] focus:border-[#741FA2] focus:bg-white focus:outline-none dark:border-purple-900/60 dark:bg-[#120B1A] dark:text-white"
                />
              </div>
              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-[#181818] dark:text-slate-300">
                  Message
                </label>
                <textarea
                  rows={4}
                  required
                  value={message}
                  onChange={(e) => setMessage(e.target.value)}
                  placeholder="How can we help?"
                  className="mt-1.5 w-full rounded-[8px] border border-[#A2A2A2]/35 bg-[#FAFAFA] p-3.5 text-sm text-[#181818] focus:border-[#741FA2] focus:bg-white focus:outline-none dark:border-purple-900/60 dark:bg-[#120B1A] dark:text-white"
                />
              </div>
              <button
                type="submit"
                disabled={sending}
                className="rounded-full bg-[#741FA2] px-7 py-2.5 text-sm font-medium text-white transition hover:bg-[#54366D] disabled:opacity-60 cursor-pointer"
              >
                {sending ? 'Sending...' : 'Send Message'}
              </button>
            </form>
          )}
        </div>

        {/* Office & Business Enquiries */}
        <div className="space-y-6 md:col-span-5">
          <div className="swd-card-shadow rounded-[9px] bg-white p-6 dark:border dark:border-purple-900/50 dark:bg-[#1B1226]">
            <h2 className="inline-flex items-center gap-2 text-lg font-bold text-[#020202] dark:text-white">
              <MapPin className="h-5 w-5 text-[#741FA2]" />
              General Enquiries
            </h2>
            <p className="mt-3 text-sm leading-relaxed text-[#3F3F3F] dark:text-slate-300">
              <strong>Registered Office:</strong> 90 Sippy Downs Drive, Sippy Downs QLD 4556 Australia.
            </p>
            <p className="mt-2 text-sm text-[#3F3F3F] dark:text-slate-300">
              Company registered in Australia. <strong>ABN 68 857 006 693</strong>.
            </p>
          </div>

          <div className="swd-card-shadow rounded-[9px] bg-white p-6 dark:border dark:border-purple-900/50 dark:bg-[#1B1226]">
            <h2 className="inline-flex items-center gap-2 text-lg font-bold text-[#020202] dark:text-white">
              <Building2 className="h-5 w-5 text-[#741FA2]" />
              Business Enquiries
            </h2>
            <p className="mt-2 text-sm leading-relaxed text-[#3F3F3F] dark:text-slate-300">
              Looking to advertise to 400,000+ students or add your business to the Local Deal Finder?
            </p>
            <Link
              to="/advertise"
              className="mt-4 inline-flex items-center gap-1.5 rounded-full bg-[#741FA2] px-5 py-2 text-sm font-medium text-white transition hover:bg-[#54366D]"
            >
              <Mail className="h-4 w-4" />
              Visit Advertise Page
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
