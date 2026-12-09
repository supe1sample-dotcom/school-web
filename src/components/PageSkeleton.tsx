import React, { useEffect, useState } from 'react';
import { AppRoute } from '../types/transit';

export const ChartCardSkeleton: React.FC = () => (
  <article
    aria-hidden="true"
    className="bg-surface border border-outline-variant rounded-lg p-gutter-lg flex flex-col justify-between gap-4 animate-pulse"
  >
    <div className="flex items-center justify-between gap-2">
      <div className="space-y-2 flex-1">
        <div className="h-5 w-36 rounded bg-surface-container" />
        <div className="h-3.5 w-52 rounded bg-surface-container-low" />
      </div>
      <div className="h-6 w-16 rounded-full bg-surface-container" />
    </div>
    <div className="flex flex-col sm:flex-row items-center gap-6">
      <div className="w-40 h-40 rounded-full border-[18px] border-surface-container shrink-0" />
      <div className="flex-1 w-full flex flex-col gap-3">
        <div className="h-4 w-full rounded bg-surface-container" />
        <div className="h-4 w-5/6 rounded bg-surface-container" />
        <div className="h-4 w-4/6 rounded bg-surface-container" />
      </div>
    </div>
  </article>
);

const DashboardSkeleton: React.FC = () => (
  <div
    role="status"
    aria-label="Loading dashboard"
    className="p-gutter-md lg:p-gutter-lg flex flex-col gap-section max-w-7xl w-full mx-auto animate-pulse"
  >
    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
      <div className="space-y-2">
        <div className="h-7 w-64 rounded bg-surface-container" />
        <div className="h-4 w-80 max-w-full rounded bg-surface-container-low" />
      </div>
      <div className="h-9 w-40 rounded bg-surface-container" />
    </div>
    <div className="grid grid-cols-1 lg:grid-cols-2 gap-gutter-md">
      <ChartCardSkeleton />
      <ChartCardSkeleton />
    </div>
    <div className="bg-surface border border-outline-variant rounded-lg p-gutter-lg space-y-3">
      <div className="h-5 w-48 rounded bg-surface-container" />
      <div className="h-56 w-full rounded-md bg-surface-container-low" />
    </div>
    <span className="sr-only">Loading dashboard...</span>
  </div>
);

const StudentsSkeleton: React.FC = () => (
  <div
    role="status"
    aria-label="Loading students"
    className="p-gutter-md lg:p-gutter-lg flex flex-col gap-section max-w-7xl w-full mx-auto animate-pulse"
  >
    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
      <div className="space-y-2">
        <div className="h-7 w-52 rounded bg-surface-container" />
        <div className="h-4 w-72 max-w-full rounded bg-surface-container-low" />
      </div>
      <div className="flex items-center gap-2">
        <div className="h-9 w-24 rounded bg-surface-container" />
        <div className="h-9 w-24 rounded bg-surface-container" />
        <div className="h-9 w-32 rounded bg-surface-container" />
      </div>
    </div>
    <div className="bg-surface border border-outline-variant rounded-lg p-gutter-md grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-6 gap-3">
      <div className="lg:col-span-2 h-9 rounded bg-surface-container-low" />
      <div className="h-9 rounded bg-surface-container-low" />
      <div className="h-9 rounded bg-surface-container-low" />
      <div className="h-9 rounded bg-surface-container-low" />
      <div className="h-9 rounded bg-surface-container" />
    </div>
    <div className="bg-surface border border-outline-variant rounded-lg overflow-hidden">
      <div className="h-11 bg-surface-container-low border-b border-outline-variant" />
      <div className="divide-y divide-outline-variant">
        {[0, 1, 2, 3, 4, 5].map((i) => (
          <div key={i} className="px-4 py-3.5 flex items-center justify-between gap-4">
            <div className="h-4 w-40 rounded bg-surface-container" />
            <div className="h-4 w-24 rounded bg-surface-container-low" />
            <div className="h-4 w-20 rounded bg-surface-container-low hidden sm:block" />
            <div className="h-4 w-24 rounded bg-surface-container-low hidden md:block" />
            <div className="h-6 w-16 rounded bg-surface-container" />
          </div>
        ))}
      </div>
    </div>
    <span className="sr-only">Loading student directory...</span>
  </div>
);

