import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { Check, Link2, Mail, MessageCircle, Share2 } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { useLocale } from '../hooks/useLocale';

interface ShareDealButtonProps {
  title: string;
  brand: string;
  discountBadge: string;
  heading?: string;
  className?: string;
  buttonClassName?: string;
}

export function ShareDealButton({
  title,
  brand,
  discountBadge,
  heading,
  className = '',
  buttonClassName = '',
}: ShareDealButtonProps) {
  const { pushToast } = useApp();
  const { t } = useLocale();
  const resolvedHeading = heading ?? t('Share this deal', 'Udostępnij tę okazję');
  const [open, setOpen] = useState(false);
  const [copied, setCopied] = useState(false);
  const [popoverStyle, setPopoverStyle] = useState<{ left?: number; width: number }>({
    width: 288,
  });
  const containerRef = useRef<HTMLDivElement>(null);

  const shareUrl = typeof window !== 'undefined' ? window.location.href : '';
  const shareText = `${discountBadge} at ${brand} — ${title} on Student Wow Deals`;
  const canNativeShare = typeof navigator !== 'undefined' && typeof navigator.share === 'function';

  // Keep the popover strictly inside the viewport on every page & screen size
  useLayoutEffect(() => {
    if (!open || typeof window === 'undefined') return;
    const updatePosition = () => {
      const el = containerRef.current;
      if (!el) return;
      const rect = el.getBoundingClientRect();
      const vw = window.innerWidth;
      const margin = 12;
      const width = Math.min(288, Math.max(220, vw - margin * 2));

      // Prefer right-aligning with the trigger button when it fits cleanly on the left;
      // otherwise prefer left-aligning; always clamp within [margin, vw - width - margin].
      const rightAlignedX = rect.right - width;
      const preferredViewportX =
        rightAlignedX >= margin ? rightAlignedX : rect.left;
      const clampedViewportX = Math.max(
        margin,
        Math.min(preferredViewportX, vw - width - margin),
      );

      setPopoverStyle({
        left: Math.round(clampedViewportX - rect.left),
        width,
      });
    };

    updatePosition();
    window.addEventListener('resize', updatePosition);
    return () => window.removeEventListener('resize', updatePosition);
  }, [open]);

  useEffect(() => {
    if (!open) return;
    const onPointerDown = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false);
    };
    document.addEventListener('mousedown', onPointerDown);
    window.addEventListener('keydown', onKeyDown);
    return () => {
      document.removeEventListener('mousedown', onPointerDown);
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [open]);

  const handleCopyLink = async () => {
    try {
      await navigator.clipboard.writeText(shareUrl);
      setCopied(true);
      pushToast({
        title: t(`Copied ${brand} deal link!`, `Skopiowano link do okazji ${brand}!`),
        variant: 'success',
      });
      setTimeout(() => setCopied(false), 2200);
    } catch {
      pushToast({
        title: t('Copy the URL from your browser address bar.', 'Skopiuj adres z paska przeglądarki.'),
        variant: 'info',
      });
    }
  };

  const handleNativeShare = async () => {
    try {
      await navigator.share({
        title: `${brand} Student Discount — Student Wow Deals`,
        text: shareText,
        url: shareUrl,
      });
      setOpen(false);
    } catch {
      // User cancelled native share sheet
    }
  };

  const encodedUrl = encodeURIComponent(shareUrl);
  const encodedText = encodeURIComponent(shareText);
  const encodedWhatsapp = encodeURIComponent(`${shareText} ${shareUrl}`);

  return (
    <div ref={containerRef} className={`relative ${className}`}>
      <button
        type="button"
        onClick={() => setOpen((prev) => !prev)}
        aria-expanded={open}
        aria-haspopup="menu"
        className={`inline-flex h-11 w-full shrink-0 items-center justify-center gap-2 whitespace-nowrap rounded-full border px-4 text-sm font-semibold transition cursor-pointer md:h-10 md:w-auto ${
          open
            ? 'border-[#741FA2] bg-[#741FA2]/10 text-[#741FA2] dark:text-purple-200'
            : 'border-slate-200 bg-white text-[#181818] hover:border-[#741FA2] hover:text-[#741FA2] dark:border-purple-900/60 dark:bg-[#120B1A] dark:text-slate-200'
        } ${buttonClassName}`}
      >
        <Share2 className="h-4 w-4 shrink-0" />
        <span>{t('Share', 'Udostępnij')}</span>
      </button>

      {open && (
        <div
          role="menu"
          style={{
            left: popoverStyle.left !== undefined ? `${popoverStyle.left}px` : undefined,
            width: `${popoverStyle.width}px`,
          }}
          className="swd-hero-shadow absolute top-full z-40 mt-2 rounded-[12px] border border-slate-200/90 bg-white p-3.5 text-[#181818] dark:border-purple-900/60 dark:bg-[#1B1226] dark:text-slate-100"
        >
          <p className="px-1 text-xs font-bold uppercase tracking-wider text-[#741FA2] dark:text-purple-300">
            {resolvedHeading}
          </p>

          {/* Social Share Grid */}
          <div className="mt-2.5 grid grid-cols-2 gap-2">
            <a
              href={`https://wa.me/?text=${encodedWhatsapp}`}
              target="_blank"
              rel="noopener noreferrer"
              onClick={() => setOpen(false)}
              className="flex items-center gap-2 rounded-[9px] border border-slate-100 bg-[#FAFAFA] px-3 py-2 text-xs font-semibold text-[#181818] transition hover:border-[#25D366]/50 hover:bg-[#25D366]/10 dark:border-purple-900/50 dark:bg-[#120B1A] dark:text-slate-200"
            >
              <MessageCircle className="h-4 w-4 shrink-0 text-[#25D366]" />
              <span>WhatsApp</span>
            </a>

            <a
              href={`https://www.facebook.com/sharer/sharer.php?u=${encodedUrl}`}
              target="_blank"
              rel="noopener noreferrer"
              onClick={() => setOpen(false)}
              className="flex items-center gap-2 rounded-[9px] border border-slate-100 bg-[#FAFAFA] px-3 py-2 text-xs font-semibold text-[#181818] transition hover:border-[#1877F2]/50 hover:bg-[#1877F2]/10 dark:border-purple-900/50 dark:bg-[#120B1A] dark:text-slate-200"
            >
              <svg viewBox="0 0 24 24" className="h-4 w-4 shrink-0 fill-[#1877F2]" aria-hidden="true">
                <path d="M13.5 22v-8.2h2.8l.4-3.2h-3.2V8.6c0-.9.3-1.6 1.6-1.6h1.7V4.1c-.3 0-1.3-.1-2.5-.1-2.5 0-4.1 1.5-4.1 4.2v2.4H7.5v3.2h2.7V22h3.3Z" />
              </svg>
              <span>Facebook</span>
            </a>

            <a
              href={`https://twitter.com/intent/tweet?text=${encodedText}&url=${encodedUrl}`}
              target="_blank"
              rel="noopener noreferrer"
              onClick={() => setOpen(false)}
              className="flex items-center gap-2 rounded-[9px] border border-slate-100 bg-[#FAFAFA] px-3 py-2 text-xs font-semibold text-[#181818] transition hover:border-slate-400 hover:bg-slate-100 dark:border-purple-900/50 dark:bg-[#120B1A] dark:text-slate-200"
            >
              <svg viewBox="0 0 24 24" className="h-3.5 w-3.5 shrink-0 fill-current" aria-hidden="true">
                <path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z" />
              </svg>
              <span>X / Twitter</span>
            </a>

            <a
              href={`https://www.reddit.com/submit?url=${encodedUrl}&title=${encodedText}`}
              target="_blank"
              rel="noopener noreferrer"
              onClick={() => setOpen(false)}
              className="flex items-center gap-2 rounded-[9px] border border-slate-100 bg-[#FAFAFA] px-3 py-2 text-xs font-semibold text-[#181818] transition hover:border-[#FF4500]/50 hover:bg-[#FF4500]/10 dark:border-purple-900/50 dark:bg-[#120B1A] dark:text-slate-200"
            >
              <svg viewBox="0 0 24 24" className="h-4 w-4 shrink-0 fill-[#FF4500]" aria-hidden="true">
                <path d="M12 2a10 10 0 1 0 10 10A10 10 0 0 0 12 2Zm5.8 11.4a1.6 1.6 0 0 1-.1.5c0 2.5-2.9 4.5-6.5 4.5s-6.5-2-6.5-4.5a1.6 1.6 0 0 1-.1-.5 1.4 1.4 0 0 1 2.3-1.1 7.4 7.4 0 0 1 3.9-1.2l.7-3.4a.4.4 0 0 1 .5-.3l2.4.5a1.1 1.1 0 1 1-.1.7l-2-.4-.6 2.8a7.4 7.4 0 0 1 3.8 1.2 1.4 1.4 0 0 1 2.3 1.2ZM9.4 13a1 1 0 1 0 1 1 1 1 0 0 0-1-1Zm5.2 0a1 1 0 1 0 1 1 1 1 0 0 0-1-1Zm-4.8 3.2a.4.4 0 0 0 .1.5 3.8 3.8 0 0 0 4.2 0 .4.4 0 1 0-.5-.6 3 3 0 0 1-3.2 0 .4.4 0 0 0-.6.1Z" />
              </svg>
              <span>Reddit</span>
            </a>

            <a
              href={`mailto:?subject=${encodedText}&body=${encodeURIComponent(`Check out this student deal: ${shareText}\n\n${shareUrl}`)}`}
              onClick={() => setOpen(false)}
              className="flex items-center gap-2 rounded-[9px] border border-slate-100 bg-[#FAFAFA] px-3 py-2 text-xs font-semibold text-[#181818] transition hover:border-[#741FA2]/40 hover:bg-[#741FA2]/8 dark:border-purple-900/50 dark:bg-[#120B1A] dark:text-slate-200"
            >
              <Mail className="h-4 w-4 shrink-0 text-[#741FA2]" />
              <span>Email</span>
            </a>

            <button
              type="button"
              onClick={handleCopyLink}
              className="flex items-center gap-2 rounded-[9px] border border-slate-100 bg-[#FAFAFA] px-3 py-2 text-xs font-semibold text-[#181818] transition hover:border-[#741FA2]/40 hover:bg-[#741FA2]/8 cursor-pointer dark:border-purple-900/50 dark:bg-[#120B1A] dark:text-slate-200"
            >
              {copied ? (
                <Check className="h-4 w-4 shrink-0 text-[#23A455]" />
              ) : (
                <Link2 className="h-4 w-4 shrink-0 text-[#741FA2]" />
              )}
              <span>{copied ? t('Copied!', 'Skopiowano!') : t('Copy Link', 'Skopiuj link')}</span>
            </button>
          </div>

          {/* Native Device Share (mobile / supported browsers) */}
          {canNativeShare && (
            <button
              type="button"
              onClick={handleNativeShare}
              className="mt-2.5 flex w-full items-center justify-center gap-1.5 rounded-full bg-[#741FA2] px-4 py-2 text-xs font-semibold text-white transition hover:bg-[#54366D] cursor-pointer"
            >
              <Share2 className="h-3.5 w-3.5" />
              <span>{t('More Sharing Options...', 'Więcej opcji udostępniania...')}</span>
            </button>
          )}
        </div>
      )}
    </div>
  );
}
