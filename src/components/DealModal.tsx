import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Bookmark,
  Check,
  CheckCircle2,
  Copy,
  ExternalLink,
  Lock,
  ShieldCheck,
  Sparkles,
  ThumbsUp,
  X,
} from 'lucide-react';
import { useApp } from '../context/AppContext';

export function DealModal() {
  const {
    activeDeal,
    closeDealModal,
    verifiedEmail,
    isDealSaved,
    toggleSaveDeal,
    upvotedIds,
    upvoteDeal,
    pushToast,
  } = useApp();
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    setCopied(false);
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

  const saved = isDealSaved(activeDeal.id);
  const upvoted = upvotedIds.includes(activeDeal.id);
  const canRevealCode = !activeDeal.requiresVerification || Boolean(verifiedEmail);

  const handleCopyCode = async () => {
    if (!activeDeal.code) return;
    try {
      await navigator.clipboard.writeText(activeDeal.code);
      setCopied(true);
      pushToast({
        title: `Copied ${activeDeal.code}`,
        description: `Paste this code at ${activeDeal.brand} checkout.`,
        variant: 'success',
      });
      window.setTimeout(() => setCopied(false), 2500);
    } catch {
      pushToast({
        title: 'Copy manually',
        description: `Code: ${activeDeal.code}`,
        variant: 'info',
      });
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/65 p-4 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-labelledby="deal-modal-title"
      onClick={closeDealModal}
    >
      <div
        className="relative max-h-[90vh] w-full max-w-xl overflow-y-auto rounded-3xl border border-slate-200 bg-white p-6 shadow-2xl dark:border-slate-800 dark:bg-slate-900 sm:p-7"
        onClick={(e) => e.stopPropagation()}
      >
        <button
          type="button"
          onClick={closeDealModal}
          aria-label="Close deal details"
          className="absolute right-5 top-5 flex h-9 w-9 items-center justify-center rounded-full bg-slate-100 text-slate-500 transition hover:bg-slate-200 hover:text-slate-900 cursor-pointer dark:bg-slate-800 dark:text-slate-400 dark:hover:bg-slate-700 dark:hover:text-white"
        >
          <X className="h-4 w-4" />
        </button>

        {/* Header */}
        <div className="flex items-center gap-3.5 pr-10">
          <div
            className={`flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl text-base font-bold shadow-xs ${activeDeal.brandBg} ${activeDeal.brandText}`}
          >
            {activeDeal.brandInitials}
          </div>
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-sm font-semibold text-slate-500 dark:text-slate-400">
                {activeDeal.brand}
              </span>
              <span className="rounded-md bg-indigo-600 px-2 py-0.5 text-xs font-bold text-white">
                {activeDeal.discountBadge}
              </span>
              {activeDeal.cashbackBonus && (
                <span className="inline-flex items-center gap-1 rounded-md bg-emerald-500/10 px-2 py-0.5 text-xs font-semibold text-emerald-700 dark:text-emerald-300">
                  <Sparkles className="h-3 w-3" />+ {activeDeal.cashbackBonus}
                </span>
              )}
            </div>
            <h2
              id="deal-modal-title"
              className="mt-1 text-xl font-extrabold leading-tight text-slate-900 dark:text-white"
            >
              {activeDeal.title}
            </h2>
          </div>
        </div>

        <p className="mt-3 text-sm leading-relaxed text-slate-600 dark:text-slate-300">
          {activeDeal.subtitle}
        </p>

        {/* Promo code / Unlock box */}
        <div className="mt-5 rounded-2xl border border-indigo-200/80 bg-indigo-50/70 p-4 dark:border-indigo-500/30 dark:bg-indigo-500/10">
          {activeDeal.code ? (
            canRevealCode ? (
              <div>
                <div className="flex items-center justify-between text-xs font-medium text-indigo-700 dark:text-indigo-300">
                  <span>Your verified student promo code</span>
                  <span className="inline-flex items-center gap-1">
                    <ShieldCheck className="h-3.5 w-3.5" />
                    Active
                  </span>
                </div>
                <div className="mt-2.5 flex items-center gap-2">
                  <div className="flex-1 rounded-xl border-2 border-dashed border-indigo-300 bg-white px-4 py-2.5 text-center font-mono text-lg font-extrabold tracking-widest text-slate-900 dark:border-indigo-500/50 dark:bg-slate-950 dark:text-white">
                    {activeDeal.code}
                  </div>
                  <button
                    type="button"
                    onClick={handleCopyCode}
                    className="inline-flex items-center gap-1.5 rounded-xl bg-indigo-600 px-4 py-3 text-sm font-semibold text-white transition hover:bg-indigo-500 cursor-pointer"
                  >
                    {copied ? <Check className="h-4 w-4" /> : <Copy className="h-4 w-4" />}
                    {copied ? 'Copied' : 'Copy'}
                  </button>
                </div>
              </div>
            ) : (
              <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                <div className="flex items-start gap-2.5">
                  <Lock className="mt-0.5 h-5 w-5 shrink-0 text-indigo-600 dark:text-indigo-400" />
                  <div>
                    <p className="text-sm font-semibold text-slate-900 dark:text-white">
                      Verify your student email to reveal this code
                    </p>
                    <p className="text-xs text-slate-600 dark:text-slate-400">
                      Takes 15 seconds with any .edu or university email address.
                    </p>
                  </div>
                </div>
                <Link
                  to="/verify"
                  onClick={closeDealModal}
                  className="inline-flex shrink-0 items-center justify-center rounded-xl bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-indigo-500"
                >
                  Verify Free
                </Link>
              </div>
            )
          ) : (
            <div className="flex items-center justify-between gap-3">
              <div>
                <p className="text-sm font-semibold text-slate-900 dark:text-white">
                  No promo code needed — discount applies via partner link
                </p>
                <p className="text-xs text-slate-600 dark:text-slate-400">
                  Click below to activate student pricing{activeDeal.cashbackBonus ? ` + ${activeDeal.cashbackBonus}` : ''}.
                </p>
              </div>
              <CheckCircle2 className="h-6 w-6 shrink-0 text-emerald-500" />
            </div>
          )}
        </div>

        {/* Highlights */}
        <div className="mt-5">
          <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
            What&apos;s Included
          </h3>
          <ul className="mt-2.5 space-y-2">
            {activeDeal.highlights.map((item) => (
              <li
                key={item}
                className="flex items-start gap-2 text-sm text-slate-700 dark:text-slate-300"
              >
                <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-500" />
                <span>{item}</span>
              </li>
            ))}
          </ul>
        </div>

        {/* Terms */}
        <div className="mt-5 rounded-2xl bg-slate-50 p-4 dark:bg-slate-800/50">
          <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
            Key Terms &amp; Eligibility
          </h3>
          <ul className="mt-2 list-disc space-y-1 pl-4 text-xs leading-relaxed text-slate-600 dark:text-slate-400">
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
              className={`inline-flex items-center gap-1.5 rounded-xl border px-3 py-2 text-xs font-semibold transition cursor-pointer ${
                upvoted
                  ? 'border-emerald-200 bg-emerald-50 text-emerald-700 dark:border-emerald-500/30 dark:bg-emerald-500/15 dark:text-emerald-300'
                  : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700'
              }`}
            >
              <ThumbsUp className="h-3.5 w-3.5" />
              {upvoted ? 'Confirmed Working' : 'Worked for me'} (
              {(activeDeal.verifiedCount + (upvoted ? 1 : 0)).toLocaleString()})
            </button>

            <button
              type="button"
              onClick={() => toggleSaveDeal(activeDeal)}
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-700 transition hover:bg-slate-50 cursor-pointer dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
            >
              <Bookmark className={`h-3.5 w-3.5 ${saved ? 'fill-indigo-600 text-indigo-600 dark:fill-indigo-400 dark:text-indigo-400' : ''}`} />
              {saved ? 'Saved' : 'Save'}
            </button>
          </div>

          <a
            href={activeDeal.url}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center justify-center gap-2 rounded-xl bg-slate-900 px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-indigo-600 dark:bg-indigo-600 dark:hover:bg-indigo-500"
          >
            Go to {activeDeal.brand}
            <ExternalLink className="h-4 w-4" />
          </a>
        </div>
      </div>
    </div>
  );
}
