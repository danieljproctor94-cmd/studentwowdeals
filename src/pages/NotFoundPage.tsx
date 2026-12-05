import { Link } from 'react-router-dom';
import { ArrowLeft } from 'lucide-react';
import { useLocale } from '../hooks/useLocale';

export default function NotFoundPage() {
  const { l, t } = useLocale();
  return (
    <div className="mx-auto flex max-w-xl flex-col items-center px-4 py-24 text-center">
      <span className="rounded-full bg-[#741FA2]/10 px-4 py-1 text-xs font-bold text-[#741FA2] dark:bg-purple-500/20 dark:text-purple-200">
        404
      </span>
      <h1 className="mt-4 text-3xl font-bold text-[#020202] dark:text-white">
        {t('Page not found', 'Nie znaleziono strony')}
      </h1>
      <p className="mt-2 text-sm text-[#3F3F3F] dark:text-slate-300">
        {t(
          'That deal or page may have expired, but hundreds of live student offers are waiting.',
          'Ta oferta lub strona mogła wygasnąć, ale setki aktualnych zniżek studenckich już na Ciebie czekają.',
        )}
      </p>
      <Link
        to={l('/')}
        className="mt-6 inline-flex items-center gap-2 rounded-full bg-[#741FA2] px-6 py-2.5 text-sm font-medium text-white transition hover:bg-[#54366D]"
      >
        <ArrowLeft className="h-4 w-4" />
        {t('Back to Home', 'Wróć na stronę główną')}
      </Link>
    </div>
  );
}
