import React, { useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  BusFront,
  Check,
  Info,
  Lock,
  RotateCcw,
  ShieldCheck,
  Smartphone,
  UserCheck,
} from 'lucide-react';
import {
  ENTITY_POLICY_CONFIG,
  ENTITY_TYPE_LABELS,
  getIndividualCategory,
  resolveIndividualPermissions,
} from '../store/featurePolicies';
import {
  FeaturePolicyCategory,
  IndividualEntityType,
  IndividualFeatureOverride,
} from '../types/transit';
import { Modal } from './Modal';

export interface SelectedIndividualTarget {
  entityType: IndividualEntityType;
  id: string;
  name: string;
  secondaryId: string;
  metaText: string;
  isAccountDisabled?: boolean;
}

interface IndividualFeaturePanelProps {
  target: SelectedIndividualTarget;
  schoolId: string;
  policies: FeaturePolicyCategory[];
  overrides: IndividualFeatureOverride[];
  onSave: (
    entityType: IndividualEntityType,
    entityId: string,
    permissionStates: Record<string, boolean>
  ) => void;
  onResetAll: (entityType: IndividualEntityType, entityId: string) => void;
}

const ENTITY_CARD_ICON: Record<IndividualEntityType, React.FC<{ className?: string }>> = {
  student: Smartphone,
  conductor: UserCheck,
  fleetManager: BusFront,
};

