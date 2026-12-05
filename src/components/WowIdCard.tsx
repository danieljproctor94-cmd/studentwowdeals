import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Check,
  CheckCircle2,
  Copy,
  Download,
  GraduationCap,
  Lock,
  Maximize2,
  QrCode,
  Radio,
  ShieldCheck,
  Sparkles,
  X,
} from 'lucide-react';
import { CountryFlag } from './CountryFlag';
import { encodeWowIdQrPayload, renderWowIdQrDataUrl } from '../lib/wowId';

interface WowIdCardProps {
  wowId: string | null;
  isVerified: boolean;
  displayName: string;
  institutionName?: string | null;
  studentEmail?: string | null;
  countryCode: string;
  userCountry: string;
  avatarInitials: string;
  dealContext?: {
    brand: string;
    title: string;
    discountBadge: string;
  };
  compact?: boolean;
}

export function WowIdCard({
  wowId,
  isVerified,
  displayName,
  institutionName,
  studentEmail,
  countryCode,
  userCountry,
  avatarInitials,
  dealContext,
  compact = false,
}: WowIdCardProps) {
  const [qrDataUrl, setQrDataUrl] = useState<string>('');
  const [copied, setCopied] = useState(false);
  const [fullscreen, setFullscreen] = useState(false);
  const [showNfcInfo, setShowNfcInfo] = useState(false);

  const payload =
    isVerified && wowId
      ? encodeWowIdQrPayload({
          wowId,
          studentName: displayName,
          institution: institutionName ?? 'Verified Student',
          countryCode,
        })
      : '';

  useEffect(() => {
    let active = true;
    if (!payload) {
      setQrDataUrl('');
      return;
    }
    renderWowIdQrDataUrl(payload, 360)
      .then((url) => {
        if (active) setQrDataUrl(url);
      })
      .catch(() => {
        if (active) setQrDataUrl('');
      });
    return () => {
      active = false;
    };
  }, [payload]);

  const handleCopyId = async () => {
    if (!wowId) return;
    try {
      await navigator.clipboard.writeText(wowId);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // Ignore clipboard failures
    }
  };

  const handleDownloadQr = () => {
    if (!qrDataUrl || !wowId) return;
    const link = document.createElement('a');
    link.href = qrDataUrl;
    link.download = `${wowId}-StudentWowDeals.png`;
    link.click();
  };

  if (!isVerified || !wowId) {
    return (
      <div className="relative overflow-hidden rounded-[18px] border border-amber-300/70 bg-gradient-to-br from-[#2B1740] via-[#1E1030] to-[#12091E] p-6 text-white shadow-xl">
        <div className="pointer-events-none absolute -right-10 -top-10 h-36 w-36 rounded-full bg-amber-400/20 blur-2xl" />
        <div className="relative z-10 text-center">
          <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-amber-400/15 text-amber-300 ring-1 ring-amber-300/35">
            <Lock className="h-7 w-7" />
          </div>
          <span className="mt-4 inline-flex items-center gap-1.5 rounded-full bg-amber-400/20 px-3 py-1 text-[11px] font-bold uppercase tracking-wider text-amber-200">
            WOW ID Locked
          </span>
          <h3 className="mt-3 text-lg font-extrabold">
            Verify Your Student Email to Unlock Your WOW ID
          </h3>
          <p className="mt-2 text-xs leading-relaxed text-white/75">
            Every verified student receives a unique WOW ID QR pass to redeem exclusive in-store
            student deals. Complete quick 2-step education email verification to generate yours.
          </p>
          <Link
            to="/verify"
            className="mt-5 inline-flex items-center gap-2 rounded-full bg-[#00E5FF] px-5 py-2.5 text-xs font-extrabold text-[#120B1A] transition hover:bg-cyan-300"
          >
            <ShieldCheck className="h-4 w-4" />
            Verify Student Email Now
          </Link>
        </div>
      </div>
    );
  }

  return (
    <>
      <div className="relative overflow-hidden rounded-[20px] bg-gradient-to-br from-[#741FA2] via-[#4F1675] to-[#1D0A2E] p-5 sm:p-6 text-white shadow-xl">
        <div className="pointer-events-none absolute -right-14 -top-14 h-48 w-48 rounded-full bg-[#00E5FF]/25 blur-2xl" />
        <div className="pointer-events-none absolute -bottom-16 -left-12 h-48 w-48 rounded-full bg-fuchsia-500/25 blur-2xl" />

        <div className="relative z-10">
          {/* Header Row */}
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <div className="flex h-7 w-7 items-center justify-center rounded-lg bg-white/15 backdrop-blur-xs">
                <GraduationCap className="h-4 w-4 text-[#00E5FF]" />
              </div>
              <div>
                <span className="block text-[11px] font-extrabold uppercase tracking-widest text-white">
                  WOW ID Pass
                </span>
                <span className="block text-[10px] text-white/65">Student Wow Deals</span>
              </div>
            </div>
            <span className="inline-flex items-center gap-1 rounded-full bg-emerald-400/20 px-2.5 py-1 text-[10px] font-bold uppercase tracking-wider text-emerald-200 ring-1 ring-emerald-300/40">
              <CheckCircle2 className="h-3 w-3" />
              Verified Student
            </span>
          </div>

          {/* Optional Deal Redemption Context Banner */}
          {dealContext && (
            <div className="mt-4 rounded-xl border border-[#00E5FF]/35 bg-[#00E5FF]/10 px-3.5 py-2.5 text-xs">
              <p className="text-[10px] font-bold uppercase tracking-wider text-[#00E5FF]">
                Show at Counter to Redeem
              </p>
              <p className="mt-0.5 font-bold text-white">
                {dealContext.brand} &mdash; {dealContext.discountBadge}
              </p>
              <p className="truncate text-[11px] text-white/80">{dealContext.title}</p>
            </div>
          )}

          {/* Student Identity */}
          <div className="mt-5 flex items-center gap-3">
            <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl border border-white/30 bg-white/15 text-base font-extrabold backdrop-blur-xs">
              {avatarInitials}
            </div>
            <div className="min-w-0 flex-1">
              <p className="truncate text-lg font-extrabold leading-tight">{displayName}</p>
              {institutionName && (
                <p className="truncate text-xs font-semibold text-[#00E5FF]">{institutionName}</p>
              )}
              <p className="mt-0.5 inline-flex items-center gap-1.5 text-[11px] text-white/75">
                <CountryFlag code={countryCode} className="h-3.5 w-3.5" />
                <span className="truncate">{userCountry}</span>
              </p>
            </div>
          </div>

          {/* High-Contrast Scannable QR Code Pad */}
          <div className="mt-5 rounded-2xl bg-white p-4 text-center text-[#1D0A2E] shadow-lg">
            <div className="relative mx-auto flex w-fit items-center justify-center rounded-xl p-1">
              {/* Scanner Corner Accents */}
              <span className="pointer-events-none absolute left-0 top-0 h-4 w-4 rounded-tl-md border-l-2 border-t-2 border-[#741FA2]" />
              <span className="pointer-events-none absolute right-0 top-0 h-4 w-4 rounded-tr-md border-r-2 border-t-2 border-[#741FA2]" />
              <span className="pointer-events-none absolute bottom-0 left-0 h-4 w-4 rounded-bl-md border-b-2 border-l-2 border-[#741FA2]" />
              <span className="pointer-events-none absolute bottom-0 right-0 h-4 w-4 rounded-br-md border-b-2 border-r-2 border-[#741FA2]" />

              {qrDataUrl ? (
                <img
                  src={qrDataUrl}
                  alt={`WOW ID QR Code for ${wowId}`}
                  className={compact ? 'h-40 w-40 rounded-lg' : 'h-48 w-48 rounded-lg'}
                />
              ) : (
                <div
                  className={`${
                    compact ? 'h-40 w-40' : 'h-48 w-48'
                  } flex items-center justify-center rounded-lg bg-slate-100 text-slate-400`}
                >
                  <QrCode className="h-12 w-12 animate-pulse" />
                </div>
              )}
            </div>

            <div className="mt-2.5 flex items-center justify-center gap-2">
              <span className="font-mono text-base font-extrabold tracking-widest text-[#741FA2]">
                {wowId}
              </span>
              <button
                type="button"
                onClick={() => void handleCopyId()}
                title="Copy WOW ID"
                className="inline-flex items-center gap-1 rounded-full bg-[#741FA2]/10 px-2.5 py-1 text-[11px] font-bold text-[#741FA2] transition hover:bg-[#741FA2] hover:text-white cursor-pointer"
              >
                {copied ? <Check className="h-3 w-3" /> : <Copy className="h-3 w-3" />}
                {copied ? 'Copied' : 'Copy'}
              </button>
            </div>
            <p className="mt-1 text-[11px] font-medium text-slate-500">
              Ask staff to scan this QR code in their Business Portal to redeem
            </p>
          </div>

          {/* Action Row: Fullscreen Scan & Save */}
          <div className="mt-3.5 grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={() => setFullscreen(true)}
              className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-white/15 px-3 py-2 text-xs font-semibold text-white backdrop-blur-xs transition hover:bg-white/25 cursor-pointer"
            >
              <Maximize2 className="h-3.5 w-3.5 text-[#00E5FF]" />
              Full-Screen Scan
            </button>
            <button
              type="button"
              onClick={handleDownloadQr}
              disabled={!qrDataUrl}
              className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-white/15 px-3 py-2 text-xs font-semibold text-white backdrop-blur-xs transition hover:bg-white/25 disabled:opacity-50 cursor-pointer"
            >
              <Download className="h-3.5 w-3.5 text-[#00E5FF]" />
              Save QR Pass
            </button>
          </div>

          {/* NFC Coming Soon Feature Strip */}
          <div className="mt-3.5 rounded-xl border border-white/20 bg-white/10 p-3 backdrop-blur-xs">
            <button
              type="button"
              onClick={() => setShowNfcInfo((prev) => !prev)}
              className="flex w-full items-center justify-between gap-2 text-left cursor-pointer"
            >
              <span className="inline-flex items-center gap-2 text-xs font-bold text-white">
                <Radio className="h-4 w-4 text-[#00E5FF]" />
                NFC Tap-to-Redeem Pass
              </span>
              <span className="inline-flex items-center gap-1 rounded-full bg-[#00E5FF]/20 px-2.5 py-0.5 text-[10px] font-extrabold uppercase tracking-wider text-[#00E5FF] ring-1 ring-[#00E5FF]/40">
                <Sparkles className="h-2.5 w-2.5" />
                Coming Soon
              </span>
            </button>
            {showNfcInfo && (
              <p className="mt-2 border-t border-white/15 pt-2 text-[11px] leading-relaxed text-white/80">
                Contactless NFC tap-to-redeem (Apple Wallet &amp; Google Wallet support) is on our
                roadmap. Soon you&apos;ll be able to simply tap your phone at participating
                in-store terminals — for now, scan your WOW ID QR code above!
              </p>
            )}
          </div>

          {/* Footer Meta */}
          <div className="mt-3.5 flex items-center justify-between border-t border-white/15 pt-2.5 text-[11px] text-white/75">
            <span className="truncate">{studentEmail ?? 'Verified Student Member'}</span>
            <span className="shrink-0 font-bold text-[#00E5FF]">ACTIVE WOW ID</span>
          </div>
        </div>
      </div>

      {/* Full-Screen Bright Counter Scan Modal */}
      {fullscreen && (
        <div
          className="fixed inset-0 z-[70] flex items-center justify-center bg-black/80 p-4 backdrop-blur-sm"
          onClick={() => setFullscreen(false)}
        >
          <div
            className="relative w-full max-w-sm rounded-[24px] bg-white p-6 text-center text-[#1D0A2E] shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <button
              type="button"
              onClick={() => setFullscreen(false)}
              aria-label="Close full-screen WOW ID"
              className="absolute right-4 top-4 flex h-9 w-9 items-center justify-center rounded-full bg-slate-100 text-slate-600 transition hover:bg-slate-200 cursor-pointer"
            >
              <X className="h-4 w-4" />
            </button>

            <div className="inline-flex items-center gap-1.5 rounded-full bg-emerald-50 px-3 py-1 text-xs font-bold text-emerald-700 ring-1 ring-emerald-200">
              <CheckCircle2 className="h-3.5 w-3.5" />
              Verified Student WOW ID
            </div>

            <h3 className="mt-3 text-xl font-extrabold text-[#020202]">{displayName}</h3>
            {institutionName && (
              <p className="text-xs font-semibold text-[#741FA2]">{institutionName}</p>
            )}

            <div className="mt-4 flex justify-center">
              {qrDataUrl && (
                <img
                  src={qrDataUrl}
                  alt={`Full-screen WOW ID QR for ${wowId}`}
                  className="h-64 w-64 rounded-2xl border-2 border-[#741FA2]/20 p-2"
                />
              )}
            </div>

            <p className="mt-3 font-mono text-2xl font-black tracking-widest text-[#741FA2]">
              {wowId}
            </p>
            <p className="mt-1 text-xs text-slate-500">
              Hold steady for the cashier to scan in the Business Portal
            </p>

            <div className="mt-4 inline-flex items-center gap-1.5 rounded-full bg-slate-100 px-3 py-1 text-[11px] font-semibold text-slate-600">
              <Radio className="h-3.5 w-3.5 text-[#741FA2]" />
              NFC Tap-to-Redeem · Coming Soon
            </div>
          </div>
        </div>
      )}
    </>
  );
}
