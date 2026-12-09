import React, { useCallback, useEffect, useRef } from 'react';
import { AlertTriangle, CheckCircle2, Info, X, XCircle } from 'lucide-react';
import { useToastState } from '../store/TransitContext';
import { ToastItem } from '../types/transit';

interface ToastCardProps {
  toast: ToastItem;
  onDismiss: (id: string) => void;
}

const ToastCard: React.FC<ToastCardProps> = ({ toast, onDismiss }) => {
  const defaultDuration = toast.durationMs ?? (toast.variant === 'error' ? 6000 : 3000);
  const remainingRef = useRef<number>(defaultDuration);
  const startedAtRef = useRef<number>(0);
  const timerRef = useRef<number | null>(null);
  const isHoveredRef = useRef<boolean>(false);
  const isFocusedRef = useRef<boolean>(false);

  const clearTimer = useCallback(() => {
    if (timerRef.current !== null) {
      window.clearTimeout(timerRef.current);
      timerRef.current = null;
    }
  }, []);

  const startTimer = useCallback(() => {
    clearTimer();
    if (isHoveredRef.current || isFocusedRef.current) return;
    startedAtRef.current = Date.now();
    timerRef.current = window.setTimeout(() => {
      timerRef.current = null;
      onDismiss(toast.id);
    }, Math.max(0, remainingRef.current));
  }, [clearTimer, onDismiss, toast.id]);

  const pauseTimer = useCallback(() => {
    if (timerRef.current !== null) {
      const elapsed = Date.now() - startedAtRef.current;
      remainingRef.current = Math.max(0, remainingRef.current - elapsed);
      clearTimer();
    }
  }, [clearTimer]);

  useEffect(() => {
    startTimer();
    return clearTimer;
  }, [startTimer, clearTimer]);

  const isError = toast.variant === 'error';
  const Icon = isError
    ? XCircle
    : toast.variant === 'warning'
      ? AlertTriangle
      : toast.variant === 'info'
        ? Info
        : CheckCircle2;
  const iconColor = isError
    ? 'text-error'
    : toast.variant === 'warning'
      ? 'text-warning'
      : toast.variant === 'info'
        ? 'text-sky-300'
        : 'text-success';

  return (
    <div
      role={isError ? 'alert' : 'status'}
      onMouseEnter={() => {
        isHoveredRef.current = true;
        pauseTimer();
      }}
      onMouseLeave={() => {
        isHoveredRef.current = false;
        startTimer();
      }}
      onFocus={() => {
        isFocusedRef.current = true;
        pauseTimer();
      }}
      onBlur={(e) => {
        if (!e.currentTarget.contains(e.relatedTarget as Node | null)) {
          isFocusedRef.current = false;
          startTimer();
        }
      }}
      className="toast-enter toast-in pointer-events-auto px-4 py-3 rounded-lg bg-primary-navy text-on-primary-navy shadow-lg flex items-center justify-between gap-3 font-body text-body-sm border border-on-primary-navy/10 dark:border-outline-variant"
    >
      <div className="flex items-center gap-2.5 min-w-0">
        <Icon className={`w-4 h-4 shrink-0 ${iconColor}`} aria-hidden="true" />
        <span className="truncate">{toast.message}</span>
      </div>
      <button
        type="button"
        onClick={() => {
          clearTimer();
          onDismiss(toast.id);
        }}
        aria-label="Dismiss notification"
        className="min-h-11 min-w-11 sm:min-h-0 sm:min-w-0 inline-flex items-center justify-center p-1 rounded text-on-primary-navy/70 hover:text-on-primary-navy hover:bg-surface/10 active:scale-[0.97] transition-[background-color,color,transform] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary shrink-0"
      >
        <X className="w-3.5 h-3.5" aria-hidden="true" />
      </button>
    </div>
  );
};

export const ToastContainer: React.FC = () => {
  const { toasts, dismissToast } = useToastState();

  if (toasts.length === 0) return null;

  return (
    <div
      className="fixed bottom-5 right-5 z-[70] flex flex-col gap-2 max-w-sm w-full pointer-events-none px-4 sm:px-0"
      aria-live="polite"
    >
      {toasts.map((toast) => (
        <ToastCard key={toast.id} toast={toast} onDismiss={dismissToast} />
      ))}
    </div>
  );
};
