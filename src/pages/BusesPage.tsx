import React, { useMemo, useState } from 'react';
import { MapPin, Navigation, Pencil, Plus, Route, Trash2, Users } from 'lucide-react';
import { Modal } from '../components/Modal';
import { CURRENT_TRANSIT_DATE, useTransit } from '../store/TransitContext';
import { Bus, BusStatus } from '../types/transit';

export const BusesPage: React.FC = () => {
  const {
    buses,
    students,
    trips,
    attendance,
    schoolProfile,
    saveBus,
    deleteBus,
    navigate,
    setSelectedBusIdForNav,
  } = useTransit();

  const [statusFilter, setStatusFilter] = useState<'All' | BusStatus>('All');

  // Add/Edit Modal
  const [formOpen, setFormOpen] = useState(false);
  const [editingBus, setEditingBus] = useState<Bus | null>(null);
  const [formState, setFormState] = useState({
    number: '',
    reg: '',
    device: '',
    capacity: 36,
    status: 'Offline' as BusStatus,
  });
  const [formError, setFormError] = useState('');

  // Delete Modal
  const [deleteTarget, setDeleteTarget] = useState<Bus | null>(null);
  const [deleteBlockedReason, setDeleteBlockedReason] = useState<string | null>(null);

  const counts = useMemo(
    () => ({
      All: buses.length,
      Online: buses.filter((b) => b.status === 'Online').length,
      Inactive: buses.filter((b) => b.status === 'Inactive').length,
      Offline: buses.filter((b) => b.status === 'Offline').length,
    }),
    [buses]
  );

  const visibleBuses = useMemo(
    () => (statusFilter === 'All' ? buses : buses.filter((b) => b.status === statusFilter)),
    [buses, statusFilter]
  );

  const openAddModal = () => {
    setEditingBus(null);
    setFormError('');
    setFormState({
      number: '',
      reg: '',
      device: '',
      capacity: 36,
      status: 'Offline',
    });
    setFormOpen(true);
  };

  const openEditModal = (b: Bus) => {
    setEditingBus(b);
    setFormError('');
    setFormState({
      number: b.number,
      reg: b.reg,
      device: b.device,
      capacity: b.capacity,
      status: b.status,
    });
    setFormOpen(true);
  };

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    const res = saveBus({
      id: editingBus?.id,
      ...formState,
    });
    if (!res.ok) {
      setFormError(res.error || 'Unable to save bus.');
      return;
    }
    setFormOpen(false);
  };

  const handleAskDelete = (b: Bus) => {
    const activeTrip = trips.find((t) => t.bus === b.number && t.status === 'Active');
    setDeleteTarget(b);
    if (activeTrip) {
      setDeleteBlockedReason(
        `${b.number} currently has an active trip (${activeTrip.name}). End the active trip in the Bus App before deleting.`
      );
    } else {
      setDeleteBlockedReason(null);
    }
  };

  const handleConfirmDelete = () => {
    if (!deleteTarget) return;
    const res = deleteBus(deleteTarget.id);
    if (!res.ok) {
      setDeleteBlockedReason(res.error || 'Cannot delete bus.');
      return;
    }
    setDeleteTarget(null);
  };

  const getBusStats = (b: Bus) => {
    const assigned = students.filter((s) => s.bus === b.number).length;
    const boarded = attendance.filter(
      (a) =>
        a.date === CURRENT_TRANSIT_DATE &&
        a.bus === b.number &&
        a.status === 'Present (Boarded)'
    ).length;
    const activeTrip = trips.find((t) => t.bus === b.number && t.status === 'Active');
    const anyTrip = activeTrip || trips.find((t) => t.bus === b.number);
    return { assigned, boarded, tripType: anyTrip?.type || 'Pickup' };
  };

  return (
    <div className="p-gutter-md lg:p-gutter-lg flex flex-col gap-section max-w-7xl w-full mx-auto">
      {/* A. Header */}
      <section className="flex flex-col sm:flex-row sm:items-center justify-between gap-gutter-md">
        <div>
          <h1 className="font-headline text-headline-lg text-on-surface">Bus Management</h1>
          <p className="font-body text-body-md text-on-surface-variant mt-1">
            Manage your school&apos;s transportation fleet.
          </p>
        </div>
        <button
          type="button"
          onClick={openAddModal}
          className="inline-flex items-center gap-2 px-4 py-2 rounded bg-primary text-on-primary hover:bg-primary-navy transition-colors self-start sm:self-auto"
        >
          <Plus className="w-4 h-4" aria-hidden="true" />
          <span className="font-label text-label-lg">Add New Bus</span>
        </button>
      </section>

      {/* B. Status Filter Buttons */}
      <section aria-label="Filter buses by status" className="flex flex-wrap items-center gap-2">
        {(
          [
            { key: 'All', dot: null, badgeCls: 'bg-surface text-primary' },
            {
              key: 'Online',
              dot: 'bg-success',
              badgeCls: 'bg-success-container text-on-success-container',
            },
            {
              key: 'Inactive',
              dot: 'bg-warning',
              badgeCls: 'bg-warning-container text-on-warning-container',
            },
            {
              key: 'Offline',
              dot: 'bg-offline',
              badgeCls: 'bg-offline-container text-on-offline-container',
            },
          ] as const
        ).map((item) => {
          const isActive = statusFilter === item.key;
          return (
            <button
              key={item.key}
              type="button"
              onClick={() => setStatusFilter(item.key)}
              className={`inline-flex items-center gap-2 px-3.5 py-2 rounded-lg border font-label text-label-md transition-colors ${
                isActive
                  ? 'border-primary bg-primary text-on-primary'
                  : 'border-outline-variant bg-surface text-on-surface hover:bg-surface-container-low'
              }`}
            >
              {item.dot && <span className={`w-2 h-2 rounded-full ${item.dot}`} />}
              <span>{item.key}</span>
              <span
                className={`px-1.5 py-0.5 rounded-full text-label-sm tabular-nums ${
                  isActive ? 'bg-surface text-primary' : item.badgeCls
                }`}
              >
                {counts[item.key]}
              </span>
            </button>
          );
        })}
      </section>

      {/* C. Bus Listing Grid */}
      <section className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-gutter-md items-stretch">
        {visibleBuses.length === 0 ? (
          <div className="col-span-full bg-surface border border-outline-variant rounded-lg p-8 text-center font-body text-body-md text-on-surface-variant">
            No {statusFilter.toLowerCase()} buses found.
          </div>
        ) : (
          visibleBuses.map((b) => {
            const stats = getBusStats(b);
            const badgeCls =
              b.status === 'Online'
                ? 'bg-success-container text-on-success-container'
                : b.status === 'Inactive'
                  ? 'bg-warning-container text-on-warning-container'
                  : 'bg-offline-container text-on-offline-container';
            const dotCls =
              b.status === 'Online'
                ? 'bg-success'
                : b.status === 'Inactive'
                  ? 'bg-warning'
                  : 'bg-offline';

            return (
              <article
                key={b.id}
                className="bg-surface border border-outline-variant rounded-lg p-gutter-lg flex flex-col justify-between gap-gutter-md h-full"
              >
                <header className="flex items-start justify-between gap-2">
                  <div>
                    <h3 className="font-title text-title-md text-on-surface">{b.number}</h3>
                    <p className="font-mono text-mono-sm text-on-surface-variant">{b.reg}</p>
                  </div>
                  <span
                    className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full font-label text-label-md ${badgeCls}`}
                  >
                    <span className={`w-1.5 h-1.5 rounded-full ${dotCls}`} />
                    <span>{b.status}</span>
                  </span>
                </header>

                <div className="flex flex-col gap-1.5 text-body-sm">
                  <p className="font-body text-body-md text-on-surface">{stats.tripType} Trip</p>
                  <p className="text-on-surface-variant tabular-nums">
                    Boarded / Assigned:{' '}
                    <strong className="text-on-surface">
                      {stats.boarded} / {stats.assigned}
                    </strong>{' '}
                    (Cap. {b.capacity})
                  </p>
                  <p className="font-mono text-mono-sm text-on-surface-variant">
                    Device: {b.device}
                  </p>
                </div>

                <footer className="pt-3 border-t border-outline-variant flex items-center justify-between gap-2">
                  <div className="flex items-center gap-1 min-w-0">
                    <button
                      type="button"
                      onClick={() => {
                        setSelectedBusIdForNav(b.id);
                        navigate('live-tracking');
                      }}
                      title="Live Location"
                      aria-label={`Live Location for ${b.number}`}
                      className="p-1.5 rounded text-on-surface-variant hover:bg-primary-container hover:text-primary transition-colors"
                    >
                      <MapPin className="w-4 h-4" aria-hidden="true" />
                    </button>
                    <button
                      type="button"
                      onClick={() => navigate('students')}
                      title="Students"
                      aria-label={`Students on ${b.number}`}
                      className="p-1.5 rounded text-on-surface-variant hover:bg-primary-container hover:text-primary transition-colors"
                    >
                      <Users className="w-4 h-4" aria-hidden="true" />
                    </button>
                    <button
                      type="button"
                      onClick={() => navigate('routes')}
                      className="inline-flex items-center gap-1 px-2 py-1 rounded border border-outline-variant bg-surface hover:bg-primary-container hover:text-primary font-label text-label-sm text-on-surface transition-colors whitespace-nowrap"
                    >
                      <Route className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>Routes</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => navigate('trips')}
                      className="inline-flex items-center gap-1 px-2 py-1 rounded border border-outline-variant bg-surface hover:bg-primary-container hover:text-primary font-label text-label-sm text-on-surface transition-colors whitespace-nowrap"
                    >
                      <Navigation className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>Trips</span>
                    </button>
                  </div>
                  <div className="flex items-center gap-0.5 shrink-0">
                    <button
                      type="button"
                      onClick={() => openEditModal(b)}
                      title="Edit Bus"
                      aria-label={`Edit ${b.number}`}
                      className="p-1.5 rounded text-on-surface-variant hover:bg-surface-container hover:text-primary"
                    >
                      <Pencil className="w-4 h-4" aria-hidden="true" />
                    </button>
                    <button
                      type="button"
                      onClick={() => handleAskDelete(b)}
                      title="Delete Bus"
                      aria-label={`Delete ${b.number}`}
                      className="p-1.5 rounded text-on-surface-variant hover:bg-error-container hover:text-error"
                    >
                      <Trash2 className="w-4 h-4" aria-hidden="true" />
                    </button>
                  </div>
                </footer>
              </article>
            );
          })
        )}
      </section>

      {/* Add / Edit Bus Modal */}
      <Modal
        open={formOpen}
        onClose={() => setFormOpen(false)}
        title={editingBus ? `Edit ${editingBus.number}` : 'Add New Bus'}
        subtitle="Configure vehicle registration and Bus App device pairing."
      >
        <form onSubmit={handleSave} className="flex flex-col gap-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block font-label text-label-md text-on-surface mb-1">
                Bus Number *
              </label>
              <input
                type="text"
                required
                value={formState.number}
                onChange={(e) => setFormState((p) => ({ ...p, number: e.target.value }))}
                placeholder="Bus 09"
                className="w-full rounded border border-outline-variant px-3 py-2 text-body-md"
              />
            </div>
            <div>
              <label className="block font-label text-label-md text-on-surface mb-1">
                Registration Number *
              </label>
              <input
                type="text"
                required
                value={formState.reg}
                onChange={(e) => setFormState((p) => ({ ...p, reg: e.target.value }))}
                placeholder="KA-01-SB-9012"
                className="w-full rounded border border-outline-variant px-3 py-2 font-mono text-mono-sm"
              />
            </div>
          </div>
          <div>
            <label className="block font-label text-label-md text-on-surface mb-1">
              Assigned School
            </label>
            <input
              type="text"
              readOnly
              value={`${schoolProfile.name} (${schoolProfile.school_id})`}
              className="w-full rounded border border-outline-variant px-3 py-2 text-body-md bg-surface-container-low text-on-surface-variant"
            />
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block font-label text-label-md text-on-surface mb-1">
                Bus App Device ID *
              </label>
              <input
                type="text"
                required
                value={formState.device}
                onChange={(e) => setFormState((p) => ({ ...p, device: e.target.value }))}
                placeholder="BUS-APP-DEV-09"
                className="w-full rounded border border-outline-variant px-3 py-2 font-mono text-mono-sm"
              />
            </div>
            <div>
              <label className="block font-label text-label-md text-on-surface mb-1">
                Seat Capacity *
              </label>
              <input
                type="number"
                min={1}
                max={80}
                required
                value={formState.capacity}
                onChange={(e) =>
                  setFormState((p) => ({ ...p, capacity: Number(e.target.value) || 36 }))
                }
                className="w-full rounded border border-outline-variant px-3 py-2 text-body-md tabular-nums"
              />
            </div>
          </div>
          <div>
            <label className="block font-label text-label-md text-on-surface mb-1">
              Fleet Status
            </label>
            <select
              value={formState.status}
              onChange={(e) =>
                setFormState((p) => ({ ...p, status: e.target.value as BusStatus }))
              }
              className="w-full rounded border border-outline-variant px-3 py-2 text-body-md bg-surface"
            >
              <option value="Online">Online</option>
              <option value="Inactive">Inactive</option>
              <option value="Offline">Offline</option>
            </select>
          </div>
          {formError && (
            <p className="p-2.5 rounded bg-error-container text-on-error-container text-body-sm">
              {formError}
            </p>
          )}
          <div className="flex items-center justify-end gap-2 pt-3 border-t border-outline-variant">
            <button
              type="button"
              onClick={() => setFormOpen(false)}
              className="px-4 py-2 rounded bg-surface border border-outline-variant font-label text-label-lg"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-4 py-2 rounded bg-primary text-on-primary font-label text-label-lg hover:bg-primary-navy"
            >
              Save Bus
            </button>
          </div>
        </form>
      </Modal>

      {/* Delete Bus Confirmation */}
      <Modal
        open={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        title={
          deleteBlockedReason
            ? `Cannot Delete ${deleteTarget?.number}`
            : `Delete ${deleteTarget?.number}?`
        }
        maxWidthClass="max-w-md"
        footer={
          <>
            <button
              type="button"
              onClick={() => setDeleteTarget(null)}
              className="px-4 py-2 rounded bg-surface border border-outline-variant font-label text-label-lg"
            >
              {deleteBlockedReason ? 'Close' : 'Cancel'}
            </button>
            {!deleteBlockedReason && (
              <button
                type="button"
                onClick={handleConfirmDelete}
                className="px-4 py-2 rounded bg-error text-on-error font-label text-label-lg"
              >
                Delete Bus
              </button>
            )}
          </>
        }
      >
        {deleteTarget && (
          <p className="font-body text-body-md text-on-surface-variant">
            {deleteBlockedReason
              ? deleteBlockedReason
              : `Are you sure you want to remove ${deleteTarget.number} (${deleteTarget.reg}) from the fleet? Any assigned students will become Unassigned.`}
          </p>
        )}
      </Modal>
    </div>
  );
};
