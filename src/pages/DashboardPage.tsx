import React, { useEffect, useMemo, useState } from 'react';
import {
  ArrowRight,
  Bus as BusIcon,
  Calendar,
  Maximize2,
  Minimize2,
  Radio,
  RefreshCw,
  School,
  X,
} from 'lucide-react';
import { Cell, Pie, PieChart, ResponsiveContainer, Tooltip } from 'recharts';
import { FeatureLockedNotice } from '../components/FeatureLockedNotice';
import { Modal } from '../components/Modal';
import {
  isAppEnabledForCategory,
  isFeaturePermissionActive,
} from '../store/featurePolicies';
import { mergeBusTelemetry, useBusTelemetry } from '../store/TelemetryContext';
import { CURRENT_TRANSIT_DATE, useTransit } from '../store/TransitContext';
import { Bus } from '../types/transit';

interface FleetChartProps {
  fleetCounts: { online: number; inactive: number; offline: number; total: number };
  fleetChartData: { name: string; value: number; color: string }[];
  pct: (part: number, total: number) => string;
}

const FleetStatusChartCard = React.memo<FleetChartProps>(
  ({ fleetCounts, fleetChartData, pct }) => (
    <article className="bg-surface border border-outline-variant rounded-lg p-gutter-lg flex flex-col justify-between gap-4">
      <div className="flex items-center justify-between gap-2">
        <div>
          <h2 className="font-title text-title-md text-on-surface">Bus Fleet Status</h2>
          <p className="font-body text-body-sm text-on-surface-variant">
            Online, inactive, and offline buses
          </p>
        </div>
        <span className="px-2.5 py-1 rounded-full bg-surface-container-low border border-outline-variant font-label text-label-md text-on-surface tabular-nums">
          {fleetCounts.total} Total
        </span>
      </div>

      <div className="flex flex-col sm:flex-row items-center gap-6">
        <div className="relative w-40 h-40 shrink-0">
          <ResponsiveContainer width="100%" height="100%">
            <PieChart>
              <Pie
                data={fleetChartData}
                dataKey="value"
                nameKey="name"
                cx="50%"
                cy="50%"
                innerRadius={44}
                outerRadius={66}
                paddingAngle={2}
                strokeWidth={0}
              >
                {fleetChartData.map((entry) => (
                  <Cell key={entry.name} fill={entry.color} />
                ))}
              </Pie>
              <Tooltip
                formatter={(value, name) => [`${value ?? 0} buses`, String(name ?? '')]}
                contentStyle={{
                  backgroundColor: 'var(--color-surface)',
                  borderRadius: '8px',
                  border: '1px solid var(--color-outline-variant)',
                  color: 'var(--color-on-surface)',
                  fontSize: '12px',
                }}
                itemStyle={{ color: 'var(--color-on-surface)' }}
              />
            </PieChart>
          </ResponsiveContainer>
          <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none">
            <span className="font-headline text-headline-md text-on-surface tabular-nums leading-none">
              {fleetCounts.total}
            </span>
            <span className="font-label text-label-sm text-on-surface-variant mt-0.5">
              Buses
            </span>
          </div>
        </div>

        <div className="flex-1 w-full flex flex-col gap-2.5 text-body-sm">
          <div className="flex items-center justify-between">
            <span className="inline-flex items-center gap-2 text-on-surface">
              <span className="w-2.5 h-2.5 rounded-full bg-success" />
              Online
            </span>
            <span className="font-title text-title-sm text-on-surface tabular-nums">
              {fleetCounts.online}{' '}
              <span className="text-on-surface-variant font-body">
                ({pct(fleetCounts.online, fleetCounts.total)})
              </span>
            </span>
          </div>
          <div className="flex items-center justify-between">
            <span className="inline-flex items-center gap-2 text-on-surface">
              <span className="w-2.5 h-2.5 rounded-full bg-warning" />
              Inactive
            </span>
            <span className="font-title text-title-sm text-on-surface tabular-nums">
              {fleetCounts.inactive}{' '}
              <span className="text-on-surface-variant font-body">
                ({pct(fleetCounts.inactive, fleetCounts.total)})
              </span>
            </span>
          </div>
          <div className="flex items-center justify-between">
            <span className="inline-flex items-center gap-2 text-on-surface">
              <span className="w-2.5 h-2.5 rounded-full bg-offline" />
              Offline
            </span>
            <span className="font-title text-title-sm text-on-surface tabular-nums">
              {fleetCounts.offline}{' '}
              <span className="text-on-surface-variant font-body">
                ({pct(fleetCounts.offline, fleetCounts.total)})
              </span>
            </span>
          </div>
        </div>
      </div>
    </article>
  )
);
FleetStatusChartCard.displayName = 'FleetStatusChartCard';

