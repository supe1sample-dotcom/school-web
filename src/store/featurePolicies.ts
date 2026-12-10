import {
  Conductor,
  FeatureCategoryId,
  FeatureOperationalState,
  FeaturePermissionItem,
  FeaturePolicyCategory,
  FleetManager,
  IndividualEntityType,
  IndividualFeatureOverride,
  IndividualSettingChangeRow,
  Student,
  TargetAppId,
} from '../types/transit';

export const TARGET_APP_LABELS: Record<TargetAppId, string> = {
  schoolDashboard: 'School Dashboard',
  busApp: 'Bus App',
  parentApp: 'Parent App',
  fleetManager: 'Fleet Manager',
};

export const TARGET_APP_DESCRIPTIONS: Record<TargetAppId, string> = {
  schoolDashboard: 'Web administration portal for school transport teams',
  busApp: 'Conductor mobile app used on board each bus during active trips',
  parentApp: 'Parent mobile app for real-time student tracking and alerts',
  fleetManager: 'Operations console for fleet supervisors and dispatchers',
};

export const FEATURE_STATE_LABELS: Record<FeatureOperationalState, string> = {
  ENABLED: 'Enabled',
  PARTIALLY_ENABLED: 'Partially Enabled',
  DISABLED: 'Disabled',
};

