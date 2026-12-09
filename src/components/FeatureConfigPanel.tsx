import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  ArrowLeft,
  ArrowRight,
  Ban,
  Check,
  CheckCircle2,
  ChevronDown,
  ChevronRight,
  Info,
  Lock,
  SlidersHorizontal,
} from 'lucide-react';
import {
  applyQuickToggleCategory,
  computeCategoryState,
  countEnabledPermissions,
  FEATURE_STATE_LABELS,
  formatPolicyTimestamp,
  TARGET_APP_DESCRIPTIONS,
  TARGET_APP_LABELS,
} from '../store/featurePolicies';
import {
  FeatureOperationalState,
  FeaturePermissionItem,
  FeaturePolicyCategory,
  TargetAppId,
} from '../types/transit';
import { Modal } from './Modal';

interface FeatureConfigPanelProps {
  category: FeaturePolicyCategory;
  updatedByName: string;
  onSave: (updated: FeaturePolicyCategory) => void;
  onBack: () => void;
}

interface SwitchControlProps {
  id: string;
  checked: boolean;
  disabled?: boolean;
  label: string;
  onChange: (next: boolean) => void;
}

const SwitchControl: React.FC<SwitchControlProps> = ({
  id,
  checked,
  disabled = false,
  label,
  onChange,
}) => (
  <button
    id={id}
    type="button"
    role="switch"
    aria-checked={checked}
    aria-label={label}
    disabled={disabled}
    onClick={() => !disabled && onChange(!checked)}
    className={`relative inline-flex h-6 w-11 shrink-0 items-center rounded-full border transition-[background-color,border-color,transform] duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary ${
      disabled
        ? 'bg-surface-container border-outline-variant opacity-60 cursor-not-allowed'
        : checked
          ? 'bg-primary border-primary'
          : 'bg-surface-container-high/70 border-outline-variant hover:border-outline'
    }`}
  >
    <span
      className={`pointer-events-none inline-block h-4 w-4 rounded-full bg-surface shadow-xs transition-transform duration-150 ${
        checked ? 'translate-x-6' : 'translate-x-1'
      }`}
    />
  </button>
);

function arePoliciesEqual(a: FeaturePolicyCategory, b: FeaturePolicyCategory): boolean {
  for (const app of a.affectedApps) {
    if (Boolean(a.appPermissions[app]) !== Boolean(b.appPermissions[app])) {
      return false;
    }
  }
  if (a.permissions.length !== b.permissions.length) return false;
  for (let i = 0; i < a.permissions.length; i += 1) {
    if (a.permissions[i].enabled !== b.permissions[i].enabled) {
      return false;
    }
  }
  return true;
}

function getStateMeta(state: FeatureOperationalState) {
  switch (state) {
    case 'ENABLED':
      return {
        label: FEATURE_STATE_LABELS.ENABLED,
        icon: CheckCircle2,
        badgeClass:
          'text-success bg-success-container/60 border border-success/20',
      };
    case 'PARTIALLY_ENABLED':
      return {
        label: FEATURE_STATE_LABELS.PARTIALLY_ENABLED,
        icon: SlidersHorizontal,
        badgeClass:
          'text-warning bg-warning-container/70 border border-warning/25',
      };
    case 'DISABLED':
      return {
        label: FEATURE_STATE_LABELS.DISABLED,
        icon: Ban,
        badgeClass:
          'text-error bg-error-container/70 border border-error/25',
      };
  }
}

