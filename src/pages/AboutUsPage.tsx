import { Link } from 'react-router-dom';
import { Award, CheckCircle2, ExternalLink, Users } from 'lucide-react';
import { useLocale } from '../hooks/useLocale';

export default function AboutUsPage() {
  const { isPl, l, t } = useLocale();
  const offerItems = isPl
    ? [
        'Ponad 500 kodów studenckich online do znanych marek takich jak ASOS, Uber Eats, Canva, ASUS i Decathlon.',
        'Mapa lokalnych zniżek z restauracjami, siłowniami, kinami i rozrywką blisko uczelni.',
        'Sprawdzone opcje zakwaterowania studenckiego i wydarzenia dla studentów.',
        'Praktyczne poradniki o oszczędzaniu i budżecie studenckim na naszym blogu (EN).',
      ]
    : [
        '500+ online student discount codes at top global brands like ASOS, Uber Eats, Canva, ASUS & Decathlon.',
        'In-store Local Deal Finder map covering restaurants, gyms, cinemas, bars, and entertainment near campus.',
        'Student accommodation options and local student events curated by region.',
        'Practical student budgeting, saving, and money-making guides on the Wow Deals Blog.',
      ];

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
      <div className="grid gap-8 lg:grid-cols-12">
        {/* Main Content */}
        <div className="space-y-6 lg:col-span-8">
          <div className="swd-hero-shadow rounded-[9px] bg-white p-7 sm:p-10 dark:border dark:border-purple-900/50 dark:bg-[#1B1226]">
            <h1 className="text-3xl font-bold text-[#020202] sm:text-4xl dark:text-white">
              {t('About Us', 'O nas')}
            </h1>
            <p className="mt-4 text-[15px] leading-[26px] text-[#181818] dark:text-slate-300">
              {isPl ? (
                <>
                  Założone przez <strong>Daniela Proctora</strong> w 2014 roku w Australii, Student Wow Deals rozwinęło się w międzynarodową społeczność oszczędzających studentów, pomagając ponad <strong>400 000 członków</strong> obniżać codzienne koszty zakupów online i stacjonarnych.
                </>
              ) : (
                <>
                  Founded by <strong>Daniel Proctor</strong> in 2014 at the University of the Sunshine Coast in Queensland, Australia, Student Wow Deals has grown into a global student savings community helping more than <strong>400,000+ student members</strong> save an average of <strong>$1,200 per year</strong> online and in-store.
                </>
              )}
            </p>

            <h2 className="mt-8 text-2xl font-bold text-[#020202] dark:text-white">
              {t('Our Journey', 'Nasza historia')}
            </h2>
            <p className="mt-3 text-[15px] leading-[26px] text-[#181818] dark:text-slate-300">
              {t(
                'We started with a simple idea on campus: studying is expensive, and students should never have to hunt across dozens of broken coupon sites to save on food, tech, clothes, cinemas, or rent. Today, Student Wow Deals connects primary school, high school, university, TAFE, and online students across Australia, New Zealand, the UK, USA, Canada, Denmark, Spain, Poland, and France with verified deals — 100% free forever.',
                'Zaczęliśmy od prostego pomysłu na kampusie: studiowanie kosztuje, a studenci nie powinni tracić czasu na niedziałające strony z kuponami, żeby oszczędzać na jedzeniu, elektronice, ubraniach czy kinie. Dziś Student Wow Deals łączy uczniów i studentów w Polsce, Australii, Wielkiej Brytanii, USA, Kanadzie, Danii, Hiszpanii i Francji ze zweryfikowanymi promocjami. W 100% za darmo na zawsze.',
              )}
            </p>

            <h2 className="mt-8 text-2xl font-bold text-[#020202] dark:text-white">
              {t('What We Offer', 'Co oferujemy')}
            </h2>
            <ul className="mt-3 space-y-2.5 text-[15px] text-[#181818] dark:text-slate-300">
              {offerItems.map((item) => (
                <li key={item} className="flex items-start gap-2.5">
                  <CheckCircle2 className="mt-1 h-4 w-4 shrink-0 text-[#741FA2] dark:text-[#00E5FF]" />
                  <span>{item}</span>
                </li>
              ))}
            </ul>

            <h2 className="mt-8 text-2xl font-bold text-[#020202] dark:text-white">
              {t('How It Works', 'Jak to działa')}
            </h2>
            <p className="mt-3 text-[15px] leading-[26px] text-[#181818] dark:text-slate-300">
              {t(
                'Joining takes seconds and is completely free. Browse online codes or search local deals near your university, reveal your code or flash your student ID in-store, and start saving immediately.',
                'Rejestracja zajmuje chwilę i jest całkowicie bezpłatna. Przeglądaj kody online lub lokalne oferty blisko uczelni, skopiuj kod lub pokaż legitymację i zacznij oszczędzać od razu.',
              )}{' '}
              <Link to={l('/how-it-works')} className="font-semibold text-[#741FA2] underline dark:text-purple-300">
                {t('Read the full guide', 'Zobacz pełny przewodnik')}
              </Link>
              .
            </p>

            <h2 className="mt-8 text-2xl font-bold text-[#020202] dark:text-white">
              {t('Join Our Community', 'Dołącz do społeczności')}
            </h2>
            <p className="mt-3 text-[15px] leading-[26px] text-[#181818] dark:text-slate-300">
              {t(
                'Want to feature your brand in front of 400,000+ students or submit a local campus offer?',
                'Chcesz wypromować swoją markę wśród ponad 400 000 studentów albo dodać lokalną ofertę?',
              )}
            </p>
            <div className="mt-5 flex flex-wrap gap-3">
              <Link
                to={l('/advertise')}
                className="rounded-full bg-[#741FA2] px-7 py-2.5 text-sm font-medium text-white transition hover:bg-[#54366D]"
              >
                {t('Submit a Deal', 'Zgłoś ofertę')}
              </Link>
              <Link
                to={l('/join-now')}
                className="rounded-full border-2 border-[#741FA2] px-7 py-2 text-sm font-medium text-[#741FA2] transition hover:bg-[#741FA2] hover:text-white dark:border-purple-400 dark:text-purple-300"
              >
                {t('Join Free Today', 'Dołącz za darmo')}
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
              {t('CEO & Founder, Student Wow Deals', 'Założyciel i CEO, Student Wow Deals')}
            </p>
            <div className="mt-4 flex justify-center gap-2 text-xs">
              <span className="inline-flex items-center gap-1 rounded-full bg-[#741FA2]/10 px-3 py-1 font-semibold text-[#741FA2] dark:text-purple-200">
                <Users className="h-3.5 w-3.5" /> {t('400k+ Members', '400 tys.+ członków')}
              </span>
              <span className="inline-flex items-center gap-1 rounded-full bg-[#00E5FF]/20 px-3 py-1 font-semibold text-[#020202] dark:text-[#00E5FF]">
                {t('Est. 2014', 'Od 2014 r.')}
              </span>
            </div>
            <a
              href="https://danielproctor.com/"
              target="_blank"
              rel="noopener noreferrer"
              className="mt-5 inline-flex w-full items-center justify-center gap-1.5 rounded-full bg-[#741FA2] px-5 py-2.5 text-sm font-medium text-white transition hover:bg-[#54366D]"
            >
              {t('About Daniel Proctor', 'O Danielu Proctorze')}
              <ExternalLink className="h-4 w-4" />
            </a>
          </div>

          <div className="swd-card-shadow rounded-[9px] bg-white p-6 text-center dark:border dark:border-purple-900/50 dark:bg-[#1B1226]">
            <div className="inline-flex items-center gap-1.5 text-sm font-bold text-[#020202] dark:text-white">
              <Award className="h-4 w-4 text-[#741FA2]" />
              {t('Company Awards', 'Nagrody i wyróżnienia')}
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