interface StudentChartProps {
  selectedDate: string;
  boardingCounts: { boarded: number; yetToBoard: number; absent: number; total: number };
  studentChartData: { name: string; value: number; color: string }[];
  pct: (part: number, total: number) => string;
}

const StudentBoardingChartCard = React.memo<StudentChartProps>(
  ({ selectedDate, boardingCounts, studentChartData, pct }) => (
    <article className="bg-surface border border-outline-variant rounded-lg p-gutter-lg flex flex-col justify-between gap-4">
      <div className="flex items-center justify-between gap-2">
        <div>
          <h2 className="font-title text-title-md text-on-surface">Student Boarding Status</h2>
          <p className="font-body text-body-sm text-on-surface-variant">
            Boarded, yet to board, and absent ({selectedDate})
          </p>
        </div>
        <span className="px-2.5 py-1 rounded-full bg-surface-container-low border border-outline-variant font-label text-label-md text-on-surface tabular-nums">
          {boardingCounts.total} Total
        </span>
      </div>

      <div className="flex flex-col sm:flex-row items-center gap-6">
        <div className="relative w-40 h-40 shrink-0">
          <ResponsiveContainer width="100%" height="100%">
            <PieChart>
              <Pie
                data={studentChartData}
                dataKey="value"
                nameKey="name"
                cx="50%"
                cy="50%"
                innerRadius={44}
                outerRadius={66}
                paddingAngle={2}
                strokeWidth={0}
              >
                {studentChartData.map((entry) => (
                  <Cell key={entry.name} fill={entry.color} />
                ))}
              </Pie>
              <Tooltip
                formatter={(value, name) => [`${value ?? 0} students`, String(name ?? '')]}
                contentStyle={{
                  backgroundColor: 'var(--color-surface)',
                  borderRadius: '8px',
                  border: '1px solid var(--color-outline-variant)',
                  color: 'var(--color-on-surface)',
                  fontSize: '12px',
                }}
                itemStyle={{ color: 'var(--color-on-surface)' }}
              />
            </PieChart>
          </ResponsiveContainer>
          <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none">
            <span className="font-headline text-headline-md text-on-surface tabular-nums leading-none">
              {boardingCounts.total}
            </span>
            <span className="font-label text-label-sm text-on-surface-variant mt-0.5">
              Students
            </span>
          </div>
        </div>

        <div className="flex-1 w-full flex flex-col gap-2.5 text-body-sm">
          <div className="flex items-center justify-between">
            <span className="inline-flex items-center gap-2 text-on-surface">
              <span className="w-2.5 h-2.5 rounded-full bg-success" />
              Boarded
            </span>
            <span className="font-title text-title-sm text-on-surface tabular-nums">
              {boardingCounts.boarded}{' '}
              <span className="text-on-surface-variant font-body">
                ({pct(boardingCounts.boarded, boardingCounts.total)})
              </span>
            </span>
          </div>
          <div className="flex items-center justify-between">
            <span className="inline-flex items-center gap-2 text-on-surface">
              <span className="w-2.5 h-2.5 rounded-full bg-primary" />
              Yet to Board
            </span>
            <span className="font-title text-title-sm text-on-surface tabular-nums">
              {boardingCounts.yetToBoard}{' '}
              <span className="text-on-surface-variant font-body">
                ({pct(boardingCounts.yetToBoard, boardingCounts.total)})
              </span>
            </span>
          </div>
          <div className="flex items-center justify-between">
            <span className="inline-flex items-center gap-2 text-on-surface">
              <span className="w-2.5 h-2.5 rounded-full bg-error" />
              Absent
            </span>
            <span className="font-title text-title-sm text-on-surface tabular-nums">
              {boardingCounts.absent}{' '}
              <span className="text-on-surface-variant font-body">
                ({pct(boardingCounts.absent, boardingCounts.total)})
              </span>
            </span>
          </div>
        </div>
      </div>
    </article>
  )
);
StudentBoardingChartCard.displayName = 'StudentBoardingChartCard';