export const INITIAL_FEATURE_POLICIES: FeaturePolicyCategory[] = [
  {
    id: 'attendance',
    name: 'Attendance Management',
    description:
      'Control boarding, deboarding, absent marking, attendance corrections, parent visibility, and alerts across all connected apps.',
    affectedApps: ['busApp', 'parentApp', 'fleetManager', 'schoolDashboard'],
    appPermissions: {
      busApp: true,
      parentApp: true,
      fleetManager: true,
      schoolDashboard: true,
    },
    lastUpdated: '2026-12-08T08:15:00Z',
    updatedBy: 'Dr. Elena Vance',
    permissions: [
      {
        key: 'busAppMarking',
        label: 'Boarding & Absent Marking in Bus App',
        description: 'Allow conductors on the Bus App to submit live student boarding actions.',
        group: 'Bus App Capture',
        enabled: true,
      },
      {
        key: 'markBoarded',
        label: 'Mark Boarded Status',
        description: 'Permit marking students as Boarded / Present during pickup or drop trips.',
        group: 'Bus App Capture',
        enabled: true,
      },
      {
        key: 'markDeboarded',
        label: 'Mark Deboarded Status',
        description: 'Permit recording student drop-off / Deboarded confirmation at stops.',
        group: 'Bus App Capture',
        enabled: true,
      },
      {
        key: 'markAbsent',
        label: 'Mark Absent Status',
        description: 'Permit conductors and administrators to explicitly mark students Absent.',
        group: 'Bus App Capture',
        enabled: true,
      },
      {
        key: 'editAttendance',
        label: 'Attendance Editing',
        description: 'Allow modifying previously submitted attendance statuses within an active session.',
        group: 'Corrections & Audit',
        enabled: true,
      },
      {
        key: 'undoAttendance',
        label: 'Undo Attendance Action',
        description: 'Permit reverting a recent boarding or absent mark back to pending state.',
        group: 'Corrections & Audit',
        enabled: true,
      },
      {
        key: 'parentVisibility',
        label: 'Parent Attendance Visibility',
        description: 'Display daily boarding and absent status updates inside the Parent App.',
        group: 'Visibility & Monitoring',
        enabled: true,
      },
      {
        key: 'attendanceHistory',
        label: 'Attendance History Access',
        description: 'Expose historical attendance logs to parents and administrative viewers.',
        group: 'Visibility & Monitoring',
        enabled: true,
      },
      {
        key: 'fleetMonitoring',
        label: 'Fleet Manager Attendance Monitoring',
        description: 'Allow Fleet Manager operators to track per-bus boarding counts in real time.',
        group: 'Visibility & Monitoring',
        enabled: true,
      },
      {
        key: 'attendanceNotifications',
        label: 'Boarded & Absent Notifications',
        description: 'Trigger automated parent notifications when a student is marked Boarded or Absent.',
        group: 'Notifications',
        enabled: true,
      },
    ],
  },
  {
    id: 'liveGps',
    name: 'Live GPS Location Control',
    description:
      'Manage real-time GPS coordinate collection from bus devices and live map rendering across web and mobile clients.',
    affectedApps: ['busApp', 'parentApp', 'fleetManager', 'schoolDashboard'],
    appPermissions: {
      busApp: true,
      parentApp: true,
      fleetManager: true,
      schoolDashboard: true,
    },
    lastUpdated: '2026-12-08T08:15:00Z',
    updatedBy: 'Dr. Elena Vance',
    permissions: [
      {
        key: 'busAppGpsCollection',
        label: 'GPS Collection in Bus App',
        description: 'Stream live telemetry coordinates from conductor Bus App devices while trips are active.',
        group: 'Telemetry Source',
        enabled: true,
      },
      {
        key: 'parentLiveTracking',
        label: 'Parent Live Tracking Map',
        description: 'Allow parents to view live assigned-bus movement in the Parent App.',
        group: 'Map Consumers',
        enabled: true,
      },
      {
        key: 'fleetLiveMap',
        label: 'Fleet Manager Live Map',
        description: 'Display fleet-wide live map markers and movement trails in Fleet Manager.',
        group: 'Map Consumers',
        enabled: true,
      },
      {
        key: 'schoolDashboardLiveMap',
        label: 'School Dashboard Live Map',
        description: 'Enable interactive campus & route live maps inside the School Dashboard.',
        group: 'Map Consumers',
        enabled: true,
      },
    ],
  },
  {
    id: 'eta',
    name: 'ETA Management',
    description:
      'Control estimated arrival time displays across parent, fleet, and school views while preserving shared calculation dependencies.',
    affectedApps: ['parentApp', 'fleetManager', 'schoolDashboard'],
    appPermissions: {
      parentApp: true,
      fleetManager: true,
      schoolDashboard: true,
    },
    lastUpdated: '2026-12-08T08:15:00Z',
    updatedBy: 'Dr. Elena Vance',
    sharedNote:
      'Shared ETA computation remains active whenever at least one consuming application still has ETA display enabled.',
    permissions: [
      {
        key: 'parentEta',
        label: 'ETA for Parents',
        description: 'Display stop arrival countdowns to parents for their child’s active route.',
        group: 'ETA Consumers',
        enabled: true,
      },
      {
        key: 'fleetEta',
        label: 'ETA for Fleet Manager',
        description: 'Show bus arrival estimates and schedule variance inside Fleet Manager.',
        group: 'ETA Consumers',
        enabled: true,
      },
      {
        key: 'schoolDashboardEta',
        label: 'ETA on School Dashboard',
        description: 'Show ETA badges and manual ETA refresh actions across Bus and Tracking screens.',
        group: 'ETA Consumers',
        enabled: true,
      },
    ],
  },
  {
    id: 'conductor',
    name: 'Conductor Management',
    description:
      'Configure conductor operational capabilities in the Bus App and protect disabled accounts from accessing trip workflows.',
    affectedApps: ['busApp', 'fleetManager', 'schoolDashboard'],
    appPermissions: {
      busApp: true,
      fleetManager: true,
      schoolDashboard: true,
    },
    lastUpdated: '2026-12-08T08:15:00Z',
    updatedBy: 'Dr. Elena Vance',
    permissions: [
      {
        key: 'tripStart',
        label: 'Start Trip',
        description: 'Allow active conductors to start scheduled pickup or drop trips in the Bus App.',
        group: 'Trip Controls',
        enabled: true,
      },
      {
        key: 'tripEnd',
        label: 'End Trip',
        description: 'Allow active conductors to close completed trips cleanly in the Bus App.',
        group: 'Trip Controls',
        enabled: true,
      },
      {
        key: 'attendanceAccess',
        label: 'Attendance Marking',
        description: 'Allow conductors to open student manifests and submit boarding or absent marks.',
        group: 'Operational Access',
        enabled: true,
      },
      {
        key: 'attendanceCorrections',
        label: 'Attendance Corrections',
        description: 'Allow conductors to edit or undo recent boarding marks during an active trip.',
        group: 'Operational Access',
        enabled: true,
      },
      {
        key: 'routeViewing',
        label: 'Route Access',
        description: 'Display assigned route stop lists and pickup/drop sequences to conductors.',
        group: 'Operational Access',
        enabled: true,
      },
      {
        key: 'gpsAccess',
        label: 'GPS Access',
        description: 'Allow the Bus App to read location services and stream live route coordinates.',
        group: 'Operational Access',
        enabled: true,
      },
      {
        key: 'tripHistoryAccess',
        label: 'Trip History',
        description: 'Allow conductors to review previously completed trip summaries on their device.',
        group: 'History & Safeguards',
        enabled: true,
      },
      {
        key: 'disabledAccountBlock',
        label: 'Block Disabled Conductor Accounts',
        description: 'Ensure disabled conductor accounts remain blocked from Bus App login and trip actions.',
        group: 'History & Safeguards',
        enabled: true,
        locked: true,
        lockReason: 'Mandatory security safeguard preventing suspended staff from operating trips.',
      },
    ],
  },
  {
    id: 'conductorCalling',
    name: 'Conductor Calling Control',
    description:
      'Regulate direct voice calling between parents and assigned bus conductors, including optional active-trip restrictions.',
    affectedApps: ['parentApp', 'busApp'],
    appPermissions: {
      parentApp: true,
      busApp: true,
    },
    lastUpdated: '2026-12-08T08:15:00Z',
    updatedBy: 'Dr. Elena Vance',
    permissions: [
      {
        key: 'parentCallConductor',
        label: 'Enable Calling from Parent App',
        description: 'Allow verified parents to place a call to the assigned bus conductor from the Parent App.',
        group: 'Calling Access',
        enabled: true,
      },
      {
        key: 'activeTripOnlyRestriction',
        label: 'Allow Calling During Off-Trip Hours',
        description: 'Disable to restrict parent calling exclusively to when the bus has an active running trip.',
        group: 'Partial Calling Policy',
        enabled: true,
      },
    ],
  },
  {
    id: 'parentApp',
    name: 'Parent App Control',
    description:
      'Fine-tune parent-facing mobile modules including live map tracking, arrival ETAs, attendance logs, and multi-child profiles.',
    affectedApps: ['parentApp'],
    appPermissions: {
      parentApp: true,
    },
    lastUpdated: '2026-12-08T08:15:00Z',
    updatedBy: 'Dr. Elena Vance',
    permissions: [
      {
        key: 'liveTracking',
        label: 'Live Tracking',
        description: 'Display real-time bus map tracking screen in the Parent App.',
        group: 'Real-Time Journey',
        enabled: true,
      },
      {
        key: 'etaVisibility',
        label: 'ETA',
        description: 'Display estimated arrival countdowns for the assigned stop.',
        group: 'Real-Time Journey',
        enabled: true,
      },
      {
        key: 'busDetails',
        label: 'Bus Details',
        description: 'Show bus number, registration plate, and route summary to verified parents.',
        group: 'Real-Time Journey',
        enabled: true,
      },
      {
        key: 'attendanceVisibility',
        label: 'Attendance Visibility',
        description: 'Display today’s boarding, deboarding, and absence status card.',
        group: 'Attendance & Alerts',
        enabled: true,
      },
      {
        key: 'attendanceHistory',
        label: 'Attendance History',
        description: 'Allow parents to browse past attendance logs by date.',
        group: 'Attendance & Alerts',
        enabled: true,
      },
      {
        key: 'notifications',
        label: 'Push Notifications',
        description: 'Deliver boarding, arrival, and delay alert notifications to parent devices.',
        group: 'Attendance & Alerts',
        enabled: true,
      },
      {
        key: 'multipleChildren',
        label: 'Multi-Child Access',
        description: 'Allow families with multiple enrolled students to switch between children in one account.',
        group: 'Account Capabilities',
        enabled: true,
      },
    ],
  },
  {
    id: 'fleetManager',
    name: 'Fleet Manager Control',
    description:
      'Control operational capabilities exposed to dispatchers inside the dedicated Fleet Manager application.',
    affectedApps: ['fleetManager'],
    appPermissions: {
      fleetManager: true,
    },
    lastUpdated: '2026-12-08T08:15:00Z',
    updatedBy: 'Dr. Elena Vance',
    permissions: [
      {
        key: 'fleetDashboard',
        label: 'Bus Monitoring',
        description: 'Grant access to real-time bus monitoring, status metrics, and fleet overview.',
        group: 'Monitoring Views',
        enabled: true,
      },
      {
        key: 'liveMap',
        label: 'Live Tracking',
        description: 'Allow Fleet Manager operators to view live vehicle locations across all routes.',
        group: 'Monitoring Views',
        enabled: true,
      },
      {
        key: 'alerts',
        label: 'Alerts',
        description: 'Surface GPS delays, offline warnings, and trip alerts in Fleet Manager.',
        group: 'Monitoring Views',
        enabled: true,
      },
      {
        key: 'attendanceMonitoring',
        label: 'Attendance Monitoring',
        description: 'Provide read-only live student boarding progress inside Fleet Manager.',
        group: 'Monitoring Views',
        enabled: true,
      },
      {
        key: 'busManagement',
        label: 'Bus Management',
        description: 'Allow managing bus assignments and fleet profiles in Fleet Manager.',
        group: 'Operations & Directory',
        enabled: true,
      },
      {
        key: 'conductorManagement',
        label: 'Conductor Management',
        description: 'Allow viewing and assigning conductors inside Fleet Manager.',
        group: 'Operations & Directory',
        enabled: true,
      },
      {
        key: 'tripManagement',
        label: 'Trip Management',
        description: 'Allow scheduling and overseeing trips in Fleet Manager.',
        group: 'Operations & Directory',
        enabled: true,
      },
      {
        key: 'tripRecords',
        label: 'Trip Records',
        description: 'Enable access to completed trip logs and schedule compliance records.',
        group: 'Operations & Directory',
        enabled: true,
      },
    ],
  },
  {
    id: 'schoolDashboard',
    name: 'School Dashboard Control',
    description:
      'Govern available modules, data imports/exports, ETA displays, and administrative settings within this School Dashboard.',
    affectedApps: ['schoolDashboard'],
    appPermissions: {
      schoolDashboard: true,
    },
    lastUpdated: '2026-12-08T08:15:00Z',
    updatedBy: 'Dr. Elena Vance',
    permissions: [
      {
        key: 'studentManagement',
        label: 'Student Management',
        description: 'Enable the Students directory, enrollment editor, and bus/stop assignment controls.',
        group: 'Core Directories',
        enabled: true,
      },
      {
        key: 'busManagement',
        label: 'Bus Management',
        description: 'Enable the Buses fleet directory, vehicle cards, and bus profile editing.',
        group: 'Core Directories',
        enabled: true,
      },
      {
        key: 'conductorManagement',
        label: 'Conductor Management',
        description: 'Enable the Conductors roster, account status toggles, and Bus App provisioning.',
        group: 'Core Directories',
        enabled: true,
      },
      {
        key: 'tripManagement',
        label: 'Trip Management',
        description: 'Enable the Trips schedule board, route directory links, and trip editing.',
        group: 'Core Directories',
        enabled: true,
      },
      {
        key: 'attendanceMonitoring',
        label: 'Attendance Monitoring',
        description: 'Enable Attendance overview, daily register filters, and offline queue monitoring.',
        group: 'Live Operations',
        enabled: true,
      },
      {
        key: 'liveTracking',
        label: 'Live Tracking',
        description: 'Enable the Live Tracking map workspace and interactive route telemetry views.',
        group: 'Live Operations',
        enabled: true,
      },
      {
        key: 'etaDisplay',
        label: 'ETA Display & Refresh',
        description: 'Show bus arrival ETA cards and manual ETA refresh buttons inside the dashboard.',
        group: 'Live Operations',
        enabled: true,
      },
      {
        key: 'notifications',
        label: 'Notifications & Alerts Feed',
        description: 'Enable the Alerts history page and top-bar recent fleet events popover.',
        group: 'Live Operations',
        enabled: true,
      },
      {
        key: 'reports',
        label: 'Reports & Filtered Exports',
        description: 'Allow generating filtered fleet, attendance, and student reports.',
        group: 'Data & Settings',
        enabled: true,
      },
      {
        key: 'excelImportExport',
        label: 'Excel Import & Export',
        description: 'Enable bulk Excel student onboarding and spreadsheet export actions.',
        group: 'Data & Settings',
        enabled: true,
      },
      {
        key: 'administrativeSettings',
        label: 'General Administrative Settings',
        description: 'Allow editing school profile, administrator profile, and notification preferences.',
        group: 'Data & Settings',
        enabled: true,
      },
      {
        key: 'featureControlSecurity',
        label: 'Feature Management & Core Security',
        description: 'Keep System Settings → Feature Management and core authentication safeguards active.',
        group: 'Protected Safeguards',
        enabled: true,
        locked: true,
        lockReason: 'Protected system safeguard so administrators never lock themselves out.',
      },
    ],
  },
];

