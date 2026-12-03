import { CheckCircle2, Info, X } from 'lucide-react';
import { useApp } from '../context/AppContext';

export function ToastContainer() {
  const { toasts, dismissToast } = useApp();

  if (toasts.length === 0) return null;

  return (
    <div
      className="pointer-events-none fixed bottom-5 right-5 z-50 flex w-full max-w-sm flex-col gap-2.5"
      aria-live="polite"
    >
      {toasts.map((toast) => (
        <div
          key={toast.id}
          className="swd-card-shadow pointer-events-auto flex items-start gap-3 rounded-[10px] border border-[#741FA2]/20 bg-white p-4 dark:border-purple-800/60 dark:bg-[#1B1226]"
        >
          {toast.variant === 'info' ? (
            <Info className="mt-0.5 h-5 w-5 shrink-0 text-[#741FA2] dark:text-[#00E5FF]" />
          ) : (
            <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-[#23A455]" />
          )}
          <div className="min-w-0 flex-1">
            <p className="text-sm font-semibold text-[#020202] dark:text-white">{toast.title}</p>
            {toast.description && (
              <p className="mt-0.5 text-xs text-[#3F3F3F] dark:text-slate-300">
                {toast.description}
              </p>
            )}
          </div>
          <button
            type="button"
            onClick={() => dismissToast(toast.id)}
            aria-label="Dismiss notification"
            className="text-slate-400 hover:text-[#741FA2] cursor-pointer dark:hover:text-white"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
      ))}
    </div>
  );
}