interface LiveFleetSectionProps {
  fleetCounts: { online: number; inactive: number; offline: number; total: number };
  dateAttendance: ReturnType<typeof useTransit>['attendance'];
}

const LiveFleetSection: React.FC<LiveFleetSectionProps> = ({ fleetCounts, dateAttendance }) => {
  const {
    buses,
    students,
    trips,
    schoolProfile,
    preferences,
    featurePolicies,
    updatePreferences,
    navigate,
    setSelectedBusIdForNav,
    addToast,
  } = useTransit();
  const { telemetryMap, refreshBusPositions } = useBusTelemetry();

  const liveMapEnabled =
    isFeaturePermissionActive(
      featurePolicies,
      'schoolDashboard',
      'liveTracking',
      'schoolDashboard'
    ) &&
    isFeaturePermissionActive(
      featurePolicies,
      'liveGps',
      'schoolDashboardLiveMap',
      'schoolDashboard'
    );

  const etaEnabled =
    isFeaturePermissionActive(
      featurePolicies,
      'schoolDashboard',
      'etaDisplay',
      'schoolDashboard'
    ) &&
    isFeaturePermissionActive(
      featurePolicies,
      'eta',
      'schoolDashboardEta',
      'schoolDashboard'
    );

  const [popupBusId, setPopupBusId] = useState<string | null>(null);
  const [detailBusId, setDetailBusId] = useState<string | null>(null);
  const [isFullscreenMap, setIsFullscreenMap] = useState(false);
  const [isRefreshing, setIsRefreshing] = useState(false);

  const liveBuses = useMemo(
    () => buses.map((b) => mergeBusTelemetry(b, telemetryMap)),
    [buses, telemetryMap]
  );

  useEffect(() => {
    if (!isFullscreenMap) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setIsFullscreenMap(false);
    };
    document.addEventListener('keydown', onKey);
    return () => {
      document.body.style.overflow = prevOverflow;
      document.removeEventListener('keydown', onKey);
    };
  }, [isFullscreenMap]);

  const handleRefreshPositions = () => {
    if (isRefreshing) return;
    setIsRefreshing(true);
    refreshBusPositions();
    window.setTimeout(() => setIsRefreshing(false), 360);
  };

  const getBusTripInfo = (bus: Bus) => {
    const activeTrip = trips.find((t) => t.bus === bus.number && t.status === 'Active');
    const fallbackTrip = trips.find((t) => t.bus === bus.number);
    const trip = activeTrip || fallbackTrip;
    const assigned = students.filter((s) => s.bus === bus.number).length;
    const boarded = dateAttendance.filter(
      (a) => a.bus === bus.number && a.status === 'Present (Boarded)'
    ).length;
    return {
      tripName: trip?.name || 'Unassigned Route',
      tripType: trip?.type || 'Pickup',
      assigned,
      boarded,
      etaLabel: !etaEnabled
        ? 'Disabled'
        : bus.status === 'Online' && bus.etaMinutes !== null
          ? `${bus.etaMinutes} min`
          : '—',
    };
  };

  const popupBus = liveBuses.find((b) => b.id === popupBusId) || null;
  const detailBus = liveBuses.find((b) => b.id === detailBusId) || null;

  const toggleTelemetry = () => {
    const next = !preferences.telemetryStreamEnabled;
    updatePreferences({ telemetryStreamEnabled: next });
    addToast(
      next
        ? 'Simulated live telemetry stream enabled'
        : 'Telemetry paused (displaying last known positions)',
      'info'
    );
  };

  return (
    <>
      {/* C. Live Bus Monitoring Map */}
      {!liveMapEnabled ? (
        <FeatureLockedNotice
          compact
          title="Live Bus Overview Map is Disabled"
          description="Live GPS fleet map display on the School Dashboard is currently disabled by administrator policy."
          policyLabel="Live GPS Location Control / School Dashboard Control"
        />
      ) : (
        <section
          className={`bg-surface border border-outline-variant rounded-lg overflow-hidden flex flex-col ${
            isFullscreenMap ? 'fixed inset-4 z-50 shadow-2xl' : ''
          }`}
        >
        <div className="px-gutter-lg py-gutter-md border-b border-outline-variant flex flex-wrap items-center justify-between gap-gutter-md">
          <div className="flex flex-wrap items-center gap-gutter-md">
            <h2 className="font-headline text-headline-md text-on-surface">Live Bus Overview</h2>
            <div className="flex items-center gap-2">
              <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-success-container text-on-success-container font-label text-label-md tabular-nums">
                <span className="w-1.5 h-1.5 rounded-full bg-success" aria-hidden="true" />
                <span>{fleetCounts.online} Online</span>
              </span>
              <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-offline-container text-on-offline-container font-label text-label-md tabular-nums">
                <span className="w-1.5 h-1.5 rounded-full bg-offline" aria-hidden="true" />
                <span>{fleetCounts.inactive + fleetCounts.offline} Offline / Inactive</span>
              </span>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={toggleTelemetry}
              aria-pressed={preferences.telemetryStreamEnabled}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded border font-label text-label-md active:scale-[0.97] transition-[background-color,border-color,color,transform] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary ${
                preferences.telemetryStreamEnabled
                  ? 'bg-primary-container border-primary/30 text-on-primary-container hover:bg-primary-container/80'
                  : 'bg-surface border-outline-variant text-on-surface hover:bg-surface-container-low hover:border-outline'
              }`}
            >
              <Radio className="w-3.5 h-3.5" aria-hidden="true" />
              <span>
                {preferences.telemetryStreamEnabled
                  ? 'Simulated Telemetry: Active'
                  : 'Telemetry: Paused'}
              </span>
            </button>
            <button
              type="button"
              onClick={handleRefreshPositions}
              disabled={isRefreshing}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded bg-surface border border-outline-variant text-on-surface hover:bg-surface-container-low hover:border-outline active:scale-[0.97] transition-[background-color,border-color,transform] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary disabled:opacity-70"
            >
              <RefreshCw
                className={`w-4 h-4 text-on-surface-variant ${isRefreshing ? 'animate-spin text-primary' : ''}`}
                aria-hidden="true"
              />
              <span className="font-label text-label-md">Refresh</span>
            </button>
            <button
              type="button"
              onClick={() => setIsFullscreenMap((v) => !v)}
              aria-pressed={isFullscreenMap}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded bg-surface border border-outline-variant text-on-surface hover:bg-surface-container-low hover:border-outline active:scale-[0.97] transition-[background-color,border-color,transform] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
            >
              {isFullscreenMap ? (
                <Minimize2 className="w-4 h-4 text-on-surface-variant" aria-hidden="true" />
              ) : (
                <Maximize2 className="w-4 h-4 text-on-surface-variant" aria-hidden="true" />
              )}
              <span className="font-label text-label-md">
                {isFullscreenMap ? 'Exit Full-screen' : 'Full-screen'}
              </span>
            </button>
          </div>
        </div>

        <div
          className={`relative w-full bg-surface-container-low overflow-hidden select-none ${
            isFullscreenMap ? 'flex-1' : 'h-96'
          }`}
        >
          <svg
            viewBox="0 0 1000 500"
            preserveAspectRatio="none"
            className="w-full h-full object-cover"
            aria-label="Interactive School Bus Map"
          >
            <rect
              width="1000"
              height="500"
              fill={preferences.darkMode ? '#0F172A' : '#F8FAFC'}
            />
            <rect
              x="60"
              y="50"
              width="170"
              height="120"
              rx="8"
              fill={preferences.darkMode ? '#0D2922' : '#ECFDF5'}
              stroke={preferences.darkMode ? '#14533D' : '#D1FAE5'}
            />
            <rect
              x="740"
              y="290"
              width="190"
              height="140"
              rx="8"
              fill={preferences.darkMode ? '#12223A' : '#EFF6FF'}
              stroke={preferences.darkMode ? '#1E3A5F' : '#DBEAFE'}
            />
            <g stroke={preferences.darkMode ? '#1E293B' : '#E2E8F0'} strokeWidth="6" fill="none">
              <path d="M0 110 H1000" />
              <path d="M0 245 H1000" />
              <path d="M0 390 H1000" />
              <path d="M180 0 V500" />
              <path d="M460 0 V500" />
              <path d="M720 0 V500" />
              <path d="M880 0 V500" />
            </g>
            <g
              stroke={preferences.darkMode ? '#334155' : '#CBD5E1'}
              strokeWidth="2"
              strokeDasharray="6 6"
              fill="none"
            >
              <path d="M180 110 L460 245 L720 245" />
              <path d="M180 390 L460 245 L880 110" />
            </g>
            <path
              d="M140 110 H460 V245 H500"
              stroke="#1E6FA8"
              strokeWidth="3"
              strokeLinecap="round"
              fill="none"
              opacity="0.75"
            />
            <path
              d="M840 390 H720 V245 H500"
              stroke="#157F3D"
              strokeWidth="3"
              strokeLinecap="round"
              fill="none"
              opacity="0.75"
            />
            <path
              d="M220 390 H460 V245 H500"
              stroke="#1E6FA8"
              strokeWidth="3"
              strokeLinecap="round"
              fill="none"
              opacity="0.65"
            />
            <g
              fill={preferences.darkMode ? '#94A3B8' : '#64748B'}
              fontFamily="Plus Jakarta Sans, sans-serif"
              fontSize="11"
              fontWeight="500"
            >
              <text x="24" y="100">Oakwood Ave</text>
              <text x="24" y="235">Oakridge Blvd</text>
              <text x="24" y="380">Cedar Park Rd</text>
              <text x="468" y="32">North Ridge Hwy</text>
              <text x="728" y="32">Maple Grove Pkwy</text>
            </g>
          </svg>

          {/* School Campus Marker */}
          <div
            style={{ left: '50%', top: '49%' }}
            className="absolute -translate-x-1/2 -translate-y-1/2 z-10 flex flex-col items-center pointer-events-none"
          >
            <div className="w-10 h-10 rounded-full bg-primary-navy text-on-primary-navy border-2 border-surface shadow-md flex items-center justify-center">
              <School className="w-5 h-5" aria-hidden="true" />
            </div>
            <span className="mt-1 px-2 py-0.5 rounded bg-primary-navy text-on-primary-navy font-label text-label-sm shadow-sm whitespace-nowrap">
              {schoolProfile.name}
            </span>
          </div>

          {/* Bus Markers */}
          {liveBuses.map((bus) => {
            const isOnline = bus.status === 'Online';
            const badgeClass = isOnline
              ? 'bg-primary text-on-primary'
              : bus.status === 'Inactive'
                ? 'bg-warning text-on-warning'
                : 'bg-offline text-on-offline';
            return (
              <button
                key={bus.id}
                type="button"
                onClick={() => setPopupBusId(bus.id)}
                style={{ left: `${bus.x}%`, top: `${bus.y}%` }}
                aria-label={`Inspect ${bus.number}`}
                className="absolute -translate-x-1/2 -translate-y-1/2 flex flex-col items-center transition-[left,top,transform] duration-200 hover:scale-105 active:scale-[0.97] rounded-full z-10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
              >
                <span
                  className={`px-2 py-1 rounded-full ${badgeClass} border-2 border-surface shadow-md flex items-center gap-1 font-label text-label-sm whitespace-nowrap`}
                >
                  <BusIcon className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>{bus.number}</span>
                </span>
              </button>
            );
          })}

          {/* Popup Card */}
          {popupBus && (() => {
            const info = getBusTripInfo(popupBus);
            return (
              <div
                style={{
                  left: `${Math.min(Math.max(popupBus.x, 18), 68)}%`,
                  top: `${Math.min(Math.max(popupBus.y + 6, 15), 55)}%`,
                }}
                className="dropdown-enter absolute z-20 w-72 bg-surface border border-outline-variant rounded-lg shadow-xl p-gutter-md"
              >
                <div className="flex items-start justify-between gap-2 pb-2 border-b border-outline-variant">
                  <div>
                    <h3 className="font-title text-title-md text-on-surface">{popupBus.number}</h3>
                    <p className="font-mono text-mono-sm text-on-surface-variant">{popupBus.reg}</p>
                  </div>
                  <button
                    type="button"
                    onClick={() => setPopupBusId(null)}
                    aria-label="Close popup"
                    className="min-h-11 min-w-11 sm:min-h-0 sm:min-w-0 inline-flex items-center justify-center p-1 rounded text-on-surface-variant hover:bg-surface-container active:scale-[0.97] transition-[background-color,transform] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
                  >
                    <X className="w-4 h-4" aria-hidden="true" />
                  </button>
                </div>
                <div className="pt-2.5 flex flex-col gap-1.5 text-body-sm">
                  <div className="flex justify-between gap-2">
                    <span className="text-on-surface-variant">Trip</span>
                    <span className="font-title text-title-sm text-on-surface text-right">
                      {info.tripName}
                    </span>
                  </div>
                  <div className="flex justify-between gap-2">
                    <span className="text-on-surface-variant">Type / Status</span>
                    <span
                      className={`font-label text-label-md ${
                        popupBus.status === 'Online'
                          ? 'text-on-success-container'
                          : 'text-on-offline-container'
                      }`}
                    >
                      {info.tripType} · {popupBus.status}
                    </span>
                  </div>
                  <div className="flex justify-between gap-2">
                    <span className="text-on-surface-variant">Boarded</span>
                    <span className="font-body text-body-sm text-on-surface tabular-nums">
                      {info.boarded} / {info.assigned}
                    </span>
                  </div>
                  <div className="flex justify-between gap-2">
                    <span className="text-on-surface-variant">ETA to School</span>
                    <span className="font-title text-title-sm text-primary tabular-nums">
                      {info.etaLabel}
                    </span>
                  </div>
                  <div className="flex justify-between gap-2">
                    <span className="text-on-surface-variant">Telemetry</span>
                    <span className="font-label text-label-sm text-on-surface-variant">
                      {popupBus.telemetrySource}
                    </span>
                  </div>
                </div>
              </div>
            );
          })()}
        </div>
      </section>
      )}

      {/* D. Active Fleet Overview Cards */}
      <section aria-label="Active Bus Overview" className="flex flex-col gap-gutter-md">
        <div className="flex items-center justify-between">
          <h2 className="font-headline text-headline-md text-on-surface">Active Fleet Overview</h2>
          <button
            type="button"
            onClick={() => navigate('buses')}
            className="font-label text-label-lg text-primary hover:underline inline-flex items-center gap-1 active:scale-[0.97] transition-transform rounded focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
          >
            <span>Manage All Buses</span>
            <ArrowRight className="w-4 h-4" aria-hidden="true" />
          </button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-gutter-md items-stretch">
          {liveBuses.map((bus) => {
            const info = getBusTripInfo(bus);
            const badgeCls =
              bus.status === 'Online'
                ? 'bg-success-container text-on-success-container'
                : bus.status === 'Inactive'
                  ? 'bg-warning-container text-on-warning-container'
                  : 'bg-offline-container text-on-offline-container';
            const dotCls =
              bus.status === 'Online'
                ? 'bg-success'
                : bus.status === 'Inactive'
                  ? 'bg-warning'
                  : 'bg-offline';

            return (
              <div
                key={bus.id}
                role="button"
                tabIndex={0}
                onClick={() => setDetailBusId(bus.id)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    setDetailBusId(bus.id);
                  }
                }}
                className="card-interactive bg-surface border border-outline-variant rounded-lg p-gutter-md flex flex-col justify-between gap-gutter-sm h-full focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
              >
                <header className="flex items-start justify-between gap-2">
                  <div>
                    <h3 className="font-title text-title-md text-on-surface">{bus.number}</h3>
                    <p className="font-mono text-mono-sm text-on-surface-variant">{bus.reg}</p>
                  </div>
                  <span
                    className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full font-label text-label-md ${badgeCls}`}
                  >
                    <span className={`w-1.5 h-1.5 rounded-full ${dotCls}`} />
                    <span>{bus.status}</span>
                  </span>
                </header>
                <div className="flex flex-col gap-1">
                  <p className="font-body text-body-sm text-on-surface-variant">
                    {info.tripType} Trip · {info.tripName}
                  </p>
                </div>
                <footer className="pt-2 border-t border-outline-variant flex items-center justify-between text-body-sm tabular-nums">
                  <span className="text-on-surface-variant">
                    Boarded:{' '}
                    <strong className="text-on-surface">
                      {info.boarded} / {info.assigned}
                    </strong>
                  </span>
                  <span className="font-label text-label-md text-primary">
                    ETA {info.etaLabel}
                  </span>
                </footer>
              </div>
            );
          })}
        </div>
      </section>

      {/* Bus Details Modal */}
      <Modal
        open={Boolean(detailBus)}
        onClose={() => setDetailBusId(null)}
        title={
          detailBus ? `${detailBus.number} — ${getBusTripInfo(detailBus).tripName}` : ''
        }
        subtitle={detailBus ? detailBus.reg : ''}
        maxWidthClass="max-w-md"
        footer={
          <>
            <button
              type="button"
              onClick={() => setDetailBusId(null)}
              className="px-4 py-2 rounded bg-surface border border-outline-variant font-label text-label-lg active:scale-[0.97] transition-[background-color,transform] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
            >
              Close
            </button>
            {detailBus && (
              <button
                type="button"
                onClick={() => {
                  const targetId = detailBus.id;
                  setDetailBusId(null);
                  setSelectedBusIdForNav(targetId);
                  navigate('live-tracking');
                }}
                className="px-4 py-2 rounded bg-primary text-on-primary font-label text-label-lg hover:bg-primary-navy active:scale-[0.97] transition-[background-color,transform] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
              >
                Track on Live Map
              </button>
            )}
          </>
        }
      >
        {detailBus && (() => {
          const info = getBusTripInfo(detailBus);
          return (
            <div className="grid grid-cols-2 gap-3 text-body-sm">
              <div className="p-3 rounded bg-surface-container-low border border-outline-variant">
                <span className="block text-on-surface-variant font-label text-label-md">
                  Status
                </span>
                <span className="font-title text-title-sm text-on-surface">
                  {detailBus.status} ({info.tripType})
                </span>
              </div>
              <div className="p-3 rounded bg-surface-container-low border border-outline-variant">
                <span className="block text-on-surface-variant font-label text-label-md">
                  ETA to School
                </span>
                <span className="font-title text-title-sm text-primary tabular-nums">
                  {info.etaLabel}
                </span>
              </div>
              <div className="p-3 rounded bg-surface-container-low border border-outline-variant">
                <span className="block text-on-surface-variant font-label text-label-md">
                  Boarded Students
                </span>
                <span className="font-title text-title-sm text-on-surface tabular-nums">
                  {info.boarded} / {info.assigned}
                </span>
              </div>
              <div className="p-3 rounded bg-surface-container-low border border-outline-variant">
                <span className="block text-on-surface-variant font-label text-label-md">
                  Current Location
                </span>
                <span className="font-title text-title-sm text-on-surface">
                  {detailBus.location}
                </span>
              </div>
              <div className="col-span-2 p-3 rounded bg-surface-container-low border border-outline-variant flex items-center justify-between">
                <span className="text-on-surface-variant font-label text-label-md">
                  Telemetry Source
                </span>
                <span className="font-mono text-mono-sm text-on-surface">
                  {detailBus.telemetrySource} · {detailBus.lastPing}
                </span>
              </div>
            </div>
          );
        })()}
      </Modal>
    </>
  );
};

