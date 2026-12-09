import React from 'react';
import { ArrowLeft, Compass } from 'lucide-react';
import { useTransit } from '../store/TransitContext';

export const NotFoundPage: React.FC = () => {
  const { navigate } = useTransit();

  return (
    <div className="p-gutter-md lg:p-gutter-lg flex-1 flex items-center justify-center max-w-3xl w-full mx-auto">
      <section className="w-full bg-surface border border-outline-variant rounded-xl p-gutter-xl text-center flex flex-col items-center gap-4">
        <div className="w-12 h-12 rounded-full bg-primary-container text-on-primary-container flex items-center justify-center">
          <Compass className="w-6 h-6" aria-hidden="true" />
        </div>
        <div>
          <h1 className="font-headline text-headline-lg text-on-surface">Page not found</h1>
          <p className="font-body text-body-md text-on-surface-variant mt-1 max-w-md mx-auto">
            The requested route does not exist in this school transport portal. Check the URL or
            return to the dashboard overview.
          </p>
        </div>
        <button
          type="button"
          onClick={() => navigate('dashboard')}
          className="mt-2 inline-flex items-center gap-2 px-4 py-2.5 rounded bg-primary text-on-primary font-label text-label-lg hover:bg-primary-navy active:scale-[0.97] transition-[background-color,transform] duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
        >
          <ArrowLeft className="w-4 h-4" aria-hidden="true" />
          <span>Back to Dashboard</span>
        </button>
      </section>
    </div>
  );
};
