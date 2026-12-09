import React, { useEffect, useState } from 'react';
import {
  Bus as BusIcon,
  LocateFixed,
  Maximize2,
  Minimize2,
  Minus,
  Plus,
  Radio,
  RefreshCw,
  School,
} from 'lucide-react';
import { CURRENT_TRANSIT_DATE, useTransit } from '../store/TransitContext';

export const LiveTrackingPage: React.FC = () => {
  const {
    buses,
    trips,
    students,
    attendance,
    schoolProfile,
    preferences,
    updatePreferences,
    refreshBusPositions,
    selectedBusIdForNav,
    setSelectedBusIdForNav,
    navigate,
    addToast,
  } = useTransit();

  const [selectedBusId, setSelectedBusId] = useState<string>(() => {
    return selectedBusIdForNav || buses[0]?.id || 'BUS-01';
  });
  const [zoom, setZoom] = useState<number>(1);
  const [pan, setPan] = useState<{ x: number; y: number }>({ x: 0, y: 0 });
  const [isFullscreen, setIsFullscreen] = useState<boolean>(false);

  useEffect(() => {
    if (selectedBusIdForNav) {
      setSelectedBusId(selectedBusIdForNav);
      const b = buses.find((x) => x.id === selectedBusIdForNav);
      if (b) {
        setZoom(1.25);
        setPan({ x: (50 - b.x) * 2, y: (50 - b.y) * 2 });
      }
      setSelectedBusIdForNav(null);
    }
  }, [selectedBusIdForNav, buses, setSelectedBusIdForNav]);

  const selectedBus = buses.find((b) => b.id === selectedBusId) || buses[0];

  const selectBus = (id: string, center = true) => {
    setSelectedBusId(id);
    const b = buses.find((x) => x.id === id);
    if (b && center) {
      setZoom(1.25);
      setPan({ x: (50 - b.x) * 2, y: (50 - b.y) * 2 });
    }
  };

  const handleResetView = () => {
    setZoom(1);
    setPan({ x: 0, y: 0 });
    addToast('Map view reset', 'info');
  };

  const getBusDetails = (busId: string) => {
    const b = buses.find((x) => x.id === busId);
    if (!b) return null;
    const activeTrip = trips.find((t) => t.bus === b.number && t.status === 'Active');
    const fallbackTrip = trips.find((t) => t.bus === b.number);
    const trip = activeTrip || fallbackTrip;
    const assigned = students.filter((s) => s.bus === b.number).length;
    const boarded = attendance.filter(
      (a) =>
        a.date === CURRENT_TRANSIT_DATE &&
        a.bus === b.number &&
        a.status === 'Present (Boarded)'
    ).length;
    return {
      bus: b,
      tripName: trip?.name || 'Unassigned Route',
      tripType: trip?.type || 'Pickup',
      assigned,
      boarded,
      eta: b.status === 'Online' && b.etaMinutes !== null ? `${b.etaMinutes} min` : '—',
    };
  };

  const selectedInfo = selectedBus ? getBusDetails(selectedBus.id) : null;

  return (
    <div className="p-gutter-md lg:p-gutter-lg flex flex-col gap-gutter-md max-w-7xl w-full mx-auto">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="font-headline text-headline-lg text-on-surface">Live Fleet Tracking</h1>
          <p className="font-body text-body-md text-on-surface-variant">
            Monitor active bus positions, route paths, and school ETAs.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => {
              const next = !preferences.telemetryStreamEnabled;
              updatePreferences({ telemetryStreamEnabled: next });
              addToast(
                next
                  ? 'Simulated live telemetry enabled — ETA updating continuously'
                  : 'Telemetry paused (last known coordinates shown)',
                'info'
              );
            }}
            className={`inline-flex items-center gap-2 px-3.5 py-2 rounded border font-label text-label-md transition-colors ${
              preferences.telemetryStreamEnabled
                ? 'bg-primary-container border-primary/30 text-on-primary-container'
                : 'bg-surface border-outline-variant text-on-surface hover:bg-surface-container-low'
            }`}
          >
            <Radio className="w-4 h-4" aria-hidden="true" />
            <span>
              {preferences.telemetryStreamEnabled
                ? 'Simulated Telemetry: Active'
                : 'Simulated Telemetry: Off'}
            </span>
          </button>
          <button
            type="button"
            onClick={refreshBusPositions}
            className="inline-flex items-center gap-2 px-3.5 py-2 rounded bg-surface border border-outline-variant font-label text-label-lg text-on-surface hover:bg-surface-container-low transition-colors"
          >
            <RefreshCw className="w-4 h-4 text-primary" aria-hidden="true" />
            <span>Refresh Location</span>
          </button>
        </div>
      </div>

      {/* 70% Map + 30% Info Panel & Bus List */}
      <div className="grid grid-cols-1 lg:grid-cols-10 gap-gutter-md items-stretch">
        {/* Map Section (~70%) */}
        <section
          className={`lg:col-span-7 bg-surface border border-outline-variant rounded-lg overflow-hidden flex flex-col min-h-[540px] ${
            isFullscreen ? 'fixed inset-4 z-50 shadow-2xl' : ''
          }`}
        >
          <div className="relative flex-1 bg-surface-container-low overflow-hidden select-none">
            <div
              className="w-full h-full transition-transform duration-200 origin-center relative"
              style={{ transform: `translate(${pan.x}px, ${pan.y}px) scale(${zoom})` }}
            >
              <svg viewBox="0 0 1000 600" className="w-full h-full object-cover">
                <rect width="1000" height="600" fill="#F8FAFC" />
                <rect
                  x="70"
                  y="60"
                  width="180"
                  height="130"
                  rx="8"
                  fill="#ECFDF5"
                  stroke="#D1FAE5"
                />
                <rect
                  x="730"
                  y="340"
                  width="200"
                  height="150"
                  rx="8"
                  fill="#EFF6FF"
                  stroke="#DBEAFE"
                />
                <g stroke="#E2E8F0" strokeWidth="6" fill="none">
                  <path d="M0 120 H1000" />
                  <path d="M0 290 H1000" />
                  <path d="M0 460 H1000" />
                  <path d="M180 0 V600" />
                  <path d="M480 0 V600" />
                  <path d="M740 0 V600" />
                </g>
                {/* Movement Paths */}
                <path
                  d="M160 120 H480 V290 H500"
                  stroke="#2563EB"
                  strokeWidth="3.5"
                  strokeLinecap="round"
                  fill="none"
                  opacity="0.7"
                />
                <path
                  d="M840 460 H740 V290 H500"
                  stroke="#0F766E"
                  strokeWidth="3.5"
                  strokeLinecap="round"
                  fill="none"
                  opacity="0.7"
                />
                <path
                  d="M220 460 H480 V290 H500"
                  stroke="#2563EB"
                  strokeWidth="3"
                  strokeDasharray="6 4"
                  fill="none"
                  opacity="0.6"
                />
              </svg>

              {/* School Location */}
              <div
                style={{ left: '50%', top: '48%' }}
                className="absolute -translate-x-1/2 -translate-y-1/2 z-10 flex flex-col items-center pointer-events-none"
              >
                <div className="w-10 h-10 rounded-full bg-primary-navy text-on-primary-navy border-2 border-surface shadow-md flex items-center justify-center">
                  <School className="w-5 h-5" aria-hidden="true" />
                </div>
                <span className="mt-1 px-2 py-0.5 rounded bg-primary-navy text-on-primary-navy font-label text-label-sm shadow whitespace-nowrap">
                  {schoolProfile.name}
                </span>
              </div>

              {/* Dynamic Bus Markers */}
              <div className="absolute inset-0">
                {buses.map((b) => {
                  const isSelected = b.id === selectedBus?.id;
                  const bg =
                    b.status === 'Online'
                      ? 'bg-primary text-on-primary'
                      : b.status === 'Inactive'
                        ? 'bg-warning text-on-warning'
                        : 'bg-offline text-on-offline';
                  return (
                    <button
                      key={b.id}
                      type="button"
                      onClick={() => selectBus(b.id, true)}
                      style={{ left: `${b.x}%`, top: `${b.y}%` }}
                      className={`absolute -translate-x-1/2 -translate-y-1/2 px-2.5 py-1 rounded-full ${bg} ${
                        isSelected ? 'ring-4 ring-primary/30 scale-110 z-20' : 'z-10'
                      } border-2 border-surface shadow-md flex items-center gap-1 font-label text-label-sm whitespace-nowrap transition-transform`}
                    >
                      <BusIcon className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>{b.number}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Map Controls */}
            <div className="absolute top-3 right-3 z-20 flex flex-col gap-1.5 bg-surface border border-outline-variant rounded-lg p-1 shadow-md">
              <button
                type="button"
                onClick={() => setZoom((z) => Math.min(2, Number((z + 0.15).toFixed(2))))}
                aria-label="Zoom in"
                className="p-2 rounded hover:bg-surface-container text-on-surface"
              >
                <Plus className="w-4 h-4" aria-hidden="true" />
              </button>
              <button
                type="button"
                onClick={() => setZoom((z) => Math.max(0.8, Number((z - 0.15).toFixed(2))))}
                aria-label="Zoom out"
                className="p-2 rounded hover:bg-surface-container text-on-surface"
              >
                <Minus className="w-4 h-4" aria-hidden="true" />
              </button>
              <button
                type="button"
                onClick={handleResetView}
                aria-label="Reset map view"
                className="p-2 rounded hover:bg-surface-container text-on-surface"
              >
                <LocateFixed className="w-4 h-4" aria-hidden="true" />
              </button>
              <button
                type="button"
                onClick={() => setIsFullscreen((v) => !v)}
                aria-label="Full-screen mode"
                className="p-2 rounded hover:bg-surface-container text-on-surface"
              >
                {isFullscreen ? (
                  <Minimize2 className="w-4 h-4" aria-hidden="true" />
                ) : (
                  <Maximize2 className="w-4 h-4" aria-hidden="true" />
                )}
              </button>
            </div>

            {/* Source Indicator Banner */}
            <div className="absolute left-3 bottom-3 z-20 px-3 py-1.5 rounded bg-surface/95 border border-outline-variant text-label-sm text-on-surface-variant shadow-sm">
              {preferences.telemetryStreamEnabled
                ? 'Source: Simulated Fleet Telemetry (Live Hardware GPS Disconnected)'
                : 'Source: Last Known Coordinates (No Live Hardware GPS Connected)'}
            </div>
          </div>
        </section>

        {/* Bus Information Panel & Bus List (~30%) */}
        <aside className="lg:col-span-3 flex flex-col gap-gutter-md">
          {/* Selected Bus Info Panel */}
          {selectedInfo && (
            <section className="bg-surface border border-outline-variant rounded-lg p-gutter-md flex flex-col gap-3">
              <div className="flex items-start justify-between border-b border-outline-variant pb-2">
                <div>
                  <h2 className="font-title text-title-md text-on-surface">
                    {selectedInfo.bus.number}
                  </h2>
                  <p className="font-mono text-mono-sm text-on-surface-variant">
                    {selectedInfo.bus.reg}
                  </p>
                </div>
                <span
                  className={`inline-flex items-center px-2.5 py-0.5 rounded-full font-label text-label-md ${
                    selectedInfo.bus.status === 'Online'
                      ? 'bg-success-container text-on-success-container'
                      : selectedInfo.bus.status === 'Inactive'
                        ? 'bg-warning-container text-on-warning-container'
                        : 'bg-offline-container text-on-offline-container'
                  }`}
                >
                  {selectedInfo.bus.status}
                </span>
              </div>

              <div className="grid grid-cols-2 gap-2.5 text-body-sm">
                <div>
                  <span className="text-on-surface-variant block">Current Trip</span>
                  <strong className="text-on-surface">{selectedInfo.tripName}</strong>
                </div>
                <div>
                  <span className="text-on-surface-variant block">Trip Type</span>
                  <strong className="text-on-surface">{selectedInfo.tripType}</strong>
                </div>
                <div>
                  <span className="text-on-surface-variant block">ETA to School</span>
                  <strong className="text-primary tabular-nums">{selectedInfo.eta}</strong>
                </div>
                <div>
                  <span className="text-on-surface-variant block">Boarded</span>
                  <strong className="text-on-surface tabular-nums">
                    {selectedInfo.boarded} / {selectedInfo.assigned}
                  </strong>
                </div>
                <div className="col-span-2">
                  <span className="text-on-surface-variant block">Current Location</span>
                  <strong className="text-on-surface">{selectedInfo.bus.location}</strong>
                </div>
                <div>
                  <span className="text-on-surface-variant block">Last Ping</span>
                  <strong className="text-on-surface tabular-nums">
                    {selectedInfo.bus.lastPing}
                  </strong>
                </div>
                <div>
                  <span className="text-on-surface-variant block">Device ID</span>
                  <strong className="font-mono text-mono-sm text-on-surface">
                    {selectedInfo.bus.device}
                  </strong>
                </div>
              </div>

              <div className="pt-2 border-t border-outline-variant flex items-center justify-between gap-2">
                <button
                  type="button"
                  onClick={() => navigate('routes')}
                  className="font-label text-label-md text-primary hover:underline"
                >
                  View Route Stops
                </button>
                <button
                  type="button"
                  onClick={() => navigate('attendance')}
                  className="font-label text-label-md text-primary hover:underline"
                >
                  View Boarding Log
                </button>
              </div>
            </section>
          )}

          {/* Bus List Panel */}
          <section className="bg-surface border border-outline-variant rounded-lg overflow-hidden flex-1 flex flex-col">
            <div className="px-gutter-md py-3 border-b border-outline-variant bg-surface-container-low flex items-center justify-between">
              <h2 className="font-title text-title-sm text-on-surface">Fleet List</h2>
              <span className="font-label text-label-sm text-on-surface-variant">Select a bus</span>
            </div>
            <div className="p-gutter-md grid grid-cols-3 gap-4 place-items-center flex-1 content-start">
              {buses.map((b) => {
                const num = b.number.replace(/^Bus\s+/i, '');
                const isSelected = b.id === selectedBus?.id;
                const isOnline = b.status === 'Online';
                const isInactive = b.status === 'Inactive';
                const dot = isOnline ? 'bg-success' : isInactive ? 'bg-warning' : 'bg-offline';
                const circleCls = isSelected
                  ? isOnline
                    ? 'bg-primary text-on-primary ring-4 ring-primary/25 shadow-sm'
                    : 'bg-offline text-on-offline ring-4 ring-offline/25 shadow-sm'
                  : isOnline
                    ? 'bg-primary-container text-on-primary-container hover:bg-primary hover:text-on-primary border border-primary/20'
                    : 'bg-surface-container text-on-surface-variant hover:bg-surface-container-high border border-outline-variant';

                return (
                  <button
                    key={b.id}
                    type="button"
                    onClick={() => selectBus(b.id, true)}
                    title={`${b.number} (${b.status})`}
                    aria-label={`${b.number} (${b.status})`}
                    className={`relative w-14 h-14 rounded-full flex items-center justify-center font-title text-title-md tabular-nums transition-all ${circleCls}`}
                  >
                    <span>{num}</span>
                    <span
                      className={`absolute top-0 right-0 w-3.5 h-3.5 rounded-full border-2 border-surface ${dot}`}
                    />
                  </button>
                );
              })}
            </div>
          </section>
        </aside>
      </div>
    </div>
  );
};
