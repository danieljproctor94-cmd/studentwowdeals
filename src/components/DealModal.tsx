import { useEffect } from 'react';
import { Link } from 'react-router-dom';
import {
  Bookmark,
  CheckCircle2,
  ExternalLink,
  Lock,
  ShieldCheck,
  Sparkles,
  ThumbsUp,
  X,
  Zap,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { useLocale } from '../hooks/useLocale';
import { getDealPath } from '../lib/routes';
import { trackDealEvent } from '../lib/dealAnalytics';
import { sanitizeSafeUrl } from '../lib/security';
import { PartnerLogo } from './PartnerLogo';

export function DealModal() {
  const {
    activeDeal,
    closeDealModal,
    isStudentVerified,
    verifiedEmail,
    isDealSaved,
    toggleSaveDeal,
    upvotedIds,
    upvoteDeal,
  } = useApp();

  useEffect(() => {
    if (activeDeal) {
      const dealKind = activeDeal.type === 'local' ? 'local' : 'online';
      trackDealEvent(dealKind, activeDeal.slug, 'impression');
    }
  }, [activeDeal]);

  useEffect(() => {
    if (!activeDeal) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') closeDealModal();
    };
    document.body.style.overflow = 'hidden';
    window.addEventListener('keydown', onKeyDown);
    return () => {
      document.body.style.overflow = '';
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [activeDeal, closeDealModal]);

  if (!activeDeal) return null;

  const { l, t, tBadge, tDealTitle, tDealSubtitle } = useLocale();
  const saved = isDealSaved(activeDeal.id);
  const upvoted = upvotedIds.includes(activeDeal.id);
  const canRevealCode = !activeDeal.requiresVerification || isStudentVerified;
  const unlockPath = l(verifiedEmail ? '/verify' : '/join-now');

  const activeDealKind = activeDeal.type === 'local' ? 'local' : 'online';
  const dealPath = l(getDealPath(activeDeal));

  const handleRevealCode = () => {
    if (!activeDeal.code) return;
    trackDealEvent(activeDealKind, activeDeal.slug, 'click');

    // Open the deal page with the revealed code in a new active tab (no auto-copy),
    // and load the affiliate link in the current tab.
    const revealUrl = new URL(`${dealPath}?reveal=1`, window.location.origin).toString();
    const newTab = window.open(revealUrl, '_blank');

    if (newTab) {
      try {
        newTab.opener = null;
        newTab.focus();
      } catch {
        // Ignore cross-window restrictions
      }
      const safeTarget = sanitizeSafeUrl(activeDeal.url);
      if (safeTarget) {
        window.location.assign(safeTarget);
        return;
      }
    }

    closeDealModal();
    window.location.assign(revealUrl);
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-labelledby="deal-modal-title"
      onClick={closeDealModal}
    >
      <div
        className="relative max-h-[90vh] w-full max-w-xl overflow-y-auto rounded-[12px] border border-white bg-white p-6 shadow-2xl dark:border-purple-900/60 dark:bg-[#1B1226] sm:p-7"
        onClick={(e) => e.stopPropagation()}
      >
        <button
          type="button"
          onClick={closeDealModal}
          aria-label="Close deal details"
          className="absolute right-5 top-5 flex h-9 w-9 items-center justify-center rounded-full bg-[#F4F4F4] text-[#3F3F3F] transition hover:bg-[#741FA2]/10 hover:text-[#741FA2] cursor-pointer dark:bg-purple-950/80 dark:text-slate-300 dark:hover:text-white"
        >
          <X className="h-4 w-4" />
        </button>

        {/* Header */}
        <div className="flex items-center gap-3.5 pr-10">
          <PartnerLogo
            name={activeDeal.brand}
            logoUrl={activeDeal.logoUrl}
            brandInitials={activeDeal.brandInitials}
            brandBg={activeDeal.brandBg}
            brandText={activeDeal.brandText}
            sizeClass="h-14 w-14"
            paddingClass="p-1.5"
          />
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-sm font-semibold text-[#741FA2] dark:text-purple-300">
                {activeDeal.brand}
              </span>
              <span className="inline-flex items-center gap-1 rounded-full bg-[#741FA2] px-2.5 py-0.5 text-xs font-semibold text-white">
                <Zap className="h-3 w-3 fill-current" />
                {tBadge(activeDeal.discountBadge)}
              </span>
              {activeDeal.cashbackBonus && (
                <span className="inline-flex items-center gap-1 rounded-full bg-[#00E5FF]/20 px-2.5 py-0.5 text-xs font-semibold text-[#020202] dark:text-[#00E5FF]">
                  <Sparkles className="h-3 w-3 text-[#741FA2] dark:text-[#00E5FF]" />+ {activeDeal.cashbackBonus}
                </span>
              )}
            </div>
            <h2
              id="deal-modal-title"
              className="mt-1 text-xl font-bold leading-tight text-[#020202] dark:text-white"
            >
              {tDealTitle(activeDeal.title, activeDeal.brand)}
            </h2>
          </div>
        </div>

        <p className="mt-3 text-sm leading-relaxed text-[#3F3F3F] dark:text-slate-300">
          {tDealSubtitle(activeDeal.subtitle, activeDeal.brand)}
        </p>

        {/* Promo code / Unlock box */}
        <div className="mt-5 rounded-[10px] border border-[#741FA2]/25 bg-[#741FA2]/[0.06] p-4 dark:border-purple-500/30 dark:bg-purple-500/10">
          {activeDeal.code ? (
            canRevealCode ? (
              <div>
                <div className="flex items-center justify-between text-xs font-semibold text-[#741FA2] dark:text-purple-300">
                  <span>{t('Your verified student code', 'Twój sprawdzony kod studencki')}</span>
                  <span className="inline-flex items-center gap-1 text-[#23A455]">
                    <ShieldCheck className="h-3.5 w-3.5" />
                    {t('Active', 'Aktywny')}
                  </span>
                </div>
                <div className="mt-2.5 flex items-center gap-2">
                  <div className="flex-1 rounded-[8px] border-2 border-dashed border-[#741FA2]/50 bg-white px-4 py-2.5 text-center font-mono text-lg font-extrabold tracking-widest text-[#741FA2] dark:bg-[#120B1A] dark:text-[#00E5FF]">
                    {`${activeDeal.code.slice(0, 3)}••••`}
                  </div>
                  <button
                    type="button"
                    onClick={handleRevealCode}
                    className="inline-flex items-center gap-1.5 rounded-full bg-[#741FA2] px-5 py-3 text-sm font-medium text-white transition hover:bg-[#54366D] cursor-pointer"
                  >
                    <Sparkles className="h-4 w-4 text-[#00E5FF]" />
                    {t('Reveal Code', 'Odkryj kod')}
                  </button>
                </div>
              </div>
            ) : (
              <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                <div className="flex items-start gap-2.5">
                  <Lock className="mt-0.5 h-5 w-5 shrink-0 text-[#741FA2] dark:text-purple-300" />
                  <div>
                    <p className="text-sm font-semibold text-[#020202] dark:text-white">
                      {verifiedEmail
                        ? t(
                            'Verify your education email to reveal this code',
                            'Potwierdź uczelniany e-mail, aby odkryć kod',
                          )
                        : t(
                            'Join free to reveal this student code',
                            'Dołącz za darmo, aby odkryć kod studencki',
                          )}
                    </p>
                    <p className="text-xs text-[#3F3F3F] dark:text-slate-300">
                      {t(
                        'Requires a verified university, TAFE, or school education email.',
                        'Wymaga potwierdzonego adresu e-mail z uczelni lub szkoły.',
                      )}
                    </p>
                  </div>
                </div>
                <Link
                  to={unlockPath}
                  onClick={closeDealModal}
                  className="inline-flex shrink-0 items-center justify-center rounded-full bg-[#741FA2] px-5 py-2.5 text-sm font-medium text-white transition hover:bg-[#54366D]"
                >
                  {verifiedEmail
                    ? t('Verify Student Email', 'Potwierdź e-mail')
                    : t('Join Free', 'Dołącz za darmo')}
                </Link>
              </div>
            )
          ) : (
            <div className="flex items-center justify-between gap-3">
              <div>
                <p className="text-sm font-semibold text-[#020202] dark:text-white">
                  {t(
                    'No code needed — discount applies automatically',
                    'Kod nie jest wymagany — zniżka nalicza się automatycznie',
                  )}
                </p>
                <p className="text-xs text-[#3F3F3F] dark:text-slate-300">
                  {t(
                    'Click below to unlock student pricing',
                    'Kliknij poniżej, aby przejść do oferty studenckiej',
                  )}
                  {activeDeal.cashbackBonus ? ` + ${activeDeal.cashbackBonus}` : ''}.
                </p>
              </div>
              <CheckCircle2 className="h-6 w-6 shrink-0 text-[#23A455]" />
            </div>
          )}
        </div>

        {/* Highlights */}
        <div className="mt-5">
          <h3 className="text-xs font-bold uppercase tracking-wider text-[#3F3F3F] dark:text-slate-400">
            What&apos;s Included
          </h3>
          <ul className="mt-2.5 space-y-2">
            {activeDeal.highlights.map((item) => (
              <li
                key={item}
                className="flex items-start gap-2 text-sm text-[#181818] dark:text-slate-200"
              >
                <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[#23A455]" />
                <span>{item}</span>
              </li>
            ))}
          </ul>
        </div>

        {/* Terms */}
        <div className="mt-5 rounded-[10px] bg-[#F4F4F4] p-4 dark:bg-[#120B1A]">
          <h3 className="text-xs font-bold uppercase tracking-wider text-[#3F3F3F] dark:text-slate-400">
            Key Terms &amp; Eligibility
          </h3>
          <ul className="mt-2 list-disc space-y-1 pl-4 text-xs leading-relaxed text-[#3F3F3F] dark:text-slate-400">
            {activeDeal.terms.map((term) => (
              <li key={term}>{term}</li>
            ))}
          </ul>
        </div>

        {/* Actions */}
        <div className="mt-6 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => upvoteDeal(activeDeal.id)}
              disabled={upvoted}
              className={`inline-flex items-center gap-1.5 rounded-full border px-3.5 py-2 text-xs font-medium transition cursor-pointer ${
                upvoted
                  ? 'border-[#23A455]/30 bg-[#23A455]/10 text-[#23A455]'
                  : 'border-[#A2A2A2]/35 bg-white text-[#181818] hover:border-[#741FA2]/40 hover:text-[#741FA2] dark:border-purple-900/60 dark:bg-[#231833] dark:text-slate-200'
              }`}
            >
              <ThumbsUp className="h-3.5 w-3.5" />
              {upvoted ? t('Confirmed', 'Potwierdzono') : t('Worked', 'Działa')} (
              {(activeDeal.verifiedCount + (upvoted ? 1 : 0)).toLocaleString()})
            </button>

            <button
              type="button"
              onClick={() => {
                if (!saved) trackDealEvent(activeDealKind, activeDeal.slug, 'save');
                toggleSaveDeal(activeDeal);
              }}
              className="inline-flex items-center gap-1.5 rounded-full border border-[#A2A2A2]/35 bg-white px-3.5 py-2 text-xs font-medium text-[#181818] transition hover:border-[#741FA2]/40 hover:text-[#741FA2] cursor-pointer dark:border-purple-900/60 dark:bg-[#231833] dark:text-slate-200"
            >
              <Bookmark className={`h-3.5 w-3.5 ${saved ? 'fill-[#741FA2] text-[#741FA2] dark:fill-purple-300 dark:text-purple-300' : ''}`} />
              {saved ? t('Saved', 'Zapisano') : t('Save', 'Zapisz')}
            </button>
          </div>

          {canRevealCode ? (
            <a
              href={sanitizeSafeUrl(activeDeal.url) ?? dealPath}
              target="_blank"
              rel="noopener noreferrer"
              onClick={() => trackDealEvent(activeDealKind, activeDeal.slug, 'click')}
              className="inline-flex items-center justify-center gap-2 rounded-full bg-[#741FA2] px-6 py-2.5 text-sm font-medium text-white transition hover:bg-[#54366D]"
            >
              {t(`Go to ${activeDeal.brand}`, `Przejdź do ${activeDeal.brand}`)}
              <ExternalLink className="h-4 w-4" />
            </a>
          ) : (
            <Link
              to={unlockPath}
              onClick={closeDealModal}
              className="inline-flex items-center justify-center gap-2 rounded-full bg-[#741FA2] px-6 py-2.5 text-sm font-medium text-white transition hover:bg-[#54366D]"
            >
              <Lock className="h-4 w-4" />
              {verifiedEmail
                ? t('Verify Education Email', 'Potwierdź e-mail uczelniany')
                : t('Verify Student to Claim', 'Zweryfikuj status studenta')}
            </Link>
          )}
        </div>
      </div>
    </div>
  );
}
