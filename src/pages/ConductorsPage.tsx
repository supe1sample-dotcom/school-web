import React, { useCallback, useDeferredValue, useMemo, useState } from 'react';
import { KeyRound, Loader2, Pencil, Plus, Power } from 'lucide-react';
import { LongPressButton } from '../components/LongPressButton';
import { Modal } from '../components/Modal';
import { MultiSelect } from '../components/MultiSelect';
import { useTransit } from '../store/TransitContext';
import { Conductor } from '../types/transit';

interface ConductorRowProps {
  conductor: Conductor;
  currentTrip: string;
  onEdit: (c: Conductor) => void;
  onResetPassword: (id: string) => void;
  onToggleStatus: (id: string) => void;
}

const ConductorRow = React.memo<ConductorRowProps>(
  ({ conductor: c, currentTrip, onEdit, onResetPassword, onToggleStatus }) => {
    const isActive = c.status === 'Active';
    return (
      <tr className="table-row-hover hover:bg-surface-container-low transition-colors">
        <td className="px-3 py-3 font-mono text-mono-sm tabular-nums whitespace-nowrap">{c.id}</td>
        <td className="px-3 py-3 font-title text-title-sm text-on-surface">{c.name}</td>
        <td className="px-3 py-3 text-on-surface-variant tabular-nums whitespace-nowrap">
          {c.phone}
        </td>
        <td className="px-3 py-3">
          <span className="px-2 py-0.5 rounded-full bg-primary-container text-on-primary-container font-label text-label-md whitespace-nowrap">
            {c.bus}
          </span>
        </td>
        <td className="px-3 py-3 text-on-surface-variant">{currentTrip}</td>
        <td className="px-3 py-3">
          <span
            className={`px-2.5 py-0.5 rounded-full font-label text-label-md ${
              isActive
                ? 'bg-success-container text-on-success-container'
                : 'bg-offline-container text-on-offline-container'
            }`}
          >
            {c.status}
          </span>
        </td>
        <td className="px-3 py-3 text-right whitespace-nowrap">
          <div className="inline-flex items-center gap-1.5 justify-end">
            <button
              type="button"
              onClick={() => onEdit(c)}
              title="Edit"
              aria-label={`Edit ${c.name}`}
              className="min-h-11 min-w-11 sm:min-h-0 sm:min-w-0 inline-flex items-center justify-center p-2 rounded hover:bg-surface-container text-on-surface-variant hover:text-primary active:scale-[0.97] transition-[background-color,color,transform] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
            >
              <Pencil className="w-4 h-4" aria-hidden="true" />
            </button>
            <LongPressButton
              durationMs={2500}
              onLongPress={() => onResetPassword(c.id)}
              title="Hold for 2.5s to reset password"
              ariaLabel={`Hold 2.5s to reset password for ${c.name}`}
              fillClassName="bg-primary/20"
              className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded border border-outline-variant bg-surface text-on-surface-variant hover:border-primary/50 hover:text-primary font-label text-label-sm"
            >
              <KeyRound className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Reset</span>
            </LongPressButton>
            <LongPressButton
              durationMs={2500}
              onLongPress={() => onToggleStatus(c.id)}
              title={
                isActive ? 'Hold for 2.5s to disable account' : 'Hold for 2.5s to enable account'
              }
              ariaLabel={`Hold 2.5s to ${isActive ? 'disable' : 'enable'} account for ${c.name}`}
              fillClassName={isActive ? 'bg-warning/25' : 'bg-success/25'}
              className={`inline-flex items-center gap-1 px-2.5 py-1.5 rounded border font-label text-label-sm ${
                isActive
                  ? 'border-outline-variant bg-surface text-on-surface-variant hover:border-warning/60 hover:text-warning'
                  : 'border-success/40 bg-success-container/40 text-on-success-container hover:border-success'
              }`}
            >
              <Power className="w-3.5 h-3.5" aria-hidden="true" />
              <span>{isActive ? 'Disable' : 'Enable'}</span>
            </LongPressButton>
          </div>
        </td>
      </tr>
    );
  }
);
ConductorRow.displayName = 'ConductorRow';

