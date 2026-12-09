import React, { useCallback, useDeferredValue, useEffect, useMemo, useState } from 'react';
import { Lock, Map as MapIcon, MapPin, School, Search } from 'lucide-react';
import { Modal } from '../components/Modal';
import { MultiSelect } from '../components/MultiSelect';
import { useTransit } from '../store/TransitContext';
import { RouteInfo } from '../types/transit';

const BUS_CIRCLE_STYLES: Record<string, string> = {
  'Bus 01':
    'bg-blue-100 text-blue-800 border border-blue-300 dark:bg-blue-950 dark:text-blue-200 dark:border-blue-700',
  'Bus 02':
    'bg-teal-100 text-teal-800 border border-teal-300 dark:bg-teal-950 dark:text-teal-200 dark:border-teal-700',
  'Bus 03':
    'bg-emerald-100 text-emerald-800 border border-emerald-300 dark:bg-emerald-950 dark:text-emerald-200 dark:border-emerald-700',
  'Bus 04':
    'bg-violet-100 text-violet-800 border border-violet-300 dark:bg-violet-950 dark:text-violet-200 dark:border-violet-700',
  'Bus 05':
    'bg-amber-100 text-amber-800 border border-amber-300 dark:bg-amber-950 dark:text-amber-200 dark:border-amber-700',
  'Bus 06':
    'bg-indigo-100 text-indigo-800 border border-indigo-300 dark:bg-indigo-950 dark:text-indigo-200 dark:border-indigo-700',
  'Bus 07':
    'bg-orange-100 text-orange-800 border border-orange-300 dark:bg-orange-950 dark:text-orange-200 dark:border-orange-700',
  'Bus 08':
    'bg-rose-100 text-rose-800 border border-rose-300 dark:bg-rose-950 dark:text-rose-200 dark:border-rose-700',
};

interface RouteRowProps {
  route: RouteInfo;
  onSelect: (r: RouteInfo) => void;
}

const RouteRow = React.memo<RouteRowProps>(({ route: r, onSelect }) => {
  const busNum = r.bus.replace(/\D+/g, '') || r.bus;
  const circleCls =
    BUS_CIRCLE_STYLES[r.bus] ||
    'bg-surface-container text-on-surface border border-outline-variant';

  return (
    <tr
      tabIndex={0}
      onClick={() => onSelect(r)}
      onKeyDown={(e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          onSelect(r);
        }
      }}
      className="table-row-hover hover:bg-surface-container-low cursor-pointer transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-inset"
    >
      <td className="px-4 py-3.5">
        <span
          title={r.bus}
          className={`w-8 h-8 rounded-full inline-flex items-center justify-center font-label text-label-md font-semibold tabular-nums ${circleCls}`}
        >
          {busNum}
        </span>
      </td>
      <td className="px-4 py-3.5 font-title text-title-sm text-on-surface">{r.name}</td>
      <td className="px-4 py-3.5 text-on-surface">{r.type}</td>
      <td className="px-4 py-3.5 text-on-surface-variant">{r.assignedTrips}</td>
      <td className="px-4 py-3.5 tabular-nums">{r.stops.length} stops</td>
      <td className="px-4 py-3.5 tabular-nums">{r.distanceKm.toFixed(1)} km</td>
      <td className="px-4 py-3.5 text-right" onClick={(e) => e.stopPropagation()}>
        <button
          type="button"
          onClick={() => onSelect(r)}
          title="View Route Map & Stops"
          aria-label={`View map for ${r.name}`}
          className="min-h-11 sm:min-h-0 inline-flex items-center gap-1.5 px-3 py-1.5 rounded border border-outline-variant bg-surface text-primary hover:bg-primary-container hover:border-primary/40 font-label text-label-md active:scale-[0.97] transition-[background-color,border-color,transform] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
        >
          <MapIcon className="w-4 h-4" aria-hidden="true" />
          <span>View Map</span>
        </button>
      </td>
    </tr>
  );
});
RouteRow.displayName = 'RouteRow';

