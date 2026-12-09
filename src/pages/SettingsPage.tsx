import React, { useMemo, useState } from 'react';
import { ArrowRight, Loader2, LogOut, Moon, RotateCcw, SlidersHorizontal, Sun } from 'lucide-react';
import { FeatureLockedNotice } from '../components/FeatureLockedNotice';
import { Modal } from '../components/Modal';
import {
  computeCategoryState,
  isFeaturePermissionActive,
} from '../store/featurePolicies';
import { useTransit } from '../store/TransitContext';

export const SettingsPage: React.FC = () => {
  const {
    adminProfile,
    schoolProfile,
    preferences,
    featurePolicies,
    updateAdminProfile,
    updateSchoolProfile,
    updatePreferences,
    resetDemoData,
    navigate,
    logout,
    addToast,
  } = useTransit();

  const [name, setName] = useState(adminProfile.name);
  const [email, setEmail] = useState(adminProfile.email);
  const [phone, setPhone] = useState(adminProfile.phone);

  const [schoolName, setSchoolName] = useState(schoolProfile.name);
  const [address, setAddress] = useState(schoolProfile.address);

  const [resetConfirmOpen, setResetConfirmOpen] = useState(false);
  const [savingProfile, setSavingProfile] = useState(false);
  const [savingSchool, setSavingSchool] = useState(false);
  const [isResetting, setIsResetting] = useState(false);

  const handleSaveProfile = (e: React.FormEvent) => {
    e.preventDefault();
    if (savingProfile) return;
    if (!name.trim() || !email.trim()) {
      addToast('Administrator name and email are required', 'error');
      return;
    }
    setSavingProfile(true);
    updateAdminProfile({ name: name.trim(), email: email.trim(), phone: phone.trim() });
    window.setTimeout(() => setSavingProfile(false), 280);
  };

  const handleSaveSchool = (e: React.FormEvent) => {
    e.preventDefault();
    if (savingSchool) return;
    if (!schoolName.trim()) {
      addToast('School name is required', 'error');
      return;
    }
    setSavingSchool(true);
    updateSchoolProfile({ name: schoolName.trim(), address: address.trim() });
    window.setTimeout(() => setSavingSchool(false), 280);
  };

  const handleRestoreDefaults = () => {
    if (isResetting) return;
    setIsResetting(true);
    resetDemoData();
    setResetConfirmOpen(false);
    setIsResetting(false);
  };

  const adminSettingsEnabled = isFeaturePermissionActive(
    featurePolicies,
    'schoolDashboard',
    'administrativeSettings',
    'schoolDashboard'
  );

  const policySummary = useMemo(() => {
    const enabled = featurePolicies.filter((c) => computeCategoryState(c) === 'ENABLED').length;
    const partial = featurePolicies.filter(
      (c) => computeCategoryState(c) === 'PARTIALLY_ENABLED'
    ).length;
    const disabled = featurePolicies.filter((c) => computeCategoryState(c) === 'DISABLED').length;
    return { enabled, partial, disabled };
  }, [featurePolicies]);

  return (
    <div className="p-gutter-md lg:p-gutter-lg flex flex-col gap-section max-w-4xl w-full mx-auto">
      <div>
        <p className="font-body text-body-sm text-on-surface-variant">System Settings</p>
        <h1 className="font-headline text-headline-lg text-on-surface mt-0.5">Settings</h1>
        <p className="font-body text-body-md text-on-surface-variant mt-1">
          Manage your administrator profile, school details, appearance, and system-wide feature policies.
        </p>
      </div>

      {/* System Settings -> Feature Management Shortcut */}
      <section className="bg-surface border border-outline-variant rounded-lg p-gutter-lg flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-start gap-3.5 min-w-0">
          <div className="w-10 h-10 rounded-lg bg-primary-container text-on-primary-container flex items-center justify-center shrink-0">
            <SlidersHorizontal className="w-5 h-5" aria-hidden="true" />
          </div>
          <div className="min-w-0">
            <h2 className="font-headline text-headline-md text-on-surface">
              Feature Management
            </h2>
            <p className="font-body text-body-sm text-on-surface-variant mt-0.5">
              Centrally enable, disable, or partially configure features across School Dashboard, Bus App, Parent App, and Fleet Manager.
            </p>
            <p className="font-mono text-mono-sm tabular-nums text-on-surface-variant mt-1.5">
              {policySummary.enabled} Enabled · {policySummary.partial} Partially Enabled ·{' '}
              {policySummary.disabled} Disabled
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={() => navigate('feature-management')}
          className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded bg-primary text-on-primary font-label text-label-lg hover:bg-primary-navy active:scale-[0.97] transition-[background-color,transform] shrink-0 self-start sm:self-center focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
        >
          <span>Manage Features</span>
          <ArrowRight className="w-4 h-4" aria-hidden="true" />
        </button>
      </section>

      {!adminSettingsEnabled ? (
        <FeatureLockedNotice
          compact
          title="General Administrative Settings are Restricted"
          description="Profile, school directory details, and preference editing are currently disabled by Feature Control policy."
          policyLabel="School Dashboard Control · General Administrative Settings"
        />
      ) : (
        <>
          {/* 1. Administrator Profile */}
      <section className="bg-surface border border-outline-variant rounded-lg p-gutter-lg flex flex-col gap-gutter-md">
        <h2 className="font-headline text-headline-md text-on-surface border-b border-outline-variant pb-3">
          Administrator Profile
        </h2>
        <form onSubmit={handleSaveProfile} className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label htmlFor="set-admin-name" className="block font-label text-label-md text-on-surface mb-1">
              Full Name
            </label>
            <input
              id="set-admin-name"
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="w-full rounded border border-outline-variant bg-surface text-on-surface px-3 py-2 text-body-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
            />
          </div>
          <div>
            <label htmlFor="set-admin-role" className="block font-label text-label-md text-on-surface mb-1">
              Role
            </label>
            <input
              id="set-admin-role"
              type="text"
              value={adminProfile.role}
              readOnly
              className="w-full rounded border border-outline-variant px-3 py-2 text-body-md bg-surface-container-low text-on-surface-variant focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
            />
          </div>
          <div>
            <label htmlFor="set-admin-email" className="block font-label text-label-md text-on-surface mb-1">
              Email Address
            </label>
            <input
              id="set-admin-email"
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="w-full rounded border border-outline-variant bg-surface text-on-surface px-3 py-2 text-body-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
            />
          </div>
          <div>
            <label htmlFor="set-admin-phone" className="block font-label text-label-md text-on-surface mb-1">
              Phone Number
            </label>
            <input
              id="set-admin-phone"
              type="tel"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              className="w-full rounded border border-outline-variant bg-surface text-on-surface px-3 py-2 text-body-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
            />
          </div>
          <div className="sm:col-span-2 flex justify-end">
            <button
              type="submit"
              disabled={savingProfile}
              className="inline-flex items-center gap-2 px-4 py-2 rounded bg-primary text-on-primary font-label text-label-lg hover:bg-primary-navy active:scale-[0.97] transition-[background-color,transform] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary disabled:opacity-70"
            >
              {savingProfile && <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />}
              <span>{savingProfile ? 'Saving...' : 'Save Profile'}</span>
            </button>
          </div>
        </form>
      </section>

      {/* 2. School Information */}
      <section className="bg-surface border border-outline-variant rounded-lg p-gutter-lg flex flex-col gap-gutter-md">
        <h2 className="font-headline text-headline-md text-on-surface border-b border-outline-variant pb-3">
          School Information
        </h2>
        <form onSubmit={handleSaveSchool} className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label htmlFor="set-school-name" className="block font-label text-label-md text-on-surface mb-1">
              School Name
            </label>
            <input
              id="set-school-name"
              type="text"
              value={schoolName}
              onChange={(e) => setSchoolName(e.target.value)}
              className="w-full rounded border border-outline-variant bg-surface text-on-surface px-3 py-2 text-body-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
            />
          </div>
          <div>
            <label htmlFor="set-school-id" className="block font-label text-label-md text-on-surface mb-1">
              School Code (Tenant ID)
            </label>
            <input
              id="set-school-id"
              type="text"
              value={schoolProfile.school_id}
              readOnly
              className="w-full rounded border border-outline-variant px-3 py-2 font-mono text-mono-sm bg-surface-container-low text-on-surface-variant focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
            />
          </div>
          <div className="sm:col-span-2">
            <label htmlFor="set-school-addr" className="block font-label text-label-md text-on-surface mb-1">
              Campus Address
            </label>
            <input
              id="set-school-addr"
              type="text"
              value={address}
              onChange={(e) => setAddress(e.target.value)}
              className="w-full rounded border border-outline-variant bg-surface text-on-surface px-3 py-2 text-body-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
            />
          </div>
          <div className="sm:col-span-2 flex justify-end">
            <button
              type="submit"
              disabled={savingSchool}
              className="inline-flex items-center gap-2 px-4 py-2 rounded bg-primary text-on-primary font-label text-label-lg hover:bg-primary-navy active:scale-[0.97] transition-[background-color,transform] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary disabled:opacity-70"
            >
              {savingSchool && <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />}
              <span>{savingSchool ? 'Saving...' : 'Save School Info'}</span>
            </button>
          </div>
        </form>
      </section>

      {/* 3. Appearance */}
      <section className="bg-surface border border-outline-variant rounded-lg p-gutter-lg flex flex-col gap-gutter-md">
        <div className="border-b border-outline-variant pb-3">
          <h2 className="font-headline text-headline-md text-on-surface">Appearance</h2>
          <p className="font-body text-body-sm text-on-surface-variant mt-0.5">
            Choose a calm light or dark workspace theme across all dashboard pages and maps.
          </p>
        </div>

        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 py-1">
          <div>
            <p className="font-title text-title-sm text-on-surface">Dashboard Theme</p>
            <p className="font-body text-body-sm text-on-surface-variant">
              Currently using {preferences.darkMode ? 'Dark Mode' : 'Light Mode'}. Saved automatically on this browser.
            </p>
          </div>

          <div
            role="group"
            aria-label="Theme selection"
            className="inline-flex items-center p-1 rounded-lg bg-surface-container-low border border-outline-variant gap-1 shrink-0 self-start sm:self-auto"
          >
            <button
              type="button"
              aria-pressed={!preferences.darkMode}
              onClick={() => {
                if (!preferences.darkMode) return;
                updatePreferences({ darkMode: false });
                addToast('Light mode enabled', 'info');
              }}
              className={`inline-flex items-center gap-2 px-3.5 py-2 rounded-md font-label text-label-md active:scale-[0.97] transition-[background-color,color,transform] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary ${
                !preferences.darkMode
                  ? 'bg-surface text-on-surface shadow-xs border border-outline-variant'
                  : 'text-on-surface-variant hover:text-on-surface hover:bg-surface-container/60 border border-transparent'
              }`}
            >
              <Sun className="w-4 h-4" aria-hidden="true" />
              <span>Light</span>
            </button>
            <button
              type="button"
              aria-pressed={preferences.darkMode}
              onClick={() => {
                if (preferences.darkMode) return;
                updatePreferences({ darkMode: true });
                addToast('Dark mode enabled', 'info');
              }}
              className={`inline-flex items-center gap-2 px-3.5 py-2 rounded-md font-label text-label-md active:scale-[0.97] transition-[background-color,color,transform] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary ${
                preferences.darkMode
                  ? 'bg-primary text-on-primary shadow-xs border border-transparent'
                  : 'text-on-surface-variant hover:text-on-surface hover:bg-surface-container/60 border border-transparent'
              }`}
            >
              <Moon className="w-4 h-4" aria-hidden="true" />
              <span>Dark</span>
            </button>
          </div>
        </div>
      </section>

      {/* 4. Account Settings */}
      <section className="bg-surface border border-outline-variant rounded-lg p-gutter-lg flex flex-col gap-gutter-md">
        <h2 className="font-headline text-headline-md text-on-surface border-b border-outline-variant pb-3">
          Account Settings
        </h2>
        <label className="flex items-center justify-between py-2 cursor-pointer gap-4">
          <div>
            <p className="font-title text-title-sm text-on-surface">
              Delay &amp; Route Alert Notifications
            </p>
            <p className="font-body text-body-sm text-on-surface-variant">
              Receive instant alerts when a bus runs more than 5 minutes behind schedule.
            </p>
          </div>
          <input
            type="checkbox"
            checked={preferences.delayAlerts}
            onChange={(e) => {
              updatePreferences({ delayAlerts: e.target.checked });
              addToast('Notification preference updated');
            }}
            className="rounded border-outline text-primary h-5 w-5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
          />
        </label>
        <label className="flex items-center justify-between py-2 border-t border-outline-variant cursor-pointer gap-4">
          <div>
            <p className="font-title text-title-sm text-on-surface">
              Daily Attendance Sync Summary
            </p>
            <p className="font-body text-body-sm text-on-surface-variant">
              Show morning and afternoon boarding summaries in the top notification panel.
            </p>
          </div>
          <input
            type="checkbox"
            checked={preferences.dailySyncSummary}
            onChange={(e) => {
              updatePreferences({ dailySyncSummary: e.target.checked });
              addToast('Sync summary preference updated');
            }}
            className="rounded border-outline text-primary h-5 w-5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
          />
        </label>
        <label className="flex items-center justify-between py-2 border-t border-outline-variant cursor-pointer gap-4">
          <div>
            <p className="font-title text-title-sm text-on-surface">
              Simulated Live Telemetry Stream
            </p>
            <p className="font-body text-body-sm text-on-surface-variant">
              Stream simulated GPS movement and continuous ETA updates across map views.
            </p>
          </div>
          <input
            type="checkbox"
            checked={preferences.telemetryStreamEnabled}
            onChange={(e) => {
              updatePreferences({ telemetryStreamEnabled: e.target.checked });
              addToast('Telemetry stream preference updated');
            }}
            className="rounded border-outline text-primary h-5 w-5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
          />
        </label>
      </section>
        </>
      )}

      {/* 5. Reset Demo Data & Logout */}
      <section className="bg-surface border border-outline-variant rounded-lg p-gutter-lg flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="font-title text-title-md text-on-surface">Session &amp; Storage</h2>
          <p className="font-body text-body-sm text-on-surface-variant">
            Restore initial sample records or sign out of the administrator portal.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() => setResetConfirmOpen(true)}
            className="inline-flex items-center gap-2 px-4 py-2 rounded bg-surface border border-outline-variant text-on-surface font-label text-label-lg hover:bg-surface-container-low active:scale-[0.97] transition-[background-color,transform] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
          >
            <RotateCcw className="w-4 h-4" aria-hidden="true" />
            <span>Reset Demo Data</span>
          </button>
          <button
            type="button"
            onClick={logout}
            className="inline-flex items-center gap-2 px-4 py-2 rounded bg-error text-on-error font-label text-label-lg hover:opacity-95 active:scale-[0.97] transition-[opacity,transform] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
          >
            <LogOut className="w-4 h-4" aria-hidden="true" />
            <span>Logout</span>
          </button>
        </div>
      </section>

      <Modal
        open={resetConfirmOpen}
        onClose={() => setResetConfirmOpen(false)}
        title="Reset Demo Data?"
        maxWidthClass="max-w-md"
        footer={
          <>
            <button
              type="button"
              onClick={() => setResetConfirmOpen(false)}
              className="px-4 py-2 rounded bg-surface border border-outline-variant font-label text-label-lg text-on-surface hover:bg-surface-container-low active:scale-[0.97] transition-[background-color,transform] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
            >
              Cancel
            </button>
            <button
              type="button"
              disabled={isResetting}
              onClick={handleRestoreDefaults}
              className="inline-flex items-center gap-2 px-4 py-2 rounded bg-error text-on-error font-label text-label-lg hover:opacity-95 active:scale-[0.97] transition-[opacity,transform] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary disabled:opacity-60"
            >
              {isResetting && <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />}
              <span>{isResetting ? 'Restoring...' : 'Restore Defaults'}</span>
            </button>
          </>
        }
      >
        <p className="font-body text-body-md text-on-surface-variant">
          This will clear locally saved changes in this browser and restore the initial Oakridge
          Academy transport dataset.
        </p>
      </Modal>
    </div>
  );
};
