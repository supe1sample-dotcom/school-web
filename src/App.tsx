/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from 'react';
import { AppShell } from './components/AppShell';
import { ToastContainer } from './components/ToastContainer';
import { AlertsPage } from './pages/AlertsPage';
import { AttendancePage } from './pages/AttendancePage';
import { ForgotPasswordPage, LoginPage, ResetPasswordPage } from './pages/AuthPages';
import { BusesPage } from './pages/BusesPage';
import { ConductorsPage } from './pages/ConductorsPage';
import { DashboardPage } from './pages/DashboardPage';
import { ImportExportCentrePage } from './pages/ImportExportCentrePage';
import { ImportExportExcelPage } from './pages/ImportExportExcelPage';
import { LiveTrackingPage } from './pages/LiveTrackingPage';
import { RoutesPage } from './pages/RoutesPage';
import { SettingsPage } from './pages/SettingsPage';
import { StudentsPage } from './pages/StudentsPage';
import { TripsPage } from './pages/TripsPage';
import { TransitProvider, useTransit } from './store/TransitContext';
import { AppRoute } from './types/transit';

const ROUTE_META: Record<Exclude<AppRoute, 'login' | 'forgot-password' | 'reset-password'>, { title: string; parentCrumb?: string }> = {
  dashboard: { title: 'Dashboard' },
  students: { title: 'Students' },
  buses: { title: 'Buses' },
  conductors: { title: 'Conductors' },
  trips: { title: 'Trips' },
  'live-tracking': { title: 'Live Tracking' },
  attendance: { title: 'Attendance' },
  routes: { title: 'Routes' },
  'import-export': { title: 'Import & Export' },
  'import-export-excel': {
    title: 'Student Excel Import & Export',
    parentCrumb: 'Import & Export',
  },
  alerts: { title: 'Alerts' },
  settings: { title: 'Settings' },
};

const AppContent: React.FC = () => {
  const { route, auth } = useTransit();

  if (route === 'forgot-password') {
    return <ForgotPasswordPage />;
  }
  if (route === 'reset-password') {
    return <ResetPasswordPage />;
  }
  if (route === 'login' || !auth.isAuthenticated) {
    return <LoginPage />;
  }

  const meta = ROUTE_META[route];

  const renderPage = () => {
    switch (route) {
      case 'dashboard':
        return <DashboardPage />;
      case 'students':
        return <StudentsPage />;
      case 'buses':
        return <BusesPage />;
      case 'conductors':
        return <ConductorsPage />;
      case 'trips':
        return <TripsPage />;
      case 'live-tracking':
        return <LiveTrackingPage />;
      case 'attendance':
        return <AttendancePage />;
      case 'routes':
        return <RoutesPage />;
      case 'import-export':
        return <ImportExportCentrePage />;
      case 'import-export-excel':
        return <ImportExportExcelPage />;
      case 'alerts':
        return <AlertsPage />;
      case 'settings':
        return <SettingsPage />;
      default:
        return <DashboardPage />;
    }
  };

  return (
    <AppShell title={meta.title} parentCrumb={meta.parentCrumb}>
      {renderPage()}
    </AppShell>
  );
};

export default function App() {
  return (
    <TransitProvider>
      <AppContent />
      <ToastContainer />
    </TransitProvider>
  );
}
