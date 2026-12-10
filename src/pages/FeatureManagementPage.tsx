import React, { useDeferredValue, useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  ArrowRight,
  Ban,
  Briefcase,
  BusFront,
  Check,
  CheckCircle2,
  ClipboardCheck,
  Clock,
  GraduationCap,
  Info,
  Layers,
  LayoutDashboard,
  MapPin,
  PhoneCall,
  RotateCcw,
  Search,
  SlidersHorizontal,
  Smartphone,
  UserCheck,
  X,
} from 'lucide-react';
import { FeatureConfigPanel } from '../components/FeatureConfigPanel';
import { IndividualChangesTable } from '../components/IndividualChangesTable';
import {
  IndividualFeaturePanel,
  SelectedIndividualTarget,
} from '../components/IndividualFeaturePanel';
import { Modal } from '../components/Modal';
import {
  applyQuickToggleCategory,
  computeCategoryState,
  computeIndividualSettingChangeRows,
  countEnabledPermissions,
  FEATURE_STATE_LABELS,
  formatPolicyTimestamp,
  TARGET_APP_LABELS,
} from '../store/featurePolicies';
import { useTransit } from '../store/TransitContext';
import {
  FeatureCategoryId,
  FeatureEntityFilter,
  FeatureOperationalState,
  FeaturePolicyCategory,
  IndividualEntityType,
} from '../types/transit';

const CATEGORY_ICONS: Record<FeatureCategoryId, React.FC<{ className?: string }>> = {
  attendance: ClipboardCheck,
  liveGps: MapPin,
  eta: Clock,
  conductor: UserCheck,
  conductorCalling: PhoneCall,
  parentApp: Smartphone,
  fleetManager: BusFront,
  schoolDashboard: LayoutDashboard,
};

const ENTITY_FILTER_OPTIONS: {
  id: FeatureEntityFilter;
  label: string;
  description: string;
  icon: React.FC<{ className?: string }>;
}[] = [
  {
    id: 'student',
    label: 'Student',
    description: 'Parent App controls per student',
    icon: GraduationCap,
  },
  {
    id: 'conductor',
    label: 'Conductor',
    description: 'Bus App permissions per conductor',
    icon: UserCheck,
  },
  {
    id: 'fleetManager',
    label: 'Fleet Manager',
    description: 'Fleet console permissions per supervisor',
    icon: Briefcase,
  },
  {
    id: 'general',
    label: 'General',
    description: 'Global school-wide feature policies',
    icon: Layers,
  },
];

function getStateDisplay(state: FeatureOperationalState) {
  switch (state) {
    case 'ENABLED':
      return {
        label: FEATURE_STATE_LABELS.ENABLED,
        icon: CheckCircle2,
        className: 'text-success bg-success-container/60 border border-success/20',
      };
    case 'PARTIALLY_ENABLED':
      return {
        label: FEATURE_STATE_LABELS.PARTIALLY_ENABLED,
        icon: SlidersHorizontal,
        className: 'text-warning bg-warning-container/70 border border-warning/25',
      };
    case 'DISABLED':
      return {
        label: FEATURE_STATE_LABELS.DISABLED,
        icon: Ban,
        className: 'text-error bg-error-container/70 border border-error/25',
      };
  }
}