const BusesSkeleton: React.FC = () => (
  <div
    role="status"
    aria-label="Loading buses"
    className="p-gutter-md lg:p-gutter-lg flex flex-col gap-section max-w-7xl w-full mx-auto animate-pulse"
  >
    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
      <div className="space-y-2">
        <div className="h-7 w-48 rounded bg-surface-container" />
        <div className="h-4 w-72 max-w-full rounded bg-surface-container-low" />
      </div>
      <div className="h-9 w-28 rounded bg-surface-container" />
    </div>
    <div className="flex items-center gap-2">
      <div className="h-8 w-20 rounded bg-surface-container" />
      <div className="h-8 w-20 rounded bg-surface-container-low" />
      <div className="h-8 w-20 rounded bg-surface-container-low" />
    </div>
    <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-gutter-md">
      {[0, 1, 2, 3, 4, 5].map((i) => (
        <div
          key={i}
          className="bg-surface border border-outline-variant rounded-lg p-gutter-lg flex flex-col gap-4"
        >
          <div className="flex items-start justify-between gap-3">
            <div className="space-y-2">
              <div className="h-5 w-28 rounded bg-surface-container" />
              <div className="h-3.5 w-32 rounded bg-surface-container-low" />
            </div>
            <div className="h-6 w-16 rounded-full bg-surface-container" />
          </div>
          <div className="space-y-2 pt-2 border-t border-outline-variant">
            <div className="h-4 w-3/4 rounded bg-surface-container-low" />
            <div className="h-4 w-1/2 rounded bg-surface-container-low" />
          </div>
          <div className="flex items-center justify-between pt-2 border-t border-outline-variant">
            <div className="h-8 w-24 rounded bg-surface-container" />
            <div className="h-8 w-20 rounded bg-surface-container-low" />
          </div>
        </div>
      ))}
    </div>
    <span className="sr-only">Loading fleet buses...</span>
  </div>
);

const ConductorsSkeleton: React.FC = () => (
  <div
    role="status"
    aria-label="Loading conductors"
    className="p-gutter-md lg:p-gutter-lg flex flex-col gap-section max-w-7xl w-full mx-auto animate-pulse"
  >
    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
      <div className="space-y-2">
        <div className="h-7 w-56 rounded bg-surface-container" />
        <div className="h-4 w-80 max-w-full rounded bg-surface-container-low" />
      </div>
      <div className="h-9 w-36 rounded bg-surface-container" />
    </div>
    <div className="bg-surface border border-outline-variant rounded-lg p-gutter-md grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
      <div className="lg:col-span-2 h-9 rounded bg-surface-container-low" />
      <div className="h-9 rounded bg-surface-container-low" />
      <div className="h-9 rounded bg-surface-container-low" />
    </div>
    <div className="bg-surface border border-outline-variant rounded-lg overflow-hidden">
      <div className="h-11 bg-surface-container-low border-b border-outline-variant" />
      <div className="divide-y divide-outline-variant">
        {[0, 1, 2, 3, 4].map((i) => (
          <div key={i} className="px-4 py-3.5 flex items-center justify-between gap-4">
            <div className="h-4 w-36 rounded bg-surface-container" />
            <div className="h-4 w-24 rounded bg-surface-container-low" />
            <div className="h-4 w-28 rounded bg-surface-container-low hidden sm:block" />
            <div className="h-6 w-20 rounded-full bg-surface-container" />
          </div>
        ))}
      </div>
    </div>
    <span className="sr-only">Loading conductors...</span>
  </div>
);

