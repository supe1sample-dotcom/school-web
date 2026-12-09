import React, { useMemo, useState } from 'react';
import {
  Eye,
  KeyRound,
  Pencil,
  Plus,
  Power,
  Route,
  ShieldCheck,
  UserCheck,
} from 'lucide-react';
import { Modal } from '../components/Modal';
import { useTransit } from '../store/TransitContext';
import { Conductor } from '../types/transit';

export const ConductorsPage: React.FC = () => {
  const {
    conductors,
    buses,
    trips,
    saveConductor,
    toggleConductorStatus,
    resetConductorPassword,
    navigate,
  } = useTransit();

  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<'' | 'Active' | 'Disabled'>('');

  // Add/Edit Modal
  const [formOpen, setFormOpen] = useState(false);
  const [editingConductor, setEditingConductor] = useState<Conductor | null>(null);
  const [formState, setFormState] = useState({ name: '', phone: '', bus: 'Unassigned' });
  const [formError, setFormError] = useState('');

  // Details Modal
  const [detailTarget, setDetailTarget] = useState<Conductor | null>(null);

  const busOptions = useMemo(
    () => Array.from(new Set([...buses.map((b) => b.number), 'Unassigned'])),
    [buses]
  );

  const getCurrentTripForConductor = (c: Conductor) => {
    const activeTrip = trips.find(
      (t) => t.conductor === c.name && t.status === 'Active'
    );
    return activeTrip ? activeTrip.name : 'None';
  };

  const onActiveTripCount = useMemo(() => {
    return conductors.filter((c) =>
      trips.some((t) => t.conductor === c.name && t.status === 'Active')
    ).length;
  }, [conductors, trips]);

  const filtered = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return conductors.filter(
      (c) =>
        (!q ||
          c.name.toLowerCase().includes(q) ||
          c.id.toLowerCase().includes(q) ||
          c.phone.toLowerCase().includes(q)) &&
        (!statusFilter || c.status === statusFilter)
    );
  }, [conductors, searchQuery, statusFilter]);

  const openAddModal = () => {
    setEditingConductor(null);
    setFormError('');
    setFormState({ name: '', phone: '', bus: 'Unassigned' });
    setFormOpen(true);
  };

  const openEditModal = (c: Conductor) => {
    setEditingConductor(c);
    setFormError('');
    setFormState({ name: c.name, phone: c.phone, bus: c.bus });
    setFormOpen(true);
  };

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    const res = saveConductor({
      id: editingConductor?.id,
      ...formState,
    });
    if (!res.ok) {
      setFormError(res.error || 'Unable to save conductor.');
      return;
    }
    setFormOpen(false);
  };

  return (
    <div className="p-gutter-md lg:p-gutter-lg flex flex-col gap-section max-w-7xl w-full mx-auto">
      {/* Header */}
      <section className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="font-headline text-headline-lg text-on-surface">
            Conductor Management
          </h1>
          <p className="font-body text-body-md text-on-surface-variant mt-1">
            Manage bus conductors, Bus App credentials, bus assignments, and trip history.
          </p>
        </div>
        <button
          type="button"
          onClick={openAddModal}
          className="inline-flex items-center gap-2 px-4 py-2 rounded bg-primary text-on-primary font-label text-label-lg hover:bg-primary-navy transition-colors self-start sm:self-auto"
        >
          <Plus className="w-4 h-4" aria-hidden="true" />
          <span>Add Conductor</span>
        </button>
      </section>

      {/* Summary KPI Cards */}
      <section className="grid grid-cols-1 sm:grid-cols-3 gap-gutter-md">
        <article className="bg-surface border border-outline-variant rounded-lg p-gutter-md flex items-center justify-between">
          <div>
            <span className="font-label text-label-md text-on-surface-variant">
              Total Conductors
            </span>
            <p className="font-headline text-headline-md text-on-surface tabular-nums mt-0.5">
              {conductors.length}
            </p>
          </div>
          <div className="w-9 h-9 rounded bg-primary-container text-primary flex items-center justify-center">
            <UserCheck className="w-4 h-4" aria-hidden="true" />
          </div>
        </article>
        <article className="bg-surface border border-outline-variant rounded-lg p-gutter-md flex items-center justify-between">
          <div>
            <span className="font-label text-label-md text-on-surface-variant">
              Active Accounts
            </span>
            <p className="font-headline text-headline-md text-on-success-container tabular-nums mt-0.5">
              {conductors.filter((c) => c.status === 'Active').length}
            </p>
          </div>
          <div className="w-9 h-9 rounded bg-success-container text-on-success-container flex items-center justify-center">
            <ShieldCheck className="w-4 h-4" aria-hidden="true" />
          </div>
        </article>
        <article className="bg-surface border border-outline-variant rounded-lg p-gutter-md flex items-center justify-between">
          <div>
            <span className="font-label text-label-md text-on-surface-variant">On Active Trip</span>
            <p className="font-headline text-headline-md text-on-surface tabular-nums mt-0.5">
              {onActiveTripCount}
            </p>
          </div>
          <div className="w-9 h-9 rounded bg-secondary-container text-secondary flex items-center justify-center">
            <Route className="w-4 h-4" aria-hidden="true" />
          </div>
        </article>
      </section>

      {/* Filters */}
      <section className="bg-surface border border-outline-variant rounded-lg p-gutter-md flex flex-wrap items-center justify-between gap-3">
        <input
          type="text"
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          placeholder="Search conductor name, ID, or phone..."
          className="w-full sm:w-80 rounded border border-outline-variant px-3 py-2 text-body-md"
        />
        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value as '' | 'Active' | 'Disabled')}
          className="rounded border border-outline-variant px-3 py-2 text-body-md bg-surface"
        >
          <option value="">All Account Statuses</option>
          <option value="Active">Active</option>
          <option value="Disabled">Disabled</option>
        </select>
      </section>

      {/* Conductors Table */}
      <section className="bg-surface border border-outline-variant rounded-lg overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse min-w-[780px]">
            <thead className="bg-surface-container-low border-b border-outline-variant">
              <tr>
                <th className="px-3 py-3 font-label text-label-md text-on-surface-variant whitespace-nowrap">
                  Conductor ID
                </th>
                <th className="px-3 py-3 font-label text-label-md text-on-surface-variant whitespace-nowrap">
                  Name
                </th>
                <th className="px-3 py-3 font-label text-label-md text-on-surface-variant whitespace-nowrap">
                  Contact
                </th>
                <th className="px-3 py-3 font-label text-label-md text-on-surface-variant whitespace-nowrap">
                  Assigned Bus
                </th>
                <th className="px-3 py-3 font-label text-label-md text-on-surface-variant whitespace-nowrap">
                  Current Trip
                </th>
                <th className="px-3 py-3 font-label text-label-md text-on-surface-variant whitespace-nowrap">
                  Account
                </th>
                <th className="px-3 py-3 font-label text-label-md text-on-surface-variant text-right whitespace-nowrap">
                  Actions
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-outline-variant">
              {filtered.length === 0 ? (
                <tr>
                  <td colSpan={7} className="px-4 py-8 text-center text-body-sm text-on-surface-variant">
                    No conductors match your search criteria.
                  </td>
                </tr>
              ) : (
                filtered.map((c) => {
                  const currentTrip = getCurrentTripForConductor(c);
                  return (
                    <tr key={c.id} className="hover:bg-surface-container-low transition-colors">
                      <td className="px-3 py-3 font-mono text-mono-sm tabular-nums whitespace-nowrap">
                        {c.id}
                      </td>
                      <td className="px-3 py-3 font-title text-title-sm">{c.name}</td>
                      <td className="px-3 py-3 text-body-sm tabular-nums whitespace-nowrap">
                        {c.phone}
                      </td>
                      <td className="px-3 py-3">
                        <span className="px-2 py-0.5 rounded-full bg-primary-container text-on-primary-container font-label text-label-md whitespace-nowrap">
                          {c.bus}
                        </span>
                      </td>
                      <td className="px-3 py-3 text-body-sm text-on-surface-variant">
                        {currentTrip}
                      </td>
                      <td className="px-3 py-3">
                        {c.status === 'Active' ? (
                          <span className="px-2.5 py-0.5 rounded-full bg-success-container text-on-success-container font-label text-label-md">
                            Active
                          </span>
                        ) : (
                          <span className="px-2.5 py-0.5 rounded-full bg-offline-container text-on-offline-container font-label text-label-md">
                            Disabled
                          </span>
                        )}
                      </td>
                      <td className="px-3 py-3 text-right whitespace-nowrap">
                        <div className="inline-flex items-center gap-1">
                          <button
                            type="button"
                            onClick={() => setDetailTarget(c)}
                            title="Details & History"
                            aria-label={`Details and History for ${c.name}`}
                            className="p-1.5 rounded hover:bg-surface-container text-on-surface-variant hover:text-primary"
                          >
                            <Eye className="w-4 h-4" aria-hidden="true" />
                          </button>
                          <button
                            type="button"
                            onClick={() => navigate('trips')}
                            title="View Trips"
                            aria-label={`View Trips for ${c.name}`}
                            className="p-1.5 rounded hover:bg-surface-container text-on-surface-variant hover:text-primary"
                          >
                            <Route className="w-4 h-4" aria-hidden="true" />
                          </button>
                          <button
                            type="button"
                            onClick={() => openEditModal(c)}
                            title="Edit"
                            aria-label={`Edit ${c.name}`}
                            className="p-1.5 rounded hover:bg-surface-container text-on-surface-variant hover:text-primary"
                          >
                            <Pencil className="w-4 h-4" aria-hidden="true" />
                          </button>
                          <button
                            type="button"
                            onClick={() => resetConductorPassword(c.id)}
                            title="Reset Password"
                            aria-label={`Reset Password for ${c.name}`}
                            className="p-1.5 rounded hover:bg-surface-container text-on-surface-variant hover:text-primary"
                          >
                            <KeyRound className="w-4 h-4" aria-hidden="true" />
                          </button>
                          <button
                            type="button"
                            onClick={() => toggleConductorStatus(c.id)}
                            title="Enable/Disable Account"
                            aria-label={`Toggle Account for ${c.name}`}
                            className="p-1.5 rounded hover:bg-surface-container text-on-surface-variant hover:text-warning"
                          >
                            <Power className="w-4 h-4" aria-hidden="true" />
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

      {/* Add / Edit Conductor Modal */}
      <Modal
        open={formOpen}
        onClose={() => setFormOpen(false)}
        title={editingConductor ? `Edit ${editingConductor.name}` : 'Add Conductor'}
        maxWidthClass="max-w-md"
      >
        <form onSubmit={handleSave} className="flex flex-col gap-4">
          <div>
            <label className="block font-label text-label-md mb-1">Full Name *</label>
            <input
              type="text"
              required
              value={formState.name}
              onChange={(e) => setFormState((p) => ({ ...p, name: e.target.value }))}
              className="w-full rounded border border-outline-variant px-3 py-2 text-body-md"
            />
          </div>
          <div>
            <label className="block font-label text-label-md mb-1">Phone Number *</label>
            <input
              type="tel"
              required
              value={formState.phone}
              onChange={(e) => setFormState((p) => ({ ...p, phone: e.target.value }))}
              className="w-full rounded border border-outline-variant px-3 py-2 text-body-md"
            />
          </div>
          <div>
            <label className="block font-label text-label-md mb-1">Assigned Bus</label>
            <select
              value={formState.bus}
              onChange={(e) => setFormState((p) => ({ ...p, bus: e.target.value }))}
              className="w-full rounded border border-outline-variant px-3 py-2 text-body-md bg-surface"
            >
              {busOptions.map((b) => (
                <option key={b} value={b}>
                  {b}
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
              onClick={() => setFormOpen(false)}
              className="px-4 py-2 rounded bg-surface border border-outline-variant font-label text-label-lg"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-4 py-2 rounded bg-primary text-on-primary font-label text-label-lg"
            >
              Save Conductor
            </button>
          </div>
        </form>
      </Modal>

      {/* Conductor Details & History Modal */}
      <Modal
        open={Boolean(detailTarget)}
        onClose={() => setDetailTarget(null)}
        title={detailTarget ? `${detailTarget.name} (${detailTarget.id})` : ''}
        footer={
          <button
            type="button"
            onClick={() => setDetailTarget(null)}
            className="px-4 py-2 rounded bg-surface border border-outline-variant font-label text-label-lg"
          >
            Close
          </button>
        }
      >
        {detailTarget && (
          <div className="flex flex-col gap-4 text-body-sm">
            <div className="grid grid-cols-2 gap-3">
              <div className="p-3 rounded bg-surface-container-low border border-outline-variant">
                <span className="text-on-surface-variant block">Contact</span>
                <strong>{detailTarget.phone}</strong>
              </div>
              <div className="p-3 rounded bg-surface-container-low border border-outline-variant">
                <span className="text-on-surface-variant block">Assigned Bus</span>
                <strong>{detailTarget.bus}</strong>
              </div>
              <div className="p-3 rounded bg-surface-container-low border border-outline-variant">
                <span className="text-on-surface-variant block">Current Trip</span>
                <strong>{getCurrentTripForConductor(detailTarget)}</strong>
              </div>
              <div className="p-3 rounded bg-surface-container-low border border-outline-variant">
                <span className="text-on-surface-variant block">Account Status</span>
                <strong>{detailTarget.status}</strong>
              </div>
            </div>
            <div>
              <h3 className="font-title text-title-sm mb-2">Previous Trip History</h3>
              <ul className="divide-y divide-outline-variant border border-outline-variant rounded">
                {detailTarget.history.map((h, i) => (
                  <li key={i} className="px-3 py-2 text-body-sm">
                    {h}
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
