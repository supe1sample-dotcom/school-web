/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { Suspense } from 'react';
import { AppShell } from './components/AppShell';
import { FeatureLockedNotice } from './components/FeatureLockedNotice';
import { RouteSkeletonFallback } from './components/PageSkeleton';
import { ToastContainer } from './components/ToastContainer';
import {
  isAppEnabledForCategory,
  isFeaturePermissionActive,
} from './store/featurePolicies';
import { TransitProvider, useTransit } from './store/TransitContext';
import { AppRoute } from './types/transit';

const AlertsPage = React.lazy(() =>
  import('./pages/AlertsPage').then((m) => ({ default: m.AlertsPage }))
);
const AttendancePage = React.lazy(() =>
  import('./pages/AttendancePage').then((m) => ({ default: m.AttendancePage }))
);
const LoginPage = React.lazy(() =>
  import('./pages/AuthPages').then((m) => ({ default: m.LoginPage }))
);
const ForgotPasswordPage = React.lazy(() =>
  import('./pages/AuthPages').then((m) => ({ default: m.ForgotPasswordPage }))
);
const ResetPasswordPage = React.lazy(() =>
  import('./pages/AuthPages').then((m) => ({ default: m.ResetPasswordPage }))
);
const BusesPage = React.lazy(() =>
  import('./pages/BusesPage').then((m) => ({ default: m.BusesPage }))
);
const ConductorsPage = React.lazy(() =>
  import('./pages/ConductorsPage').then((m) => ({ default: m.ConductorsPage }))
);
const DashboardPage = React.lazy(() =>
  import('./pages/DashboardPage').then((m) => ({ default: m.DashboardPage }))
);
const ImportExportCentrePage = React.lazy(() =>
  import('./pages/ImportExportCentrePage').then((m) => ({ default: m.ImportExportCentrePage }))
);
const ImportExportExcelPage = React.lazy(() =>
  import('./pages/ImportExportExcelPage').then((m) => ({ default: m.ImportExportExcelPage }))
);
const LiveTrackingPage = React.lazy(() =>
  import('./pages/LiveTrackingPage').then((m) => ({ default: m.LiveTrackingPage }))
);
const RoutesPage = React.lazy(() =>
  import('./pages/RoutesPage').then((m) => ({ default: m.RoutesPage }))
);
const SettingsPage = React.lazy(() =>
  import('./pages/SettingsPage').then((m) => ({ default: m.SettingsPage }))
);
const FeatureManagementPage = React.lazy(() =>
  import('./pages/FeatureManagementPage').then((m) => ({ default: m.FeatureManagementPage }))
);
const StudentsPage = React.lazy(() =>
  import('./pages/StudentsPage').then((m) => ({ default: m.StudentsPage }))
);
const TripsPage = React.lazy(() =>
  import('./pages/TripsPage').then((m) => ({ default: m.TripsPage }))
);
const NotFoundPage = React.lazy(() =>
  import('./pages/NotFoundPage').then((m) => ({ default: m.NotFoundPage }))
);

const ROUTE_META: Record<
  Exclude<AppRoute, 'login' | 'forgot-password' | 'reset-password'>,
  { title: string; parentCrumb?: string }
> = {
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
  settings: { title: 'Settings', parentCrumb: 'System Settings' },
  'feature-management': {
    title: 'Feature Management',
    parentCrumb: 'System Settings',
  },
  'not-found': { title: 'Page Not Found' },
};

