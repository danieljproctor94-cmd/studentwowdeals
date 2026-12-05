import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Building2, CheckCircle2, Mail, MapPin } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { useLocale } from '../hooks/useLocale';
import { submitContactMessage } from '../lib/api';

export default function ContactPage() {
  const { user, verifiedEmail, pushToast } = useApp();
  const { isPl, l, t } = useLocale();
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
        title: t('Message sent!', 'Wiadomość wysłana!'),
        description: t(
          'Saved in Supabase Cloud — our support team will reply soon.',
          'Nasz zespół wsparcia odpowie wkrótce.',
        ),
        variant: 'success',
      });
    } catch (err) {
      pushToast({
        title: t('Could not send message', 'Nie udało się wysłać wiadomości'),
        description: err instanceof Error ? err.message : t('Please try again.', 'Spróbuj ponownie.'),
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
          {t('Contact Us', 'Kontakt')}
        </h1>
        <p className="mt-2 text-lg font-medium text-[#741FA2] dark:text-purple-300">
          {t("We'd LOVE to hear from you!", 'Chętnie odpowiemy na Twoją wiadomość!')}
        </p>
      </div>

      <div className="mt-9 grid gap-6 md:grid-cols-12">
        {/* Send us a message card */}
        <div className="swd-card-shadow rounded-[9px] bg-white p-7 md:col-span-7 dark:border dark:border-purple-900/50 dark:bg-[#1B1226]">
          <h2 className="text-xl font-bold text-[#020202] dark:text-white">
            {t('Send us a message.', 'Wyślij nam wiadomość.')}
          </h2>

          {!verifiedEmail ? (
            <div className="mt-4">
              <p className="text-[15px] leading-relaxed text-[#3F3F3F] dark:text-slate-300">
                {t(
                  'To contact us, you must first be a user of Student Wow Deals.',
                  'Aby wysłać wiadomość, zaloguj się lub utwórz darmowe konto Student Wow Deals.',
                )}
              </p>
              <div className="mt-6 flex flex-wrap gap-3">
                <Link
                  to={l('/join-now')}
                  className="rounded-full bg-[#741FA2] px-7 py-2.5 text-sm font-medium text-white transition hover:bg-[#54366D]"
                >
                  {t('Join Now!', 'Dołącz za darmo!')}
                </Link>
                <Link
                  to={l('/login')}
                  className="rounded-full border-2 border-[#741FA2] px-7 py-2 text-sm font-medium text-[#741FA2] transition hover:bg-[#741FA2] hover:text-white dark:border-purple-400 dark:text-purple-300"
                >
                  {t('Log In', 'Zaloguj się')}
                </Link>
              </div>
            </div>
          ) : sent ? (
            <div className="mt-6 rounded-[9px] bg-[#23A455]/10 p-6 text-center">
              <CheckCircle2 className="mx-auto h-10 w-10 text-[#23A455]" />
              <p className="mt-3 font-bold text-[#020202] dark:text-white">
                {t('Message received!', 'Otrzymaliśmy wiadomość!')}
              </p>
              <p className="mt-1 text-sm text-[#3F3F3F] dark:text-slate-300">
                {isPl
                  ? `Odpowiemy wkrótce na adres ${verifiedEmail}.`
                  : `We'll reply to ${verifiedEmail} shortly.`}
              </p>
            </div>
          ) : (
            <form onSubmit={handleSend} className="mt-5 space-y-4">
              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-[#181818] dark:text-slate-300">
                  {t('Subject', 'Temat')}
                </label>
                <input
                  type="text"
                  required
                  value={subject}
                  onChange={(e) => setSubject(e.target.value)}
                  placeholder={t(
                    'Student ambassador program, broken code, or question...',
                    'Program ambasadorski, niedziałający kod lub pytanie...',
                  )}
                  className="mt-1.5 h-11 w-full rounded-[8px] border border-[#A2A2A2]/35 bg-[#FAFAFA] px-4 text-sm text-[#181818] focus:border-[#741FA2] focus:bg-white focus:outline-none dark:border-purple-900/60 dark:bg-[#120B1A] dark:text-white"
                />
              </div>
              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-[#181818] dark:text-slate-300">
                  {t('Message', 'Wiadomość')}
                </label>
                <textarea
                  rows={4}
                  required
                  value={message}
                  onChange={(e) => setMessage(e.target.value)}
                  placeholder={t('How can we help?', 'W czym możemy pomóc?')}
                  className="mt-1.5 w-full rounded-[8px] border border-[#A2A2A2]/35 bg-[#FAFAFA] p-3.5 text-sm text-[#181818] focus:border-[#741FA2] focus:bg-white focus:outline-none dark:border-purple-900/60 dark:bg-[#120B1A] dark:text-white"
                />
              </div>
              <button
                type="submit"
                disabled={sending}
                className="rounded-full bg-[#741FA2] px-7 py-2.5 text-sm font-medium text-white transition hover:bg-[#54366D] disabled:opacity-60 cursor-pointer"
              >
                {sending ? t('Sending...', 'Wysyłanie...') : t('Send Message', 'Wyślij wiadomość')}
              </button>
            </form>
          )}
        </div>

        {/* Office & Business Enquiries */}
        <div className="space-y-6 md:col-span-5">
          <div className="swd-card-shadow rounded-[9px] bg-white p-6 dark:border dark:border-purple-900/50 dark:bg-[#1B1226]">
            <h2 className="inline-flex items-center gap-2 text-lg font-bold text-[#020202] dark:text-white">
              <MapPin className="h-5 w-5 text-[#741FA2]" />
              {t('General Enquiries', 'Dane rejestrowe')}
            </h2>
            <p className="mt-3 text-sm leading-relaxed text-[#3F3F3F] dark:text-slate-300">
              <strong>{t('Registered Office:', 'Siedziba główna:')}</strong> 90 Sippy Downs Drive, Sippy Downs QLD 4556 Australia.
            </p>
            <p className="mt-2 text-sm text-[#3F3F3F] dark:text-slate-300">
              {t('Company registered in Australia.', 'Spółka zarejestrowana w Australii.')}{' '}
              <strong>ABN 68 857 006 693</strong>.
            </p>
          </div>

          <div className="swd-card-shadow rounded-[9px] bg-white p-6 dark:border dark:border-purple-900/50 dark:bg-[#1B1226]">
            <h2 className="inline-flex items-center gap-2 text-lg font-bold text-[#020202] dark:text-white">
              <Building2 className="h-5 w-5 text-[#741FA2]" />
              {t('Business Enquiries', 'Zapytania biznesowe')}
            </h2>
            <p className="mt-2 text-sm leading-relaxed text-[#3F3F3F] dark:text-slate-300">
              {t(
                'Looking to advertise to 400,000+ students or add your business to the Local Deal Finder?',
                'Chcesz wypromować ofertę wśród ponad 400 000 studentów lub dodać lokal do mapy zniżek?',
              )}
            </p>
            <Link
              to={l('/advertise')}
              className="mt-4 inline-flex items-center gap-1.5 rounded-full bg-[#741FA2] px-5 py-2 text-sm font-medium text-white transition hover:bg-[#54366D]"
            >
              <Mail className="h-4 w-4" />
              {t('Visit Advertise Page', 'Przejdź do Reklamy dla firm')}
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
