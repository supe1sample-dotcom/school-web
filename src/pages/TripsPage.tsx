import React, { useMemo, useState } from 'react';
import { Info, Pencil, Plus, Route } from 'lucide-react';
import { Modal } from '../components/Modal';
import { CURRENT_TRANSIT_DATE, useTransit } from '../store/TransitContext';
import { Trip, TripStatus, TripType } from '../types/transit';

const BUS_CIRCLE_STYLES: Record<string, string> = {
  'Bus 01': 'bg-primary-container text-on-primary-container',
  'Bus 02': 'bg-secondary-container text-on-secondary-container',
  'Bus 03': 'bg-success-container text-on-success-container',
  'Bus 04': 'bg-success-container text-on-success-container',
  'Bus 05': 'bg-warning-container text-on-warning-container',
  'Bus 06': 'bg-primary-container text-on-primary-container',
  'Bus 07': 'bg-warning-container text-on-warning-container',
  'Bus 08': 'bg-error-container text-on-error-container',
};

export const TripsPage: React.FC = () => {
  const {
    trips,
    buses,
    conductors,
    routes,
    saveTrip,
    navigate,
    setSelectedRouteIdForNav,
    addToast,
  } = useTransit();

  const [tab, setTab] = useState<'All' | TripStatus>('All');
  const [busFilter, setBusFilter] = useState('All');
  const [typeFilter, setTypeFilter] = useState<'All' | TripType>('All');
  const [conductorFilter, setConductorFilter] = useState('All');

  // Add / Edit Modal
  const [modalOpen, setModalOpen] = useState(false);
  const [editingTrip, setEditingTrip] = useState<Trip | null>(null);
  const [formState, setFormState] = useState({
    name: '',
    type: 'Pickup' as TripType,
    status: 'Scheduled' as TripStatus,
    bus: buses[0]?.number || 'Bus 01',
    conductor: conductors[0]?.name || 'Marcus Vance',
    route: routes[0]?.name || 'Route A — Oakwood Loop',
    scheduledTime: '03:30 PM',
    date: CURRENT_TRANSIT_DATE,
  });
  const [formError, setFormError] = useState('');

  const filteredTrips = useMemo(() => {
    return trips.filter(
      (t) =>
        (tab === 'All' || t.status === tab) &&
        (busFilter === 'All' || t.bus === busFilter) &&
        (typeFilter === 'All' || t.type === typeFilter) &&
        (conductorFilter === 'All' || t.conductor === conductorFilter)
    );
  }, [trips, tab, busFilter, typeFilter, conductorFilter]);

  const resetFilters = () => {
    setBusFilter('All');
    setTypeFilter('All');
    setConductorFilter('All');
    setTab('All');
    addToast('Trip filters reset', 'info');
  };

  const openAddModal = () => {
    setEditingTrip(null);
    setFormError('');
    setFormState({
      name: '',
      type: 'Pickup',
      status: 'Scheduled',
      bus: buses[0]?.number || 'Bus 01',
      conductor: conductors.find((c) => c.status === 'Active')?.name || conductors[0]?.name || '',
      route: routes[0]?.name || '',
      scheduledTime: '03:30 PM',
      date: CURRENT_TRANSIT_DATE,
    });
    setModalOpen(true);
  };

  const openEditModal = (t: Trip) => {
    setEditingTrip(t);
    setFormError('');
    setFormState({
      name: t.name,
      type: t.type,
      status: t.status,
      bus: t.bus,
      conductor: t.conductor,
      route: t.route,
      scheduledTime: t.scheduledTime,
      date: t.date,
    });
    setModalOpen(true);
  };

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    const res = saveTrip({
      id: editingTrip?.id,
      ...formState,
    });
    if (!res.ok) {
      setFormError(res.error || 'Unable to save trip.');
      return;
    }
    setModalOpen(false);
  };

  return (
    <div className="p-gutter-md lg:p-gutter-lg flex flex-col gap-section max-w-7xl w-full mx-auto">
      {/* Header */}
      <section className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="font-headline text-headline-lg text-on-surface">Trip Management</h1>
          <p className="font-body text-body-md text-on-surface-variant mt-1">
            Schedule and monitor pickup/drop trips, routes, bus &amp; conductor assignments.
          </p>
        </div>
        <button
          type="button"
          onClick={openAddModal}
          className="inline-flex items-center gap-2 px-4 py-2 rounded bg-primary text-on-primary font-label text-label-lg hover:bg-primary-navy transition-colors self-start sm:self-auto"
        >
          <Plus className="w-4 h-4" aria-hidden="true" />
          <span>Add Trip</span>
        </button>
      </section>

      {/* Bus App Execution Policy Note */}
      <div className="px-4 py-3 rounded-lg bg-primary-container/60 border border-primary/20 flex items-center gap-3 text-body-sm text-on-primary-container">
        <Info className="w-4 h-4 text-primary shrink-0" aria-hidden="true" />
        <span>
          Trip start and end execution are controlled exclusively by the Conductor Bus App. Only one
          Active trip per bus is permitted at any time.
        </span>
      </div>

      {/* Status Tabs */}
      <div className="flex flex-wrap items-center gap-2 border-b border-outline-variant pb-3">
        {(['All', 'Active', 'Scheduled', 'Completed', 'Cancelled'] as const).map((t) => {
          const active = tab === t;
          return (
            <button
              key={t}
              type="button"
              onClick={() => setTab(t)}
              className={`px-3.5 py-1.5 rounded font-label text-label-md transition-colors ${
                active
                  ? 'bg-primary text-on-primary'
                  : 'bg-surface border border-outline-variant text-on-surface hover:bg-surface-container-low'
              }`}
            >
              {t === 'All' ? 'All Trips' : t}
            </button>
          );
        })}
      </div>

      {/* Filters */}
      <section className="bg-surface border border-outline-variant rounded-lg p-gutter-md grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3 items-end">
        <div>
          <label
            htmlFor="trip-filter-bus"
            className="block font-label text-label-md text-on-surface-variant mb-1"
          >
            Bus
          </label>
          <select
            id="trip-filter-bus"
            value={busFilter}
            onChange={(e) => setBusFilter(e.target.value)}
            className="w-full rounded border border-outline-variant bg-surface px-3 py-2 text-body-sm"
          >
            <option value="All">All Buses</option>
            {buses.map((b) => (
              <option key={b.id} value={b.number}>
                {b.number}
              </option>
            ))}
          </select>
        </div>
        <div>
          <label
            htmlFor="trip-filter-type"
            className="block font-label text-label-md text-on-surface-variant mb-1"
          >
            Type
          </label>
          <select
            id="trip-filter-type"
            value={typeFilter}
            onChange={(e) => setTypeFilter(e.target.value as 'All' | TripType)}
            className="w-full rounded border border-outline-variant bg-surface px-3 py-2 text-body-sm"
          >
            <option value="All">All Types</option>
            <option value="Pickup">Pickup</option>
            <option value="Drop">Drop</option>
          </select>
        </div>
        <div>
          <label
            htmlFor="trip-filter-conductor"
            className="block font-label text-label-md text-on-surface-variant mb-1"
          >
            Conductor
          </label>
          <select
            id="trip-filter-conductor"
            value={conductorFilter}
            onChange={(e) => setConductorFilter(e.target.value)}
            className="w-full rounded border border-outline-variant bg-surface px-3 py-2 text-body-sm"
          >
            <option value="All">All Conductors</option>
            {conductors.map((c) => (
              <option key={c.id} value={c.name}>
                {c.name}
              </option>
            ))}
          </select>
        </div>
        <div>
          <label
            htmlFor="trip-filter-status"
            className="block font-label text-label-md text-on-surface-variant mb-1"
          >
            Status
          </label>
          <select
            id="trip-filter-status"
            value={tab}
            onChange={(e) => setTab(e.target.value as 'All' | TripStatus)}
            className="w-full rounded border border-outline-variant bg-surface px-3 py-2 text-body-sm"
          >
            <option value="All">All Statuses</option>
            <option value="Active">Active</option>
            <option value="Scheduled">Scheduled</option>
            <option value="Completed">Completed</option>
            <option value="Cancelled">Cancelled</option>
          </select>
        </div>
        <button
          type="button"
          onClick={resetFilters}
          className="px-3.5 py-2 rounded border border-outline-variant bg-surface hover:bg-surface-container-low font-label text-label-md text-on-surface"
        >
          Reset Filters
        </button>
      </section>

      {/* Trips Table */}
      <section className="bg-surface border border-outline-variant rounded-lg overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse min-w-[960px]">
            <thead className="bg-surface-container-low border-b border-outline-variant">
              <tr>
                <th className="px-4 py-3 font-label text-label-md text-on-surface-variant">Bus</th>
                <th className="px-4 py-3 font-label text-label-md text-on-surface-variant">
                  Trip ID
                </th>
                <th className="px-4 py-3 font-label text-label-md text-on-surface-variant">
                  Trip Name
                </th>
                <th className="px-4 py-3 font-label text-label-md text-on-surface-variant">
                  Type
                </th>
                <th className="px-4 py-3 font-label text-label-md text-on-surface-variant">
                  Route
                </th>
                <th className="px-4 py-3 font-label text-label-md text-on-surface-variant">
                  Conductor
                </th>
                <th className="px-4 py-3 font-label text-label-md text-on-surface-variant">
                  Status
                </th>
                <th className="px-4 py-3 font-label text-label-md text-on-surface-variant text-right">
                  Actions
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-outline-variant">
              {filteredTrips.length === 0 ? (
                <tr>
                  <td colSpan={8} className="px-4 py-8 text-center text-body-sm text-on-surface-variant">
                    No trips match the selected filters.
                  </td>
                </tr>
              ) : (
                filteredTrips.map((t) => {
                  const busNum = t.bus.replace(/\D+/g, '') || t.bus;
                  const circleCls =
                    BUS_CIRCLE_STYLES[t.bus] || 'bg-offline-container text-on-offline-container';
                  const badgeCls =
                    t.status === 'Active'
                      ? 'bg-success-container text-on-success-container'
                      : t.status === 'Scheduled'
                        ? 'bg-primary-container text-on-primary-container'
                        : t.status === 'Completed'
                          ? 'bg-offline-container text-on-offline-container'
                          : 'bg-error-container text-on-error-container';

                  return (
                    <tr key={t.id} className="hover:bg-surface-container-low transition-colors">
                      <td className="px-4 py-3">
                        <div className="flex items-center gap-2.5">
                          <span
                            className={`w-8 h-8 rounded-full ${circleCls} flex items-center justify-center font-label text-label-md font-semibold tabular-nums shrink-0`}
                          >
                            {busNum}
                          </span>
                          <span className="font-title text-title-sm whitespace-nowrap">{t.bus}</span>
                        </div>
                      </td>
                      <td className="px-4 py-3 font-mono text-mono-sm tabular-nums">{t.id}</td>
                      <td className="px-4 py-3 font-title text-title-sm">{t.name}</td>
                      <td className="px-4 py-3 text-body-sm">{t.type}</td>
                      <td className="px-4 py-3 text-body-sm text-on-surface-variant">{t.route}</td>
                      <td className="px-4 py-3 text-body-sm">{t.conductor}</td>
                      <td className="px-4 py-3">
                        <span
                          className={`px-2.5 py-0.5 rounded-full ${badgeCls} font-label text-label-md`}
                        >
                          {t.status}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-right">
                        <div className="inline-flex items-center justify-end gap-1">
                          <button
                            type="button"
                            onClick={() => openEditModal(t)}
                            title="Edit Trip"
                            aria-label={`Edit ${t.name}`}
                            className="p-1.5 rounded text-on-surface-variant hover:bg-surface-container hover:text-primary transition-colors"
                          >
                            <Pencil className="w-4 h-4" aria-hidden="true" />
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              const matchedRoute = routes.find((r) => r.name === t.route);
                              if (matchedRoute) setSelectedRouteIdForNav(matchedRoute.id);
                              navigate('routes');
                            }}
                            title="View Route"
                            aria-label={`View route for ${t.name}`}
                            className="p-1.5 rounded text-on-surface-variant hover:bg-primary-container hover:text-primary transition-colors"
                          >
                            <Route className="w-4 h-4" aria-hidden="true" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </section>

      {/* Add / Edit Trip Modal */}
      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editingTrip ? `Edit ${editingTrip.id}` : 'Schedule New Trip'}
      >
        <form onSubmit={handleSave} className="flex flex-col gap-4">
          <div>
            <label className="block font-label text-label-md mb-1">Trip Name *</label>
            <input
              type="text"
              required
              value={formState.name}
              onChange={(e) => setFormState((p) => ({ ...p, name: e.target.value }))}
              placeholder="Afternoon Drop #1"
              className="w-full rounded border border-outline-variant px-3 py-2 text-body-md"
            />
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block font-label text-label-md mb-1">Trip Type *</label>
              <select
                value={formState.type}
                onChange={(e) =>
                  setFormState((p) => ({ ...p, type: e.target.value as TripType }))
                }
                className="w-full rounded border border-outline-variant px-3 py-2 text-body-md bg-surface"
              >
                <option value="Pickup">Pickup</option>
                <option value="Drop">Drop</option>
              </select>
            </div>
            <div>
              <label className="block font-label text-label-md mb-1">Status *</label>
              <select
                value={formState.status}
                onChange={(e) =>
                  setFormState((p) => ({ ...p, status: e.target.value as TripStatus }))
                }
                className="w-full rounded border border-outline-variant px-3 py-2 text-body-md bg-surface"
              >
                <option value="Scheduled">Scheduled</option>
                <option value="Active">Active</option>
                <option value="Completed">Completed</option>
                <option value="Cancelled">Cancelled</option>
              </select>
            </div>
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block font-label text-label-md mb-1">Assign Bus *</label>
              <select
                value={formState.bus}
                onChange={(e) => setFormState((p) => ({ ...p, bus: e.target.value }))}
                className="w-full rounded border border-outline-variant px-3 py-2 text-body-md bg-surface"
              >
                {buses.map((b) => (
                  <option key={b.id} value={b.number}>
                    {b.number}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block font-label text-label-md mb-1">Assign Conductor *</label>
              <select
                value={formState.conductor}
                onChange={(e) => setFormState((p) => ({ ...p, conductor: e.target.value }))}
                className="w-full rounded border border-outline-variant px-3 py-2 text-body-md bg-surface"
              >
                {conductors.map((c) => (
                  <option key={c.id} value={c.name}>
                    {c.name}
                  </option>
                ))}
              </select>
            </div>
          </div>
          <div>
            <label className="block font-label text-label-md mb-1">Route Assignment *</label>
            <select
              value={formState.route}
              onChange={(e) => setFormState((p) => ({ ...p, route: e.target.value }))}
              className="w-full rounded border border-outline-variant px-3 py-2 text-body-md bg-surface"
            >
              {routes.map((r) => (
                <option key={r.id} value={r.name}>
                  {r.name}
                </option>
              ))}
            </select>
          </div>
          {formError && (
            <p className="p-2.5 rounded bg-error-container text-on-error-container text-body-sm">
              {formError}
            </p>
          )}
          <div className="flex justify-end gap-2 pt-2 border-t border-outline-variant">
            <button
              type="button"
              onClick={() => setModalOpen(false)}
              className="px-4 py-2 rounded bg-surface border border-outline-variant font-label text-label-lg"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-4 py-2 rounded bg-primary text-on-primary font-label text-label-lg"
            >
              Save Trip
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
};
