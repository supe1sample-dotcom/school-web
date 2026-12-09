import React, { useState } from 'react';
import { LogOut, RotateCcw } from 'lucide-react';
import { Modal } from '../components/Modal';
import { useTransit } from '../store/TransitContext';

export const SettingsPage: React.FC = () => {
  const {
    adminProfile,
    schoolProfile,
    preferences,
    updateAdminProfile,
    updateSchoolProfile,
    updatePreferences,
    resetDemoData,
    logout,
    addToast,
  } = useTransit();

  const [name, setName] = useState(adminProfile.name);
  const [email, setEmail] = useState(adminProfile.email);
  const [phone, setPhone] = useState(adminProfile.phone);

  const [schoolName, setSchoolName] = useState(schoolProfile.name);
  const [address, setAddress] = useState(schoolProfile.address);

  const [resetConfirmOpen, setResetConfirmOpen] = useState(false);

  const handleSaveProfile = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim() || !email.trim()) {
      addToast('Administrator name and email are required', 'error');
      return;
    }
    updateAdminProfile({ name: name.trim(), email: email.trim(), phone: phone.trim() });
  };

  const handleSaveSchool = (e: React.FormEvent) => {
    e.preventDefault();
    if (!schoolName.trim()) {
      addToast('School name is required', 'error');
      return;
    }
    updateSchoolProfile({ name: schoolName.trim(), address: address.trim() });
  };

  return (
    <div className="p-gutter-md lg:p-gutter-lg flex flex-col gap-section max-w-4xl w-full mx-auto">
      <div>
        <h1 className="font-headline text-headline-lg text-on-surface">Settings</h1>
        <p className="font-body text-body-md text-on-surface-variant mt-1">
          Manage your administrator profile, school details, and account preferences.
        </p>
      </div>

      {/* 1. Administrator Profile */}
      <section className="bg-surface border border-outline-variant rounded-lg p-gutter-lg flex flex-col gap-gutter-md">
        <h2 className="font-headline text-headline-md text-on-surface border-b border-outline-variant pb-3">
          Administrator Profile
        </h2>
        <form onSubmit={handleSaveProfile} className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block font-label text-label-md text-on-surface mb-1">
              Full Name
            </label>
            <input
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="w-full rounded border border-outline-variant px-3 py-2 text-body-md"
            />
          </div>
          <div>
            <label className="block font-label text-label-md text-on-surface mb-1">Role</label>
            <input
              type="text"
              value={adminProfile.role}
              readOnly
              className="w-full rounded border border-outline-variant px-3 py-2 text-body-md bg-surface-container-low text-on-surface-variant"
            />
          </div>
          <div>
            <label className="block font-label text-label-md text-on-surface mb-1">
              Email Address
            </label>
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="w-full rounded border border-outline-variant px-3 py-2 text-body-md"
            />
          </div>
          <div>
            <label className="block font-label text-label-md text-on-surface mb-1">
              Phone Number
            </label>
            <input
              type="tel"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              className="w-full rounded border border-outline-variant px-3 py-2 text-body-md"
            />
          </div>
          <div className="sm:col-span-2 flex justify-end">
            <button
              type="submit"
              className="px-4 py-2 rounded bg-primary text-on-primary font-label text-label-lg hover:bg-primary-navy transition-colors"
            >
              Save Profile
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
            <label className="block font-label text-label-md text-on-surface mb-1">
              School Name
            </label>
            <input
              type="text"
              value={schoolName}
              onChange={(e) => setSchoolName(e.target.value)}
              className="w-full rounded border border-outline-variant px-3 py-2 text-body-md"
            />
          </div>
          <div>
            <label className="block font-label text-label-md text-on-surface mb-1">
              School Code (Tenant ID)
            </label>
            <input
              type="text"
              value={schoolProfile.school_id}
              readOnly
              className="w-full rounded border border-outline-variant px-3 py-2 font-mono text-mono-sm bg-surface-container-low text-on-surface-variant"
            />
          </div>
          <div className="sm:col-span-2">
            <label className="block font-label text-label-md text-on-surface mb-1">
              Campus Address
            </label>
            <input
              type="text"
              value={address}
              onChange={(e) => setAddress(e.target.value)}
              className="w-full rounded border border-outline-variant px-3 py-2 text-body-md"
            />
          </div>
          <div className="sm:col-span-2 flex justify-end">
            <button
              type="submit"
              className="px-4 py-2 rounded bg-primary text-on-primary font-label text-label-lg hover:bg-primary-navy transition-colors"
            >
              Save School Info
            </button>
          </div>
        </form>
      </section>

      {/* 3. Account Settings */}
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
            className="rounded border-outline text-primary focus:ring-primary h-5 w-5"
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
            className="rounded border-outline text-primary focus:ring-primary h-5 w-5"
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
            className="rounded border-outline text-primary focus:ring-primary h-5 w-5"
          />
        </label>
      </section>

      {/* 4. Reset Demo Data & Logout */}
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
            className="inline-flex items-center gap-2 px-4 py-2 rounded bg-surface border border-outline-variant text-on-surface font-label text-label-lg hover:bg-surface-container-low"
          >
            <RotateCcw className="w-4 h-4" aria-hidden="true" />
            <span>Reset Demo Data</span>
          </button>
          <button
            type="button"
            onClick={logout}
            className="inline-flex items-center gap-2 px-4 py-2 rounded bg-error text-on-error font-label text-label-lg hover:opacity-95"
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
              className="px-4 py-2 rounded bg-surface border border-outline-variant font-label text-label-lg"
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={() => {
                resetDemoData();
                setResetConfirmOpen(false);
              }}
              className="px-4 py-2 rounded bg-error text-on-error font-label text-label-lg"
            >
              Restore Defaults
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
