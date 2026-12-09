import React, { useEffect, useRef, useState } from 'react';
import { Check, ChevronDown, X } from 'lucide-react';

export interface MultiSelectOption {
  value: string;
  label: string;
}

interface MultiSelectProps {
  id?: string;
  options: (string | MultiSelectOption)[];
  selected: string[];
  onChange: (next: string[]) => void;
  placeholder?: string;
  className?: string;
}

export const MultiSelect: React.FC<MultiSelectProps> = ({
  id,
  options,
  selected,
  onChange,
  placeholder = 'All',
  className = '',
}) => {
  const [open, setOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement | null>(null);

  const normalizedOptions: MultiSelectOption[] = options.map((opt) =>
    typeof opt === 'string' ? { value: opt, label: opt } : opt
  );

  useEffect(() => {
    const handleOutside = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false);
    };
    if (open) {
      document.addEventListener('mousedown', handleOutside);
      document.addEventListener('keydown', handleKey);
    }
    return () => {
      document.removeEventListener('mousedown', handleOutside);
      document.removeEventListener('keydown', handleKey);
    };
  }, [open]);

  const toggleValue = (val: string) => {
    if (selected.includes(val)) {
      onChange(selected.filter((x) => x !== val));
    } else {
      onChange([...selected, val]);
    }
  };

  const selectedLabels = normalizedOptions
    .filter((o) => selected.includes(o.value))
    .map((o) => o.label);

  const summaryText =
    selectedLabels.length === 0
      ? placeholder
      : selectedLabels.length === 1
        ? selectedLabels[0]
        : selectedLabels.length === 2
          ? `${selectedLabels[0]}, ${selectedLabels[1]}`
          : `${selectedLabels.length} selected`;

  return (
    <div ref={containerRef} className={`relative ${className}`}>
      <div
        className={`w-full rounded border bg-surface flex items-center transition-colors focus-within:ring-2 focus-within:ring-primary focus-within:border-primary ${
          open
            ? 'border-primary ring-2 ring-primary/15'
            : selected.length > 0
              ? 'border-primary/60'
              : 'border-outline-variant hover:border-outline'
        }`}
      >
        <button
          id={id}
          type="button"
          onClick={() => setOpen((v) => !v)}
          aria-haspopup="listbox"
          aria-expanded={open}
          className="flex-1 min-w-0 min-h-11 sm:min-h-0 py-2 pl-3 pr-2 text-left text-body-sm flex items-center justify-between gap-2 bg-transparent focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary rounded"
        >
          <span
            className={`truncate ${
              selected.length === 0 ? 'text-on-surface-variant' : 'text-on-surface font-medium'
            }`}
          >
            {summaryText}
          </span>
          <ChevronDown
            className={`w-4 h-4 text-on-surface-variant shrink-0 transition-transform duration-150 ${
              open ? 'rotate-180' : ''
            }`}
            aria-hidden="true"
          />
        </button>
        {selected.length > 0 && (
          <button
            type="button"
            aria-label={`Clear ${placeholder}`}
            onClick={() => onChange([])}
            className="min-h-11 min-w-11 sm:min-h-0 sm:min-w-0 inline-flex items-center justify-center mr-1 p-1 rounded hover:bg-surface-container text-on-surface-variant hover:text-on-surface active:scale-[0.97] transition-[background-color,color,transform] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary shrink-0"
          >
            <X className="w-3.5 h-3.5" aria-hidden="true" />
          </button>
        )}
      </div>

      {open && (
        <div
          role="listbox"
          aria-multiselectable="true"
          className="dropdown-enter absolute left-0 right-0 mt-1.5 z-40 bg-surface border border-outline-variant rounded-lg shadow-lg py-1.5 max-h-60 overflow-y-auto overscroll-contain min-w-[200px]"
        >
          {normalizedOptions.length === 0 ? (
            <p className="px-3 py-2 text-body-sm text-on-surface-variant">No options available</p>
          ) : (
            <>
              <div className="px-3 py-1.5 border-b border-outline-variant flex items-center justify-between text-label-sm">
                <span className="text-on-surface-variant">
                  {selected.length === 0 ? 'All selected' : `${selected.length} selected`}
                </span>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => onChange(normalizedOptions.map((o) => o.value))}
                    className="text-primary hover:underline font-medium"
                  >
                    Select All
                  </button>
                  {selected.length > 0 && (
                    <button
                      type="button"
                      onClick={() => onChange([])}
                      className="text-on-surface-variant hover:text-on-surface hover:underline"
                    >
                      Clear
                    </button>
                  )}
                </div>
              </div>
              {normalizedOptions.map((opt) => {
                const checked = selected.includes(opt.value);
                return (
                  <button
                    key={opt.value}
                    type="button"
                    role="option"
                    aria-selected={checked}
                    onClick={() => toggleValue(opt.value)}
                    className={`w-full px-3 py-2 text-left text-body-sm flex items-center gap-2.5 active:scale-[0.98] transition-[background-color,transform] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-inset ${
                      checked
                        ? 'bg-primary-container/50 text-on-surface font-medium'
                        : 'text-on-surface hover:bg-surface-container-low'
                    }`}
                  >
                    <span
                      className={`w-4 h-4 rounded border flex items-center justify-center shrink-0 transition-colors ${
                        checked
                          ? 'bg-primary border-primary text-on-primary'
                          : 'border-outline bg-surface'
                      }`}
                    >
                      {checked && <Check className="w-3 h-3" strokeWidth={2.5} aria-hidden="true" />}
                    </span>
                    <span className="truncate">{opt.label}</span>
                  </button>
                );
              })}
            </>
          )}
        </div>
      )}
    </div>
  );
};