export const ConductorsPage: React.FC = () => {
  const {
    conductors,
    buses,
    trips,
    saveConductor,
    toggleConductorStatus,
    resetConductorPassword,
  } = useTransit();

  const [searchQuery, setSearchQuery] = useState('');
  const deferredSearchQuery = useDeferredValue(searchQuery);
  const [statusFilters, setStatusFilters] = useState<string[]>([]);
  const [busFilters, setBusFilters] = useState<string[]>([]);

  // Add/Edit Modal
  const [formOpen, setFormOpen] = useState(false);
  const [editingConductor, setEditingConductor] = useState<Conductor | null>(null);
  const [formState, setFormState] = useState({ name: '', phone: '', bus: 'Unassigned' });
  const [formError, setFormError] = useState('');
  const [isSaving, setIsSaving] = useState(false);

  const busOptions = useMemo(
    () => Array.from(new Set([...buses.map((b) => b.number), 'Unassigned'])),
    [buses]
  );

  const activeTripByConductor = useMemo(() => {
    const map = new Map<string, string>();
    trips.forEach((t) => {
      if (t.status === 'Active' && !map.has(t.conductor)) {
        map.set(t.conductor, t.name);
      }
    });
    return map;
  }, [trips]);

  const filtered = useMemo(() => {
    const q = deferredSearchQuery.trim().toLowerCase();
    return conductors.filter(
      (c) =>
        (!q ||
          c.name.toLowerCase().includes(q) ||
          c.id.toLowerCase().includes(q) ||
          c.phone.toLowerCase().includes(q)) &&
        (statusFilters.length === 0 || statusFilters.includes(c.status)) &&
        (busFilters.length === 0 || busFilters.includes(c.bus))
    );
  }, [conductors, deferredSearchQuery, statusFilters, busFilters]);

  const openAddModal = () => {
    setEditingConductor(null);
    setFormError('');
    setIsSaving(false);
    setFormState({ name: '', phone: '', bus: 'Unassigned' });
    setFormOpen(true);
  };

  const openEditModal = useCallback((c: Conductor) => {
    setEditingConductor(c);
    setFormError('');
    setIsSaving(false);
    setFormState({ name: c.name, phone: c.phone, bus: c.bus });
    setFormOpen(true);
  }, []);

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    if (isSaving) return;
    setIsSaving(true);
    const res = saveConductor({
      id: editingConductor?.id,
      ...formState,
    });
    if (!res.ok) {
      setIsSaving(false);
      setFormError(res.error || 'Unable to save conductor.');
      return;
    }
    setIsSaving(false);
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
          className="inline-flex items-center gap-2 px-4 py-2 rounded bg-primary text-on-primary font-label text-label-lg hover:bg-primary-navy active:scale-[0.97] transition-[background-color,transform] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary self-start sm:self-auto"
        >
          <Plus className="w-4 h-4" aria-hidden="true" />
          <span>Add Conductor</span>
        </button>
      </section>

      {/* Filters */}
      <section className="bg-surface border border-outline-variant rounded-lg p-gutter-md grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 items-end">
        <div className="lg:col-span-2">
          <label
            htmlFor="cond-search"
            className="block font-label text-label-md text-on-surface-variant mb-1"
          >
            Search Conductor
          </label>
          <input
            id="cond-search"
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search name, ID, or phone..."
            className="w-full rounded border border-outline-variant px-3 py-2 text-body-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
          />
        </div>
        <div>
          <label
            htmlFor="cond-filter-bus"
            className="block font-label text-label-md text-on-surface-variant mb-1"
          >
            Assigned Bus
          </label>
          <MultiSelect
            id="cond-filter-bus"
            options={busOptions}
            selected={busFilters}
            onChange={setBusFilters}
            placeholder="All Buses"
          />
        </div>
        <div>
          <label
            htmlFor="cond-filter-status"
            className="block font-label text-label-md text-on-surface-variant mb-1"
          >
            Account Status
          </label>
          <MultiSelect
            id="cond-filter-status"
            options={['Active', 'Disabled']}
            selected={statusFilters}
            onChange={setStatusFilters}
            placeholder="All Account Statuses"
          />
        </div>
      </section>

      {/* Conductors Table */}
      <section className="bg-surface border border-outline-variant rounded-lg overflow-hidden">
        <div className="overflow-auto max-h-[65vh]">
          <table className="w-full text-left border-collapse min-w-[780px]">
            <thead className="sticky top-0 z-10 bg-surface-container-low border-b border-outline-variant shadow-[inset_0_-1px_0_var(--color-outline-variant)]">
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
            <tbody className="divide-y divide-outline-variant text-body-sm">
              {filtered.length === 0 ? (
                <tr>
                  <td colSpan={7} className="px-4 py-8 text-center text-on-surface-variant">
                    No conductors match your search.
                  </td>
                </tr>
              ) : (
                filtered.map((c) => (
                  <ConductorRow
                    key={c.id}
                    conductor={c}
                    currentTrip={activeTripByConductor.get(c.name) ?? 'None'}
                    onEdit={openEditModal}
                    onResetPassword={resetConductorPassword}
                    onToggleStatus={toggleConductorStatus}
                  />
                ))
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
        subtitle="Configure conductor credentials and bus assignment."
        maxWidthClass="max-w-md"
      >
        <form onSubmit={handleSave} className="flex flex-col gap-4">
          <div>
            <label className="block font-label text-label-md text-on-surface mb-1">
              Full Name *
            </label>
            <input
              type="text"
              required
              value={formState.name}
              onChange={(e) => setFormState((p) => ({ ...p, name: e.target.value }))}
              placeholder="Marcus Vance"
              className="w-full rounded border border-outline-variant px-3 py-2 text-body-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
            />
          </div>
          <div>
            <label className="block font-label text-label-md text-on-surface mb-1">
              Phone Number *
            </label>
            <input
              type="tel"
              required
              value={formState.phone}
              onChange={(e) => setFormState((p) => ({ ...p, phone: e.target.value }))}
              placeholder="+1 555-0201"
              className="w-full rounded border border-outline-variant px-3 py-2 text-body-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
            />
          </div>
          <div>
            <label className="block font-label text-label-md text-on-surface mb-1">
              Assigned Bus
            </label>
            <select
              value={formState.bus}
              onChange={(e) => setFormState((p) => ({ ...p, bus: e.target.value }))}
              className="w-full rounded border border-outline-variant px-3 py-2 bg-surface text-body-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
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
          <div className="flex items-center justify-end gap-2 pt-3 border-t border-outline-variant">
            <button
              type="button"
              onClick={() => setFormOpen(false)}
              className="px-4 py-2 rounded bg-surface border border-outline-variant font-label text-label-lg text-on-surface hover:bg-surface-container-low active:scale-[0.97] transition-[background-color,transform] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={isSaving}
              className="inline-flex items-center gap-2 px-4 py-2 rounded bg-primary text-on-primary font-label text-label-lg hover:bg-primary-navy active:scale-[0.97] transition-[background-color,transform] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary disabled:opacity-50"
            >
              {isSaving && <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />}
              <span>{isSaving ? 'Saving...' : 'Save Conductor'}</span>
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
};