const TripsSkeleton: React.FC = () => (
  <div
    role="status"
    aria-label="Loading trips"
    className="p-gutter-md lg:p-gutter-lg flex flex-col gap-section max-w-7xl w-full mx-auto animate-pulse"
  >
    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
      <div className="space-y-2">
        <div className="h-7 w-48 rounded bg-surface-container" />
        <div className="h-4 w-80 max-w-full rounded bg-surface-container-low" />
      </div>
      <div className="h-9 w-28 rounded bg-surface-container" />
    </div>
    <div className="h-11 rounded-lg bg-primary-container/40 border border-outline-variant" />
    <div className="flex items-center gap-2 pb-3 border-b border-outline-variant">
      <div className="h-8 w-24 rounded bg-surface-container" />
      <div className="h-8 w-24 rounded bg-surface-container-low" />
      <div className="h-8 w-24 rounded bg-surface-container-low" />
    </div>
    <div className="bg-surface border border-outline-variant rounded-lg overflow-hidden">
      <div className="h-11 bg-surface-container-low border-b border-outline-variant" />
      <div className="divide-y divide-outline-variant">
        {[0, 1, 2, 3, 4].map((i) => (
          <div key={i} className="px-4 py-3.5 flex items-center justify-between gap-4">
            <div className="h-4 w-44 rounded bg-surface-container" />
            <div className="h-4 w-20 rounded bg-surface-container-low" />
            <div className="h-4 w-24 rounded bg-surface-container-low hidden sm:block" />
            <div className="h-6 w-20 rounded-full bg-surface-container" />
          </div>
        ))}
      </div>
    </div>
    <span className="sr-only">Loading trips...</span>
  </div>
);

const LiveTrackingSkeleton: React.FC = () => (
  <div
    role="status"
    aria-label="Loading live tracking"
    className="p-gutter-md lg:p-gutter-lg flex flex-col gap-section max-w-7xl w-full mx-auto animate-pulse"
  >
    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
      <div className="space-y-2">
        <div className="h-7 w-52 rounded bg-surface-container" />
        <div className="h-4 w-72 max-w-full rounded bg-surface-container-low" />
      </div>
      <div className="flex items-center gap-2">
        <div className="h-9 w-28 rounded bg-surface-container" />
        <div className="h-9 w-36 rounded bg-surface-container" />
      </div>
    </div>
    <div className="grid grid-cols-1 lg:grid-cols-10 gap-gutter-md items-stretch">
      <div className="lg:col-span-7 min-h-[540px] rounded-lg bg-surface border border-outline-variant p-4 flex flex-col justify-between">
        <div className="flex justify-between">
          <div className="h-8 w-40 rounded bg-surface-container" />
          <div className="h-8 w-24 rounded bg-surface-container" />
        </div>
        <div className="flex-1 my-4 rounded-md bg-surface-container-low" />
        <div className="h-6 w-64 rounded bg-surface-container" />
      </div>
      <div className="lg:col-span-3 flex flex-col gap-3">
        <div className="bg-surface border border-outline-variant rounded-lg p-4 space-y-3">
          <div className="h-5 w-36 rounded bg-surface-container" />
          <div className="h-16 rounded bg-surface-container-low" />
          <div className="h-16 rounded bg-surface-container-low" />
          <div className="h-16 rounded bg-surface-container-low" />
        </div>
      </div>
    </div>
    <span className="sr-only">Loading live tracking map...</span>
  </div>
);

const AttendanceSkeleton: React.FC = () => (
  <div
    role="status"
    aria-label="Loading attendance"
    className="p-gutter-md lg:p-gutter-lg flex flex-col gap-section max-w-7xl w-full mx-auto animate-pulse"
  >
    <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
      <div className="space-y-2">
        <div className="h-7 w-56 rounded bg-surface-container" />
        <div className="h-4 w-72 max-w-full rounded bg-surface-container-low" />
      </div>
      <div className="flex items-center gap-2">
        <div className="h-8 w-32 rounded bg-surface-container" />
        <div className="h-8 w-36 rounded bg-surface-container-low" />
      </div>
    </div>
    <div className="bg-surface border border-outline-variant rounded-lg p-gutter-lg flex flex-col sm:flex-row items-center gap-6">
      <div className="w-40 h-40 rounded-full border-[18px] border-surface-container shrink-0" />
      <div className="flex-1 w-full grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="h-14 rounded bg-surface-container-low" />
        <div className="h-14 rounded bg-surface-container-low" />
        <div className="h-14 rounded bg-surface-container-low" />
      </div>
    </div>
    <div className="bg-surface border border-outline-variant rounded-lg overflow-hidden">
      <div className="h-11 bg-surface-container-low border-b border-outline-variant" />
      <div className="divide-y divide-outline-variant">
        {[0, 1, 2, 3, 4].map((i) => (
          <div key={i} className="px-4 py-3.5 flex items-center justify-between gap-4">
            <div className="h-4 w-40 rounded bg-surface-container" />
            <div className="h-4 w-24 rounded bg-surface-container-low" />
            <div className="h-6 w-28 rounded-full bg-surface-container" />
          </div>
        ))}
      </div>
    </div>
    <span className="sr-only">Loading attendance monitoring...</span>
  </div>
);

