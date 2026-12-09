import React, { useEffect } from 'react';
import { X } from 'lucide-react';

interface ModalProps {
  open: boolean;
  onClose: () => void;
  title: string;
  subtitle?: string;
  maxWidthClass?: string;
  children: React.ReactNode;
  footer?: React.ReactNode;
}

export const Modal: React.FC<ModalProps> = ({
  open,
  onClose,
  title,
  subtitle,
  maxWidthClass = 'max-w-lg',
  children,
  footer,
}) => {
  useEffect(() => {
    if (!open) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    document.addEventListener('keydown', handleKey);
    return () => document.removeEventListener('keydown', handleKey);
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-primary-navy/40 backdrop-blur-[1px]"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
      role="dialog"
      aria-modal="true"
      aria-labelledby="modal-heading"
    >
      <div
        className={`rounded-lg bg-surface text-on-surface border border-outline-variant shadow-xl w-full ${maxWidthClass} overflow-hidden flex flex-col max-h-[90vh]`}
      >
        <header className="flex items-start justify-between gap-4 px-gutter-lg py-gutter-md border-b border-outline-variant shrink-0">
          <div className="min-w-0">
            <h2 id="modal-heading" className="font-title text-title-md text-on-surface">
              {title}
            </h2>
            {subtitle && (
              <p className="font-body text-body-sm text-on-surface-variant mt-0.5">{subtitle}</p>
            )}
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close dialog"
            className="p-1.5 rounded text-on-surface-variant hover:bg-surface-container transition-colors shrink-0"
          >
            <X className="w-4 h-4" aria-hidden="true" />
          </button>
        </header>
        <div className="p-gutter-lg overflow-y-auto flex-1">{children}</div>
        {footer && (
          <footer className="flex items-center justify-end gap-2 px-gutter-lg py-gutter-md border-t border-outline-variant bg-surface-container-low shrink-0">
            {footer}
          </footer>
        )}
      </div>
    </div>
  );
};