export function computeCategoryState(category: FeaturePolicyCategory): FeatureOperationalState {
  const appValues = category.affectedApps.map(
    (appId) => category.appPermissions[appId] ?? false
  );
  const allAppsDisabled = appValues.length > 0 && appValues.every((v) => !v);
  const allAppsEnabled = appValues.length > 0 && appValues.every((v) => v);

  const configurablePermissions = category.permissions.filter((p) => !p.locked);
  const allPermsDisabled =
    configurablePermissions.length > 0 && configurablePermissions.every((p) => !p.enabled);
  const allPermsEnabled = category.permissions.every((p) => p.enabled);

  if (allAppsDisabled || allPermsDisabled) {
    return 'DISABLED';
  }
  if (allAppsEnabled && allPermsEnabled) {
    return 'ENABLED';
  }
  return 'PARTIALLY_ENABLED';
}

export function countEnabledPermissions(category: FeaturePolicyCategory): {
  enabledCount: number;
  totalCount: number;
  enabledAppsCount: number;
  totalAppsCount: number;
} {
  const configurablePerms = category.permissions.filter((p) => !p.locked);
  const enabledCount = configurablePerms.filter((p) => p.enabled).length;
  const totalCount = configurablePerms.length;
  const enabledAppsCount = category.affectedApps.filter(
    (app) => Boolean(category.appPermissions[app])
  ).length;
  const totalAppsCount = category.affectedApps.length;

  return {
    enabledCount,
    totalCount,
    enabledAppsCount,
    totalAppsCount,
  };
}

