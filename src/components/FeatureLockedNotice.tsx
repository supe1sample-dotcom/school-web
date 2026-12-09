import React from 'react';
import { Settings2, ShieldOff } from 'lucide-react';
import { useTransit } from '../store/TransitContext';

interface FeatureLockedNoticeProps {
  title: string;
  description: string;
  policyLabel?: string;
  compact?: boolean;
}

export const FeatureLockedNotice: React.FC<FeatureLockedNoticeProps> = ({
  title,
  description,
  policyLabel = 'School Dashboard Control',
  compact = false,
}) => {
  const { navigate } = useTransit();

  if (compact) {
    return (
      <div
        role="status"
        className="rounded-lg bg-surface-container-low border border-outline-variant p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
      >
        <div className="flex items-start gap-3 min-w-0">
          <div className="w-8 h-8 rounded-md bg-surface border border-outline-variant text-on-surface-variant flex items-center justify-center shrink-0">
            <ShieldOff className="w-4 h-4" aria-hidden="true" />
          </div>
          <div className="min-w-0">
            <p className="font-title text-title-sm text-on-surface">{title}</p>
            <p className="font-body text-body-sm text-on-surface-variant mt-0.5">
              {description} · Governed by {policyLabel}
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={() => navigate('feature-management')}
          className="inline-flex items-center justify-center gap-2 px-3.5 py-2 rounded bg-surface border border-outline-variant font-label text-label-md text-on-surface hover:bg-surface-container active:scale-[0.97] transition-[background-color,transform] shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
        >
          <Settings2 className="w-3.5 h-3.5" aria-hidden="true" />
          <span>Feature Management</span>
        </button>
      </div>
    );
  }

  return (
    <div className="p-gutter-md lg:p-gutter-lg max-w-3xl w-full mx-auto">
      <div
        role="status"
        className="bg-surface border border-outline-variant rounded-lg p-gutter-xl text-center flex flex-col items-center gap-4"
      >
        <div className="w-12 h-12 rounded-lg bg-surface-container-low border border-outline-variant text-on-surface-variant flex items-center justify-center">
          <ShieldOff className="w-6 h-6" aria-hidden="true" />
        </div>
        <div className="max-w-md">
          <p className="font-label text-label-md text-on-surface-variant">
            Disabled by Feature Control · {policyLabel}
          </p>
          <h1 className="font-headline text-headline-md text-on-surface mt-1">{title}</h1>
          <p className="font-body text-body-md text-on-surface-variant mt-2">{description}</p>
        </div>
        <div className="flex flex-wrap items-center justify-center gap-2.5 pt-1">
          <button
            type="button"
            onClick={() => navigate('feature-management')}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded bg-primary text-on-primary font-label text-label-lg hover:bg-primary-navy active:scale-[0.97] transition-[background-color,transform] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
          >
            <Settings2 className="w-4 h-4" aria-hidden="true" />
            <span>Open Feature Management</span>
          </button>
          <button
            type="button"
            onClick={() => navigate('dashboard')}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded bg-surface border border-outline-variant text-on-surface font-label text-label-lg hover:bg-surface-container-low active:scale-[0.97] transition-[background-color,transform] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
          >
            <span>Return to Dashboard</span>
          </button>
        </div>
      </div>
    </div>
  );
};