export const IndividualFeaturePanel: React.FC<IndividualFeaturePanelProps> = ({
  target,
  schoolId,
  policies,
  overrides,
  onSave,
  onResetAll,
}) => {
  const scopeConfig = ENTITY_POLICY_CONFIG[target.entityType];
  const globalCategory = useMemo(
    () => getIndividualCategory(policies, target.entityType),
    [policies, target.entityType]
  );

  const resolvedPermissions = useMemo(
    () =>
      resolveIndividualPermissions(
        policies,
        overrides,
        schoolId,
        target.entityType,
        target.id
      ),
    [policies, overrides, schoolId, target.entityType, target.id]
  );

  const savedStatesMap = useMemo(() => {
    const map: Record<string, boolean> = {};
    for (const perm of resolvedPermissions) {
      map[perm.key] = perm.enabled;
    }
    return map;
  }, [resolvedPermissions]);

  const [draftStates, setDraftStates] = useState<Record<string, boolean>>(savedStatesMap);
  const [confirmSaveOpen, setConfirmSaveOpen] = useState(false);
  const [confirmResetAllOpen, setConfirmResetAllOpen] = useState(false);
  const [lockNoticeKey, setLockNoticeKey] = useState<string | null>(null);

  // Sync draft when saved states change externally (e.g. Reset in the Changes table below)
  useEffect(() => {
    setDraftStates(savedStatesMap);
    setLockNoticeKey(null);
  }, [savedStatesMap, target.entityType, target.id]);

  const isDirty = useMemo(
    () =>
      resolvedPermissions.some(
        (perm) => !perm.locked && Boolean(draftStates[perm.key]) !== perm.enabled
      ),
    [resolvedPermissions, draftStates]
  );

  const savedOverridesCount = useMemo(
    () => resolvedPermissions.filter((perm) => perm.isOverridden).length,
    [resolvedPermissions]
  );

  const draftOverridesCount = useMemo(
    () =>
      resolvedPermissions.filter(
        (perm) => !perm.locked && Boolean(draftStates[perm.key]) !== perm.globalDefault
      ).length,
    [resolvedPermissions, draftStates]
  );

  const stagedChanges = useMemo(() => {
    return resolvedPermissions
      .filter((perm) => !perm.locked)
      .map((perm) => {
        const nextEnabled = Boolean(draftStates[perm.key]);
        return {
          key: perm.key,
          label: perm.label,
          group: perm.group,
          from: perm.enabled,
          to: nextEnabled,
          globalDefault: perm.globalDefault,
          restoresGlobal: nextEnabled === perm.globalDefault,
        };
      })
      .filter((item) => item.from !== item.to);
  }, [resolvedPermissions, draftStates]);

  const activeOverridesForConfirmReset = useMemo(
    () => resolvedPermissions.filter((perm) => !perm.locked && perm.isOverridden),
    [resolvedPermissions]
  );

  const handleToggle = (key: string, nextValue: boolean, locked?: boolean) => {
    if (locked) {
      setLockNoticeKey(key);
      return;
    }
    setLockNoticeKey(null);
    setDraftStates((prev) => ({
      ...prev,
      [key]: nextValue,
    }));
  };

  const handleResetSingleDraft = (key: string, globalDefault: boolean) => {
    setLockNoticeKey(null);
    setDraftStates((prev) => ({
      ...prev,
      [key]: globalDefault,
    }));
  };

  const handleDiscardDraft = () => {
    setDraftStates(savedStatesMap);
    setLockNoticeKey(null);
  };

  const handleConfirmedSave = () => {
    setConfirmSaveOpen(false);
    onSave(target.entityType, target.id, draftStates);
  };

  const handleConfirmedResetAll = () => {
    setConfirmResetAllOpen(false);
    onResetAll(target.entityType, target.id);
  };

  const Icon = ENTITY_CARD_ICON[target.entityType];
  const categoryAppDisabled =
    globalCategory &&
    globalCategory.affectedApps.length > 0 &&
    globalCategory.affectedApps.every((appId) => !globalCategory.appPermissions[appId]);

  return (
    <section
      aria-label={`${target.name} ${scopeConfig.cardTitle}`}
      className="bg-surface border border-outline-variant rounded-lg overflow-hidden"
    >
      {/* Selected Individual Header */}
      <div className="px-gutter-lg py-4 border-b border-outline-variant bg-surface-container-low flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div className="flex items-start gap-3 min-w-0">
          <div className="w-10 h-10 rounded-lg bg-primary-container text-on-primary-container flex items-center justify-center shrink-0 mt-0.5">
            <Icon className="w-5 h-5" aria-hidden="true" />
          </div>
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="font-headline text-headline-md text-on-surface truncate">
                {scopeConfig.cardTitle}
              </h2>
              <span className="font-label text-label-md text-primary bg-primary-container/60 border border-primary/20 px-2 py-0.5 rounded">
                {ENTITY_TYPE_LABELS[target.entityType]}
              </span>
              {savedOverridesCount > 0 ? (
                <span className="font-mono text-mono-sm tabular-nums text-warning bg-warning-container/70 border border-warning/25 px-2 py-0.5 rounded">
                  {savedOverridesCount} {savedOverridesCount === 1 ? 'override' : 'overrides'} active
                </span>
              ) : (
                <span className="font-label text-label-md text-on-surface-variant">
                  · Using global defaults
                </span>
              )}
            </div>
            <p className="font-body text-body-md text-on-surface mt-1">
              <span className="font-semibold">{target.name}</span>{' '}
              <span className="font-mono text-mono-sm tabular-nums text-on-surface-variant">
                ({target.secondaryId})
              </span>{' '}
              <span className="text-on-surface-variant">· {target.metaText}</span>
            </p>
            <p className="font-body text-body-sm text-on-surface-variant mt-0.5">
              {scopeConfig.cardDescription}
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0 self-end lg:self-auto">
          {savedOverridesCount > 0 && (
            <button
              type="button"
              onClick={() => setConfirmResetAllOpen(true)}
              className="min-h-11 sm:min-h-0 inline-flex items-center gap-1.5 px-3 py-2 rounded bg-surface border border-outline-variant font-label text-label-md text-on-surface hover:bg-surface-container-low active:scale-[0.97] transition-[background-color,transform] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
            >
              <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Reset All to Global</span>
            </button>
          )}
          {isDirty && (
            <button
              type="button"
              onClick={handleDiscardDraft}
              className="min-h-11 sm:min-h-0 px-3.5 py-2 rounded bg-surface border border-outline-variant font-label text-label-lg text-on-surface hover:bg-surface-container-low active:scale-[0.97] transition-[background-color,transform] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
            >
              Cancel
            </button>
          )}
          <button
            type="button"
            disabled={!isDirty}
            onClick={() => setConfirmSaveOpen(true)}
            className="min-h-11 sm:min-h-0 inline-flex items-center gap-2 px-4 py-2 rounded bg-primary text-on-primary font-label text-label-lg hover:bg-primary-navy active:scale-[0.97] transition-[background-color,transform] disabled:opacity-50 disabled:hover:bg-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
          >
            <Check className="w-4 h-4" aria-hidden="true" />
            <span>Save Changes</span>
          </button>
        </div>
      </div>

      {/* Contextual Notices */}
      {(target.isAccountDisabled || categoryAppDisabled) && (
        <div className="px-gutter-lg py-3 border-b border-outline-variant bg-warning-container/35 flex flex-col gap-1.5">
          {target.isAccountDisabled && (
            <div className="flex items-start gap-2.5 text-body-sm text-on-surface">
              <ShieldCheck className="w-4 h-4 text-primary shrink-0 mt-0.5" aria-hidden="true" />
              <span>
                This conductor account is currently <strong>Disabled</strong>. The mandatory{' '}
                <strong>Block Disabled Conductor Accounts</strong> safeguard stays locked and cannot
                be bypassed by individual overrides.
              </span>
            </div>
          )}
          {categoryAppDisabled && (
            <div className="flex items-start gap-2.5 text-body-sm text-on-surface">
              <AlertTriangle className="w-4 h-4 text-warning shrink-0 mt-0.5" aria-hidden="true" />
              <span>
                The global <strong>{globalCategory?.name}</strong> module is currently turned off at
                the application level. Individual overrides are saved safely, while global policy
                defaults remain unchanged.
              </span>
            </div>
          )}
        </div>
      )}

      {/* Permissions List */}
      <div className="divide-y divide-outline-variant">
        {resolvedPermissions.map((perm) => {
          const currentValue = perm.locked ? true : Boolean(draftStates[perm.key]);
          const isDraftOverridden = !perm.locked && currentValue !== perm.globalDefault;
          const isModifiedFromSaved = !perm.locked && currentValue !== perm.enabled;
          const switchId = `ind-perm-${target.entityType}-${target.id}-${perm.key}`;

          return (
            <div
              key={perm.key}
              className={`px-gutter-lg py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 transition-colors ${
                isDraftOverridden ? 'bg-primary-container/15' : 'hover:bg-surface-container-low/50'
              }`}
            >
              <label
                htmlFor={switchId}
                className={`min-w-0 flex-1 ${perm.locked ? 'cursor-default' : 'cursor-pointer'}`}
              >
                <div className="flex flex-wrap items-center gap-2">
                  <span className="font-title text-title-sm text-on-surface">{perm.label}</span>
                  {perm.locked ? (
                    <span className="inline-flex items-center gap-1 font-label text-label-md text-primary">
                      <Lock className="w-3 h-3" aria-hidden="true" />
                      <span>Locked Security Safeguard</span>
                    </span>
                  ) : isDraftOverridden ? (
                    <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded font-label text-label-sm bg-warning-container/70 text-warning border border-warning/25">
                      Individual Override
                    </span>
                  ) : (
                    <span className="font-label text-label-sm text-on-surface-variant">
                      · Matches global default
                    </span>
                  )}
                  {isModifiedFromSaved && (
                    <span className="font-label text-label-sm text-primary">· Unsaved</span>
                  )}
                </div>

                <p className="font-body text-body-sm text-on-surface-variant mt-0.5">
                  {perm.description}
                </p>

                <div className="flex flex-wrap items-center gap-x-3 gap-y-1 mt-1.5 text-label-md text-on-surface-variant">
                  <span>
                    Global Default:{' '}
                    <strong className={perm.globalDefault ? 'text-success' : 'text-error'}>
                      {perm.globalDefault ? 'Enabled' : 'Disabled'}
                    </strong>
                  </span>
                  {!perm.locked && (
                    <>
                      <span aria-hidden="true">·</span>
                      <span>
                        Individual Setting:{' '}
                        <strong className={currentValue ? 'text-success' : 'text-error'}>
                          {currentValue ? 'Enabled' : 'Disabled'}
                        </strong>
                      </span>
                    </>
                  )}
                </div>

                {perm.locked && (lockNoticeKey === perm.key || perm.lockReason) && (
                  <p className="font-body text-body-sm text-primary mt-1">{perm.lockReason}</p>
                )}
              </label>

              <div className="flex items-center justify-end gap-3 shrink-0">
                {!perm.locked && isDraftOverridden && (
                  <button
                    type="button"
                    onClick={() => handleResetSingleDraft(perm.key, perm.globalDefault)}
                    className="min-h-11 sm:min-h-0 inline-flex items-center gap-1 px-2.5 py-1 rounded border border-outline-variant bg-surface font-label text-label-md text-on-surface hover:bg-surface-container-low active:scale-[0.97] transition-[background-color,transform] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
                  >
                    <RotateCcw className="w-3 h-3" aria-hidden="true" />
                    <span>Reset</span>
                  </button>
                )}

                <button
                  id={switchId}
                  type="button"
                  role="switch"
                  aria-checked={currentValue}
                  aria-label={`${perm.label} for ${target.name}`}
                  disabled={perm.locked}
                  onClick={() => handleToggle(perm.key, !currentValue, perm.locked)}
                  className={`relative inline-flex h-6 w-11 shrink-0 items-center rounded-full border transition-[background-color,border-color,transform] duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary ${
                    perm.locked
                      ? 'bg-surface-container border-outline-variant opacity-60 cursor-not-allowed'
                      : currentValue
                        ? 'bg-primary border-primary'
                        : 'bg-surface-container-high/70 border-outline-variant hover:border-outline'
                  }`}
                >
                  <span
                    className={`pointer-events-none inline-block h-4 w-4 rounded-full bg-surface shadow-xs transition-transform duration-150 ${
                      currentValue ? 'translate-x-6' : 'translate-x-1'
                    }`}
                  />
                </button>
              </div>
            </div>
          );
        })}
      </div>

      {/* Bottom Action Footer */}
      <div className="px-gutter-lg py-3.5 border-t border-outline-variant bg-surface-container-low/60 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <p className="font-body text-body-sm text-on-surface-variant">
          {isDirty ? (
            <>
              <span className="font-medium text-warning">
                {stagedChanges.length} unsaved {stagedChanges.length === 1 ? 'change' : 'changes'}
              </span>{' '}
              — global defaults remain unchanged when saving individual settings.
            </>
          ) : draftOverridesCount > 0 ? (
            `Showing ${draftOverridesCount} active individual ${
              draftOverridesCount === 1 ? 'override' : 'overrides'
            } for ${target.name}.`
          ) : (
            `All configurable settings for ${target.name} currently follow global defaults.`
          )}
        </p>

        <div className="flex items-center gap-2.5 self-end sm:self-auto">
          {isDirty && (
            <button
              type="button"
              onClick={handleDiscardDraft}
              className="min-h-11 sm:min-h-0 px-3.5 py-2 rounded bg-surface border border-outline-variant font-label text-label-lg text-on-surface hover:bg-surface-container-low active:scale-[0.97] transition-[background-color,transform] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
            >
              Cancel
            </button>
          )}
          <button
            type="button"
            disabled={!isDirty}
            onClick={() => setConfirmSaveOpen(true)}
            className="min-h-11 sm:min-h-0 inline-flex items-center gap-2 px-4 py-2 rounded bg-primary text-on-primary font-label text-label-lg hover:bg-primary-navy active:scale-[0.97] transition-[background-color,transform] disabled:opacity-50 disabled:hover:bg-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
          >
            <Check className="w-4 h-4" aria-hidden="true" />
            <span>Save Changes</span>
          </button>
        </div>
      </div>

      {/* Save Individual Overrides Confirmation & Changes Modal */}
      <Modal
        open={confirmSaveOpen}
        onClose={() => setConfirmSaveOpen(false)}
        title={`Confirm Individual Changes for ${target.name}`}
        subtitle={`${stagedChanges.length} ${
          stagedChanges.length === 1 ? 'permission change' : 'permission changes'
        } will apply only to ${target.name} (${target.secondaryId}).`}
        maxWidthClass="max-w-lg"
        footer={
          <>
            <button
              type="button"
              onClick={() => setConfirmSaveOpen(false)}
              className="px-4 py-2 rounded bg-surface border border-outline-variant font-label text-label-lg text-on-surface hover:bg-surface-container-low active:scale-[0.97] transition-[background-color,transform] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={handleConfirmedSave}
              className="inline-flex items-center gap-2 px-4 py-2 rounded bg-primary text-on-primary font-label text-label-lg hover:bg-primary-navy active:scale-[0.97] transition-[background-color,transform] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
            >
              <Check className="w-4 h-4" aria-hidden="true" />
              <span>Confirm &amp; Save</span>
            </button>
          </>
        }
      >
        <div className="flex flex-col gap-4">
          <div className="flex items-start gap-3 rounded-md bg-primary-container/35 border border-primary/20 p-3">
            <Info className="w-5 h-5 text-primary shrink-0 mt-0.5" aria-hidden="true" />
            <p className="font-body text-body-sm text-on-surface">
              These updates affect only <strong>{target.name}</strong> (
              {ENTITY_TYPE_LABELS[target.entityType]}). Global feature defaults remain untouched.
            </p>
          </div>

          <div>
            <p className="font-label text-label-md text-on-surface mb-1.5">
              Changes to apply ({stagedChanges.length})
            </p>
            <ul className="divide-y divide-outline-variant rounded-md border border-outline-variant bg-surface max-h-56 overflow-y-auto">
              {stagedChanges.map((item) => (
                <li
                  key={item.key}
                  className="px-3 py-2.5 flex items-center justify-between gap-3 text-body-sm"
                >
                  <div className="min-w-0">
                    <p className="font-medium text-on-surface truncate">{item.label}</p>
                    <p className="text-body-sm text-on-surface-variant">
                      Global default: {item.globalDefault ? 'Enabled' : 'Disabled'}
                      {item.restoresGlobal ? ' · Restores default' : ' · Custom override'}
                    </p>
                  </div>
                  <span
                    className={`font-label text-label-md shrink-0 ${
                      item.to ? 'text-success' : 'text-error'
                    }`}
                  >
                    {item.from ? 'Enabled' : 'Disabled'} → {item.to ? 'Enabled' : 'Disabled'}
                  </span>
                </li>
              ))}
            </ul>
          </div>
        </div>
      </Modal>

      {/* Reset All Individual Overrides Confirmation Modal */}
      <Modal
        open={confirmResetAllOpen}
        onClose={() => setConfirmResetAllOpen(false)}
        title={`Reset All Overrides for ${target.name}?`}
        subtitle={`${activeOverridesForConfirmReset.length} overridden ${
          activeOverridesForConfirmReset.length === 1 ? 'permission' : 'permissions'
        } will return to global defaults.`}
        maxWidthClass="max-w-md"
        footer={
          <>
            <button
              type="button"
              onClick={() => setConfirmResetAllOpen(false)}
              className="px-4 py-2 rounded bg-surface border border-outline-variant font-label text-label-lg text-on-surface hover:bg-surface-container-low active:scale-[0.97] transition-[background-color,transform] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={handleConfirmedResetAll}
              className="inline-flex items-center gap-2 px-4 py-2 rounded bg-primary text-on-primary font-label text-label-lg hover:bg-primary-navy active:scale-[0.97] transition-[background-color,transform] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
            >
              <RotateCcw className="w-4 h-4" aria-hidden="true" />
              <span>Confirm Reset</span>
            </button>
          </>
        }
      >
        <div className="flex flex-col gap-3">
          <p className="font-body text-body-md text-on-surface-variant">
            All custom overrides saved for <strong className="text-on-surface">{target.name}</strong>{' '}
            will be removed so they inherit your school’s global defaults.
          </p>
          <ul className="divide-y divide-outline-variant rounded-md border border-outline-variant bg-surface max-h-48 overflow-y-auto">
            {activeOverridesForConfirmReset.map((item) => (
              <li
                key={item.key}
                className="px-3 py-2 flex items-center justify-between gap-3 text-body-sm"
              >
                <span className="font-medium text-on-surface truncate">{item.label}</span>
                <span className="font-label text-label-md text-primary shrink-0">
                  {item.enabled ? 'Enabled' : 'Disabled'} →{' '}
                  {item.globalDefault ? 'Enabled' : 'Disabled'}
                </span>
              </li>
            ))}
          </ul>
        </div>
      </Modal>
    </section>
  );
};