export const RoutesPage: React.FC = () => {
  const {
    routes,
    buses,
    schoolProfile,
    preferences,
    selectedRouteIdForNav,
    setSelectedRouteIdForNav,
    routeFilterForNav,
    setRouteFilterForNav,
    navigate,
    addToast,
  } = useTransit();

  const [selectedRoute, setSelectedRoute] = useState<RouteInfo | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const deferredSearchQuery = useDeferredValue(searchQuery);
  const [busFilters, setBusFilters] = useState<string[]>([]);
  const [typeFilters, setTypeFilters] = useState<string[]>([]);

  useEffect(() => {
    if (selectedRouteIdForNav) {
      const found = routes.find((r) => r.id === selectedRouteIdForNav);
      if (found) setSelectedRoute(found);
      setSelectedRouteIdForNav(null);
    }
  }, [selectedRouteIdForNav, routes, setSelectedRouteIdForNav]);

  useEffect(() => {
    if (routeFilterForNav) {
      setBusFilters(routeFilterForNav.bus ? [routeFilterForNav.bus] : []);
      setSearchQuery(routeFilterForNav.search ?? '');
      setTypeFilters([]);
      setRouteFilterForNav(null);
    }
  }, [routeFilterForNav, setRouteFilterForNav]);

  const busOptions = useMemo(
    () => Array.from(new Set([...buses.map((b) => b.number), ...routes.map((r) => r.bus)])),
    [buses, routes]
  );

  const typeOptions = useMemo(
    () =>
      Array.from(
        new Set(['Pickup & Drop', 'Pickup Only', 'Drop Only', ...routes.map((r) => r.type)])
      ),
    [routes]
  );

  const filteredRoutes = useMemo(() => {
    const q = deferredSearchQuery.trim().toLowerCase();
    return routes.filter((r) => {
      const matchSearch =
        !q ||
        r.name.toLowerCase().includes(q) ||
        r.bus.toLowerCase().includes(q) ||
        r.stops.some((s) => s.name.toLowerCase().includes(q));
      const matchBus = busFilters.length === 0 || busFilters.includes(r.bus);
      const matchType = typeFilters.length === 0 || typeFilters.includes(r.type);
      return matchSearch && matchBus && matchType;
    });
  }, [routes, deferredSearchQuery, busFilters, typeFilters]);

  const resetFilters = () => {
    setSearchQuery('');
    setBusFilters([]);
    setTypeFilters([]);
    addToast('Route filters reset', 'info');
  };

  const handleSelectRoute = useCallback((r: RouteInfo) => {
    setSelectedRoute(r);
  }, []);

  return (
    <div className="p-gutter-md lg:p-gutter-lg flex flex-col gap-section max-w-7xl w-full mx-auto">
      {/* Header */}
      <section className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="font-headline text-headline-lg text-on-surface">Routes Directory</h1>
          <p className="font-body text-body-md text-on-surface-variant mt-1">
            View assigned school routes, stops, and distances. Route definitions are managed in
            the Fleet Manager app.
          </p>
        </div>
        <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-primary-container text-on-primary-container font-label text-label-md self-start sm:self-auto">
          <Lock className="w-3.5 h-3.5" aria-hidden="true" />
          <span>Read-Only View</span>
        </span>
      </section>

      {/* Filters */}
      <section className="bg-surface border border-outline-variant rounded-xl p-gutter-md grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 items-end">
        <div>
          <label
            htmlFor="route-search"
            className="block font-label text-label-md text-on-surface-variant mb-1"
          >
            Search Route or Stop
          </label>
          <div className="relative">
            <Search
              className="w-4 h-4 text-on-surface-variant absolute left-3 top-1/2 -translate-y-1/2"
              aria-hidden="true"
            />
            <input
              id="route-search"
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Route, stop, or bus..."
              className="w-full pl-9 pr-3 py-2 rounded border border-outline-variant text-body-sm text-on-surface transition-colors focus:border-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
            />
          </div>
        </div>
        <div>
          <label
            htmlFor="route-filter-bus"
            className="block font-label text-label-md text-on-surface-variant mb-1"
          >
            Bus Number
          </label>
          <MultiSelect
            id="route-filter-bus"
            options={busOptions}
            selected={busFilters}
            onChange={setBusFilters}
            placeholder="All Buses"
          />
        </div>
        <div>
          <label
            htmlFor="route-filter-type"
            className="block font-label text-label-md text-on-surface-variant mb-1"
          >
            Route Type
          </label>
          <MultiSelect
            id="route-filter-type"
            options={typeOptions}
            selected={typeFilters}
            onChange={setTypeFilters}
            placeholder="All Types"
          />
        </div>
        <div>
          <button
            type="button"
            onClick={resetFilters}
            className="w-full px-3.5 py-2 rounded border border-outline-variant bg-surface hover:bg-surface-container-low hover:border-outline font-label text-label-md text-on-surface active:scale-[0.97] transition-[background-color,border-color,transform] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
          >
            Reset Filters
          </button>
        </div>
      </section>

      {/* Routes Table (View Only — No Add/Edit/Delete) */}
      <section className="bg-surface border border-outline-variant rounded-xl overflow-hidden">
        <div className="overflow-auto max-h-[65vh]">
          <table className="w-full text-left border-collapse min-w-[780px]">
            <thead className="sticky top-0 z-10 bg-surface-container-low border-b border-outline-variant shadow-[inset_0_-1px_0_var(--color-outline-variant)]">
              <tr>
                <th className="px-4 py-3 font-label text-label-md text-on-surface-variant">
                  Bus
                </th>
                <th className="px-4 py-3 font-label text-label-md text-on-surface-variant">
                  Route Name
                </th>
                <th className="px-4 py-3 font-label text-label-md text-on-surface-variant">Type</th>
                <th className="px-4 py-3 font-label text-label-md text-on-surface-variant">
                  Assigned Trips
                </th>
                <th className="px-4 py-3 font-label text-label-md text-on-surface-variant">
                  Stops
                </th>
                <th className="px-4 py-3 font-label text-label-md text-on-surface-variant">
                  Distance
                </th>
                <th className="px-4 py-3 font-label text-label-md text-on-surface-variant text-right">
                  Map
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-outline-variant text-body-sm">
              {filteredRoutes.length === 0 ? (
                <tr>
                  <td colSpan={7} className="px-4 py-8 text-center text-on-surface-variant">
                    No routes match the selected filters.
                  </td>
                </tr>
              ) : (
                filteredRoutes.map((r) => (
                  <RouteRow key={r.id} route={r} onSelect={handleSelectRoute} />
                ))
              )}
            </tbody>
          </table>
        </div>
      </section>

      {/* Route Map & Stops Modal */}
      <Modal
        open={Boolean(selectedRoute)}
        onClose={() => setSelectedRoute(null)}
        title={selectedRoute ? selectedRoute.name : ''}
        subtitle={
          selectedRoute
            ? `${selectedRoute.bus} · ${selectedRoute.type} · ${selectedRoute.distanceKm.toFixed(
                1
              )} km (Read-Only)`
            : ''
        }
        maxWidthClass="max-w-2xl"
        footer={
          <>
            <button
              type="button"
              onClick={() => setSelectedRoute(null)}
              className="px-4 py-2 rounded bg-surface border border-outline-variant font-label text-label-lg text-on-surface hover:bg-surface-container-low active:scale-[0.97] transition-[background-color,transform] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
            >
              Close
            </button>
            <button
              type="button"
              onClick={() => {
                setSelectedRoute(null);
                navigate('live-tracking');
              }}
              className="px-4 py-2 rounded bg-primary text-on-primary font-label text-label-lg hover:bg-primary-navy active:scale-[0.97] transition-[background-color,transform] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
            >
              Open Live Tracking
            </button>
          </>
        }
      >
        {selectedRoute && (
          <div className="flex flex-col gap-4">
            {/* SVG Route Map Preview */}
            <div className="relative h-60 rounded-lg border border-outline-variant bg-surface-container-low overflow-hidden">
              <svg viewBox="0 0 100 100" preserveAspectRatio="none" className="w-full h-full">
                <rect
                  width="100"
                  height="100"
                  fill={preferences.darkMode ? '#0F172A' : '#F8FAFC'}
                />
                <g
                  stroke={preferences.darkMode ? '#1E293B' : '#E2E8F0'}
                  strokeWidth="1.2"
                  fill="none"
                >
                  <path d="M0 22 H100" />
                  <path d="M0 49 H100" />
                  <path d="M0 78 H100" />
                  <path d="M22 0 V100" />
                  <path d="M50 0 V100" />
                  <path d="M78 0 V100" />
                </g>
                <polyline
                  fill="none"
                  stroke={selectedRoute.color}
                  strokeWidth="1.8"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  points={selectedRoute.stops.map((s) => `${s.x},${s.y}`).join(' ')}
                />
              </svg>

              {/* Campus Marker */}
              <div
                style={{ left: '50%', top: '49%' }}
                className="absolute -translate-x-1/2 -translate-y-1/2 flex flex-col items-center pointer-events-none"
              >
                <div className="w-7 h-7 rounded-full bg-primary-navy text-on-primary-navy border-2 border-surface shadow flex items-center justify-center">
                  <School className="w-3.5 h-3.5" aria-hidden="true" />
                </div>
                <span className="mt-0.5 px-1.5 py-0.5 rounded bg-primary-navy text-on-primary-navy text-[10px] font-label whitespace-nowrap">
                  {schoolProfile.name}
                </span>
              </div>

              {/* Stop Markers */}
              {selectedRoute.stops.map((stop, idx) => (
                <div
                  key={stop.id}
                  style={{ left: `${stop.x}%`, top: `${stop.y}%` }}
                  className="absolute -translate-x-1/2 -translate-y-1/2 flex flex-col items-center"
                >
                  <span className="w-5 h-5 rounded-full bg-primary text-on-primary border-2 border-surface shadow flex items-center justify-center text-[10px] font-label tabular-nums">
                    {idx + 1}
                  </span>
                </div>
              ))}
            </div>

            {/* Stop Sequence List */}
            <div>
              <h3 className="font-title text-title-sm text-on-surface mb-2">
                Route Stop Sequence ({selectedRoute.stops.length} stops)
              </h3>
              <ul className="divide-y divide-outline-variant border border-outline-variant rounded-lg overflow-hidden">
                {selectedRoute.stops.map((stop, idx) => (
                  <li
                    key={stop.id}
                    className="px-4 py-2.5 flex items-center justify-between gap-3 bg-surface text-body-sm"
                  >
                    <div className="flex items-center gap-3">
                      <span className="w-6 h-6 rounded-full bg-primary-container text-on-primary-container flex items-center justify-center font-label text-label-md tabular-nums">
                        {idx + 1}
                      </span>
                      <div className="flex items-center gap-1.5">
                        <MapPin className="w-3.5 h-3.5 text-primary" aria-hidden="true" />
                        <span className="font-title text-title-sm text-on-surface">{stop.name}</span>
                      </div>
                    </div>
                    <div className="flex items-center gap-4 text-on-surface-variant tabular-nums">
                      <span>{stop.distanceKm.toFixed(1)} km</span>
                      <span className="font-mono text-mono-sm text-on-surface">
                        {stop.timeOffset}
                      </span>
                    </div>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
};