export const FeatureConfigPanel: React.FC<FeatureConfigPanelProps> = ({
  category,
  updatedByName,
  onSave,
  onBack,
}) => {
  const [draft, setDraft] = useState<FeaturePolicyCategory>(() => ({
    ...category,
    appPermissions: { ...category.appPermissions },
    permissions: category.permissions.map((p) => ({ ...p })),
  }));
  const [discardModalOpen, setDiscardModalOpen] = useState(false);
  const [confirmSaveModalOpen, setConfirmSaveModalOpen] = useState(false);
  const [lockNoticeKey, setLockNoticeKey] = useState<string | null>(null);

  const groupedPermissions = useMemo(() => {
    const groups = new Map<string, FeaturePermissionItem[]>();
    for (const perm of draft.permissions) {
      const list = groups.get(perm.group) ?? [];
      list.push(perm);
      groups.set(perm.group, list);
    }
    return Array.from(groups.entries());
  }, [draft.permissions]);

  const [expandedGroups, setExpandedGroups] = useState<Record<string, boolean>>(() => {
    const initial: Record<string, boolean> = {};
    for (const perm of category.permissions) {
      initial[perm.group] = true;
    }
    return initial;
  });

  const isDirty = useMemo(() => !arePoliciesEqual(category, draft), [category, draft]);
  const draftState = useMemo(() => computeCategoryState(draft), [draft]);
  const committedState = useMemo(() => computeCategoryState(category), [category]);
  const counts = useMemo(() => countEnabledPermissions(draft), [draft]);
  const stateMeta = getStateMeta(draftState);
  const StateIcon = stateMeta.icon;

  const committedStateMeta = getStateMeta(committedState);
  const CommittedStateIcon = committedStateMeta.icon;

  const etaRemainingAppsCount = useMemo(() => {
    if (draft.id !== 'eta') return 0;
    return draft.affectedApps.filter((app) => Boolean(draft.appPermissions[app])).length;
  }, [draft]);

  const changeSummary = useMemo(() => {
    const appChanges = draft.affectedApps
      .map((app) => ({
        appId: app,
        label: TARGET_APP_LABELS[app],
        from: Boolean(category.appPermissions[app]),
        to: Boolean(draft.appPermissions[app]),
      }))
      .filter((item) => item.from !== item.to);

    const permissionChanges = draft.permissions
      .map((p) => {
        const prev = category.permissions.find((orig) => orig.key === p.key);
        const from = Boolean(prev?.enabled);
        return {
          key: p.key,
          label: p.label,
          group: p.group,
          from,
          to: p.enabled,
        };
      })
      .filter((item) => item.from !== item.to);

    const disabledApps = appChanges.filter((c) => !c.to);
    const enabledApps = appChanges.filter((c) => c.to);
    const disabledPerms = permissionChanges.filter((c) => !c.to);
    const enabledPerms = permissionChanges.filter((c) => c.to);

    return {
      appChanges,
      permissionChanges,
      disabledApps,
      enabledApps,
      disabledPerms,
      enabledPerms,
      becomesFullyDisabled: draftState === 'DISABLED' && committedState !== 'DISABLED',
      hasRestrictions: disabledApps.length > 0 || disabledPerms.length > 0,
      stateChanged: committedState !== draftState,
      totalChanges: appChanges.length + permissionChanges.length,
    };
  }, [draft, category, draftState, committedState]);

  const handleToggleApp = (appId: TargetAppId, next: boolean) => {
    setDraft((prev) => ({
      ...prev,
      appPermissions: {
        ...prev.appPermissions,
        [appId]: next,
      },
    }));
  };

  const handleTogglePermission = (perm: FeaturePermissionItem, next: boolean) => {
    if (perm.locked) {
      setLockNoticeKey(perm.key);
      return;
    }
    setLockNoticeKey(null);
    setDraft((prev) => ({
      ...prev,
      permissions: prev.permissions.map((p) =>
        p.key === perm.key ? { ...p, enabled: next } : p
      ),
    }));
  };

  const handleBulkToggle = (enableAll: boolean) => {
    setLockNoticeKey(null);
    setDraft((prev) => applyQuickToggleCategory(prev, enableAll, updatedByName));
  };

  const handleAttemptBack = () => {
    if (isDirty) {
      setDiscardModalOpen(true);
    } else {
      onBack();
    }
  };

  const handleSaveRequest = () => {
    if (!isDirty) return;
    setConfirmSaveModalOpen(true);
  };

  const handleConfirmedSave = () => {
    setConfirmSaveModalOpen(false);
    onSave(draft);
    onBack();
  };

  const toggleGroup = (groupName: string) => {
    setExpandedGroups((prev) => ({
      ...prev,
      [groupName]: !prev[groupName],
    }));
  };

  return (
    <div className="p-gutter-md lg:p-gutter-lg max-w-5xl w-full mx-auto flex flex-col gap-section">
      {/* Top Action Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-start gap-3 min-w-0">
          <button
            type="button"
            onClick={handleAttemptBack}
            aria-label="Back to all feature categories"
            className="min-h-11 min-w-11 sm:min-h-0 sm:min-w-0 inline-flex items-center justify-center p-2 rounded-lg bg-surface border border-outline-variant text-on-surface hover:bg-surface-container-low active:scale-[0.97] transition-[background-color,transform] shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
          >
            <ArrowLeft className="w-4 h-4" aria-hidden="true" />
          </button>
          <div className="min-w-0">
            <p className="font-body text-body-sm text-on-surface-variant">
              System Settings · Feature Management · Configure Policy
            </p>
            <h1 className="font-headline text-headline-lg text-on-surface truncate">
              {draft.name}
            </h1>
          </div>
        </div>

        <div className="flex items-center gap-2.5 shrink-0 self-end sm:self-auto">
          {isDirty && (
            <span className="font-label text-label-md text-warning mr-1">
              Unsaved changes
            </span>
          )}
          <button
            type="button"
            onClick={handleAttemptBack}
            className="px-4 py-2 rounded bg-surface border border-outline-variant font-label text-label-lg text-on-surface hover:bg-surface-container-low active:scale-[0.97] transition-[background-color,transform] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
          >
            Cancel
          </button>
          <button
            type="button"
            disabled={!isDirty}
            onClick={handleSaveRequest}
            className="inline-flex items-center gap-2 px-4 py-2 rounded bg-primary text-on-primary font-label text-label-lg hover:bg-primary-navy active:scale-[0.97] transition-[background-color,transform] disabled:opacity-50 disabled:hover:bg-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
          >
            <Check className="w-4 h-4" aria-hidden="true" />
            <span>Save Changes</span>
          </button>
        </div>
      </div>

      {/* Section 1: Overall Status */}
      <section className="bg-surface border border-outline-variant rounded-lg p-gutter-lg flex flex-col gap-4">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-outline-variant pb-4">
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2.5">
              <h2 className="font-headline text-headline-md text-on-surface">
                Overall Operational Status
              </h2>
              <span
                className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded font-label text-label-md ${stateMeta.badgeClass}`}
              >
                <StateIcon className="w-3.5 h-3.5" aria-hidden="true" />
                <span>{stateMeta.label}</span>
              </span>
            </div>
            <p className="font-body text-body-md text-on-surface-variant mt-1">
              {draft.description}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <button
              type="button"
              disabled={draftState === 'ENABLED'}
              onClick={() => handleBulkToggle(true)}
              className="px-3.5 py-2 rounded bg-surface border border-outline-variant font-label text-label-md text-on-surface hover:bg-surface-container-low active:scale-[0.97] transition-[background-color,transform] disabled:opacity-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
            >
              Enable All
            </button>
            <button
              type="button"
              disabled={draftState === 'DISABLED'}
              onClick={() => handleBulkToggle(false)}
              className="px-3.5 py-2 rounded bg-surface border border-error/30 font-label text-label-md text-error hover:bg-error-container/40 active:scale-[0.97] transition-[background-color,transform] disabled:opacity-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
            >
              Disable Feature
            </button>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-x-5 gap-y-2 text-body-sm text-on-surface-variant">
          <span className="font-mono text-mono-sm tabular-nums text-on-surface">
            {counts.enabledCount} / {counts.totalCount} permissions active
          </span>
          <span aria-hidden="true">·</span>
          <span className="font-mono text-mono-sm tabular-nums text-on-surface">
            {counts.enabledAppsCount} / {counts.totalAppsCount} apps permitted
          </span>
          <span aria-hidden="true">·</span>
          <span>
            Last updated {formatPolicyTimestamp(category.lastUpdated)} by {category.updatedBy}
          </span>
        </div>

        {draft.sharedNote && (
          <div className="rounded-md bg-surface-container-low border border-outline-variant px-4 py-3 flex items-start gap-2.5">
            <Info className="w-4 h-4 text-primary shrink-0 mt-0.5" aria-hidden="true" />
            <div className="text-body-sm text-on-surface-variant">
              <span className="font-title text-title-sm text-on-surface">
                Shared ETA Dependency Rule:{' '}
              </span>
              {draft.sharedNote}{' '}
              {draft.id === 'eta' && (
                <span className="font-mono text-mono-sm tabular-nums text-on-surface">
                  ({etaRemainingAppsCount > 0 ? 'Backend ETA engine stays active' : 'All ETA consumers disabled'})
                </span>
              )}
            </div>
          </div>
        )}
      </section>

      {/* Section 2: Application Permissions */}
      <section className="bg-surface border border-outline-variant rounded-lg overflow-hidden">
        <div className="px-gutter-lg py-4 border-b border-outline-variant bg-surface-container-low">
          <h2 className="font-headline text-headline-md text-on-surface">
            Application Permissions
          </h2>
          <p className="font-body text-body-sm text-on-surface-variant mt-0.5">
            Enable or restrict this capability per connected application. Turning off every app disables the feature across the system.
          </p>
        </div>
        <div className="divide-y divide-outline-variant">
          {draft.affectedApps.map((appId) => {
            const enabled = Boolean(draft.appPermissions[appId]);
            const switchId = `app-switch-${draft.id}-${appId}`;
            return (
              <div
                key={appId}
                className="px-gutter-lg py-4 flex items-center justify-between gap-4 hover:bg-surface-container-low/50 transition-colors"
              >
                <label htmlFor={switchId} className="min-w-0 cursor-pointer flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-title text-title-sm text-on-surface">
                      {TARGET_APP_LABELS[appId]}
                    </span>
                    <span
                      className={`font-label text-label-md ${
                        enabled ? 'text-success' : 'text-on-surface-variant'
                      }`}
                    >
                      · {enabled ? 'Allowed' : 'Restricted'}
                    </span>
                  </div>
                  <p className="font-body text-body-sm text-on-surface-variant mt-0.5">
                    {TARGET_APP_DESCRIPTIONS[appId]}
                  </p>
                </label>
                <SwitchControl
                  id={switchId}
                  checked={enabled}
                  label={`${TARGET_APP_LABELS[appId]} permission for ${draft.name}`}
                  onChange={(next) => handleToggleApp(appId, next)}
                />
              </div>
            );
          })}
        </div>
      </section>

      {/* Section 3: Detailed Functional Permissions */}
      <section className="bg-surface border border-outline-variant rounded-lg overflow-hidden">
        <div className="px-gutter-lg py-4 border-b border-outline-variant bg-surface-container-low">
          <h2 className="font-headline text-headline-md text-on-surface">
            Detailed Functional Permissions
          </h2>
          <p className="font-body text-body-sm text-on-surface-variant mt-0.5">
            Select individual actions to configure partial feature behavior cleanly without turning off the entire module.
          </p>
        </div>

        <div className="divide-y divide-outline-variant">
          {groupedPermissions.map(([groupName, items]) => {
            const isExpanded = expandedGroups[groupName] ?? true;
            const activeInGroup = items.filter((i) => i.enabled).length;

            return (
              <div key={groupName}>
                <button
                  type="button"
                  aria-expanded={isExpanded}
                  onClick={() => toggleGroup(groupName)}
                  className="w-full px-gutter-lg py-3.5 flex items-center justify-between gap-3 bg-surface hover:bg-surface-container-low text-left transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-inset"
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    {isExpanded ? (
                      <ChevronDown className="w-4 h-4 text-on-surface-variant shrink-0" aria-hidden="true" />
                    ) : (
                      <ChevronRight className="w-4 h-4 text-on-surface-variant shrink-0" aria-hidden="true" />
                    )}
                    <span className="font-title text-title-sm text-on-surface truncate">
                      {groupName}
                    </span>
                  </div>
                  <span className="font-mono text-mono-sm tabular-nums text-on-surface-variant shrink-0">
                    {activeInGroup} / {items.length}
                  </span>
                </button>

                {isExpanded && (
                  <div className="divide-y divide-outline-variant border-t border-outline-variant bg-surface-container-low/30">
                    {items.map((perm) => {
                      const switchId = `perm-switch-${draft.id}-${perm.key}`;
                      return (
                        <div
                          key={perm.key}
                          className="px-gutter-lg py-3.5 pl-6 sm:pl-11 flex items-center justify-between gap-4"
                        >
                          <label
                            htmlFor={switchId}
                            className={`min-w-0 flex-1 ${perm.locked ? 'cursor-default' : 'cursor-pointer'}`}
                          >
                            <div className="flex flex-wrap items-center gap-2">
                              <span className="font-title text-title-sm text-on-surface">
                                {perm.label}
                              </span>
                              {perm.locked && (
                                <span className="inline-flex items-center gap-1 font-label text-label-md text-primary">
                                  <Lock className="w-3 h-3" aria-hidden="true" />
                                  <span>Protected Safeguard</span>
                                </span>
                              )}
                            </div>
                            <p className="font-body text-body-sm text-on-surface-variant mt-0.5">
                              {perm.description}
                            </p>
                            {perm.locked && (lockNoticeKey === perm.key || perm.lockReason) && (
                              <p className="font-body text-body-sm text-primary mt-1">
                                {perm.lockReason}
                              </p>
                            )}
                          </label>
                          <SwitchControl
                            id={switchId}
                            checked={perm.enabled}
                            disabled={perm.locked}
                            label={perm.label}
                            onChange={(next) => handleTogglePermission(perm, next)}
                          />
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </section>

      {/* Bottom Save Bar for Long Configuration Forms */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-2 border-t border-outline-variant">
        <p className="font-body text-body-sm text-on-surface-variant">
          {isDirty
            ? 'Changes remain staged locally until you select Save Changes.'
            : 'All configuration controls match the currently active policy.'}
        </p>
        <div className="flex items-center gap-2.5 self-end sm:self-auto">
          <button
            type="button"
            onClick={handleAttemptBack}
            className="px-4 py-2 rounded bg-surface border border-outline-variant font-label text-label-lg text-on-surface hover:bg-surface-container-low active:scale-[0.97] transition-[background-color,transform] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
          >
            Cancel
          </button>
          <button
            type="button"
            disabled={!isDirty}
            onClick={handleSaveRequest}
            className="inline-flex items-center gap-2 px-4 py-2 rounded bg-primary text-on-primary font-label text-label-lg hover:bg-primary-navy active:scale-[0.97] transition-[background-color,transform] disabled:opacity-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
          >
            <Check className="w-4 h-4" aria-hidden="true" />
            <span>Save Changes</span>
          </button>
        </div>
      </div>

      {/* Discard Unsaved Changes Confirmation */}
      <Modal
        open={discardModalOpen}
        onClose={() => setDiscardModalOpen(false)}
        title="Discard Unsaved Policy Changes?"
        maxWidthClass="max-w-md"
        footer={
          <>
            <button
              type="button"
              onClick={() => setDiscardModalOpen(false)}
              className="px-4 py-2 rounded bg-surface border border-outline-variant font-label text-label-lg text-on-surface hover:bg-surface-container-low active:scale-[0.97] transition-[background-color,transform] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
            >
              Keep Editing
            </button>
            <button
              type="button"
              onClick={() => {
                setDiscardModalOpen(false);
                onBack();
              }}
              className="px-4 py-2 rounded bg-error text-on-error font-label text-label-lg hover:opacity-95 active:scale-[0.97] transition-[opacity,transform] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
            >
              Discard Changes
            </button>
          </>
        }
      >
        <p className="font-body text-body-md text-on-surface-variant">
          You have unsaved permission edits in <strong className="text-on-surface">{draft.name}</strong>. Leaving now will revert all switches to their last saved policy.
        </p>
      </Modal>

      {/* Save Policy Changes Confirmation & Diff Modal */}
      <Modal
        open={confirmSaveModalOpen}
        onClose={() => setConfirmSaveModalOpen(false)}
        title={`Confirm ${draft.name} Changes`}
        subtitle={`${changeSummary.totalChanges} ${
          changeSummary.totalChanges === 1 ? 'change' : 'changes'
        } ready to apply across connected applications.`}
        maxWidthClass="max-w-lg"
        footer={
          <>
            <button
              type="button"
              onClick={() => setConfirmSaveModalOpen(false)}
              className="px-4 py-2 rounded bg-surface border border-outline-variant font-label text-label-lg text-on-surface hover:bg-surface-container-low active:scale-[0.97] transition-[background-color,transform] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={handleConfirmedSave}
              className={`inline-flex items-center gap-2 px-4 py-2 rounded font-label text-label-lg active:scale-[0.97] transition-[background-color,opacity,transform] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary ${
                changeSummary.becomesFullyDisabled
                  ? 'bg-error text-on-error hover:opacity-95'
                  : 'bg-primary text-on-primary hover:bg-primary-navy'
              }`}
            >
              <Check className="w-4 h-4" aria-hidden="true" />
              <span>Confirm &amp; Save</span>
            </button>
          </>
        }
      >
        <div className="flex flex-col gap-4">
          {/* Impact Banner */}
          {changeSummary.becomesFullyDisabled || changeSummary.hasRestrictions ? (
            <div className="flex items-start gap-3 rounded-md bg-warning-container/40 border border-warning/25 p-3">
              <AlertTriangle className="w-5 h-5 text-warning shrink-0 mt-0.5" aria-hidden="true" />
              <p className="text-body-sm text-on-surface">
                {changeSummary.becomesFullyDisabled ? (
                  <>
                    Saving sets <strong>{draft.name}</strong> to <strong>Disabled</strong> across all
                    affected applications immediately.
                  </>
                ) : (
                  <>
                    Turning off selected apps or permissions restricts active capabilities across
                    connected apps immediately.
                  </>
                )}
              </p>
            </div>
          ) : (
            <div className="flex items-start gap-3 rounded-md bg-primary-container/35 border border-primary/20 p-3">
              <Info className="w-5 h-5 text-primary shrink-0 mt-0.5" aria-hidden="true" />
              <p className="text-body-sm text-on-surface">
                Review the staged updates below before applying them to{' '}
                <strong>{draft.name}</strong>.
              </p>
            </div>
          )}

          {/* Operational Status Transition */}
          <div className="rounded-md border border-outline-variant bg-surface-container-low px-3.5 py-2.5 flex flex-wrap items-center justify-between gap-2">
            <span className="font-label text-label-md text-on-surface-variant">
              Operational status
            </span>
            <div className="flex flex-wrap items-center gap-2">
              <span
                className={`inline-flex items-center gap-1.5 px-2 py-0.5 rounded font-label text-label-md ${committedStateMeta.badgeClass}`}
              >
                <CommittedStateIcon className="w-3.5 h-3.5" aria-hidden="true" />
                <span>{committedStateMeta.label}</span>
              </span>
              {changeSummary.stateChanged && (
                <>
                  <ArrowRight className="w-3.5 h-3.5 text-on-surface-variant" aria-hidden="true" />
                  <span
                    className={`inline-flex items-center gap-1.5 px-2 py-0.5 rounded font-label text-label-md ${stateMeta.badgeClass}`}
                  >
                    <StateIcon className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>{stateMeta.label}</span>
                  </span>
                </>
              )}
            </div>
          </div>

          {/* Application Access Changes */}
          {changeSummary.appChanges.length > 0 && (
            <div>
              <p className="font-label text-label-md text-on-surface mb-1.5">
                Application access changes ({changeSummary.appChanges.length})
              </p>
              <ul className="divide-y divide-outline-variant rounded-md border border-outline-variant bg-surface overflow-hidden">
                {changeSummary.appChanges.map((item) => (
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

          {/* Detailed Permission Changes */}
          {changeSummary.permissionChanges.length > 0 && (
            <div>
              <p className="font-label text-label-md text-on-surface mb-1.5">
                Functional permission changes ({changeSummary.permissionChanges.length})
              </p>
              <ul className="divide-y divide-outline-variant rounded-md border border-outline-variant bg-surface max-h-56 overflow-y-auto">
                {changeSummary.permissionChanges.map((item) => (
                  <li
                    key={item.key}
                    className="px-3 py-2 flex items-center justify-between gap-3 text-body-sm"
                  >
                    <div className="min-w-0">
                      <p className="font-medium text-on-surface truncate">{item.label}</p>
                      <p className="text-body-sm text-on-surface-variant truncate">{item.group}</p>
                    </div>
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

          {/* ETA Engine Shared Dependency Reminder */}
          {draft.id === 'eta' && changeSummary.appChanges.length > 0 && (
            <p className="font-body text-body-sm text-on-surface-variant">
              Shared ETA Rule:{' '}
              <span className="text-on-surface font-medium">
                {etaRemainingAppsCount > 0
                  ? 'Backend ETA calculations stay active for remaining permitted apps.'
                  : 'All ETA consumers are restricted; backend ETA broadcast pauses.'}
              </span>
            </p>
          )}
        </div>
      </Modal>
    </div>
  );
};