const AppContent: React.FC = () => {
  const { route, auth, featurePolicies } = useTransit();

  if (route === 'forgot-password') {
    return (
      <Suspense fallback={null}>
        <ForgotPasswordPage />
      </Suspense>
    );
  }
  if (route === 'reset-password') {
    return (
      <Suspense fallback={null}>
        <ResetPasswordPage />
      </Suspense>
    );
  }
  if (route === 'login' || !auth.isAuthenticated) {
    return (
      <Suspense fallback={null}>
        <LoginPage />
      </Suspense>
    );
  }

  const meta = ROUTE_META[route] ?? ROUTE_META['not-found'];

  const renderPage = () => {
    switch (route) {
      case 'dashboard':
        return <DashboardPage />;
      case 'students':
        if (
          !isFeaturePermissionActive(
            featurePolicies,
            'schoolDashboard',
            'studentManagement',
            'schoolDashboard'
          )
        ) {
          return (
            <FeatureLockedNotice
              title="Student Management is Disabled"
              description="Student directory access and enrollment management on the School Dashboard have been turned off by administrator policy."
            />
          );
        }
        return <StudentsPage />;
      case 'buses':
        if (
          !isFeaturePermissionActive(
            featurePolicies,
            'schoolDashboard',
            'busManagement',
            'schoolDashboard'
          )
        ) {
          return (
            <FeatureLockedNotice
              title="Bus Management is Disabled"
              description="Fleet management and bus configuration on the School Dashboard are currently disabled."
            />
          );
        }
        return <BusesPage />;
      case 'conductors':
        if (
          !isFeaturePermissionActive(
            featurePolicies,
            'schoolDashboard',
            'conductorManagement',
            'schoolDashboard'
          )
        ) {
          return (
            <FeatureLockedNotice
              title="Conductor Management is Disabled"
              description="Conductor directory access and account management on the School Dashboard are currently disabled."
            />
          );
        }
        return <ConductorsPage />;
      case 'trips':
        if (
          !isFeaturePermissionActive(
            featurePolicies,
            'schoolDashboard',
            'tripManagement',
            'schoolDashboard'
          )
        ) {
          return (
            <FeatureLockedNotice
              title="Trip Management is Disabled"
              description="Trip scheduling and route trip assignments on the School Dashboard are currently disabled."
            />
          );
        }
        return <TripsPage />;
      case 'live-tracking':
        if (
          !isFeaturePermissionActive(
            featurePolicies,
            'schoolDashboard',
            'liveTracking',
            'schoolDashboard'
          ) ||
          !isFeaturePermissionActive(
            featurePolicies,
            'liveGps',
            'schoolDashboardLiveMap',
            'schoolDashboard'
          )
        ) {
          return (
            <FeatureLockedNotice
              title="Live Tracking Map is Disabled"
              description="Real-time GPS fleet map tracking on the School Dashboard is currently restricted by feature policy."
              policyLabel="Live GPS Location Control / School Dashboard Control"
            />
          );
        }
        return <LiveTrackingPage />;
      case 'attendance':
        if (
          !isFeaturePermissionActive(
            featurePolicies,
            'schoolDashboard',
            'attendanceMonitoring',
            'schoolDashboard'
          ) ||
          !isAppEnabledForCategory(featurePolicies, 'attendance', 'schoolDashboard')
        ) {
          return (
            <FeatureLockedNotice
              title="Attendance Monitoring is Disabled"
              description="Attendance monitoring on the School Dashboard is currently disabled by administrator policy."
              policyLabel="Attendance Management / School Dashboard Control"
            />
          );
        }
        return <AttendancePage />;
      case 'routes':
        return <RoutesPage />;
      case 'import-export':
      case 'import-export-excel':
        if (
          !isFeaturePermissionActive(
            featurePolicies,
            'schoolDashboard',
            'excelImportExport',
            'schoolDashboard'
          )
        ) {
          return (
            <FeatureLockedNotice
              title="Excel Import & Export is Disabled"
              description="Bulk Excel/CSV imports and spreadsheet exports on the School Dashboard are currently disabled."
            />
          );
        }
        return route === 'import-export-excel' ? (
          <ImportExportExcelPage />
        ) : (
          <ImportExportCentrePage />
        );
      case 'alerts':
        if (
          !isFeaturePermissionActive(
            featurePolicies,
            'schoolDashboard',
            'notifications',
            'schoolDashboard'
          )
        ) {
          return (
            <FeatureLockedNotice
              title="Notifications & Alerts Feed is Disabled"
              description="Alert history and fleet notifications on the School Dashboard have been turned off by administrator policy."
            />
          );
        }
        return <AlertsPage />;
      case 'settings':
        return <SettingsPage />;
      case 'feature-management':
        return <FeatureManagementPage />;
      case 'not-found':
      default:
        return <NotFoundPage />;
    }
  };

  return (
    <AppShell title={meta.title} parentCrumb={meta.parentCrumb}>
      <Suspense fallback={<RouteSkeletonFallback route={route} />}>{renderPage()}</Suspense>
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