const RoutesSkeleton: React.FC = () => (
  <div
    role="status"
    aria-label="Loading routes"
    className="p-gutter-md lg:p-gutter-lg flex flex-col gap-section max-w-7xl w-full mx-auto animate-pulse"
  >
    <div className="space-y-2">
      <div className="h-7 w-48 rounded bg-surface-container" />
      <div className="h-4 w-80 max-w-full rounded bg-surface-container-low" />
    </div>
    <div className="bg-surface border border-outline-variant rounded-xl p-gutter-md grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 items-end">
      <div className="h-9 rounded bg-surface-container-low" />
      <div className="h-9 rounded bg-surface-container-low" />
      <div className="h-9 rounded bg-surface-container-low" />
      <div className="h-9 rounded bg-surface-container" />
    </div>
    <div className="bg-surface border border-outline-variant rounded-xl overflow-hidden">
      <div className="h-11 bg-surface-container-low border-b border-outline-variant" />
      <div className="divide-y divide-outline-variant">
        {[0, 1, 2, 3, 4].map((i) => (
          <div key={i} className="px-4 py-3.5 flex items-center justify-between gap-4">
            <div className="h-4 w-20 rounded bg-surface-container" />
            <div className="h-4 w-44 rounded bg-surface-container-low" />
            <div className="h-4 w-24 rounded bg-surface-container-low hidden sm:block" />
            <div className="h-8 w-20 rounded bg-surface-container" />
          </div>
        ))}
      </div>
    </div>
    <span className="sr-only">Loading routes...</span>
  </div>
);

const ImportExportSkeleton: React.FC = () => (
  <div
    role="status"
    aria-label="Loading import and export centre"
    className="p-gutter-md lg:p-gutter-lg flex flex-col gap-section max-w-6xl w-full mx-auto animate-pulse"
  >
    <div className="space-y-2">
      <div className="h-7 w-56 rounded bg-surface-container" />
      <div className="h-4 w-96 max-w-full rounded bg-surface-container-low" />
    </div>
    <div className="bg-surface border border-outline-variant rounded-lg overflow-hidden">
      <div className="h-11 bg-surface-container-low border-b border-outline-variant" />
      <div className="divide-y divide-outline-variant">
        {[0, 1, 2, 3, 4].map((i) => (
          <div key={i} className="px-gutter-lg py-4 flex items-center justify-between gap-4">
            <div className="space-y-1.5">
              <div className="h-4 w-32 rounded bg-surface-container" />
              <div className="h-3.5 w-60 rounded bg-surface-container-low" />
            </div>
            <div className="flex items-center gap-2">
              <div className="h-8 w-20 rounded bg-surface-container" />
              <div className="h-8 w-24 rounded bg-surface-container-low" />
              <div className="h-8 w-32 rounded bg-surface-container" />
            </div>
          </div>
        ))}
      </div>
    </div>
    <span className="sr-only">Loading import and export centre...</span>
  </div>
);

