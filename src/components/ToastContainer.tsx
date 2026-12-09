import React from 'react';
import { AlertTriangle, CheckCircle2, Info, X, XCircle } from 'lucide-react';
import { useTransit } from '../store/TransitContext';

export const ToastContainer: React.FC = () => {
  const { toasts, dismissToast } = useTransit();

  if (toasts.length === 0) return null;

  return (
    <div
      className="fixed bottom-5 right-5 z-[70] flex flex-col gap-2 max-w-sm w-full pointer-events-none px-4 sm:px-0"
      aria-live="polite"
    >
      {toasts.map((toast) => {
        const Icon =
          toast.variant === 'error'
            ? XCircle
            : toast.variant === 'warning'
              ? AlertTriangle
              : toast.variant === 'info'
                ? Info
                : CheckCircle2;
        const iconColor =
          toast.variant === 'error'
            ? 'text-error'
            : toast.variant === 'warning'
              ? 'text-warning'
              : toast.variant === 'info'
                ? 'text-primary-container'
                : 'text-success';

        return (
          <div
            key={toast.id}
            className="pointer-events-auto px-4 py-3 rounded-lg bg-primary-navy text-on-primary-navy shadow-lg flex items-center justify-between gap-3 font-body text-body-sm border border-on-primary-navy/10"
          >
            <div className="flex items-center gap-2.5 min-w-0">
              <Icon className={`w-4 h-4 shrink-0 ${iconColor}`} aria-hidden="true" />
              <span className="truncate">{toast.message}</span>
            </div>
            <button
              type="button"
              onClick={() => dismissToast(toast.id)}
              aria-label="Dismiss notification"
              className="p-0.5 rounded text-on-primary-navy/70 hover:text-on-primary-navy shrink-0"
            >
              <X className="w-3.5 h-3.5" aria-hidden="true" />
            </button>
          </div>
        );
      })}
    </div>
  );
};