export function applyQuickToggleCategory(
  category: FeaturePolicyCategory,
  enableAll: boolean,
  updatedBy: string
): FeaturePolicyCategory {
  const nextAppPermissions: Partial<Record<TargetAppId, boolean>> = { ...category.appPermissions };
  for (const app of category.affectedApps) {
    nextAppPermissions[app] = enableAll;
  }

  const nextPermissions: FeaturePermissionItem[] = category.permissions.map((perm) =>
    perm.locked ? { ...perm, enabled: true } : { ...perm, enabled: enableAll }
  );

  return {
    ...category,
    appPermissions: nextAppPermissions,
    permissions: nextPermissions,
    lastUpdated: new Date().toISOString(),
    updatedBy,
  };
}

export function mergePersistedFeaturePolicies(
  saved?: FeaturePolicyCategory[]
): FeaturePolicyCategory[] {
  if (!Array.isArray(saved) || saved.length === 0) {
    return INITIAL_FEATURE_POLICIES;
  }

  const savedById = new Map(saved.map((cat) => [cat.id, cat]));

  return INITIAL_FEATURE_POLICIES.map((seedCat) => {
    const existing = savedById.get(seedCat.id);
    if (!existing) return seedCat;

    const existingPermMap = new Map(existing.permissions.map((p) => [p.key, p.enabled]));
    const nextAppPermissions: Partial<Record<TargetAppId, boolean>> = {};
    for (const app of seedCat.affectedApps) {
      nextAppPermissions[app] =
        typeof existing.appPermissions?.[app] === 'boolean'
          ? existing.appPermissions[app]
          : seedCat.appPermissions[app];
    }

    const nextPermissions = seedCat.permissions.map((seedPerm) => {
      if (seedPerm.locked) {
        return { ...seedPerm, enabled: true };
      }
      if (existingPermMap.has(seedPerm.key)) {
        return { ...seedPerm, enabled: Boolean(existingPermMap.get(seedPerm.key)) };
      }
      if (
        (seedPerm.key === 'tripStart' || seedPerm.key === 'tripEnd') &&
        existingPermMap.has('tripStartEnd')
      ) {
        return { ...seedPerm, enabled: Boolean(existingPermMap.get('tripStartEnd')) };
      }
      return { ...seedPerm };
    });

    return {
      ...seedCat,
      appPermissions: nextAppPermissions,
      permissions: nextPermissions,
      lastUpdated: existing.lastUpdated || seedCat.lastUpdated,
      updatedBy: existing.updatedBy || seedCat.updatedBy,
    };
  });
}