export const DashboardPage: React.FC = () => {
  const { buses, students, attendance, schoolProfile, featurePolicies } = useTransit();

  const attendanceEnabled =
    isFeaturePermissionActive(
      featurePolicies,
      'schoolDashboard',
      'attendanceMonitoring',
      'schoolDashboard'
    ) && isAppEnabledForCategory(featurePolicies, 'attendance', 'schoolDashboard');

  const [selectedDate, setSelectedDate] = useState<string>(CURRENT_TRANSIT_DATE);

  const fleetCounts = useMemo(() => {
    const online = buses.filter((b) => b.status === 'Online').length;
    const inactive = buses.filter((b) => b.status === 'Inactive').length;
    const offline = buses.filter((b) => b.status === 'Offline').length;
    return { online, inactive, offline, total: buses.length };
  }, [buses]);

  const fleetChartData = useMemo(
    () => [
      { name: 'Online', value: fleetCounts.online, color: '#157F3D' },
      { name: 'Inactive', value: fleetCounts.inactive, color: '#B35209' },
      { name: 'Offline', value: fleetCounts.offline, color: '#94A3B8' },
    ],
    [fleetCounts]
  );

  const dateAttendance = useMemo(
    () => attendance.filter((a) => a.date === selectedDate),
    [attendance, selectedDate]
  );

  const boardingCounts = useMemo(() => {
    const statusByStudent = new Map(dateAttendance.map((a) => [a.studentId, a.status]));
    let boarded = 0;
    let yetToBoard = 0;
    let absent = 0;

    students.forEach((s) => {
      const st = statusByStudent.get(s.id);
      if (st === 'Present (Boarded)') boarded += 1;
      else if (st === 'Absent') absent += 1;
      else yetToBoard += 1;
    });

    return { boarded, yetToBoard, absent, total: students.length };
  }, [students, dateAttendance]);

  const studentChartData = useMemo(
    () => [
      { name: 'Boarded', value: boardingCounts.boarded, color: '#157F3D' },
      { name: 'Yet to Board', value: boardingCounts.yetToBoard, color: '#1E6FA8' },
      { name: 'Absent', value: boardingCounts.absent, color: '#DC2626' },
    ],
    [boardingCounts]
  );

  const pct = useMemo(
    () => (part: number, total: number) =>
      total === 0 ? '0%' : `${((part / total) * 100).toFixed(1).replace(/\.0$/, '')}%`,
    []
  );

  return (
    <div className="p-gutter-md lg:p-gutter-lg flex flex-col gap-section max-w-7xl w-full mx-auto">
      {/* A. Welcome Section & Date Filter */}
      <section className="flex flex-col sm:flex-row sm:items-end justify-between gap-gutter-sm">
        <div>
          <h1 className="font-headline text-headline-lg text-on-surface">
            Good Morning, Administrator
          </h1>
          <p className="font-body text-body-md text-on-surface-variant mt-1">
            Here is your school&apos;s transportation overview for {schoolProfile.name}.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2 self-start sm:self-auto">
          <label
            htmlFor="dashboard-date"
            className="inline-flex items-center gap-2 px-3 py-1.5 rounded bg-surface border border-outline-variant text-on-surface-variant focus-within:ring-2 focus-within:ring-primary focus-within:border-primary"
          >
            <Calendar className="w-4 h-4 text-primary shrink-0" aria-hidden="true" />
            <input
              id="dashboard-date"
              type="date"
              value={selectedDate}
              onChange={(e) => setSelectedDate(e.target.value)}
              className="border-0 p-0 bg-transparent font-label text-label-md text-on-surface focus:outline-none focus:ring-0"
            />
          </label>
        </div>
      </section>

      {/* B1. Fleet & Student Status Doughnut Charts */}
      <section
        aria-label="Fleet and Student Status Charts"
        className="grid grid-cols-1 lg:grid-cols-2 gap-gutter-md items-stretch"
      >
        <FleetStatusChartCard
          fleetCounts={fleetCounts}
          fleetChartData={fleetChartData}
          pct={pct}
        />
        {attendanceEnabled ? (
          <StudentBoardingChartCard
            selectedDate={selectedDate}
            boardingCounts={boardingCounts}
            studentChartData={studentChartData}
            pct={pct}
          />
        ) : (
          <div className="bg-surface border border-outline-variant rounded-lg p-gutter-lg flex flex-col justify-center">
            <FeatureLockedNotice
              compact
              title="Student Boarding Chart Restricted"
              description="Attendance monitoring on the School Dashboard is turned off in Feature Management."
              policyLabel="Attendance Management / School Dashboard Control"
            />
          </div>
        )}
      </section>

      {/* C & D. Live Map & Active Fleet Overview (isolated telemetry subscriber) */}
      <LiveFleetSection fleetCounts={fleetCounts} dateAttendance={dateAttendance} />
    </div>
  );
};
