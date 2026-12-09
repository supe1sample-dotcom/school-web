import React, { useEffect, useState } from 'react';
import { Eye, Lock, Map as MapIcon, MapPin, School } from 'lucide-react';
import { Modal } from '../components/Modal';
import { useTransit } from '../store/TransitContext';
import { RouteInfo } from '../types/transit';

export const RoutesPage: React.FC = () => {
  const {
    routes,
    schoolProfile,
    selectedRouteIdForNav,
    setSelectedRouteIdForNav,
    navigate,
  } = useTransit();

  const [selectedRoute, setSelectedRoute] = useState<RouteInfo | null>(null);

  useEffect(() => {
    if (selectedRouteIdForNav) {
      const found = routes.find((r) => r.id === selectedRouteIdForNav);
      if (found) setSelectedRoute(found);
      setSelectedRouteIdForNav(null);
    }
  }, [selectedRouteIdForNav, routes, setSelectedRouteIdForNav]);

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

      {/* Routes Table (View Only — No Add/Edit/Delete) */}
      <section className="bg-surface border border-outline-variant rounded-xl overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse min-w-[780px]">
            <thead className="bg-surface-container-low border-b border-outline-variant">
              <tr>
                <th className="px-4 py-3 font-label text-label-md text-on-surface-variant">
                  Route Name
                </th>
                <th className="px-4 py-3 font-label text-label-md text-on-surface-variant">Type</th>
                <th className="px-4 py-3 font-label text-label-md text-on-surface-variant">
                  Bus Number
                </th>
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
                  Inspect
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-outline-variant text-body-sm">
              {routes.map((r) => (
                <tr
                  key={r.id}
                  onClick={() => setSelectedRoute(r)}
                  className="hover:bg-surface-container-low cursor-pointer transition-colors"
                >
                  <td className="px-4 py-3.5 font-title text-title-sm text-on-surface">
                    {r.name}
                  </td>
                  <td className="px-4 py-3.5 text-on-surface">{r.type}</td>
                  <td className="px-4 py-3.5 font-mono text-mono-sm">{r.bus}</td>
                  <td className="px-4 py-3.5 text-on-surface-variant">{r.assignedTrips}</td>
                  <td className="px-4 py-3.5 tabular-nums">{r.stops.length} stops</td>
                  <td className="px-4 py-3.5 tabular-nums">{r.distanceKm.toFixed(1)} km</td>
                  <td
                    className="px-4 py-3.5 text-right"
                    onClick={(e) => e.stopPropagation()}
                  >
                    <div className="inline-flex items-center justify-end gap-1">
                      <button
                        type="button"
                        onClick={() => setSelectedRoute(r)}
                        title="View Route Map & Stops"
                        aria-label={`View map for ${r.name}`}
                        className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded text-primary hover:bg-primary-container font-label text-label-md transition-colors"
                      >
                        <MapIcon className="w-4 h-4" aria-hidden="true" />
                        <span>View Map</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => setSelectedRoute(r)}
                        title="View Details"
                        aria-label={`View stops for ${r.name}`}
                        className="p-1.5 rounded text-on-surface-variant hover:bg-surface-container hover:text-primary"
                      >
                        <Eye className="w-4 h-4" aria-hidden="true" />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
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
              className="px-4 py-2 rounded bg-surface border border-outline-variant font-label text-label-lg"
            >
              Close
            </button>
            <button
              type="button"
              onClick={() => {
                setSelectedRoute(null);
                navigate('live-tracking');
              }}
              className="px-4 py-2 rounded bg-primary text-on-primary font-label text-label-lg"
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
                <rect width="100" height="100" fill="#F8FAFC" />
                <g stroke="#E2E8F0" strokeWidth="1.2" fill="none">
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
