import { useState } from 'react';
import {
  Building2,
  Calendar,
  CheckCircle2,
  Globe,
  Mail,
  MapPin,
  Phone,
  Sparkles,
  Tag,
  User,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { useLocale } from '../hooks/useLocale';
import { submitLocalListing } from '../lib/api';

const LISTING_TYPES = [
  {
    id: 'deals',
    title: 'Deals',
    plTitle: 'Zniżki',
    desc: 'Promote an in-store or online student discount, meal combo, or exclusive promo code to 400k+ students.',
    plDesc:
      'Promuj zniżkę studencką online lub stacjonarną, zestaw obiadowy albo kod rabatowy wśród ponad 400 tys. studentów.',
    icon: Tag,
  },
  {
    id: 'event',
    title: 'Event',
    plTitle: 'Wydarzenie',
    desc: 'Promote a student night, O-Week festival, workshop, or discounted ticket offer on campus.',
    plDesc:
      'Wypromuj imprezę studencką, warsztaty, koncert lub bilety ze zniżką dla studentów.',
    icon: Calendar,
  },
  {
    id: 'rent',
    title: 'Rent',
    plTitle: 'Zakwaterowanie',
    desc: 'List student accommodation, shared rooms, or furnished apartments near university campuses.',
    plDesc:
      'Dodaj akademik prywatny, pokoje lub mieszkania studenckie w pobliżu uczelni.',
    icon: Building2,
  },
] as const;

export default function AddListingPage() {
  const { pushToast } = useApp();
  const { isPl, t } = useLocale();
  const [selectedType, setSelectedType] = useState<'deals' | 'event' | 'rent' | null>(null);
  const [businessName, setBusinessName] = useState('');
  const [contactName, setContactName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [website, setWebsite] = useState('');
  const [title, setTitle] = useState('');
  const [location, setLocation] = useState('');
  const [details, setDetails] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [done, setDone] = useState(false);

  const resetForm = () => {
    setBusinessName('');
    setContactName('');
    setEmail('');
    setPhone('');
    setWebsite('');
    setTitle('');
    setLocation('');
    setDetails('');
    setDone(false);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedType) return;
    setSubmitting(true);
    try {
      await submitLocalListing({
        listingType: selectedType === 'event' ? 'events' : selectedType,
        brand: businessName.trim() || title.trim(),
        contactName: contactName.trim(),
        email: email.trim(),
        phone: phone.trim(),
        website: website.trim(),
        title: title.trim(),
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
        title: t('Listing enquiry received!', 'Zgłoszenie zostało przyjęte!'),
        description: t(
          'Our partnerships team has received your details and will be in touch shortly.',
          'Nasz zespół partnerski otrzymał zgłoszenie i odezwie się wkrótce.',
        ),
        variant: 'success',
      });
    } catch (err) {
      pushToast({
        title: t('Could not submit listing enquiry', 'Nie udało się wysłać zgłoszenia'),
        description:
          err instanceof Error
            ? err.message
            : t('Please check your details and try again.', 'Sprawdź dane i spróbuj ponownie.'),
        variant: 'info',
      });
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="mx-auto max-w-5xl px-4 py-12 sm:px-6 lg:px-8">
      <div className="text-center">
        <span className="inline-flex items-center gap-1.5 rounded-full bg-[#741FA2]/10 px-3.5 py-1 text-xs font-bold uppercase tracking-wider text-[#741FA2] dark:bg-purple-500/20 dark:text-purple-200">
          <Sparkles className="h-3.5 w-3.5" />
          {t('Partner With Student Wow Deals', 'Współpraca ze Student Wow Deals')}
        </span>
        <h1 className="mt-3 text-3xl font-bold text-[#020202] sm:text-4xl dark:text-white">
          {t('Choose listing type', 'Wybierz typ ogłoszenia')}
        </h1>
        <p className="mt-2 text-[15px] text-[#3F3F3F] dark:text-slate-300">
          {t(
            'Submit your student deal, event, or accommodation listing — our partnerships team will review your enquiry and get you live.',
            'Dodaj zniżkę studencką, wydarzenie lub zakwaterowanie. Nasz zespół sprawdzi zgłoszenie i opublikuje ofertę.',
          )}
        </p>
      </div>

      <div className="mt-8 grid gap-6 md:grid-cols-3">
        {LISTING_TYPES.map(({ id, title: cardTitle, plTitle, desc, plDesc, icon: Icon }) => {
          const active = selectedType === id;
          return (
            <div
              key={id}
              className={`swd-card-shadow flex min-w-0 flex-col items-center rounded-[9px] border bg-white p-7 text-center transition dark:bg-[#1B1226] ${
                active
                  ? 'border-[#741FA2] ring-2 ring-[#741FA2]/20'
                  : 'border-white dark:border-purple-900/50'
              }`}
            >
              <div className="flex h-14 w-14 items-center justify-center rounded-full bg-[#741FA2]/10 text-[#741FA2] dark:bg-purple-500/20 dark:text-[#00E5FF]">
                <Icon className="h-7 w-7" />
              </div>
              <h2 className="mt-4 text-xl font-bold text-[#020202] dark:text-white">
                {isPl ? plTitle : cardTitle}
              </h2>
              <p className="mt-2 flex-1 text-sm leading-relaxed text-[#3F3F3F] dark:text-slate-300">
                {isPl ? plDesc : desc}
              </p>
              <button
                type="button"
                onClick={() => {
                  setSelectedType(id);
                  setDone(false);
                }}
                className="mt-6 w-full rounded-full bg-[#741FA2] px-5 py-2.5 text-sm font-medium text-white transition hover:bg-[#54366D] cursor-pointer"
              >
                {active ? t('Selected', 'Wybrano') : t('Choose type', 'Wybierz')}
              </button>
            </div>
          );
        })}
      </div>

      {selectedType && (
        <div className="swd-hero-shadow mt-8 rounded-[12px] bg-white p-7 sm:p-9 dark:border dark:border-purple-900/50 dark:bg-[#1B1226]">
          {done ? (
            <div className="py-6 text-center">
              <CheckCircle2 className="mx-auto h-12 w-12 text-[#23A455]" />
              <h2 className="mt-3 text-2xl font-bold text-[#020202] dark:text-white">
                {t('Listing Submission Received!', 'Zgłoszenie zostało przyjęte!')}
              </h2>
              <p className="mx-auto mt-2 max-w-lg text-sm text-[#3F3F3F] dark:text-slate-300">
                {isPl ? (
                  <>
                    Dziękujemy, <strong>{contactName || businessName}</strong>. Otrzymaliśmy zgłoszenie oferty „{title}”. Skontaktujemy się wkrótce na adres <strong>{email}</strong>.
                  </>
                ) : (
                  <>
                    Thanks <strong>{contactName || businessName}</strong> — we&apos;ve captured your{' '}
                    <strong>{selectedType}</strong> listing enquiry for &ldquo;{title}&rdquo; and sent it to our partnerships team. We&apos;ll reach out at{' '}
                    <strong>{email}</strong> shortly.
                  </>
                )}
              </p>
              <button
                type="button"
                onClick={resetForm}
                className="mt-6 rounded-full border border-[#741FA2]/30 px-6 py-2.5 text-sm font-semibold text-[#741FA2] transition hover:bg-[#741FA2] hover:text-white cursor-pointer dark:text-purple-200"
              >
                {t('Submit Another Listing', 'Dodaj kolejne zgłoszenie')}
              </button>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-5">
              <div>
                <h2 className="text-xl font-bold text-[#020202] dark:text-white">
                  {isPl
                    ? 'Wyślij nowe zgłoszenie oferty'
                    : `Submit a new ${selectedType} listing`}
                </h2>
                <p className="mt-1 text-xs text-[#3F3F3F] dark:text-slate-400">
                  {t(
                    'Leave your business contact details and offer info below — our team reviews every submission and follows up directly.',
                    'Zostaw dane kontaktowe firmy oraz opis oferty poniżej. Nasz zespół sprawdza każde zgłoszenie.',
                  )}
                </p>
              </div>

              {/* Contact & Business Lead Details */}
              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label className="block text-xs font-bold uppercase tracking-wider text-[#181818] dark:text-slate-300">
                    {t('Business / Brand Name *', 'Nazwa firmy / marki *')}
                  </label>
                  <div className="relative mt-1.5">
                    <Building2 className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                    <input
                      type="text"
                      required
                      maxLength={120}
                      value={businessName}
                      onChange={(e) => setBusinessName(e.target.value)}
                      placeholder={t('e.g. Coastal Cafe & Grill', 'np. Kawiarnia Akademicka')}
                      className="h-11 w-full rounded-[8px] border border-[#A2A2A2]/35 bg-[#FAFAFA] pl-10 pr-4 text-sm text-[#181818] focus:border-[#741FA2] focus:bg-white focus:outline-none dark:border-purple-900/60 dark:bg-[#120B1A] dark:text-white"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-bold uppercase tracking-wider text-[#181818] dark:text-slate-300">
                    {t('Your Name *', 'Imię i nazwisko *')}
                  </label>
                  <div className="relative mt-1.5">
                    <User className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                    <input
                      type="text"
                      required
                      maxLength={100}
                      value={contactName}
                      onChange={(e) => setContactName(e.target.value)}
                      placeholder={t('e.g. Sarah Mitchell', 'np. Anna Nowak')}
                      className="h-11 w-full rounded-[8px] border border-[#A2A2A2]/35 bg-[#FAFAFA] pl-10 pr-4 text-sm text-[#181818] focus:border-[#741FA2] focus:bg-white focus:outline-none dark:border-purple-900/60 dark:bg-[#120B1A] dark:text-white"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-bold uppercase tracking-wider text-[#181818] dark:text-slate-300">
                    {t('Email Address *', 'Adres e-mail *')}
                  </label>
                  <div className="relative mt-1.5">
                    <Mail className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                    <input
                      type="email"
                      required
                      maxLength={254}
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder={t('you@yourbusiness.com', 'kontakt@twojafirma.pl')}
                      className="h-11 w-full rounded-[8px] border border-[#A2A2A2]/35 bg-[#FAFAFA] pl-10 pr-4 text-sm text-[#181818] focus:border-[#741FA2] focus:bg-white focus:outline-none dark:border-purple-900/60 dark:bg-[#120B1A] dark:text-white"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-bold uppercase tracking-wider text-[#181818] dark:text-slate-300">
                    {t('Phone Number *', 'Numer telefonu *')}
                  </label>
                  <div className="relative mt-1.5">
                    <Phone className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                    <input
                      type="tel"
                      required
                      maxLength={40}
                      value={phone}
                      onChange={(e) => setPhone(e.target.value)}
                      placeholder={isPl ? 'np. +48 512 345 678' : 'e.g. +61 412 345 678'}
                      className="h-11 w-full rounded-[8px] border border-[#A2A2A2]/35 bg-[#FAFAFA] pl-10 pr-4 text-sm text-[#181818] focus:border-[#741FA2] focus:bg-white focus:outline-none dark:border-purple-900/60 dark:bg-[#120B1A] dark:text-white"
                    />
                  </div>
                </div>
              </div>

              {/* Listing Offer Details */}
              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label className="block text-xs font-bold uppercase tracking-wider text-[#181818] dark:text-slate-300">
                    {t('Listing Title / Offer Headline *', 'Tytuł oferty / nagłówek *')}
                  </label>
                  <input
                    type="text"
                    required
                    minLength={2}
                    maxLength={200}
                    value={title}
                    onChange={(e) => setTitle(e.target.value)}
                    placeholder={t(
                      'e.g. 20% Off Student Burgers & Coffee',
                      'np. 20% zniżki dla studentów na kawę i burgery',
                    )}
                    className="mt-1.5 h-11 w-full rounded-[8px] border border-[#A2A2A2]/35 bg-[#FAFAFA] px-4 text-sm text-[#181818] focus:border-[#741FA2] focus:bg-white focus:outline-none dark:border-purple-900/60 dark:bg-[#120B1A] dark:text-white"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold uppercase tracking-wider text-[#181818] dark:text-slate-300">
                    {t('Location / Suburb *', 'Miasto / dzielnica *')}
                  </label>
                  <div className="relative mt-1.5">
                    <MapPin className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                    <input
                      type="text"
                      required
                      minLength={2}
                      maxLength={200}
                      value={location}
                      onChange={(e) => setLocation(e.target.value)}
                      placeholder={
                        isPl ? 'np. Warszawa, Kraków, Wrocław' : 'e.g. Brisbane QLD, Sydney NSW'
                      }
                      className="h-11 w-full rounded-[8px] border border-[#A2A2A2]/35 bg-[#FAFAFA] pl-10 pr-4 text-sm text-[#181818] focus:border-[#741FA2] focus:bg-white focus:outline-none dark:border-purple-900/60 dark:bg-[#120B1A] dark:text-white"
                    />
                  </div>
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-[#181818] dark:text-slate-300">
                  {t('Website or Social Link (optional)', 'Strona WWW lub profil social media (opcjonalnie)')}
                </label>
                <div className="relative mt-1.5">
                  <Globe className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                  <input
                    type="text"
                    inputMode="url"
                    maxLength={300}
                    value={website}
                    onChange={(e) => setWebsite(e.target.value)}
                    placeholder="https://twojafirma.pl"
                    className="h-11 w-full rounded-[8px] border border-[#A2A2A2]/35 bg-[#FAFAFA] pl-10 pr-4 text-sm text-[#181818] focus:border-[#741FA2] focus:bg-white focus:outline-none dark:border-purple-900/60 dark:bg-[#120B1A] dark:text-white"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-[#181818] dark:text-slate-300">
                  {t('Offer Description & Redemption Instructions *', 'Opis oferty i sposób odbioru *')}
                </label>
                <textarea
                  rows={4}
                  required
                  minLength={5}
                  maxLength={2000}
                  value={details}
                  onChange={(e) => setDetails(e.target.value)}
                  placeholder={t(
                    'Describe the student offer, terms, and how students redeem it...',
                    'Opisz zniżkę studencką, warunki oraz sposób jej realizacji...',
                  )}
                  className="mt-1.5 w-full rounded-[8px] border border-[#A2A2A2]/35 bg-[#FAFAFA] p-3.5 text-sm text-[#181818] focus:border-[#741FA2] focus:bg-white focus:outline-none dark:border-purple-900/60 dark:bg-[#120B1A] dark:text-white"
                />
              </div>

              <button
                type="submit"
                disabled={submitting}
                className="rounded-full bg-[#741FA2] px-8 py-3 text-sm font-semibold text-white transition hover:bg-[#54366D] disabled:opacity-60 cursor-pointer"
              >
                {submitting
                  ? t('Submitting...', 'Wysyłanie...')
                  : t('Submit Listing Enquiry', 'Wyślij zgłoszenie')}
              </button>
            </form>
          )}
        </div>
      )}
    </div>
  );
}