const ImportExportExcelSkeleton: React.FC = () => (
  <div
    role="status"
    aria-label="Loading student excel import"
    className="p-gutter-md lg:p-gutter-lg flex flex-col gap-section max-w-6xl w-full mx-auto animate-pulse"
  >
    <div className="flex items-center gap-3">
      <div className="h-10 w-10 rounded bg-surface-container shrink-0" />
      <div className="space-y-2">
        <div className="h-7 w-64 rounded bg-surface-container" />
        <div className="h-4 w-80 max-w-full rounded bg-surface-container-low" />
      </div>
    </div>
    <div className="grid grid-cols-1 lg:grid-cols-3 gap-gutter-md items-start">
      <div className="lg:col-span-2 bg-surface border border-outline-variant rounded-lg p-gutter-lg space-y-4">
        <div className="h-5 w-44 rounded bg-surface-container" />
        <div className="h-36 rounded-lg bg-surface-container-low" />
        <div className="h-44 rounded-lg bg-surface-container-low" />
      </div>
      <div className="bg-surface border border-outline-variant rounded-lg p-gutter-lg space-y-3">
        <div className="h-5 w-36 rounded bg-surface-container" />
        <div className="h-24 rounded bg-surface-container-low" />
        <div className="h-9 w-full rounded bg-surface-container" />
      </div>
    </div>
    <span className="sr-only">Loading excel import tool...</span>
  </div>
);

const AlertsSkeleton: React.FC = () => (
  <div
    role="status"
    aria-label="Loading alerts"
    className="p-gutter-md lg:p-gutter-lg flex flex-col gap-section max-w-5xl w-full mx-auto animate-pulse"
  >
    <div className="space-y-2">
      <div className="h-7 w-52 rounded bg-surface-container" />
      <div className="h-4 w-80 max-w-full rounded bg-surface-container-low" />
    </div>
    <div className="bg-surface border border-outline-variant rounded-xl p-gutter-md grid grid-cols-1 sm:grid-cols-3 gap-3">
      <div className="h-9 rounded bg-surface-container-low" />
      <div className="h-9 rounded bg-surface-container-low" />
      <div className="h-9 rounded bg-surface-container-low" />
    </div>
    <div className="bg-surface border border-outline-variant rounded-xl divide-y divide-outline-variant">
      {[0, 1, 2, 3, 4].map((i) => (
        <div key={i} className="p-gutter-md flex items-center justify-between gap-4">
          <div className="space-y-1.5 flex-1">
            <div className="h-4 w-48 rounded bg-surface-container" />
            <div className="h-3.5 w-72 max-w-full rounded bg-surface-container-low" />
          </div>
          <div className="h-6 w-28 rounded-full bg-surface-container shrink-0" />
        </div>
      ))}
    </div>
    <span className="sr-only">Loading alerts history...</span>
  </div>
);

const DelayedRender: React.FC<{ delayMs?: number; children: React.ReactNode }> = ({
  delayMs = 180,
  children,
}) => {
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    const timer = window.setTimeout(() => setVisible(true), delayMs);
    return () => window.clearTimeout(timer);
  }, [delayMs]);

  if (!visible) return null;
  return <>{children}</>;
};

export const RouteSkeletonFallback: React.FC<{ route: AppRoute }> = ({ route }) => {
  const renderSkeleton = () => {
    switch (route) {
      case 'dashboard':
        return <DashboardSkeleton />;
      case 'students':
        return <StudentsSkeleton />;
      case 'buses':
        return <BusesSkeleton />;
      case 'conductors':
        return <ConductorsSkeleton />;
      case 'trips':
        return <TripsSkeleton />;
      case 'live-tracking':
        return <LiveTrackingSkeleton />;
      case 'attendance':
        return <AttendanceSkeleton />;
      case 'routes':
        return <RoutesSkeleton />;
      case 'import-export':
        return <ImportExportSkeleton />;
      case 'import-export-excel':
        return <ImportExportExcelSkeleton />;
      case 'alerts':
        return <AlertsSkeleton />;
      // Lightweight screens render without forcing a skeleton
      case 'settings':
      case 'feature-management':
      case 'not-found':
      case 'login':
      case 'forgot-password':
      case 'reset-password':
      default:
        return null;
    }
  };

  const skeleton = renderSkeleton();
  if (!skeleton) return null;

  return <DelayedRender delayMs={180}>{skeleton}</DelayedRender>;
};