export function isAppEnabledForCategory(
  policies: FeaturePolicyCategory[],
  categoryId: FeatureCategoryId,
  appId: TargetAppId
): boolean {
  const cat = policies.find((c) => c.id === categoryId);
  if (!cat) return true;
  if (computeCategoryState(cat) === 'DISABLED') return false;
  if (cat.affectedApps.includes(appId)) {
    return Boolean(cat.appPermissions[appId]);
  }
  return true;
}

export function isFeaturePermissionActive(
  policies: FeaturePolicyCategory[],
  categoryId: FeatureCategoryId,
  permissionKey: string,
  appId?: TargetAppId
): boolean {
  const cat = policies.find((c) => c.id === categoryId);
  if (!cat) return true;
  if (computeCategoryState(cat) === 'DISABLED') return false;
  if (appId && cat.affectedApps.includes(appId) && !cat.appPermissions[appId]) {
    return false;
  }
  const perm = cat.permissions.find((p) => p.key === permissionKey);
  if (!perm) return true;
  return perm.enabled;
}

export function formatPolicyTimestamp(isoString: string): string {
  try {
    const dt = new Date(isoString);
    if (Number.isNaN(dt.getTime())) return 'Recently updated';
    return dt.toLocaleString('en-US', {
      month: 'short',
      day: 'numeric',
      year: 'numeric',
      hour: 'numeric',
      minute: '2-digit',
    });
  } catch {
    return 'Recently updated';
  }
}

