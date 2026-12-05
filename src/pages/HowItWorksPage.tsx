import { Link } from 'react-router-dom';
import {
  Building2,
  Calendar,
  MapPin,
  Tag,
  UserPlus,
  Users,
} from 'lucide-react';
import { useLocale } from '../hooks/useLocale';

const STEPS = [
  {
    icon: UserPlus,
    title: '1. Create an Account',
    plTitle: '1. Załóż konto',
    body: 'Sign up for Student Wow Deals in under 30 seconds — it is 100% free forever for primary school, high school, university, TAFE, and online students worldwide.',
    plBody:
      'Zarejestruj się w Student Wow Deals w mniej niż 30 sekund. Konto jest w 100% darmowe na zawsze dla uczniów i studentów uczelni wyższych oraz kursów online.',
    ctaLabel: "Join Now, It's Free!",
    plCta: 'Dołącz za darmo!',
    to: '/join-now',
  },
  {
    icon: Tag,
    title: '2. Find student discounts',
    plTitle: '2. Znajdź zniżki studenckie',
    body: 'Browse 500+ online student promo codes and brand offers across fashion, tech, food & drink, entertainment, fitness, and travel — all tested and updated regularly.',
    plBody:
      'Przeglądaj ponad 500 kodów rabatowych i promocji studenckich w kategoriach moda, elektronika, jedzenie, rozrywka, fitness i podróże. Oferty są regularnie sprawdzane.',
    ctaLabel: 'Browse All Discounts',
    plCta: 'Przeglądaj wszystkie zniżki',
    to: '/discounts',
  },
  {
    icon: MapPin,
    title: '3. Shop In-Store & Save',
    plTitle: '3. Oszczędzaj stacjonarnie',
    body: 'Use the Local Deal Finder map to discover restaurants, gyms, cinemas, and attractions right near your campus. Just show your valid student ID in-store to claim.',
    plBody:
      'Skorzystaj z mapy zniżek, aby znaleźć restauracje, siłownie, kina i lokale blisko uczelni. Wystarczy okazać ważną legitymację studencką na miejscu.',
    ctaLabel: 'Open Local Deal Finder',
    plCta: 'Otwórz mapę zniżek',
    to: '/local-deals',
  },
  {
    icon: Building2,
    title: '4. Student Accommodation',
    plTitle: '4. Zakwaterowanie studenckie',
    body: 'Compare verified student apartments and campus residences with furnished rooms, high-speed Wi-Fi, and student move-in perks.',
    plBody:
      'Porównuj sprawdzone akademiki prywatne i mieszkania studenckie z szybkim Wi-Fi oraz dodatkowymi korzyściami dla studentów.',
    ctaLabel: 'Explore Accommodation',
    plCta: 'Zobacz zakwaterowanie',
    to: '/student-accommodation',
  },
  {
    icon: Calendar,
    title: '5. Student Events',
    plTitle: '5. Wydarzenia studenckie',
    body: 'Stay in the loop on O-Week festivals, live music nights, conferences, and free campus giveaways happening in your city.',
    plBody:
      'Bądź na bieżąco z koncertami, wydarzeniami uczelnianymi, konferencjami i akcjami specjalnymi dla studentów.',
    ctaLabel: 'View Local Events',
    plCta: 'Zobacz wydarzenia',
    to: '/local-deals',
  },
  {
    icon: Users,
    title: '6. Meet the founder',
    plTitle: '6. Poznaj naszą historię',
    body: 'Student Wow Deals was founded in 2014 by Daniel Proctor at the University of the Sunshine Coast and has helped over 400,000 students save an average of $1,200/year.',
    plBody:
      'Student Wow Deals powstało w 2014 roku i pomogło już ponad 400 000 studentów oszczędzać na codziennych zakupach online i stacjonarnych.',
    ctaLabel: 'Read Our Story',
    plCta: 'Przeczytaj o nas',
    to: '/about-us',
  },
];

export default function HowItWorksPage() {
  const { isPl, l, t } = useLocale();
  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
      <div className="swd-hero-shadow rounded-[9px] bg-white p-8 text-center sm:p-12 dark:border dark:border-purple-900/50 dark:bg-[#1B1226]">
        <h1 className="text-3xl font-bold text-[#020202] sm:text-4xl dark:text-white">
          {t('How It Works', 'Jak to działa')}
        </h1>
        <p className="mx-auto mt-3 max-w-2xl text-[15px] leading-[25px] text-[#3F3F3F] dark:text-slate-300">
          {t(
            'Everything you need to start saving online and in-store with Student Wow Deals — completely free for students.',
            'Wszystko, czego potrzebujesz, aby zacząć oszczędzać online i stacjonarnie ze Student Wow Deals. Całkowicie za darmo dla studentów.',
          )}
        </p>
      </div>

      <div className="mt-8 grid gap-6 md:grid-cols-2 lg:grid-cols-3">
        {STEPS.map(({ icon: Icon, title, plTitle, body, plBody, ctaLabel, plCta, to }) => (
          <div
            key={title}
            className="swd-card-shadow flex flex-col rounded-[9px] border border-white bg-white p-6 dark:border-purple-900/50 dark:bg-[#1B1226]"
          >
            <div className="flex h-12 w-12 items-center justify-center rounded-full bg-[#741FA2]/10 text-[#741FA2] dark:bg-purple-500/20 dark:text-[#00E5FF]">
              <Icon className="h-6 w-6" />
            </div>
            <h2 className="mt-4 text-xl font-bold text-[#020202] dark:text-white">
              {isPl ? plTitle : title}
            </h2>
            <p className="mt-2 flex-1 text-sm leading-relaxed text-[#3F3F3F] dark:text-slate-300">
              {isPl ? plBody : body}
            </p>
            <div className="mt-5">
              <Link
                to={l(to)}
                className="inline-flex items-center rounded-full bg-[#741FA2] px-5 py-2 text-sm font-medium text-white transition hover:bg-[#54366D]"
              >
                {isPl ? plCta : ctaLabel}
              </Link>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
