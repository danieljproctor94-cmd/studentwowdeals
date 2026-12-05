import { useEffect, useMemo, useState } from 'react';
import {
  AlertCircle,
  AlertTriangle,
  CheckCircle2,
  GraduationCap,
  KeyRound,
  MailCheck,
  RefreshCw,
  Send,
  ShieldCheck,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import {
  ACCEPTED_EDU_EXAMPLES,
  validateEducationEmail,
} from '../lib/studentEmail';

interface StudentEmailVerificationFlowProps {
  /** Called right after 2-step verification succeeds */
  onVerified?: () => void;
  /** Compact mode for inline cards like Student Pass email update */
  compact?: boolean;
  /** Optional custom heading override */
  heading?: string;
}

export function StudentEmailVerificationFlow({
  onVerified,
  compact = false,
  heading,
}: StudentEmailVerificationFlowProps) {
  const {
    pendingStudentEmail,
    sendStudentVerificationEmail,
    verifyStudentEmailOtp,
    resetPendingStudentEmail,
  } = useApp();

  const [eduEmail, setEduEmail] = useState(pendingStudentEmail ?? '');
  const [eduTouched, setEduTouched] = useState(false);
  const [otpCode, setOtpCode] = useState('');
  const [sending, setSending] = useState(false);
  const [verifying, setVerifying] = useState(false);
  const [error, setError] = useState('');
  const [resendCooldown, setResendCooldown] = useState(0);

  // Sync local input when pendingStudentEmail changes externally
  useEffect(() => {
    if (pendingStudentEmail) {
      setEduEmail(pendingStudentEmail);
    }
  }, [pendingStudentEmail]);

  useEffect(() => {
    if (resendCooldown <= 0) return;
    const timer = window.setInterval(() => {
      setResendCooldown((prev) => (prev <= 1 ? 0 : prev - 1));
    }, 1000);
    return () => window.clearInterval(timer);
  }, [resendCooldown]);

  const eduValidation = useMemo(() => validateEducationEmail(eduEmail), [eduEmail]);

  const handleSendEmail = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    setEduTouched(true);

    const targetEmail = pendingStudentEmail ?? eduEmail;
    const check = validateEducationEmail(targetEmail);
    if (!check.valid) {
      setError(check.error ?? 'Please enter a valid student education email address.');
      return;
    }

    setError('');
    setSending(true);
    const res = await sendStudentVerificationEmail(check.normalized);
    setSending(false);
    if (res.error) {
      setError(
        /rate limit/i.test(res.error)
          ? 'Email limit reached right now — please wait a minute and check your inbox (and spam folder) for the confirmation email already sent.'
          : res.error,
      );
      return;
    }
    setResendCooldown(60);
  };

  const handleVerifyOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    const targetEmail = pendingStudentEmail ?? eduEmail;
    if (!targetEmail) {
      setError('Enter your student education email first.');
      return;
    }
    setError('');
    setVerifying(true);
    const res = await verifyStudentEmailOtp(targetEmail, otpCode);
    setVerifying(false);
    if (res.error) {
      setError(res.error);
      return;
    }
    setOtpCode('');
    onVerified?.();
  };

  const handleUseDifferentEmail = () => {
    resetPendingStudentEmail();
    setEduEmail('');
    setOtpCode('');
    setEduTouched(false);
    setError('');
  };

  // =========================================================================
  // SUB-STEP 2B: VERIFICATION EMAIL SENT — AWAITING 2-STEP EMAIL CONFIRMATION
  // =========================================================================
  if (pendingStudentEmail) {
    return (
      <div className={compact ? 'space-y-4' : 'space-y-5'}>
        <div className="rounded-[12px] border border-amber-300/80 bg-amber-50/90 p-4 dark:border-amber-700/60 dark:bg-amber-950/30">
          <div className="flex items-start gap-3">
            <MailCheck className="mt-0.5 h-5 w-5 shrink-0 text-amber-600 dark:text-amber-300" />
            <div className="min-w-0 flex-1">
              <div className="flex flex-wrap items-center gap-2">
                <span className="inline-flex items-center gap-1 rounded-full bg-amber-200/80 px-2.5 py-0.5 text-[10px] font-extrabold uppercase tracking-wider text-amber-900 dark:bg-amber-900/70 dark:text-amber-200">
                  <AlertTriangle className="h-3 w-3" />
                  Not Verified Yet
                </span>
                <span className="text-xs font-semibold text-amber-900 dark:text-amber-200">
                  Awaiting 2-Step Email Confirmation
                </span>
              </div>
              <p className="mt-1.5 text-sm leading-relaxed text-amber-950 dark:text-amber-100">
                We sent a verification email to{' '}
                <strong className="break-all font-bold">{pendingStudentEmail}</strong>. Open your
                student inbox and either <strong>click the verification link</strong> or{' '}
                <strong>enter the 6-digit code</strong> below.
              </p>
              <p className="mt-1 text-xs text-amber-800/90 dark:text-amber-300/90">
                Your account will remain <strong>Not Verified</strong> and login deals stay locked
                until you complete this confirmation.
              </p>
            </div>
          </div>
        </div>

        <form onSubmit={(e) => void handleVerifyOtp(e)} className="space-y-3.5">
          <div>
            <label
              htmlFor="student-otp-code"
              className="block text-xs font-bold uppercase tracking-wider text-[#181818] dark:text-slate-300"
            >
              6-Digit Verification Code from Student Email
            </label>
            <div className="mt-1.5 flex flex-col gap-2.5 sm:flex-row">
              <div className="relative flex-1">
                <KeyRound className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#741FA2] dark:text-purple-300" />
                <input
                  id="student-otp-code"
                  type="text"
                  inputMode="numeric"
                  autoComplete="one-time-code"
                  maxLength={8}
                  value={otpCode}
                  onChange={(e) => {
                    setOtpCode(e.target.value.replace(/[^0-9]/g, ''));
                    if (error) setError('');
                  }}
                  placeholder="Enter 6-digit code"
                  className="h-12 w-full rounded-[10px] border border-[#A2A2A2]/40 bg-[#FAFAFA] pl-10 pr-4 font-mono text-base font-bold tracking-[0.25em] text-[#181818] focus:border-[#741FA2] focus:bg-white focus:outline-none dark:border-purple-900/60 dark:bg-[#120B1A] dark:text-white"
                />
              </div>
              <button
                type="submit"
                disabled={verifying || otpCode.trim().length < 6}
                className="inline-flex h-12 shrink-0 items-center justify-center gap-2 rounded-full bg-[#741FA2] px-6 text-sm font-semibold text-white shadow-xs transition hover:bg-[#54366D] disabled:opacity-50 cursor-pointer"
              >
                <ShieldCheck className="h-4 w-4" />
                {verifying ? 'Confirming...' : 'Confirm & Verify'}
              </button>
            </div>
          </div>

          {error && (
            <div className="flex items-start gap-2 rounded-[9px] border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs font-medium text-rose-700 dark:border-rose-900/60 dark:bg-rose-950/40 dark:text-rose-300">
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          <div className="flex flex-wrap items-center justify-between gap-3 pt-1 text-xs">
            <button
              type="button"
              disabled={sending || resendCooldown > 0}
              onClick={() => void handleSendEmail()}
              className="inline-flex items-center gap-1.5 font-semibold text-[#741FA2] hover:underline disabled:opacity-50 cursor-pointer dark:text-purple-300"
            >
              <RefreshCw className={`h-3.5 w-3.5 ${sending ? 'animate-spin' : ''}`} />
              {sending
                ? 'Resending email...'
                : resendCooldown > 0
                  ? `Resend email in ${resendCooldown}s`
                  : 'Didn’t get it? Resend verification email'}
            </button>

            <button
              type="button"
              onClick={handleUseDifferentEmail}
              className="font-semibold text-slate-600 hover:text-[#741FA2] hover:underline cursor-pointer dark:text-slate-400 dark:hover:text-purple-300"
            >
              Try a different student email
            </button>
          </div>
        </form>
      </div>
    );
  }

  // =========================================================================
  // SUB-STEP 2A: ENTER OFFICIAL EDUCATION EMAIL TO SEND 2-STEP EMAIL
  // =========================================================================
  return (
    <form onSubmit={(e) => void handleSendEmail(e)} className={compact ? 'space-y-3.5' : 'space-y-4'}>
      {heading && (
        <p className="text-sm font-semibold text-[#020202] dark:text-white">{heading}</p>
      )}

      <div>
        <label
          htmlFor="student-edu-email-input"
          className="block text-xs font-bold uppercase tracking-wider text-[#181818] dark:text-slate-300"
        >
          Official Student Education Email Address
        </label>
        <div className="mt-1.5 flex flex-col gap-2.5 sm:flex-row">
          <div className="relative flex-1">
            <GraduationCap className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#741FA2] dark:text-purple-300" />
            <input
              id="student-edu-email-input"
              type="email"
              required
              value={eduEmail}
              onChange={(e) => {
                setEduEmail(e.target.value);
                if (error) setError('');
              }}
              onBlur={() => {
                if (eduEmail.trim()) setEduTouched(true);
              }}
              placeholder="s123456@student.usc.edu.au"
              className={`h-12 w-full rounded-[10px] border bg-[#FAFAFA] pl-10 pr-4 text-sm text-[#181818] focus:bg-white focus:outline-none dark:bg-[#120B1A] dark:text-white ${
                eduEmail.trim() && eduValidation.valid
                  ? 'border-[#23A455] focus:border-[#23A455]'
                  : eduTouched && !eduValidation.valid
                    ? 'border-rose-400 focus:border-rose-500'
                    : 'border-[#A2A2A2]/35 focus:border-[#741FA2] dark:border-purple-900/60'
              }`}
            />
          </div>
          <button
            type="submit"
            disabled={sending}
            className="inline-flex h-12 shrink-0 items-center justify-center gap-2 rounded-full bg-[#741FA2] px-6 text-sm font-semibold text-white shadow-xs transition hover:bg-[#54366D] disabled:opacity-60 cursor-pointer"
          >
            <Send className="h-4 w-4" />
            {sending ? 'Sending Email...' : 'Send Verification Email'}
          </button>
        </div>

        {/* Live Instant Domain Feedback */}
        {eduEmail.trim() && eduValidation.valid && (
          <div className="mt-2.5 flex items-center gap-2 rounded-[9px] border border-emerald-200 bg-emerald-50 px-3.5 py-2 text-xs font-semibold text-emerald-800 dark:border-emerald-900/60 dark:bg-emerald-950/40 dark:text-emerald-300">
            <CheckCircle2 className="h-4 w-4 shrink-0 text-[#23A455]" />
            <span>
              Valid education domain detected
              {eduValidation.institutionName ? ` · ${eduValidation.institutionName}` : ''} — we’ll
              send a 2-step verification email to confirm you own it.
            </span>
          </div>
        )}

        {eduTouched && eduEmail.trim() && !eduValidation.valid && !error && (
          <div className="mt-2.5 flex items-start gap-2 rounded-[9px] border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs font-medium text-rose-700 dark:border-rose-900/60 dark:bg-rose-950/40 dark:text-rose-300">
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
            <span>{eduValidation.error}</span>
          </div>
        )}

        {error && (
          <div className="mt-2.5 flex items-start gap-2 rounded-[9px] border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs font-medium text-rose-700 dark:border-rose-900/60 dark:bg-rose-950/40 dark:text-rose-300">
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        {!compact && (
          <div className="mt-3 rounded-[9px] bg-[#F8F5FB] p-3.5 dark:bg-[#140D1F]">
            <p className="text-[11px] font-bold uppercase tracking-wider text-[#54366D] dark:text-purple-300">
              Accepted Education Domains Only
            </p>
            <div className="mt-2 flex flex-wrap gap-1.5">
              {ACCEPTED_EDU_EXAMPLES.map((ex) => (
                <span
                  key={ex}
                  className="rounded-full border border-[#741FA2]/20 bg-white px-2.5 py-0.5 font-mono text-[11px] font-semibold text-[#741FA2] dark:border-purple-800 dark:bg-[#1B1226] dark:text-purple-200"
                >
                  {ex}
                </span>
              ))}
            </div>
            <p className="mt-2 text-[11px] text-[#3F3F3F] dark:text-slate-400">
              Personal emails (Gmail, Outlook, Yahoo, iCloud) are not accepted. You must confirm the
              verification email sent to your education inbox before your account becomes verified.
            </p>
          </div>
        )}
      </div>
    </form>
  );
}