export const FeatureManagementPage: React.FC = () => {
  const {
    activeSchoolId,
    students,
    conductors,
    fleetManagers,
    featurePolicies,
    individualFeatureOverrides,
    adminProfile,
    updateFeatureCategory,
    toggleFeatureCategoryState,
    resetFeaturePolicies,
    saveIndividualFeatureOverrides,
    resetIndividualPermission,
    resetAllIndividualOverrides,
  } = useTransit();

  const editorAnchorRef = useRef<HTMLDivElement | null>(null);

  const [entityFilter, setEntityFilter] = useState<FeatureEntityFilter>('general');
  const [individualSearch, setIndividualSearch] = useState('');
  const deferredSearch = useDeferredValue(individualSearch);
  const [selectedEntityIds, setSelectedEntityIds] = useState<
    Record<IndividualEntityType, string>
  >(() => ({
    student: students[0]?.id ?? '',
    conductor: conductors[0]?.id ?? '',
    fleetManager: fleetManagers[0]?.id ?? '',
  }));

  const [selectedCategoryId, setSelectedCategoryId] = useState<FeatureCategoryId | null>(null);
  const [pendingQuickAction, setPendingQuickAction] = useState<{
    category: FeaturePolicyCategory;
    enable: boolean;
  } | null>(null);
  const [resetDefaultsOpen, setResetDefaultsOpen] = useState(false);

  const selectedCategory = useMemo(
    () => featurePolicies.find((c) => c.id === selectedCategoryId) ?? null,
    [featurePolicies, selectedCategoryId]
  );

  // Derived change rows for Individual Settings Changes table (school-scoped & global-diff checked)
  const individualChangeRows = useMemo(
    () =>
      computeIndividualSettingChangeRows({
        schoolId: activeSchoolId,
        policies: featurePolicies,
        overrides: individualFeatureOverrides,
        students,
        conductors,
        fleetManagers,
      }),
    [
      activeSchoolId,
      featurePolicies,
      individualFeatureOverrides,
      students,
      conductors,
      fleetManagers,
    ]
  );

  const overrideCountsByEntity = useMemo(() => {
    const counts = new Map<string, number>();
    for (const row of individualChangeRows) {
      const k = `${row.entityType}:${row.entityId}`;
      counts.set(k, (counts.get(k) ?? 0) + 1);
    }
    return counts;
  }, [individualChangeRows]);

  // Normalized list of searchable individuals for active entity filter
  const entityCandidates = useMemo<SelectedIndividualTarget[]>(() => {
    if (entityFilter === 'student') {
      return students.map((s) => ({
        entityType: 'student',
        id: s.id,
        name: s.name,
        secondaryId: s.adm,
        metaText: `${s.grade} - ${s.section} · ${s.bus} · Parent: ${s.parent}`,
      }));
    }
    if (entityFilter === 'conductor') {
      return conductors.map((c) => ({
        entityType: 'conductor',
        id: c.id,
        name: c.name,
        secondaryId: c.id,
        metaText: `${c.bus} · ${c.status}`,
        isAccountDisabled: c.status === 'Disabled',
      }));
    }
    if (entityFilter === 'fleetManager') {
      return fleetManagers.map((fm) => ({
        entityType: 'fleetManager',
        id: fm.id,
        name: fm.name,
        secondaryId: fm.id,
        metaText: `${fm.zone} · ${fm.status}`,
        isAccountDisabled: fm.status === 'Disabled',
      }));
    }
    return [];
  }, [entityFilter, students, conductors, fleetManagers]);

  const filteredCandidates = useMemo(() => {
    const q = deferredSearch.trim().toLowerCase();
    if (!q) return entityCandidates;
    return entityCandidates.filter(
      (item) =>
        item.name.toLowerCase().includes(q) ||
        item.secondaryId.toLowerCase().includes(q)
    );
  }, [entityCandidates, deferredSearch]);

  const selectedIndividualTarget = useMemo<SelectedIndividualTarget | null>(() => {
    if (entityFilter === 'general') return null;
    const preferredId = selectedEntityIds[entityFilter];
    return (
      entityCandidates.find((item) => item.id === preferredId) ??
      filteredCandidates[0] ??
      entityCandidates[0] ??
      null
    );
  }, [entityFilter, selectedEntityIds, entityCandidates, filteredCandidates]);

  const quickActionPreview = useMemo(() => {
    if (!pendingQuickAction) return null;
    const { category, enable } = pendingQuickAction;
    const nextCategory = applyQuickToggleCategory(category, enable, adminProfile.name);
    const currentState = computeCategoryState(category);
    const nextState = computeCategoryState(nextCategory);

    const appChanges = category.affectedApps
      .map((app) => ({
        appId: app,
        label: TARGET_APP_LABELS[app],
        from: Boolean(category.appPermissions[app]),
        to: Boolean(nextCategory.appPermissions[app]),
      }))
      .filter((item) => item.from !== item.to);

    const permissionChanges = category.permissions
      .map((perm) => {
        const nextPerm = nextCategory.permissions.find((p) => p.key === perm.key);
        return {
          key: perm.key,
          label: perm.label,
          from: perm.enabled,
          to: Boolean(nextPerm?.enabled),
        };
      })
      .filter((item) => item.from !== item.to);

    const lockedCount = category.permissions.filter((p) => p.locked).length;

    return {
      category,
      enable,
      currentState,
      nextState,
      appChanges,
      permissionChanges,
      lockedCount,
    };
  }, [pendingQuickAction, adminProfile.name]);

  const categoriesToRestore = useMemo(
    () =>
      featurePolicies
        .map((cat) => ({ cat, state: computeCategoryState(cat) }))
        .filter((item) => item.state !== 'ENABLED'),
    [featurePolicies]
  );

  const handleSelectEntityFilter = (nextFilter: FeatureEntityFilter) => {
    setEntityFilter(nextFilter);
    setSelectedCategoryId(null);
    setIndividualSearch('');
  };

  const handleSelectIndividual = (entityType: IndividualEntityType, entityId: string) => {
    setSelectedEntityIds((prev) => ({
      ...prev,
      [entityType]: entityId,
    }));
  };

  const handleEditFromTable = (entityType: IndividualEntityType, entityId: string) => {
    setSelectedCategoryId(null);
    setEntityFilter(entityType);
    setIndividualSearch('');
    setSelectedEntityIds((prev) => ({
      ...prev,
      [entityType]: entityId,
    }));
    editorAnchorRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  const handleQuickSwitch = (cat: FeaturePolicyCategory) => {
    const current = computeCategoryState(cat);
    setPendingQuickAction({
      category: cat,
      enable: current === 'DISABLED',
    });
  };

  const searchPlaceholder =
    entityFilter === 'student'
      ? 'Search student by name or admission number (e.g. ADM-2026-001)...'
      : entityFilter === 'conductor'
        ? 'Search conductor by name or ID (e.g. CND-201)...'
        : 'Search fleet manager by name or ID (e.g. FM-301)...';

  return (
    <div
      ref={editorAnchorRef}
      className="p-gutter-md lg:p-gutter-lg max-w-7xl w-full mx-auto flex flex-col gap-section"
    >
      {/* Page Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <p className="font-body text-body-sm text-on-surface-variant">
            System Settings · Feature Management
          </p>
          <h1 className="font-headline text-headline-lg text-on-surface mt-0.5">
            Centralized Feature Control
          </h1>
          <p className="font-body text-body-md text-on-surface-variant mt-1">
            Manage global feature policies across connected apps or configure individual permission overrides for students, conductors, and fleet managers.
          </p>
        </div>

        {entityFilter === 'general' && !selectedCategory && (
          <button
            type="button"
            onClick={() => setResetDefaultsOpen(true)}
            className="min-h-11 sm:min-h-0 inline-flex items-center gap-2 px-4 py-2 rounded bg-surface border border-outline-variant font-label text-label-lg text-on-surface hover:bg-surface-container-low active:scale-[0.97] transition-[background-color,transform] shrink-0 self-start sm:self-auto focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
          >
            <RotateCcw className="w-4 h-4" aria-hidden="true" />
            <span>Restore Enabled Defaults</span>
          </button>
        )}
      </div>

      {/* 1. Entity Type Filter */}
      <section
        aria-label="Entity type filter"
        className="bg-surface border border-outline-variant rounded-lg p-gutter-md flex flex-col gap-3"
      >
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="font-title text-title-sm text-on-surface">
              Filter by Entity Type
            </h2>
            <p className="font-body text-body-sm text-on-surface-variant">
              Choose an individual role to customize dedicated app permissions, or select General for global defaults.
            </p>
          </div>
          {individualChangeRows.length > 0 && (
            <span className="font-mono text-mono-sm tabular-nums text-on-surface-variant">
              {individualChangeRows.length} active individual{' '}
              {individualChangeRows.length === 1 ? 'override' : 'overrides'}
            </span>
          )}
        </div>

        <div
          role="tablist"
          aria-label="Feature management scope"
          className="grid grid-cols-2 lg:grid-cols-4 gap-2"
        >
          {ENTITY_FILTER_OPTIONS.map((option) => {
            const Icon = option.icon;
            const active = entityFilter === option.id;
            return (
              <button
                key={option.id}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => handleSelectEntityFilter(option.id)}
                className={`min-h-11 px-3.5 py-2.5 rounded-lg border text-left flex items-center gap-3 active:scale-[0.98] transition-[background-color,border-color,transform] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary ${
                  active
                    ? 'bg-primary-container/60 border-primary text-on-surface'
                    : 'bg-surface-container-low/50 border-outline-variant text-on-surface-variant hover:bg-surface-container-low hover:text-on-surface'
                }`}
              >
                <div
                  className={`w-8 h-8 rounded-md flex items-center justify-center shrink-0 ${
                    active
                      ? 'bg-primary text-on-primary'
                      : 'bg-surface border border-outline-variant text-on-surface-variant'
                  }`}
                >
                  <Icon className="w-4 h-4" aria-hidden="true" />
                </div>
                <div className="min-w-0">
                  <div className="font-label text-label-lg text-on-surface truncate">
                    {option.label}
                  </div>
                  <div className="font-body text-body-sm text-on-surface-variant truncate hidden sm:block">
                    {option.description}
                  </div>
                </div>
              </button>
            );
          })}
        </div>
      </section>

      {/* 2 & 3. Individual Search + Selected Individual's Dedicated App Control OR Global Policies */}
      {entityFilter !== 'general' ? (
        <div className="flex flex-col gap-section">
          {/* Individual Search & Picker */}
          <section
            aria-label={`Search ${entityFilter}`}
            className="bg-surface border border-outline-variant rounded-lg overflow-hidden"
          >
            <div className="px-gutter-lg py-4 border-b border-outline-variant bg-surface-container-low flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <h2 className="font-title text-title-md text-on-surface">
                  Select{' '}
                  {entityFilter === 'student'
                    ? 'Student'
                    : entityFilter === 'conductor'
                      ? 'Conductor'
                      : 'Fleet Manager'}
                </h2>
                <p className="font-body text-body-sm text-on-surface-variant">
                  {entityFilter === 'student'
                    ? 'Search by student name or admission number to manage Parent App permissions.'
                    : entityFilter === 'conductor'
                      ? 'Search by conductor name or ID to manage Bus App permissions.'
                      : 'Search by fleet manager name or ID to manage Fleet Manager permissions.'}
                </p>
              </div>
              <span className="font-mono text-mono-sm tabular-nums text-on-surface-variant shrink-0">
                {filteredCandidates.length} of {entityCandidates.length} shown
              </span>
            </div>

            <div className="p-gutter-lg flex flex-col gap-3">
              <div className="relative">
                <Search
                  className="w-4 h-4 text-on-surface-variant absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
                  aria-hidden="true"
                />
                <input
                  type="text"
                  value={individualSearch}
                  onChange={(e) => setIndividualSearch(e.target.value)}
                  placeholder={searchPlaceholder}
                  aria-label={searchPlaceholder}
                  className="w-full min-h-11 sm:min-h-0 pl-9 pr-9 py-2 rounded border border-outline-variant bg-surface text-body-md text-on-surface placeholder:text-on-surface-variant focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:border-primary"
                />
                {individualSearch && (
                  <button
                    type="button"
                    aria-label="Clear individual search"
                    onClick={() => setIndividualSearch('')}
                    className="min-h-11 min-w-11 sm:min-h-0 sm:min-w-0 inline-flex items-center justify-center absolute right-1 top-1/2 -translate-y-1/2 p-1.5 rounded text-on-surface-variant hover:text-on-surface hover:bg-surface-container focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
                  >
                    <X className="w-4 h-4" aria-hidden="true" />
                  </button>
                )}
              </div>

              {filteredCandidates.length === 0 ? (
                <div className="py-6 text-center border border-dashed border-outline-variant rounded-md">
                  <p className="font-title text-title-sm text-on-surface">No matching records found</p>
                  <p className="font-body text-body-sm text-on-surface-variant mt-0.5">
                    Try another name or identifier.
                  </p>
                </div>
              ) : (
                <div
                  role="listbox"
                  aria-label="Matching individuals"
                  className="divide-y divide-outline-variant border border-outline-variant rounded-md max-h-56 overflow-y-auto"
                >
                  {filteredCandidates.map((person) => {
                    const isSelected = selectedIndividualTarget?.id === person.id;
                    const activeOverrideCount =
                      overrideCountsByEntity.get(`${person.entityType}:${person.id}`) ?? 0;

                    return (
                      <button
                        key={person.id}
                        type="button"
                        role="option"
                        aria-selected={isSelected}
                        onClick={() => handleSelectIndividual(person.entityType, person.id)}
                        className={`w-full px-3.5 py-2.5 text-left flex flex-wrap items-center justify-between gap-2 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-inset ${
                          isSelected
                            ? 'bg-primary-container/50 text-on-surface'
                            : 'bg-surface hover:bg-surface-container-low text-on-surface'
                        }`}
                      >
                        <div className="min-w-0">
                          <div className="flex flex-wrap items-center gap-2">
                            <span className="font-title text-title-sm text-on-surface">
                              {person.name}
                            </span>
                            <span className="font-mono text-mono-sm tabular-nums text-on-surface-variant">
                              {person.secondaryId}
                            </span>
                            {person.isAccountDisabled && (
                              <span className="font-label text-label-sm text-error">
                                · Account Disabled
                              </span>
                            )}
                          </div>
                          <p className="font-body text-body-sm text-on-surface-variant truncate">
                            {person.metaText}
                          </p>
                        </div>

                        <div className="flex items-center gap-2.5 shrink-0">
                          {activeOverrideCount > 0 && (
                            <span className="font-mono text-mono-sm tabular-nums text-warning bg-warning-container/70 border border-warning/25 px-2 py-0.5 rounded">
                              {activeOverrideCount}{' '}
                              {activeOverrideCount === 1 ? 'override' : 'overrides'}
                            </span>
                          )}
                          <span
                            className={`font-label text-label-md ${
                              isSelected ? 'text-primary font-semibold' : 'text-on-surface-variant'
                            }`}
                          >
                            {isSelected ? 'Selected' : 'Select'}
                          </span>
                        </div>
                      </button>
                    );
                  })}
                </div>
              )}
            </div>
          </section>

          {/* Dedicated App Control Card for Selected Individual */}
          {selectedIndividualTarget && (
            <IndividualFeaturePanel
              key={`${selectedIndividualTarget.entityType}:${selectedIndividualTarget.id}`}
              target={selectedIndividualTarget}
              schoolId={activeSchoolId}
              policies={featurePolicies}
              overrides={individualFeatureOverrides}
              onSave={saveIndividualFeatureOverrides}
              onResetAll={resetAllIndividualOverrides}
            />
          )}
        </div>
      ) : selectedCategory ? (
        <FeatureConfigPanel
          category={selectedCategory}
          updatedByName={adminProfile.name}
          onSave={updateFeatureCategory}
          onBack={() => setSelectedCategoryId(null)}
        />
      ) : (
        /* General Global Feature Category Cards Grid */
        <section
          aria-label="System feature categories"
          className="grid grid-cols-1 md:grid-cols-2 gap-gutter-md"
        >
          {featurePolicies.map((cat) => {
            const Icon = CATEGORY_ICONS[cat.id];
            const state = computeCategoryState(cat);
            const stateDisplay = getStateDisplay(state);
            const StateIcon = stateDisplay.icon;
            const counts = countEnabledPermissions(cat);
            const isSwitchOn = state !== 'DISABLED';

            return (
              <article
                key={cat.id}
                className="bg-surface border border-outline-variant rounded-lg p-gutter-lg flex flex-col gap-4"
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-start gap-3 min-w-0">
                    <div className="w-10 h-10 rounded-lg bg-primary-container text-on-primary-container flex items-center justify-center shrink-0">
                      <Icon className="w-5 h-5" aria-hidden="true" />
                    </div>
                    <div className="min-w-0">
                      <h2 className="font-title text-title-md text-on-surface">
                        {cat.name}
                      </h2>
                      <div className="mt-1">
                        <span
                          className={`inline-flex items-center gap-1.5 px-2 py-0.5 rounded font-label text-label-md ${stateDisplay.className}`}
                        >
                          <StateIcon className="w-3.5 h-3.5" aria-hidden="true" />
                          <span>{stateDisplay.label}</span>
                        </span>
                      </div>
                    </div>
                  </div>

                  {/* Quick Master Switch */}
                  <button
                    type="button"
                    role="switch"
                    aria-checked={isSwitchOn}
                    aria-label={`${isSwitchOn ? 'Disable' : 'Enable'} ${cat.name}`}
                    onClick={() => handleQuickSwitch(cat)}
                    className={`relative inline-flex h-6 w-11 shrink-0 items-center rounded-full border transition-[background-color,border-color,transform] duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary ${
                      isSwitchOn
                        ? 'bg-primary border-primary'
                        : 'bg-surface-container-high/70 border-outline-variant hover:border-outline'
                    }`}
                  >
                    <span
                      className={`pointer-events-none inline-block h-4 w-4 rounded-full bg-surface shadow-xs transition-transform duration-150 ${
                        isSwitchOn ? 'translate-x-6' : 'translate-x-1'
                      }`}
                    />
                  </button>
                </div>

                <p className="font-body text-body-sm text-on-surface-variant">
                  {cat.description}
                </p>

                {/* Affected Applications (quiet unboxed text with dot separators) */}
                <div className="text-body-sm text-on-surface-variant">
                  <span className="font-label text-label-md text-on-surface mr-1.5">
                    Affected apps:
                  </span>
                  <span>
                    {cat.affectedApps.map((app) => TARGET_APP_LABELS[app]).join(' · ')}
                  </span>
                </div>

                <div className="pt-3 mt-auto border-t border-outline-variant flex flex-wrap items-center justify-between gap-3">
                  <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-label-md text-on-surface-variant">
                    <span className="font-mono text-mono-sm tabular-nums text-on-surface">
                      {counts.enabledCount} / {counts.totalCount} permissions
                    </span>
                    <span aria-hidden="true">·</span>
                    <span className="font-mono text-mono-sm tabular-nums">
                      Updated {formatPolicyTimestamp(cat.lastUpdated)}
                    </span>
                  </div>

                  <button
                    type="button"
                    onClick={() => setSelectedCategoryId(cat.id)}
                    className="min-h-11 sm:min-h-0 inline-flex items-center gap-1.5 px-3.5 py-2 rounded bg-surface border border-outline-variant font-label text-label-md text-on-surface hover:bg-surface-container-low hover:border-primary/50 active:scale-[0.97] transition-[background-color,border-color,transform] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
                  >
                    <SlidersHorizontal className="w-3.5 h-3.5 text-primary" aria-hidden="true" />
                    <span>Configure</span>
                  </button>
                </div>
              </article>
            );
          })}
        </section>
      )}

      {/* 5. Individual Settings Changes Table (Always Visible Regardless of Filter) */}
      <IndividualChangesTable
        rows={individualChangeRows}
        onEditIndividual={handleEditFromTable}
        onResetPermission={resetIndividualPermission}
      />

      {/* Confirmation & Changes Modal for Global Quick Toggle */}
      <Modal
        open={Boolean(quickActionPreview)}
        onClose={() => setPendingQuickAction(null)}
        title={
          quickActionPreview
            ? `${quickActionPreview.enable ? 'Enable' : 'Disable'} ${quickActionPreview.category.name}?`
            : 'Confirm Policy Change'
        }
        subtitle={
          quickActionPreview
            ? quickActionPreview.enable
              ? 'Re-enabling restores all applications and permissions for this category immediately.'
              : 'Disabling this category restricts configurable access across affected apps immediately.'
            : undefined
        }
        maxWidthClass="max-w-lg"
        footer={
          <>
            <button
              type="button"
              onClick={() => setPendingQuickAction(null)}
              className="px-4 py-2 rounded bg-surface border border-outline-variant font-label text-label-lg text-on-surface hover:bg-surface-container-low active:scale-[0.97] transition-[background-color,transform] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={() => {
                if (!quickActionPreview) return;
                toggleFeatureCategoryState(
                  quickActionPreview.category.id,
                  quickActionPreview.enable
                );
                setPendingQuickAction(null);
              }}
              className={`inline-flex items-center gap-2 px-4 py-2 rounded font-label text-label-lg active:scale-[0.97] transition-[background-color,opacity,transform] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary ${
                quickActionPreview?.enable
                  ? 'bg-primary text-on-primary hover:bg-primary-navy'
                  : 'bg-error text-on-error hover:opacity-95'
              }`}
            >
              <Check className="w-4 h-4" aria-hidden="true" />
              <span>
                {quickActionPreview?.enable ? 'Confirm & Enable' : 'Confirm & Disable'}
              </span>
            </button>
          </>
        }
      >
        {quickActionPreview && (() => {
          const fromDisplay = getStateDisplay(quickActionPreview.currentState);
          const toDisplay = getStateDisplay(quickActionPreview.nextState);
          const FromIcon = fromDisplay.icon;
          const ToIcon = toDisplay.icon;

          return (
            <div className="flex flex-col gap-4">
              {quickActionPreview.enable ? (
                <div className="flex items-start gap-3 rounded-md bg-primary-container/35 border border-primary/20 p-3">
                  <Info className="w-5 h-5 text-primary shrink-0 mt-0.5" aria-hidden="true" />
                  <p className="font-body text-body-sm text-on-surface">
                    Review the updates below before enabling{' '}
                    <strong>{quickActionPreview.category.name}</strong>.
                  </p>
                </div>
              ) : (
                <div className="flex items-start gap-3 rounded-md bg-error-container/50 border border-error/25 p-3">
                  <AlertTriangle className="w-5 h-5 text-error shrink-0 mt-0.5" aria-hidden="true" />
                  <p className="font-body text-body-sm text-on-surface">
                    All configurable permissions inside{' '}
                    <strong>{quickActionPreview.category.name}</strong> will be turned off.
                    {quickActionPreview.lockedCount > 0 &&
                      ' Protected security safeguards remain active.'}
                  </p>
                </div>
              )}

              <div className="rounded-md border border-outline-variant bg-surface-container-low px-3.5 py-2.5 flex flex-wrap items-center justify-between gap-2">
                <span className="font-label text-label-md text-on-surface-variant">
                  Operational status
                </span>
                <div className="flex flex-wrap items-center gap-2">
                  <span
                    className={`inline-flex items-center gap-1.5 px-2 py-0.5 rounded font-label text-label-md ${fromDisplay.className}`}
                  >
                    <FromIcon className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>{fromDisplay.label}</span>
                  </span>
                  <ArrowRight className="w-3.5 h-3.5 text-on-surface-variant" aria-hidden="true" />
                  <span
                    className={`inline-flex items-center gap-1.5 px-2 py-0.5 rounded font-label text-label-md ${toDisplay.className}`}
                  >
                    <ToIcon className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>{toDisplay.label}</span>
                  </span>
                </div>
              </div>

              {quickActionPreview.appChanges.length > 0 && (
                <div>
                  <p className="font-label text-label-md text-on-surface mb-1.5">
                    Application access changes ({quickActionPreview.appChanges.length})
                  </p>
                  <ul className="divide-y divide-outline-variant rounded-md border border-outline-variant bg-surface overflow-hidden">
                    {quickActionPreview.appChanges.map((item) => (
                      <li
                        key={item.appId}
                        className="px-3 py-2 flex items-center justify-between gap-3 text-body-sm"
                      >
                        <span className="font-medium text-on-surface">{item.label}</span>
                        <span
                          className={`font-label text-label-md shrink-0 ${
                            item.to ? 'text-success' : 'text-error'
                          }`}
                        >
                          {item.from ? 'Allowed' : 'Restricted'} →{' '}
                          {item.to ? 'Allowed' : 'Restricted'}
                        </span>
                      </li>
                    ))}
                  </ul>
                </div>
              )}

              {quickActionPreview.permissionChanges.length > 0 && (
                <div>
                  <p className="font-label text-label-md text-on-surface mb-1.5">
                    Permission changes ({quickActionPreview.permissionChanges.length})
                  </p>
                  <ul className="divide-y divide-outline-variant rounded-md border border-outline-variant bg-surface max-h-48 overflow-y-auto">
                    {quickActionPreview.permissionChanges.map((item) => (
                      <li
                        key={item.key}
                        className="px-3 py-2 flex items-center justify-between gap-3 text-body-sm"
                      >
                        <span className="font-medium text-on-surface truncate">{item.label}</span>
                        <span
                          className={`font-label text-label-md shrink-0 ${
                            item.to ? 'text-success' : 'text-error'
                          }`}
                        >
                          {item.from ? 'On' : 'Off'} → {item.to ? 'On' : 'Off'}
                        </span>
                      </li>
                    ))}
                  </ul>
                </div>
              )}
            </div>
          );
        })()}
      </Modal>

      {/* Restore Global Defaults Confirmation Modal */}
      <Modal
        open={resetDefaultsOpen}
        onClose={() => setResetDefaultsOpen(false)}
        title="Restore All Feature Policies?"
        subtitle={
          categoriesToRestore.length > 0
            ? `${categoriesToRestore.length} ${
                categoriesToRestore.length === 1 ? 'category has' : 'categories have'
              } restricted or partial settings that will be restored.`
            : 'All 8 feature categories are already fully enabled.'
        }
        maxWidthClass="max-w-md"
        footer={
          <>
            <button
              type="button"
              onClick={() => setResetDefaultsOpen(false)}
              className="px-4 py-2 rounded bg-surface border border-outline-variant font-label text-label-lg text-on-surface hover:bg-surface-container-low active:scale-[0.97] transition-[background-color,transform] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={() => {
                resetFeaturePolicies();
                setResetDefaultsOpen(false);
              }}
              className="inline-flex items-center gap-2 px-4 py-2 rounded bg-primary text-on-primary font-label text-label-lg hover:bg-primary-navy active:scale-[0.97] transition-[background-color,transform] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
            >
              <Check className="w-4 h-4" aria-hidden="true" />
              <span>Restore All Enabled</span>
            </button>
          </>
        }
      >
        <div className="flex flex-col gap-3">
          <p className="font-body text-body-md text-on-surface-variant">
            Every application and functional permission across all 8 system categories will be set to{' '}
            <strong className="text-on-surface">Enabled</strong> immediately.
          </p>

          {categoriesToRestore.length > 0 && (
            <div>
              <p className="font-label text-label-md text-on-surface mb-1.5">
                Categories changing ({categoriesToRestore.length})
              </p>
              <ul className="divide-y divide-outline-variant rounded-md border border-outline-variant bg-surface max-h-52 overflow-y-auto">
                {categoriesToRestore.map(({ cat, state }) => (
                  <li
                    key={cat.id}
                    className="px-3 py-2 flex items-center justify-between gap-3 text-body-sm"
                  >
                    <span className="font-medium text-on-surface truncate">{cat.name}</span>
                    <span className="font-label text-label-md text-success shrink-0">
                      {FEATURE_STATE_LABELS[state]} → Enabled
                    </span>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </div>
      </Modal>
    </div>
  );
};