export const ENTITY_TYPE_LABELS: Record<IndividualEntityType, 'Student' | 'Conductor' | 'Fleet Manager'> = {
  student: 'Student',
  conductor: 'Conductor',
  fleetManager: 'Fleet Manager',
};

export interface EntityPolicyScopeConfig {
  entityType: IndividualEntityType;
  label: 'Student' | 'Conductor' | 'Fleet Manager';
  categoryId: FeatureCategoryId;
  cardTitle: string;
  cardDescription: string;
  permissionKeys: string[];
}

export const ENTITY_POLICY_CONFIG: Record<IndividualEntityType, EntityPolicyScopeConfig> = {
  student: {
    entityType: 'student',
    label: 'Student',
    categoryId: 'parentApp',
    cardTitle: 'Parent App Control',
    cardDescription:
      'Override Parent App modules for this student. Unchanged settings inherit the global Parent App policy.',
    permissionKeys: [
      'liveTracking',
      'etaVisibility',
      'busDetails',
      'attendanceVisibility',
      'attendanceHistory',
      'notifications',
      'multipleChildren',
    ],
  },
  conductor: {
    entityType: 'conductor',
    label: 'Conductor',
    categoryId: 'conductor',
    cardTitle: 'Conductor & Bus App Control',
    cardDescription:
      'Override Bus App operational permissions for this conductor. Unchanged settings inherit the global Conductor Management policy.',
    permissionKeys: [
      'tripStart',
      'tripEnd',
      'attendanceAccess',
      'attendanceCorrections',
      'routeViewing',
      'gpsAccess',
      'tripHistoryAccess',
      'disabledAccountBlock',
    ],
  },
  fleetManager: {
    entityType: 'fleetManager',
    label: 'Fleet Manager',
    categoryId: 'fleetManager',
    cardTitle: 'Fleet Manager Control',
    cardDescription:
      'Override Fleet Manager console modules for this supervisor. Unchanged settings inherit the global Fleet Manager policy.',
    permissionKeys: [
      'fleetDashboard',
      'liveMap',
      'tripRecords',
      'busManagement',
      'conductorManagement',
      'alerts',
    ],
  },
};

export interface ResolvedIndividualPermission extends FeaturePermissionItem {
  globalDefault: boolean;
  isOverridden: boolean;
}

export function getIndividualCategory(
  policies: FeaturePolicyCategory[],
  entityType: IndividualEntityType
): FeaturePolicyCategory | undefined {
  const categoryId = ENTITY_POLICY_CONFIG[entityType].categoryId;
  return policies.find((c) => c.id === categoryId);
}

export function getIndividualEditablePermissions(
  policies: FeaturePolicyCategory[],
  entityType: IndividualEntityType
): FeaturePermissionItem[] {
  const config = ENTITY_POLICY_CONFIG[entityType];
  const category = getIndividualCategory(policies, entityType);
  if (!category) return [];
  const allowedOrder = new Map(config.permissionKeys.map((key, index) => [key, index]));
  return category.permissions
    .filter((perm) => allowedOrder.has(perm.key))
    .sort((a, b) => (allowedOrder.get(a.key) ?? 0) - (allowedOrder.get(b.key) ?? 0));
}

