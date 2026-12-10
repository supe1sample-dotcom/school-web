import React, { useDeferredValue, useMemo, useState } from 'react';
import { Edit2, RotateCcw, Search, SlidersHorizontal } from 'lucide-react';
import { ENTITY_TYPE_LABELS } from '../store/featurePolicies';
import { IndividualEntityType, IndividualSettingChangeRow } from '../types/transit';
import { Modal } from './Modal';
import { MultiSelect } from './MultiSelect';

interface IndividualChangesTableProps {
  rows: IndividualSettingChangeRow[];
  onEditIndividual: (entityType: IndividualEntityType, entityId: string) => void;
  onResetPermission: (
    entityType: IndividualEntityType,
    entityId: string,
    permissionKey: string
  ) => void;
}

export const IndividualChangesTable: React.FC<IndividualChangesTableProps> = ({
  rows,
  onEditIndividual,
  onResetPermission,
}) => {
  const [searchQuery, setSearchQuery] = useState('');
  const deferredSearch = useDeferredValue(searchQuery);
  const [entityTypeFilter, setEntityTypeFilter] = useState<string[]>([]);
  const [settingFilter, setSettingFilter] = useState<string[]>([]);
  const [pendingResetRow, setPendingResetRow] = useState<IndividualSettingChangeRow | null>(null);

  const entityTypeOptions = useMemo(
    () => [
      { value: 'student', label: ENTITY_TYPE_LABELS.student },
      { value: 'conductor', label: ENTITY_TYPE_LABELS.conductor },
      { value: 'fleetManager', label: ENTITY_TYPE_LABELS.fleetManager },
    ],
    []
  );

  const settingOptions = useMemo(() => {
    const unique = Array.from(new Set(rows.map((r) => r.settingLabel))).sort((a, b) =>
      a.localeCompare(b)
    );
    return unique;
  }, [rows]);

  const filteredRows = useMemo(() => {
    const q = deferredSearch.trim().toLowerCase();
    return rows.filter((row) => {
      if (
        q &&
        !row.entityName.toLowerCase().includes(q) &&
        !row.entitySecondaryId.toLowerCase().includes(q)
      ) {
        return false;
      }
      if (entityTypeFilter.length > 0 && !entityTypeFilter.includes(row.entityType)) {
        return false;
      }
      if (settingFilter.length > 0 && !settingFilter.includes(row.settingLabel)) {
        return false;
      }
      return true;
    });
  }, [rows, deferredSearch, entityTypeFilter, settingFilter]);

  const hasActiveFilters =
    searchQuery.trim().length > 0 || entityTypeFilter.length > 0 || settingFilter.length > 0;

  const clearFilters = () => {
    setSearchQuery('');
    setEntityTypeFilter([]);
    setSettingFilter([]);
  };

  return (
    <section
      aria-label="Individual Settings Changes"
      className="bg-surface border border-outline-variant rounded-lg overflow-hidden flex flex-col"
    >
      {/* Header + Filters */}
      <div className="px-gutter-lg py-4 border-b border-outline-variant bg-surface-container-low flex flex-col gap-3">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div>
            <h2 className="font-headline text-headline-md text-on-surface">
              Individual Settings Changes
            </h2>
            <p className="font-body text-body-sm text-on-surface-variant mt-0.5">
              All saved individual permissions that differ from global defaults across students, conductors, and fleet managers.
            </p>
          </div>
          <span className="font-mono text-mono-sm tabular-nums text-on-surface-variant shrink-0">
            {filteredRows.length} of {rows.length}{' '}
            {rows.length === 1 ? 'override' : 'overrides'}
          </span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-12 gap-2.5 items-center">
          <div className="md:col-span-5 relative">
            <Search
              className="w-4 h-4 text-on-surface-variant absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
              aria-hidden="true"
            />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search by individual name..."
              aria-label="Search individual settings changes by name"
              className="w-full min-h-11 sm:min-h-0 pl-9 pr-3 py-2 rounded border border-outline-variant bg-surface text-body-sm text-on-surface placeholder:text-on-surface-variant focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:border-primary"
            />
          </div>

          <div className="md:col-span-3">
            <MultiSelect
              id="changes-table-entity-filter"
              options={entityTypeOptions}
              selected={entityTypeFilter}
              onChange={setEntityTypeFilter}
              placeholder="All Entity Types"
            />
          </div>

          <div className="md:col-span-3">
            <MultiSelect
              id="changes-table-setting-filter"
              options={settingOptions}
              selected={settingFilter}
              onChange={setSettingFilter}
              placeholder="All Settings"
            />
          </div>

          <div className="md:col-span-1 flex justify-end">
            {hasActiveFilters && (
              <button
                type="button"
                onClick={clearFilters}
                className="min-h-11 sm:min-h-0 px-3 py-2 rounded border border-outline-variant bg-surface font-label text-label-md text-on-surface-variant hover:text-on-surface hover:bg-surface-container active:scale-[0.97] transition-[background-color,color,transform] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
              >
                Clear
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Table */}
      <div className="overflow-x-auto max-h-[420px] overflow-y-auto">
        <table className="w-full border-collapse text-left">
          <thead className="sticky top-0 z-10 bg-surface-container-low border-b border-outline-variant">
            <tr>
              <th scope="col" className="px-gutter-lg py-3 font-label text-label-md text-on-surface-variant whitespace-nowrap">
                Individual
              </th>
              <th scope="col" className="px-4 py-3 font-label text-label-md text-on-surface-variant whitespace-nowrap">
                Entity Type
              </th>
              <th scope="col" className="px-4 py-3 font-label text-label-md text-on-surface-variant whitespace-nowrap">
                Setting Changed
              </th>
              <th scope="col" className="px-4 py-3 font-label text-label-md text-on-surface-variant whitespace-nowrap">
                Global Default
              </th>
              <th scope="col" className="px-4 py-3 font-label text-label-md text-on-surface-variant whitespace-nowrap">
                Individual Setting
              </th>
              <th scope="col" className="px-gutter-lg py-3 font-label text-label-md text-on-surface-variant text-right whitespace-nowrap">
                Action
              </th>
            </tr>
          </thead>

          <tbody className="divide-y divide-outline-variant">
            {filteredRows.length === 0 ? (
              <tr>
                <td colSpan={6} className="px-gutter-lg py-10 text-center">
                  <div className="flex flex-col items-center gap-2 max-w-md mx-auto">
                    <SlidersHorizontal
                      className="w-6 h-6 text-on-surface-variant"
                      aria-hidden="true"
                    />
                    <p className="font-title text-title-sm text-on-surface">
                      {rows.length === 0
                        ? 'No individual permission overrides saved'
                        : 'No matching settings overrides'}
                    </p>
                    <p className="font-body text-body-sm text-on-surface-variant">
                      {rows.length === 0
                        ? 'Select Student, Conductor, or Fleet Manager above to configure individual app permissions.'
                        : 'Adjust your search or filter selections to view saved overrides.'}
                    </p>
                  </div>
                </td>
              </tr>
            ) : (
              filteredRows.map((row) => (
                <tr
                  key={row.overrideId}
                  className="table-row-hover transition-colors"
                >
                  <td className="px-gutter-lg py-3 font-body text-body-md text-on-surface whitespace-nowrap">
                    <span className="font-medium text-on-surface">{row.entityName}</span>
                  </td>

                  <td className="px-4 py-3 font-body text-body-sm text-on-surface-variant whitespace-nowrap">
                    {row.entityTypeLabel}
                  </td>

                  <td className="px-4 py-3 font-body text-body-sm text-on-surface whitespace-nowrap">
                    {row.settingLabel}
                  </td>

                  <td className="px-4 py-3 whitespace-nowrap">
                    <span
                      className={`font-label text-label-md ${
                        row.globalDefault ? 'text-success' : 'text-error'
                      }`}
                    >
                      {row.globalDefault ? 'Enabled' : 'Disabled'}
                    </span>
                  </td>

                  <td className="px-4 py-3 whitespace-nowrap">
                    <span
                      className={`inline-flex items-center px-2 py-0.5 rounded font-label text-label-md border ${
                        row.individualSetting
                          ? 'text-success bg-success-container/60 border-success/20'
                          : 'text-error bg-error-container/70 border-error/25'
                      }`}
                    >
                      {row.individualSetting ? 'Enabled' : 'Disabled'}
                    </span>
                  </td>

                  <td className="px-gutter-lg py-2.5 text-right whitespace-nowrap">
                    <div className="inline-flex items-center justify-end gap-2">
                      <button
                        type="button"
                        onClick={() => onEditIndividual(row.entityType, row.entityId)}
                        aria-label={`Edit ${row.entityName} settings`}
                        className="min-h-11 sm:min-h-0 inline-flex items-center gap-1.5 px-3 py-1.5 rounded border border-outline-variant bg-surface font-label text-label-md text-on-surface hover:bg-surface-container-low hover:border-primary/50 active:scale-[0.97] transition-[background-color,border-color,transform] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
                      >
                        <Edit2 className="w-3.5 h-3.5 text-primary" aria-hidden="true" />
                        <span>Edit</span>
                      </button>

                      <button
                        type="button"
                        onClick={() => setPendingResetRow(row)}
                        aria-label={`Reset ${row.settingLabel} for ${row.entityName} to global default`}
                        className="min-h-11 sm:min-h-0 inline-flex items-center gap-1.5 px-3 py-1.5 rounded border border-outline-variant bg-surface font-label text-label-md text-on-surface hover:bg-surface-container-low hover:border-error/40 active:scale-[0.97] transition-[background-color,border-color,transform] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
                      >
                        <RotateCcw className="w-3.5 h-3.5 text-on-surface-variant" aria-hidden="true" />
                        <span>Reset</span>
                      </button>
                    </div>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      {/* Single Permission Reset Confirmation Modal */}
      <Modal
        open={Boolean(pendingResetRow)}
        onClose={() => setPendingResetRow(null)}
        title="Reset Individual Permission to Global Default?"
        subtitle={
          pendingResetRow
            ? `${pendingResetRow.entityName} (${pendingResetRow.entityTypeLabel})`
            : undefined
        }
        maxWidthClass="max-w-md"
        footer={
          <>
            <button
              type="button"
              onClick={() => setPendingResetRow(null)}
              className="px-4 py-2 rounded bg-surface border border-outline-variant font-label text-label-lg text-on-surface hover:bg-surface-container-low active:scale-[0.97] transition-[background-color,transform] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={() => {
                if (!pendingResetRow) return;
                onResetPermission(
                  pendingResetRow.entityType,
                  pendingResetRow.entityId,
                  pendingResetRow.permissionKey
                );
                setPendingResetRow(null);
              }}
              className="inline-flex items-center gap-2 px-4 py-2 rounded bg-primary text-on-primary font-label text-label-lg hover:bg-primary-navy active:scale-[0.97] transition-[background-color,transform] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
            >
              <RotateCcw className="w-4 h-4" aria-hidden="true" />
              <span>Confirm Reset</span>
            </button>
          </>
        }
      >
        {pendingResetRow && (
          <div className="flex flex-col gap-3">
            <p className="font-body text-body-md text-on-surface-variant">
              Resetting <strong className="text-on-surface">{pendingResetRow.settingLabel}</strong>{' '}
              removes the individual override for{' '}
              <strong className="text-on-surface">{pendingResetRow.entityName}</strong> and restores
              the school’s global policy setting.
            </p>
            <div className="rounded-md border border-outline-variant bg-surface-container-low px-3.5 py-2.5 flex items-center justify-between gap-3 text-body-sm">
              <span className="font-medium text-on-surface truncate">
                {pendingResetRow.settingLabel}
              </span>
              <span className="font-label text-label-md text-primary shrink-0">
                {pendingResetRow.individualSetting ? 'Enabled' : 'Disabled'} →{' '}
                {pendingResetRow.globalDefault ? 'Enabled' : 'Disabled'}
              </span>
            </div>
          </div>
        )}
      </Modal>
    </section>
  );
};
