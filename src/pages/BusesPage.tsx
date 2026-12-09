import React, { useCallback, useMemo, useState } from 'react';
import {
  Loader2,
  MapPin,
  Navigation,
  Pencil,
  Plus,
  RefreshCw,
  Route,
  Trash2,
  Users,
} from 'lucide-react';
import { Modal } from '../components/Modal';
import { isFeaturePermissionActive } from '../store/featurePolicies';
import { mergeBusTelemetry, useBusTelemetry } from '../store/TelemetryContext';
import { CURRENT_TRANSIT_DATE, useTransit } from '../store/TransitContext';
import { Bus, BusStatus } from '../types/transit';

interface BusStats {
  assigned: number;
  boarded: number;
  tripType: string;
}

interface BusCardProps {
  bus: Bus;
  stats: BusStats;
  etaEnabled: boolean;
  isRefreshingEta: boolean;
  onGetEta: (id: string) => void;
  onLiveLocation: (id: string) => void;
  onStudents: () => void;
  onRoutes: (busNumber: string) => void;
  onTrips: () => void;
  onEdit: (bus: Bus) => void;
  onAskDelete: (bus: Bus) => void;
}

const BusCard = React.memo<BusCardProps>(
  ({
    bus,
    stats,
    etaEnabled,
    isRefreshingEta,
    onGetEta,
    onLiveLocation,
    onStudents,
    onRoutes,
    onTrips,
    onEdit,
    onAskDelete,
  }) => {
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
      <article className="bg-surface border border-outline-variant hover:border-outline transition-colors duration-150 rounded-lg p-gutter-lg flex flex-col justify-between gap-gutter-md h-full">
        <header className="flex items-start justify-between gap-2">
          <div>
            <h3 className="font-title text-title-md text-on-surface">{bus.number}</h3>
            <p className="font-mono text-mono-sm text-on-surface-variant">{bus.reg}</p>
          </div>
          <span
            className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full font-label text-label-md shrink-0 ${badgeCls}`}
          >
            <span className={`w-1.5 h-1.5 rounded-full ${dotCls}`} />
            <span>{bus.status}</span>
          </span>
        </header>

        <div className="flex flex-col gap-2 text-body-sm">
          <p className="font-body text-body-md text-on-surface">{stats.tripType} Trip</p>
          <p className="text-on-surface-variant tabular-nums">
            Boarded / Assigned:{' '}
            <strong className="text-on-surface">
              {stats.boarded} / {stats.assigned}
            </strong>{' '}
            (Cap. {bus.capacity})
          </p>
          <div className="mt-1 flex items-center justify-between gap-2 px-3 py-2 rounded-md bg-surface-container-low border border-outline-variant">
            <div className="flex items-center gap-1.5 min-w-0">
              <span className="text-on-surface-variant font-label text-label-sm">ETA:</span>
              {etaEnabled ? (
                <strong className="font-title text-title-sm text-primary tabular-nums">
                  {bus.etaMinutes !== null ? `${bus.etaMinutes} min` : '—'}
                </strong>
              ) : (
                <span className="font-body text-body-sm text-on-surface-variant truncate">
                  Disabled by Policy
                </span>
              )}
            </div>
            <button
              type="button"
              onClick={() => etaEnabled && onGetEta(bus.id)}
              disabled={!etaEnabled || isRefreshingEta}
              title={
                etaEnabled
                  ? `Refresh ETA for ${bus.number}`
                  : 'ETA display is disabled in Feature Management'
              }
              aria-label={`Refresh ETA for ${bus.number}`}
              className="min-h-11 sm:min-h-0 inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded bg-surface border border-outline-variant hover:border-primary hover:bg-primary-container hover:text-primary font-label text-label-sm text-on-surface active:scale-[0.97] transition-[background-color,border-color,color,transform] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary disabled:opacity-50 disabled:hover:border-outline-variant disabled:hover:bg-surface disabled:hover:text-on-surface"
            >
              <RefreshCw
                className={`w-3.5 h-3.5 ${isRefreshingEta ? 'animate-spin text-primary' : ''}`}
                aria-hidden="true"
              />
              <span>Get ETA</span>
            </button>
          </div>
        </div>

        <footer className="pt-3 border-t border-outline-variant flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-1.5 min-w-0">
            <button
              type="button"
              onClick={() => onLiveLocation(bus.id)}
              title="Live Location"
              aria-label={`Live Location for ${bus.number}`}
              className="min-h-11 min-w-11 sm:min-h-0 sm:min-w-0 inline-flex items-center justify-center p-2 rounded text-on-surface-variant hover:bg-primary-container hover:text-primary active:scale-[0.97] transition-[background-color,color,transform] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
            >
              <MapPin className="w-4 h-4" aria-hidden="true" />
            </button>
            <button
              type="button"
              onClick={onStudents}
              title="Students"
              aria-label={`Students on ${bus.number}`}
              className="min-h-11 min-w-11 sm:min-h-0 sm:min-w-0 inline-flex items-center justify-center p-2 rounded text-on-surface-variant hover:bg-primary-container hover:text-primary active:scale-[0.97] transition-[background-color,color,transform] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
            >
              <Users className="w-4 h-4" aria-hidden="true" />
            </button>
            <button
              type="button"
              onClick={() => onRoutes(bus.number)}
              title={`Routes for ${bus.number}`}
              className="min-h-11 sm:min-h-0 inline-flex items-center gap-1 px-2.5 py-1.5 rounded border border-outline-variant bg-surface hover:border-primary/40 hover:bg-primary-container hover:text-primary font-label text-label-sm text-on-surface whitespace-nowrap active:scale-[0.97] transition-[background-color,border-color,color,transform] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
            >
              <Route className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Routes</span>
            </button>
            <button
              type="button"
              onClick={onTrips}
              title="Trips"
              className="min-h-11 sm:min-h-0 inline-flex items-center gap-1 px-2.5 py-1.5 rounded border border-outline-variant bg-surface hover:border-primary/40 hover:bg-primary-container hover:text-primary font-label text-label-sm text-on-surface whitespace-nowrap active:scale-[0.97] transition-[background-color,border-color,color,transform] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
            >
              <Navigation className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Trips</span>
            </button>
          </div>
          <div className="flex items-center gap-1 shrink-0">
            <button
              type="button"
              onClick={() => onEdit(bus)}
              title="Edit Bus"
              aria-label={`Edit ${bus.number}`}
              className="min-h-11 min-w-11 sm:min-h-0 sm:min-w-0 inline-flex items-center justify-center p-2 rounded text-on-surface-variant hover:bg-surface-container hover:text-primary active:scale-[0.97] transition-[background-color,color,transform] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
            >
              <Pencil className="w-4 h-4" aria-hidden="true" />
            </button>
            <button
              type="button"
              onClick={() => onAskDelete(bus)}
              title="Delete Bus"
              aria-label={`Delete ${bus.number}`}
              className="min-h-11 min-w-11 sm:min-h-0 sm:min-w-0 inline-flex items-center justify-center p-2 rounded text-on-surface-variant hover:bg-error-container hover:text-error active:scale-[0.97] transition-[background-color,color,transform] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
            >
              <Trash2 className="w-4 h-4" aria-hidden="true" />
            </button>
          </div>
        </footer>
      </article>
    );
  }
);
BusCard.displayName = 'BusCard';

export const BusesPage: React.FC = () => {
  const {
    buses,
    students,
    trips,
    attendance,
    schoolProfile,
    featurePolicies,
    saveBus,
    deleteBus,
    navigate,
    setSelectedBusIdForNav,
    setRouteFilterForNav,
  } = useTransit();
  const { telemetryMap, refreshBusEta } = useBusTelemetry();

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

  const liveBuses = useMemo(
    () => buses.map((b) => mergeBusTelemetry(b, telemetryMap)),
    [buses, telemetryMap]
  );

  const [statusFilters, setStatusFilters] = useState<BusStatus[]>([]);

  // Add/Edit Modal
  const [formOpen, setFormOpen] = useState(false);
  const [editingBus, setEditingBus] = useState<Bus | null>(null);
  const [formState, setFormState] = useState({
    number: '',
    reg: '',
    capacity: 36,
    status: 'Offline' as BusStatus,
  });
  const [formError, setFormError] = useState('');
  const [isSaving, setIsSaving] = useState(false);
  const [refreshingEtaId, setRefreshingEtaId] = useState<string | null>(null);

  // Delete Modal
  const [deleteTarget, setDeleteTarget] = useState<Bus | null>(null);
  const [deleteBlockedReason, setDeleteBlockedReason] = useState<string | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);

  const handleGetEta = useCallback(
    (busId: string) => {
      setRefreshingEtaId((curr) => {
        if (curr === busId) return curr;
        refreshBusEta(busId);
        window.setTimeout(() => {
          setRefreshingEtaId((prev) => (prev === busId ? null : prev));
        }, 340);
        return busId;
      });
    },
    [refreshBusEta]
  );

  const handleLiveLocation = useCallback(
    (id: string) => {
      setSelectedBusIdForNav(id);
      navigate('live-tracking');
    },
    [setSelectedBusIdForNav, navigate]
  );

  const handleGoStudents = useCallback(() => {
    navigate('students');
  }, [navigate]);

  const handleGoRoutes = useCallback(
    (busNumber: string) => {
      setRouteFilterForNav({ bus: busNumber });
      navigate('routes');
    },
    [setRouteFilterForNav, navigate]
  );

  const handleGoTrips = useCallback(() => {
    navigate('trips');
  }, [navigate]);

  const counts = useMemo(
    () => ({
      All: liveBuses.length,
      Online: liveBuses.filter((b) => b.status === 'Online').length,
      Inactive: liveBuses.filter((b) => b.status === 'Inactive').length,
      Offline: liveBuses.filter((b) => b.status === 'Offline').length,
    }),
    [liveBuses]
  );

  const busStatsMap = useMemo(() => {
    const map: Record<string, BusStats> = {};
    for (const b of buses) {
      const assigned = students.filter((s) => s.bus === b.number).length;
      const boarded = attendance.filter(
        (a) =>
          a.date === CURRENT_TRANSIT_DATE &&
          a.bus === b.number &&
          a.status === 'Present (Boarded)'
      ).length;
      const activeTrip = trips.find((t) => t.bus === b.number && t.status === 'Active');
      const anyTrip = activeTrip || trips.find((t) => t.bus === b.number);
      map[b.id] = { assigned, boarded, tripType: anyTrip?.type || 'Pickup' };
    }
    return map;
  }, [buses, students, attendance, trips]);

  const visibleBuses = useMemo(
    () =>
      statusFilters.length === 0
        ? liveBuses
        : liveBuses.filter((b) => statusFilters.includes(b.status)),
    [liveBuses, statusFilters]
  );

  const toggleStatusFilter = (status: BusStatus) => {
    setStatusFilters((prev) =>
      prev.includes(status) ? prev.filter((s) => s !== status) : [...prev, status]
    );
  };

  const openAddModal = () => {
    setEditingBus(null);
    setFormError('');
    setIsSaving(false);
    setFormState({
      number: '',
      reg: '',
      capacity: 36,
      status: 'Offline',
    });
    setFormOpen(true);
  };

  const openEditModal = useCallback((b: Bus) => {
    setEditingBus(b);
    setFormError('');
    setIsSaving(false);
    setFormState({
      number: b.number,
      reg: b.reg,
      capacity: b.capacity,
      status: b.status,
    });
    setFormOpen(true);
  }, []);

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    if (isSaving) return;
    setIsSaving(true);
    const res = saveBus({
      id: editingBus?.id,
      ...formState,
    });
    if (!res.ok) {
      setIsSaving(false);
      setFormError(res.error || 'Unable to save bus.');
      return;
    }
    setIsSaving(false);
    setFormOpen(false);
  };

  const handleAskDelete = useCallback(
    (b: Bus) => {
      const activeTrip = trips.find((t) => t.bus === b.number && t.status === 'Active');
      setDeleteTarget(b);
      setIsDeleting(false);
      if (activeTrip) {
        setDeleteBlockedReason(
          `${b.number} currently has an active trip (${activeTrip.name}). End the active trip in the Bus App before deleting.`
        );
      } else {
        setDeleteBlockedReason(null);
      }
    },
    [trips]
  );

  const handleConfirmDelete = () => {
    if (!deleteTarget || isDeleting) return;
    setIsDeleting(true);
    const res = deleteBus(deleteTarget.id);
    if (!res.ok) {
      setIsDeleting(false);
      setDeleteBlockedReason(res.error || 'Cannot delete bus.');
      return;
    }
    setIsDeleting(false);
    setDeleteTarget(null);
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
          className="inline-flex items-center gap-2 px-4 py-2 rounded bg-primary text-on-primary hover:bg-primary-navy active:scale-[0.97] transition-[background-color,transform] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary self-start sm:self-auto"
        >
          <Plus className="w-4 h-4" aria-hidden="true" />
          <span className="font-label text-label-lg">Add New Bus</span>
        </button>
      </section>

      {/* B. Status Filter Buttons (Multi-Selectable) */}
      <section aria-label="Filter buses by status" className="flex flex-wrap items-center gap-2">
        <button
          type="button"
          aria-pressed={statusFilters.length === 0}
          onClick={() => setStatusFilters([])}
          className={`inline-flex items-center gap-2 px-3.5 py-2 rounded-lg border font-label text-label-md active:scale-[0.97] transition-[background-color,border-color,color,transform] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary ${
            statusFilters.length === 0
              ? 'border-primary bg-primary text-on-primary'
              : 'border-outline-variant bg-surface text-on-surface hover:bg-surface-container-low'
          }`}
        >
          <span>All</span>
          <span
            className={`px-1.5 py-0.5 rounded-full text-label-sm tabular-nums ${
              statusFilters.length === 0
                ? 'bg-surface text-primary'
                : 'bg-surface-container text-primary'
            }`}
          >
            {counts.All}
          </span>
        </button>
        {(
          [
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
          const isActive = statusFilters.includes(item.key);
          return (
            <button
              key={item.key}
              type="button"
              aria-pressed={isActive}
              onClick={() => toggleStatusFilter(item.key)}
              className={`inline-flex items-center gap-2 px-3.5 py-2 rounded-lg border font-label text-label-md active:scale-[0.97] transition-[background-color,border-color,color,transform] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary ${
                isActive
                  ? 'border-primary bg-primary text-on-primary'
                  : 'border-outline-variant bg-surface text-on-surface hover:bg-surface-container-low'
              }`}
            >
              <span className={`w-2 h-2 rounded-full ${item.dot}`} />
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
      <section className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-gutter-md items-stretch">
        {visibleBuses.length === 0 ? (
          <div className="col-span-full bg-surface border border-outline-variant rounded-lg p-8 text-center font-body text-body-md text-on-surface-variant">
            No buses match the selected statuses.
          </div>
        ) : (
          visibleBuses.map((b) => (
            <BusCard
              key={b.id}
              bus={b}
              stats={busStatsMap[b.id] ?? { assigned: 0, boarded: 0, tripType: 'Pickup' }}
              etaEnabled={etaEnabled}
              isRefreshingEta={refreshingEtaId === b.id}
              onGetEta={handleGetEta}
              onLiveLocation={handleLiveLocation}
              onStudents={handleGoStudents}
              onRoutes={handleGoRoutes}
              onTrips={handleGoTrips}
              onEdit={openEditModal}
              onAskDelete={handleAskDelete}
            />
          ))
        )}
      </section>

      {/* Add / Edit Bus Modal */}
      <Modal
        open={formOpen}
        onClose={() => setFormOpen(false)}
        title={editingBus ? `Edit ${editingBus.number}` : 'Add New Bus'}
        subtitle="Configure vehicle registration, seat capacity, and fleet status."
      >
        <form onSubmit={handleSave} className="flex flex-col gap-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label htmlFor="bus-num" className="block font-label text-label-md text-on-surface mb-1">
                Bus Number *
              </label>
              <input
                id="bus-num"
                type="text"
                required
                value={formState.number}
                onChange={(e) => {
                  setFormError('');
                  setFormState((p) => ({ ...p, number: e.target.value }));
                }}
                placeholder="Bus 09"
                className="w-full rounded border border-outline-variant px-3 py-2 text-body-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
              />
            </div>
            <div>
              <label htmlFor="bus-reg" className="block font-label text-label-md text-on-surface mb-1">
                Registration Number *
              </label>
              <input
                id="bus-reg"
                type="text"
                required
                value={formState.reg}
                onChange={(e) => {
                  setFormError('');
                  setFormState((p) => ({ ...p, reg: e.target.value }));
                }}
                placeholder="KA-01-SB-9012"
                className="w-full rounded border border-outline-variant px-3 py-2 font-mono text-mono-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
              />
            </div>
          </div>
          <div>
            <label htmlFor="bus-school" className="block font-label text-label-md text-on-surface mb-1">
              Assigned School
            </label>
            <input
              id="bus-school"
              type="text"
              readOnly
              value={`${schoolProfile.name} (${schoolProfile.school_id})`}
              className="w-full rounded border border-outline-variant px-3 py-2 text-body-md bg-surface-container-low text-on-surface-variant focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
            />
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label htmlFor="bus-cap" className="block font-label text-label-md text-on-surface mb-1">
                Seat Capacity *
              </label>
              <input
                id="bus-cap"
                type="number"
                min={1}
                max={80}
                required
                value={formState.capacity}
                onChange={(e) =>
                  setFormState((p) => ({ ...p, capacity: Number(e.target.value) || 36 }))
                }
                className="w-full rounded border border-outline-variant px-3 py-2 text-body-md tabular-nums focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
              />
            </div>
            <div>
              <label htmlFor="bus-status" className="block font-label text-label-md text-on-surface mb-1">
                Fleet Status
              </label>
              <select
                id="bus-status"
                value={formState.status}
                onChange={(e) =>
                  setFormState((p) => ({ ...p, status: e.target.value as BusStatus }))
                }
                className="w-full rounded border border-outline-variant px-3 py-2 text-body-md bg-surface focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
              >
                <option value="Online">Online</option>
                <option value="Inactive">Inactive</option>
                <option value="Offline">Offline</option>
              </select>
            </div>
          </div>
          {formError && (
            <p role="alert" className="p-2.5 rounded bg-error-container text-on-error-container text-body-sm">
              {formError}
            </p>
          )}
          <div className="flex items-center justify-end gap-2 pt-3 border-t border-outline-variant">
            <button
              type="button"
              onClick={() => setFormOpen(false)}
              className="px-4 py-2 rounded bg-surface border border-outline-variant font-label text-label-lg active:scale-[0.97] transition-[background-color,transform] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={isSaving}
              className="inline-flex items-center gap-2 px-4 py-2 rounded bg-primary text-on-primary font-label text-label-lg hover:bg-primary-navy active:scale-[0.97] transition-[background-color,transform] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary disabled:opacity-50"
            >
              {isSaving && <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />}
              <span>{isSaving ? 'Saving...' : 'Save Bus'}</span>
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
              className="px-4 py-2 rounded bg-surface border border-outline-variant font-label text-label-lg active:scale-[0.97] transition-[background-color,transform] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
            >
              {deleteBlockedReason ? 'Close' : 'Cancel'}
            </button>
            {!deleteBlockedReason && (
              <button
                type="button"
                disabled={isDeleting}
                onClick={handleConfirmDelete}
                className="inline-flex items-center gap-2 px-4 py-2 rounded bg-error text-on-error font-label text-label-lg active:scale-[0.97] transition-[opacity,transform] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary disabled:opacity-50"
              >
                {isDeleting && <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />}
                <span>{isDeleting ? 'Deleting...' : 'Delete Bus'}</span>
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