export function resolveIndividualPermissions(
  policies: FeaturePolicyCategory[],
  overrides: IndividualFeatureOverride[],
  schoolId: string,
  entityType: IndividualEntityType,
  entityId: string
): ResolvedIndividualPermission[] {
  const globalPermissions = getIndividualEditablePermissions(policies, entityType);
  const overrideMap = new Map<string, boolean>();
  for (const ov of overrides) {
    if (
      ov.school_id === schoolId &&
      ov.entityType === entityType &&
      ov.entityId === entityId
    ) {
      overrideMap.set(ov.permissionKey, ov.enabled);
    }
  }

  return globalPermissions.map((perm) => {
    const globalDefault = perm.locked ? true : perm.enabled;
    if (perm.locked) {
      return {
        ...perm,
        enabled: true,
        globalDefault: true,
        isOverridden: false,
      };
    }
    const hasOverride = overrideMap.has(perm.key);
    const overrideValue = overrideMap.get(perm.key);
    const isOverridden = Boolean(hasOverride && overrideValue !== globalDefault);
    return {
      ...perm,
      enabled: isOverridden ? Boolean(overrideValue) : globalDefault,
      globalDefault,
      isOverridden,
    };
  });
}

export function computeIndividualSettingChangeRows(params: {
  schoolId: string;
  policies: FeaturePolicyCategory[];
  overrides: IndividualFeatureOverride[];
  students: Student[];
  conductors: Conductor[];
  fleetManagers: FleetManager[];
}): IndividualSettingChangeRow[] {
  const { schoolId, policies, overrides, students, conductors, fleetManagers } = params;

  const studentMap = new Map(
    students.filter((s) => s.school_id === schoolId).map((s) => [s.id, s])
  );
  const conductorMap = new Map(
    conductors.filter((c) => c.school_id === schoolId).map((c) => [c.id, c])
  );
  const fleetManagerMap = new Map(
    fleetManagers.filter((fm) => fm.school_id === schoolId).map((fm) => [fm.id, fm])
  );

  const permLookupByEntity: Record<IndividualEntityType, Map<string, FeaturePermissionItem>> = {
    student: new Map(
      getIndividualEditablePermissions(policies, 'student').map((p) => [p.key, p])
    ),
    conductor: new Map(
      getIndividualEditablePermissions(policies, 'conductor').map((p) => [p.key, p])
    ),
    fleetManager: new Map(
      getIndividualEditablePermissions(policies, 'fleetManager').map((p) => [p.key, p])
    ),
  };

  const rows: IndividualSettingChangeRow[] = [];
  const seenKeys = new Set<string>();

  for (const ov of overrides) {
    if (ov.school_id !== schoolId) continue;
    const dedupKey = `${ov.entityType}:${ov.entityId}:${ov.permissionKey}`;
    if (seenKeys.has(dedupKey)) continue;
    seenKeys.add(dedupKey);

    const permDef = permLookupByEntity[ov.entityType]?.get(ov.permissionKey);
    if (!permDef || permDef.locked) continue;

    // Only show overrides that differ from the current global default
    if (ov.enabled === permDef.enabled) continue;

    let entityName = '';
    let entitySecondaryId = ov.entityId;
    if (ov.entityType === 'student') {
      const stu = studentMap.get(ov.entityId);
      if (!stu) continue;
      entityName = stu.name;
      entitySecondaryId = stu.adm;
    } else if (ov.entityType === 'conductor') {
      const cnd = conductorMap.get(ov.entityId);
      if (!cnd) continue;
      entityName = cnd.name;
      entitySecondaryId = cnd.id;
    } else {
      const fm = fleetManagerMap.get(ov.entityId);
      if (!fm) continue;
      entityName = fm.name;
      entitySecondaryId = fm.id;
    }

    rows.push({
      overrideId: ov.id,
      school_id: schoolId,
      entityType: ov.entityType,
      entityTypeLabel: ENTITY_TYPE_LABELS[ov.entityType],
      entityId: ov.entityId,
      entityName,
      entitySecondaryId,
      categoryId: ENTITY_POLICY_CONFIG[ov.entityType].categoryId,
      permissionKey: ov.permissionKey,
      settingLabel: permDef.label,
      globalDefault: permDef.enabled,
      individualSetting: ov.enabled,
    });
  }

  return rows.sort((a, b) => {
    const byName = a.entityName.localeCompare(b.entityName);
    if (byName !== 0) return byName;
    const byType = a.entityTypeLabel.localeCompare(b.entityTypeLabel);
    if (byType !== 0) return byType;
    return a.settingLabel.localeCompare(b.settingLabel);
  });
}

