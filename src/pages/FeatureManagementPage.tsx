import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  ArrowRight,
  Ban,
  BusFront,
  Check,
  CheckCircle2,
  ClipboardCheck,
  Clock,
  Info,
  LayoutDashboard,
  MapPin,
  PhoneCall,
  RotateCcw,
  SlidersHorizontal,
  Smartphone,
  UserCheck,
} from 'lucide-react';
import { FeatureConfigPanel } from '../components/FeatureConfigPanel';
import { Modal } from '../components/Modal';
import {
  applyQuickToggleCategory,
  computeCategoryState,
  countEnabledPermissions,
  FEATURE_STATE_LABELS,
  formatPolicyTimestamp,
  TARGET_APP_LABELS,
} from '../store/featurePolicies';
import { useTransit } from '../store/TransitContext';
import {
  FeatureCategoryId,
  FeatureOperationalState,
  FeaturePolicyCategory,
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
    featurePolicies,
    adminProfile,
    updateFeatureCategory,
    toggleFeatureCategoryState,
    resetFeaturePolicies,
  } = useTransit();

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

  const handleQuickSwitch = (cat: FeaturePolicyCategory) => {
    const current = computeCategoryState(cat);
    setPendingQuickAction({
      category: cat,
      enable: current === 'DISABLED',
    });
  };

  if (selectedCategory) {
    return (
      <FeatureConfigPanel
        category={selectedCategory}
        updatedByName={adminProfile.name}
        onSave={updateFeatureCategory}
        onBack={() => setSelectedCategoryId(null)}
      />
    );
  }

  return (
    <div className="p-gutter-md lg:p-gutter-lg max-w-7xl w-full mx-auto flex flex-col gap-section">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <p className="font-body text-body-sm text-on-surface-variant">
            System Settings · Feature Management
          </p>
          <h1 className="font-headline text-headline-lg text-on-surface mt-0.5">
            Centralized Feature Control
          </h1>
          <p className="font-body text-body-md text-on-surface-variant mt-1">
            Enable, disable, or partially configure system features across School Dashboard, Bus App, Parent App, and Fleet Manager.
          </p>
        </div>

        <button
          type="button"
          onClick={() => setResetDefaultsOpen(true)}
          className="inline-flex items-center gap-2 px-4 py-2 rounded bg-surface border border-outline-variant font-label text-label-lg text-on-surface hover:bg-surface-container-low active:scale-[0.97] transition-[background-color,transform] shrink-0 self-start sm:self-auto focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
        >
          <RotateCcw className="w-4 h-4" aria-hidden="true" />
          <span>Restore Enabled Defaults</span>
        </button>
      </div>

      {/* Feature Category Cards Grid */}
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
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded bg-surface border border-outline-variant font-label text-label-md text-on-surface hover:bg-surface-container-low hover:border-primary/50 active:scale-[0.97] transition-[background-color,border-color,transform] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
                  >
                    <SlidersHorizontal className="w-3.5 h-3.5 text-primary" aria-hidden="true" />
                    <span>Configure</span>
                  </button>
                </div>
              </article>
            );
          })}
      </section>

      {/* Confirmation & Changes Modal for Quick Toggle */}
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

              {/* Operational Status Transition */}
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

      {/* Restore Defaults Confirmation Modal */}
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
