import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import {
  AccountPreferences,
  AdminProfile,
  AppRoute,
  AttendanceRecord,
  AttendanceStatus,
  AuthState,
  Bus,
  Conductor,
  FeatureCategoryId,
  FeaturePolicyCategory,
  FleetManager,
  HistoricalAlert,
  IndividualEntityType,
  IndividualFeatureOverride,
  OfflineAttendanceMutation,
  RouteInfo,
  SchoolProfile,
  Student,
  ToastItem,
  Trip,
} from '../types/transit';
import {
  DEFAULT_SCHOOL_ID,
  INITIAL_ADMIN_PROFILE,
  INITIAL_ALERTS,
  INITIAL_ATTENDANCE,
  INITIAL_AUTH,
  INITIAL_BUSES,
  INITIAL_CONDUCTORS,
  INITIAL_FLEET_MANAGERS,
  INITIAL_PREFERENCES,
  INITIAL_ROUTES,
  INITIAL_SCHOOL_PROFILE,
  INITIAL_STUDENTS,
  INITIAL_TRIPS,
} from './seedData';
import {
  applyQuickToggleCategory,
  computeCategoryState,
  ENTITY_TYPE_LABELS,
  FEATURE_STATE_LABELS,
  getIndividualEditablePermissions,
  INITIAL_FEATURE_POLICIES,
  mergePersistedFeaturePolicies,
} from './featurePolicies';
import { TelemetryProvider, useBusTelemetry } from './TelemetryContext';

const STORAGE_KEY = 'skoolpath_transit_store_v1';
export const CURRENT_TRANSIT_DATE = '2026-12-08';

interface PersistedState {
  auth: AuthState;
  adminProfile: AdminProfile;
  schoolProfile: SchoolProfile;
  preferences: AccountPreferences;
  buses: Bus[];
  students: Student[];
  conductors: Conductor[];
  fleetManagers: FleetManager[];
  trips: Trip[];
  routes: RouteInfo[];
  attendance: AttendanceRecord[];
  offlineAttendanceQueue: OfflineAttendanceMutation[];
  alerts: HistoricalAlert[];
  featurePolicies: FeaturePolicyCategory[];
  individualFeatureOverrides: IndividualFeatureOverride[];
}

function getInitialPersistedState(): PersistedState {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<PersistedState>;
      return {
        auth: parsed.auth ?? INITIAL_AUTH,
        adminProfile: parsed.adminProfile ?? INITIAL_ADMIN_PROFILE,
        schoolProfile: parsed.schoolProfile ?? INITIAL_SCHOOL_PROFILE,
        preferences: { ...INITIAL_PREFERENCES, ...(parsed.preferences ?? {}) },
        buses: parsed.buses ?? INITIAL_BUSES,
        students: parsed.students ?? INITIAL_STUDENTS,
        conductors: parsed.conductors ?? INITIAL_CONDUCTORS,
        fleetManagers: parsed.fleetManagers ?? INITIAL_FLEET_MANAGERS,
        trips: (parsed.trips ?? INITIAL_TRIPS).map((t) => ({
          ...t,
          status: t.status === 'Active' ? 'Active' : 'Inactive',
        })),
        routes: parsed.routes ?? INITIAL_ROUTES,
        attendance: parsed.attendance ?? INITIAL_ATTENDANCE,
        offlineAttendanceQueue: parsed.offlineAttendanceQueue ?? [],
        alerts: parsed.alerts ?? INITIAL_ALERTS,
        featurePolicies: mergePersistedFeaturePolicies(parsed.featurePolicies),
        individualFeatureOverrides: Array.isArray(parsed.individualFeatureOverrides)
          ? parsed.individualFeatureOverrides
          : [],
      };
    }
  } catch {
    // Fallback to clean seed state if localStorage is unavailable or malformed
  }
  return {
    auth: INITIAL_AUTH,
    adminProfile: INITIAL_ADMIN_PROFILE,
    schoolProfile: INITIAL_SCHOOL_PROFILE,
    preferences: INITIAL_PREFERENCES,
    buses: INITIAL_BUSES,
    students: INITIAL_STUDENTS,
    conductors: INITIAL_CONDUCTORS,
    fleetManagers: INITIAL_FLEET_MANAGERS,
    trips: INITIAL_TRIPS,
    routes: INITIAL_ROUTES,
    attendance: INITIAL_ATTENDANCE,
    offlineAttendanceQueue: [],
    alerts: INITIAL_ALERTS,
    featurePolicies: INITIAL_FEATURE_POLICIES,
    individualFeatureOverrides: [],
  };
}

const VALID_ROUTES: AppRoute[] = [
  'dashboard',
  'students',
  'buses',
  'conductors',
  'trips',
  'live-tracking',
  'attendance',
  'routes',
  'import-export',
  'import-export-excel',
  'alerts',
  'settings',
  'feature-management',
  'login',
  'forgot-password',
  'reset-password',
];

function parseRouteFromHash(): AppRoute {
  const raw = window.location.hash.replace(/^#\/?/, '').trim();
  if (!raw) {
    return 'dashboard';
  }
  if (VALID_ROUTES.includes(raw as AppRoute)) {
    return raw as AppRoute;
  }
  return 'not-found';
}

function scrollToTopInstant() {
  window.scrollTo({ top: 0, left: 0, behavior: 'instant' });
}

interface ToastStateContextValue {
  toasts: ToastItem[];
  dismissToast: (id: string) => void;
}

const ToastStateContext = createContext<ToastStateContextValue | null>(null);

export function useToastState(): ToastStateContextValue {
  const ctx = useContext(ToastStateContext);
  if (!ctx) {
    throw new Error('useToastState must be used within TransitProvider');
  }
  return ctx;
}

interface TransitContextValue {
  route: AppRoute;
  navigate: (to: AppRoute) => void;
  selectedBusIdForNav: string | null;
  setSelectedBusIdForNav: (id: string | null) => void;
  selectedRouteIdForNav: string | null;
  setSelectedRouteIdForNav: (id: string | null) => void;
  routeFilterForNav: { bus?: string; search?: string } | null;
  setRouteFilterForNav: (filter: { bus?: string; search?: string } | null) => void;
  auth: AuthState;
  adminProfile: AdminProfile;
  schoolProfile: SchoolProfile;
  preferences: AccountPreferences;
  activeSchoolId: string;
  isBrowserOnline: boolean;
  isEffectivelyOffline: boolean;
  buses: Bus[];
  students: Student[];
  conductors: Conductor[];
  fleetManagers: FleetManager[];
  trips: Trip[];
  routes: RouteInfo[];
  attendance: AttendanceRecord[];
  offlineAttendanceQueue: OfflineAttendanceMutation[];
  alerts: HistoricalAlert[];
  addToast: (message: string, variant?: ToastItem['variant']) => void;
  dismissToast: (id: string) => void;
  // Auth
  login: (
    schoolCode: string,
    username: string,
    password: string,
    rememberMe: boolean
  ) => { ok: boolean; error?: string };
  logout: () => void;
  // Students
  saveStudent: (
    student: Omit<Student, 'id' | 'school_id'> & { id?: string }
  ) => { ok: boolean; error?: string };
  deleteStudent: (id: string) => void;
  importStudentsBatch: (
    rows: Omit<Student, 'id' | 'school_id'>[]
  ) => { added: number; skipped: number };
  // Buses
  saveBus: (
    bus: Omit<
      Bus,
      'id' | 'school_id' | 'x' | 'y' | 'telemetrySource' | 'lastPing' | 'location' | 'etaMinutes' | 'device'
    > & { id?: string; status?: Bus['status']; device?: string }
  ) => { ok: boolean; error?: string };
  deleteBus: (id: string) => { ok: boolean; error?: string };
  // Conductors
  saveConductor: (
    conductor: Omit<Conductor, 'id' | 'school_id' | 'history' | 'status'> & { id?: string }
  ) => { ok: boolean; error?: string };
  toggleConductorStatus: (id: string) => void;
  resetConductorPassword: (id: string) => void;
  // Trips
  saveTrip: (trip: Omit<Trip, 'id' | 'school_id'> & { id?: string }) => {
    ok: boolean;
    error?: string;
  };
  // Attendance
  markAttendance: (studentId: string, date: string, status: AttendanceStatus) => void;
  syncOfflineAttendance: () => void;
  // Feature Management
  featurePolicies: FeaturePolicyCategory[];
  individualFeatureOverrides: IndividualFeatureOverride[];
  updateFeatureCategory: (updated: FeaturePolicyCategory) => void;
  toggleFeatureCategoryState: (categoryId: FeatureCategoryId, enableAll: boolean) => void;
  resetFeaturePolicies: () => void;
  saveIndividualFeatureOverrides: (
    entityType: IndividualEntityType,
    entityId: string,
    permissionStates: Record<string, boolean>
  ) => void;
  resetIndividualPermission: (
    entityType: IndividualEntityType,
    entityId: string,
    permissionKey: string
  ) => void;
  resetAllIndividualOverrides: (entityType: IndividualEntityType, entityId: string) => void;
  // Settings
  updateAdminProfile: (profile: Partial<AdminProfile>) => void;
  updateSchoolProfile: (school: Partial<SchoolProfile>) => void;
  updatePreferences: (prefs: Partial<AccountPreferences>) => void;
  resetDemoData: () => void;
}

const TransitContext = createContext<TransitContextValue | null>(null);

const TelemetryBridge: React.FC<{ resetSignal: number }> = ({ resetSignal }) => {
  const { resetTelemetry } = useBusTelemetry();
  const isFirstRender = useRef(true);
  useEffect(() => {
    if (isFirstRender.current) {
      isFirstRender.current = false;
      return;
    }
    resetTelemetry();
  }, [resetSignal, resetTelemetry]);
  return null;
};

export const TransitProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [state, setState] = useState<PersistedState>(() => getInitialPersistedState());
  const [route, setRoute] = useState<AppRoute>(() => {
    const initial = getInitialPersistedState();
    const parsed = parseRouteFromHash();
    if (!initial.auth.isAuthenticated && parsed !== 'forgot-password' && parsed !== 'reset-password') {
      return 'login';
    }
    return parsed;
  });
  const [selectedBusIdForNav, setSelectedBusIdForNav] = useState<string | null>(null);
  const [selectedRouteIdForNav, setSelectedRouteIdForNav] = useState<string | null>(null);
  const [routeFilterForNav, setRouteFilterForNav] = useState<{ bus?: string; search?: string } | null>(
    null
  );
  const [toasts, setToasts] = useState<ToastItem[]>([]);
  const [telemetryResetSignal, setTelemetryResetSignal] = useState(0);
  const [isBrowserOnline, setIsBrowserOnline] = useState<boolean>(() =>
    typeof navigator !== 'undefined' ? navigator.onLine : true
  );

  const activeSchoolId = state.schoolProfile.school_id || DEFAULT_SCHOOL_ID;
  const isEffectivelyOffline = !isBrowserOnline || state.preferences.simulateOfflineAttendance;

  const addToast = useCallback((message: string, variant: ToastItem['variant'] = 'success') => {
    const id = `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
    const durationMs = variant === 'error' ? 6000 : 3000;
    setToasts((prev) => [...prev, { id, message, variant, durationMs }]);
  }, []);

  const dismissToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  // Persist state to localStorage
  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {
      // Ignore storage quota errors
    }
  }, [state]);

  // Sync dark mode class on root html element
  useEffect(() => {
    document.documentElement.classList.toggle('dark', Boolean(state.preferences.darkMode));
  }, [state.preferences.darkMode]);

  // Browser hash navigation sync (Back/Forward + refresh)
  const navigate = useCallback(
    (to: AppRoute) => {
      if (
        !state.auth.isAuthenticated &&
        to !== 'login' &&
        to !== 'forgot-password' &&
        to !== 'reset-password'
      ) {
        window.location.hash = '#/login';
        setRoute('login');
        scrollToTopInstant();
        return;
      }
      if (window.location.hash !== `#/${to}`) {
        window.location.hash = `#/${to}`;
      }
      setRoute(to);
      scrollToTopInstant();
    },
    [state.auth.isAuthenticated]
  );

  useEffect(() => {
    const handleHashChange = () => {
      const next = parseRouteFromHash();
      if (
        !state.auth.isAuthenticated &&
        next !== 'forgot-password' &&
        next !== 'reset-password'
      ) {
        setRoute('login');
      } else {
        setRoute(next);
      }
      scrollToTopInstant();
    };
    window.addEventListener('hashchange', handleHashChange);
    return () => window.removeEventListener('hashchange', handleHashChange);
  }, [state.auth.isAuthenticated]);

  // Browser online/offline tracking
  useEffect(() => {
    const onOnline = () => setIsBrowserOnline(true);
    const onOffline = () => setIsBrowserOnline(false);
    window.addEventListener('online', onOnline);
    window.addEventListener('offline', onOffline);
    return () => {
      window.removeEventListener('online', onOnline);
      window.removeEventListener('offline', onOffline);
    };
  }, []);

  // Automatic offline attendance sync when connectivity returns
  const syncOfflineAttendance = useCallback(() => {
    setState((prev) => {
      if (prev.offlineAttendanceQueue.length === 0) return prev;
      const nowTime = new Date().toLocaleTimeString('en-US', {
        hour: '2-digit',
        minute: '2-digit',
        hour12: true,
      });
      const updatedAttendance = [...prev.attendance];
      for (const mut of prev.offlineAttendanceQueue) {
        const idx = updatedAttendance.findIndex(
          (a) =>
            a.studentId === mut.studentId &&
            a.date === mut.date &&
            a.school_id === mut.school_id
        );
        if (idx >= 0) {
          updatedAttendance[idx] = {
            ...updatedAttendance[idx],
            status: mut.status,
            time: mut.time,
            synced: true,
          };
        }
      }
      const syncAlert: HistoricalAlert = {
        id: `ALT-${Date.now()}`,
        school_id: prev.schoolProfile.school_id,
        title: `Synchronized ${prev.offlineAttendanceQueue.length} offline attendance record(s)`,
        desc: 'Queued local boarding updates pushed cleanly upon reconnection.',
        bus: 'All Buses',
        date: CURRENT_TRANSIT_DATE,
        time: nowTime,
        type: 'Attendance Synced',
      };
      return {
        ...prev,
        attendance: updatedAttendance,
        offlineAttendanceQueue: [],
        alerts: [syncAlert, ...prev.alerts],
      };
    });
  }, []);

  useEffect(() => {
    if (!isEffectivelyOffline && state.offlineAttendanceQueue.length > 0) {
      const count = state.offlineAttendanceQueue.length;
      syncOfflineAttendance();
      addToast(`Synchronized ${count} offline attendance record(s)`, 'success');
    }
  }, [isEffectivelyOffline, state.offlineAttendanceQueue.length, syncOfflineAttendance, addToast]);

  // Scoped selectors by active school_id
  const scopedBuses = useMemo(
    () => state.buses.filter((b) => b.school_id === activeSchoolId),
    [state.buses, activeSchoolId]
  );
  const scopedStudents = useMemo(
    () => state.students.filter((s) => s.school_id === activeSchoolId),
    [state.students, activeSchoolId]
  );
  const scopedConductors = useMemo(
    () => state.conductors.filter((c) => c.school_id === activeSchoolId),
    [state.conductors, activeSchoolId]
  );
  const scopedFleetManagers = useMemo(
    () => state.fleetManagers.filter((fm) => fm.school_id === activeSchoolId),
    [state.fleetManagers, activeSchoolId]
  );
  const scopedIndividualOverrides = useMemo(
    () => state.individualFeatureOverrides.filter((ov) => ov.school_id === activeSchoolId),
    [state.individualFeatureOverrides, activeSchoolId]
  );
  const scopedTrips = useMemo(
    () => state.trips.filter((t) => t.school_id === activeSchoolId),
    [state.trips, activeSchoolId]
  );
  const scopedRoutes = useMemo(
    () => state.routes.filter((r) => r.school_id === activeSchoolId),
    [state.routes, activeSchoolId]
  );
  const scopedAttendance = useMemo(
    () => state.attendance.filter((a) => a.school_id === activeSchoolId),
    [state.attendance, activeSchoolId]
  );
  const scopedAlerts = useMemo(
    () => state.alerts.filter((a) => a.school_id === activeSchoolId),
    [state.alerts, activeSchoolId]
  );
  const scopedOfflineQueue = useMemo(
    () => state.offlineAttendanceQueue.filter((q) => q.school_id === activeSchoolId),
    [state.offlineAttendanceQueue, activeSchoolId]
  );

  // Auth handlers
  const login = useCallback(
    (schoolCode: string, username: string, password: string, rememberMe: boolean) => {
      const code = schoolCode.trim().toUpperCase();
      const user = username.trim();
      if (!code || !user || !password) {
        return { ok: false, error: 'School Code, Username, and Password are required.' };
      }
      if (password.length < 6) {
        return { ok: false, error: 'Invalid credentials. Password must be at least 6 characters.' };
      }
      setState((prev) => ({
        ...prev,
        auth: {
          isAuthenticated: true,
          schoolCode: code === 'SCH-204' ? DEFAULT_SCHOOL_ID : prev.schoolProfile.school_id,
          username: user,
          rememberMe,
        },
      }));
      window.location.hash = '#/dashboard';
      setRoute('dashboard');
      scrollToTopInstant();
      addToast('Signed in to SkoolPath Admin Portal');
      return { ok: true };
    },
    [addToast]
  );

  const logout = useCallback(() => {
    setState((prev) => ({
      ...prev,
      auth: { ...prev.auth, isAuthenticated: false },
    }));
    window.location.hash = '#/login';
    setRoute('login');
    scrollToTopInstant();
    addToast('Signed out of Oakridge Admin Portal', 'info');
  }, [addToast]);

  // Student CRUD
  const saveStudent = useCallback(
    (payload: Omit<Student, 'id' | 'school_id'> & { id?: string }) => {
      const admTrim = payload.adm.trim();
      const nameTrim = payload.name.trim();
      const secTrim = payload.section.trim();
      const parentTrim = payload.parent.trim();
      const phoneTrim = payload.phone.trim();
      if (!nameTrim || !admTrim || !secTrim || !parentTrim || !phoneTrim) {
        return { ok: false, error: 'Please complete all required fields marked with *.' };
      }
      if (!/^[+\d\s()-]{7,20}$/.test(phoneTrim)) {
        return { ok: false, error: 'Please enter a valid parent phone number.' };
      }
      const dup = state.students.find(
        (s) =>
          s.school_id === activeSchoolId &&
          s.adm.toLowerCase() === admTrim.toLowerCase() &&
          s.id !== payload.id
      );
      if (dup) {
        return { ok: false, error: `Admission Number "${admTrim}" already exists.` };
      }

      const stopClean = payload.stop.trim() || '—';
      if (payload.id) {
        setState((prev) => {
          const nextStudents = prev.students.map((s) =>
            s.id === payload.id
              ? {
                  ...s,
                  name: nameTrim,
                  adm: admTrim,
                  grade: payload.grade,
                  section: secTrim,
                  bus: payload.bus,
                  stop: stopClean,
                  parent: parentTrim,
                  phone: phoneTrim,
                }
              : s
          );
          const nextAttendance = prev.attendance.map((a) =>
            a.studentId === payload.id
              ? {
                  ...a,
                  name: nameTrim,
                  adm: admTrim,
                  grade: payload.grade,
                  section: secTrim,
                  bus: payload.bus,
                }
              : a
          );
          return { ...prev, students: nextStudents, attendance: nextAttendance };
        });
        addToast(`Updated student ${nameTrim}`);
      } else {
        const newId = `STU-${Date.now().toString().slice(-5)}`;
        const newStudent: Student = {
          id: newId,
          school_id: activeSchoolId,
          name: nameTrim,
          adm: admTrim,
          grade: payload.grade,
          section: secTrim,
          bus: payload.bus,
          stop: stopClean,
          parent: parentTrim,
          phone: phoneTrim,
        };
        setState((prev) => {
          const nextAttendance =
            payload.bus !== 'Unassigned'
              ? [
                  {
                    id: `ATT-${Date.now()}`,
                    school_id: activeSchoolId,
                    studentId: newId,
                    adm: admTrim,
                    name: nameTrim,
                    grade: payload.grade,
                    section: secTrim,
                    bus: payload.bus,
                    date: CURRENT_TRANSIT_DATE,
                    status: 'Yet to Board' as AttendanceStatus,
                    time: '—',
                    synced: true,
                  },
                  ...prev.attendance,
                ]
              : prev.attendance;
          return {
            ...prev,
            students: [newStudent, ...prev.students],
            attendance: nextAttendance,
          };
        });
        addToast(`Added student ${nameTrim}`);
      }
      return { ok: true };
    },
    [state.students, activeSchoolId, addToast]
  );

  const deleteStudent = useCallback(
    (id: string) => {
      const target = state.students.find((s) => s.id === id);
      setState((prev) => ({
        ...prev,
        students: prev.students.filter((s) => s.id !== id),
        attendance: prev.attendance.filter((a) => a.studentId !== id),
        individualFeatureOverrides: prev.individualFeatureOverrides.filter(
          (ov) =>
            !(
              ov.school_id === activeSchoolId &&
              ov.entityType === 'student' &&
              ov.entityId === id
            )
        ),
      }));
      if (target) {
        addToast(`Removed student ${target.name}`, 'info');
      }
    },
    [state.students, activeSchoolId, addToast]
  );

  const importStudentsBatch = useCallback(
    (rows: Omit<Student, 'id' | 'school_id'>[]) => {
      let added = 0;
      let skipped = 0;
      setState((prev) => {
        const existingAdms = new Set(
          prev.students.filter((s) => s.school_id === activeSchoolId).map((s) => s.adm.toLowerCase())
        );
        const newStudents: Student[] = [];
        const newAttendance: AttendanceRecord[] = [];
        rows.forEach((row, index) => {
          const adm = row.adm.trim();
          const name = row.name.trim();
          if (!adm || !name || existingAdms.has(adm.toLowerCase())) {
            skipped += 1;
            return;
          }
          existingAdms.add(adm.toLowerCase());
          const newId = `STU-${Date.now()}-${index}`;
          const student: Student = {
            id: newId,
            school_id: activeSchoolId,
            name,
            adm,
            grade: row.grade || 'Grade 6',
            section: row.section || 'A',
            bus: row.bus || 'Unassigned',
            stop: row.stop || '—',
            parent: row.parent || 'Parent Contact',
            phone: row.phone || '+1 555-0100',
          };
          newStudents.push(student);
          if (student.bus !== 'Unassigned') {
            newAttendance.push({
              id: `ATT-${Date.now()}-${index}`,
              school_id: activeSchoolId,
              studentId: newId,
              adm: student.adm,
              name: student.name,
              grade: student.grade,
              section: student.section,
              bus: student.bus,
              date: CURRENT_TRANSIT_DATE,
              status: 'Yet to Board',
              time: '—',
              synced: true,
            });
          }
          added += 1;
        });
        return {
          ...prev,
          students: [...newStudents, ...prev.students],
          attendance: [...newAttendance, ...prev.attendance],
        };
      });
      if (added > 0) {
        addToast(`Imported ${added} student record(s)${skipped > 0 ? ` (${skipped} skipped)` : ''}`);
      } else {
        addToast(`No valid new records imported (${skipped} skipped)`, 'warning');
      }
      return { added, skipped };
    },
    [activeSchoolId, addToast]
  );

  // Bus CRUD
  const saveBus = useCallback(
    (
      payload: Omit<
        Bus,
        'id' | 'school_id' | 'x' | 'y' | 'telemetrySource' | 'lastPing' | 'location' | 'etaMinutes' | 'device'
      > & {
        id?: string;
        status?: Bus['status'];
        device?: string;
      }
    ) => {
      const number = payload.number.trim();
      const reg = payload.reg.trim();
      if (!number || !reg || payload.capacity < 1) {
        return { ok: false, error: 'All required bus fields must be filled.' };
      }
      const dup = state.buses.find(
        (b) =>
          b.school_id === activeSchoolId &&
          b.number.toLowerCase() === number.toLowerCase() &&
          b.id !== payload.id
      );
      if (dup) {
        return { ok: false, error: `${number} already exists in this school fleet.` };
      }

      if (payload.id) {
        const oldBus = state.buses.find((b) => b.id === payload.id);
        const device = payload.device?.trim() || oldBus?.device || 'BUS-APP-AUTO';
        setState((prev) => ({
          ...prev,
          buses: prev.buses.map((b) =>
            b.id === payload.id
              ? {
                  ...b,
                  number,
                  reg,
                  device,
                  capacity: payload.capacity,
                  status: payload.status ?? b.status,
                }
              : b
          ),
          students:
            oldBus && oldBus.number !== number
              ? prev.students.map((s) => (s.bus === oldBus.number ? { ...s, bus: number } : s))
              : prev.students,
          trips:
            oldBus && oldBus.number !== number
              ? prev.trips.map((t) => (t.bus === oldBus.number ? { ...t, bus: number } : t))
              : prev.trips,
          conductors:
            oldBus && oldBus.number !== number
              ? prev.conductors.map((c) => (c.bus === oldBus.number ? { ...c, bus: number } : c))
              : prev.conductors,
          attendance:
            oldBus && oldBus.number !== number
              ? prev.attendance.map((a) => (a.bus === oldBus.number ? { ...a, bus: number } : a))
              : prev.attendance,
        }));
        addToast(`Updated ${number}`);
      } else {
        const device = payload.device?.trim() || `BUS-APP-${Date.now().toString().slice(-4)}`;
        const newBus: Bus = {
          id: `BUS-${Date.now().toString().slice(-4)}`,
          school_id: activeSchoolId,
          number,
          reg,
          device,
          capacity: payload.capacity,
          status: payload.status ?? 'Offline',
          location: 'School Depot',
          etaMinutes: null,
          x: 68,
          y: 78,
          telemetrySource: 'Last Known Position',
          lastPing: 'Not synced yet',
        };
        setState((prev) => ({
          ...prev,
          buses: [...prev.buses, newBus],
        }));
        addToast(`Added ${number} to fleet`);
      }
      return { ok: true };
    },
    [state.buses, activeSchoolId, addToast]
  );

  const deleteBus = useCallback(
    (id: string) => {
      const bus = state.buses.find((b) => b.id === id);
      if (!bus) return { ok: false, error: 'Bus not found.' };
      const hasActiveTrip = state.trips.some(
        (t) => t.school_id === activeSchoolId && t.bus === bus.number && t.status === 'Active'
      );
      if (hasActiveTrip) {
        return {
          ok: false,
          error: `${bus.number} currently has an active trip. Active trips must end in the Bus App before deleting.`,
        };
      }
      setState((prev) => ({
        ...prev,
        buses: prev.buses.filter((b) => b.id !== id),
        students: prev.students.map((s) =>
          s.bus === bus.number ? { ...s, bus: 'Unassigned', stop: '—' } : s
        ),
        conductors: prev.conductors.map((c) =>
          c.bus === bus.number ? { ...c, bus: 'Unassigned' } : c
        ),
      }));
      addToast(`Removed ${bus.number} from fleet`, 'info');
      return { ok: true };
    },
    [state.buses, state.trips, activeSchoolId, addToast]
  );

  // Conductors
  const saveConductor = useCallback(
    (payload: Omit<Conductor, 'id' | 'school_id' | 'history' | 'status'> & { id?: string }) => {
      const name = payload.name.trim();
      const phone = payload.phone.trim();
      if (!name || !phone) {
        return { ok: false, error: 'Conductor full name and phone number are required.' };
      }
      if (payload.id) {
        setState((prev) => ({
          ...prev,
          conductors: prev.conductors.map((c) =>
            c.id === payload.id ? { ...c, name, phone, bus: payload.bus } : c
          ),
        }));
        addToast(`Updated conductor ${name}`);
      } else {
        const newConductor: Conductor = {
          id: `CND-${201 + state.conductors.length}`,
          school_id: activeSchoolId,
          name,
          phone,
          bus: payload.bus,
          status: 'Active',
          history: ['Account provisioned for Bus App'],
        };
        setState((prev) => ({
          ...prev,
          conductors: [newConductor, ...prev.conductors],
        }));
        addToast(`Added conductor ${name}`);
      }
      return { ok: true };
    },
    [state.conductors.length, activeSchoolId, addToast]
  );

  const toggleConductorStatus = useCallback(
    (id: string) => {
      const target = state.conductors.find((c) => c.id === id);
      if (!target) return;
      const nextStatus = target.status === 'Active' ? 'Disabled' : 'Active';
      setState((prev) => ({
        ...prev,
        conductors: prev.conductors.map((c) =>
          c.id === id ? { ...c, status: nextStatus } : c
        ),
      }));
      addToast(`${target.name} account ${nextStatus.toLowerCase()}`, 'info');
    },
    [state.conductors, addToast]
  );

  const resetConductorPassword = useCallback(
    (id: string) => {
      const target = state.conductors.find((c) => c.id === id);
      if (!target) return;
      addToast(`Password reset link sent to ${target.name} (${target.phone})`);
    },
    [state.conductors, addToast]
  );

  // Trips (Rule: only 1 active trip per bus; start/end controlled by Bus App)
  const saveTrip = useCallback(
    (payload: Omit<Trip, 'id' | 'school_id'> & { id?: string }) => {
      const name = payload.name.trim();
      if (!name) {
        return { ok: false, error: 'Trip Name is required.' };
      }
      if (payload.status === 'Active') {
        const conflict = state.trips.find(
          (t) =>
            t.school_id === activeSchoolId &&
            t.bus === payload.bus &&
            t.status === 'Active' &&
            t.id !== payload.id
        );
        if (conflict) {
          return {
            ok: false,
            error: `${payload.bus} already has an Active trip (${conflict.name}). Only one active trip per bus is allowed.`,
          };
        }
      }

      if (payload.id) {
        setState((prev) => ({
          ...prev,
          trips: prev.trips.map((t) =>
            t.id === payload.id
              ? {
                  ...t,
                  name,
                  type: payload.type,
                  route: payload.route,
                  bus: payload.bus,
                  conductor: payload.conductor,
                  status: payload.status,
                  scheduledTime: payload.scheduledTime,
                  date: payload.date,
                }
              : t
          ),
        }));
        addToast(`Updated trip ${payload.id}`);
      } else {
        const newTrip: Trip = {
          id: `TRP-${905 + state.trips.length}`,
          school_id: activeSchoolId,
          name,
          type: payload.type,
          route: payload.route,
          bus: payload.bus,
          conductor: payload.conductor,
          status: payload.status,
          scheduledTime: payload.scheduledTime,
          date: payload.date,
        };
        setState((prev) => ({
          ...prev,
          trips: [newTrip, ...prev.trips],
        }));
        addToast(`Scheduled trip ${name}`);
      }
      return { ok: true };
    },
    [state.trips, activeSchoolId, addToast]
  );

  // Attendance with offline queue support
  const markAttendance = useCallback(
    (studentId: string, date: string, status: AttendanceStatus) => {
      const nowTime =
        status === 'Present (Boarded)'
          ? new Date().toLocaleTimeString('en-US', {
              hour: '2-digit',
              minute: '2-digit',
              hour12: true,
            })
          : '—';

      setState((prev) => {
        const student = prev.students.find((s) => s.id === studentId);
        const existingIdx = prev.attendance.findIndex(
          (a) => a.studentId === studentId && a.date === date && a.school_id === activeSchoolId
        );

        const nextAttendance = [...prev.attendance];
        if (existingIdx >= 0) {
          nextAttendance[existingIdx] = {
            ...nextAttendance[existingIdx],
            status,
            time: nowTime,
            synced: !isEffectivelyOffline,
          };
        } else if (student) {
          nextAttendance.unshift({
            id: `ATT-${Date.now()}`,
            school_id: activeSchoolId,
            studentId: student.id,
            adm: student.adm,
            name: student.name,
            grade: student.grade,
            section: student.section,
            bus: student.bus,
            date,
            status,
            time: nowTime,
            synced: !isEffectivelyOffline,
          });
        }

        const nextQueue = isEffectivelyOffline
          ? [
              ...prev.offlineAttendanceQueue.filter(
                (q) =>
                  !(q.studentId === studentId && q.date === date && q.school_id === activeSchoolId)
              ),
              {
                id: `OFF-${Date.now()}`,
                school_id: activeSchoolId,
                studentId,
                date,
                status,
                time: nowTime,
                queuedAt: new Date().toISOString(),
              },
            ]
          : prev.offlineAttendanceQueue;

        return {
          ...prev,
          attendance: nextAttendance,
          offlineAttendanceQueue: nextQueue,
        };
      });

      const stu = state.students.find((s) => s.id === studentId);
      if (isEffectivelyOffline) {
        addToast(`Saved ${stu?.name ?? 'student'} offline (queued for sync)`, 'warning');
      } else {
        addToast(`Marked ${stu?.name ?? 'student'} as ${status}`);
      }
    },
    [activeSchoolId, isEffectivelyOffline, state.students, addToast]
  );

  // Settings
  const updateAdminProfile = useCallback(
    (profile: Partial<AdminProfile>) => {
      setState((prev) => {
        const nextName = profile.name ?? prev.adminProfile.name;
        const initials =
          nextName
            .split(/\s+/)
            .filter((w) => !w.endsWith('.'))
            .slice(0, 2)
            .map((w) => w[0]?.toUpperCase() ?? '')
            .join('') || 'AD';
        return {
          ...prev,
          adminProfile: { ...prev.adminProfile, ...profile, initials },
        };
      });
      addToast('Administrator profile saved');
    },
    [addToast]
  );

  const updateSchoolProfile = useCallback(
    (school: Partial<SchoolProfile>) => {
      setState((prev) => ({
        ...prev,
        schoolProfile: { ...prev.schoolProfile, ...school },
      }));
      addToast('School information updated');
    },
    [addToast]
  );

  const updatePreferences = useCallback((prefs: Partial<AccountPreferences>) => {
    setState((prev) => ({
      ...prev,
      preferences: { ...prev.preferences, ...prefs },
    }));
  }, []);

  const updateFeatureCategory = useCallback(
    (updated: FeaturePolicyCategory) => {
      const normalized: FeaturePolicyCategory = {
        ...updated,
        permissions: updated.permissions.map((p) => (p.locked ? { ...p, enabled: true } : p)),
        lastUpdated: new Date().toISOString(),
        updatedBy: state.adminProfile.name,
      };
      const nextStateLabel = FEATURE_STATE_LABELS[computeCategoryState(normalized)];
      setState((prev) => ({
        ...prev,
        featurePolicies: prev.featurePolicies.map((cat) =>
          cat.id === normalized.id ? normalized : cat
        ),
      }));
      addToast(`${normalized.name} saved (${nextStateLabel})`);
    },
    [state.adminProfile.name, addToast]
  );

  const toggleFeatureCategoryState = useCallback(
    (categoryId: FeatureCategoryId, enableAll: boolean) => {
      const target = state.featurePolicies.find((c) => c.id === categoryId);
      if (!target) return;
      const updated = applyQuickToggleCategory(target, enableAll, state.adminProfile.name);
      const nextStateLabel = FEATURE_STATE_LABELS[computeCategoryState(updated)];
      setState((prev) => ({
        ...prev,
        featurePolicies: prev.featurePolicies.map((cat) =>
          cat.id === categoryId ? updated : cat
        ),
      }));
      addToast(`${target.name} set to ${nextStateLabel}`, enableAll ? 'success' : 'warning');
    },
    [state.featurePolicies, state.adminProfile.name, addToast]
  );

  const resetFeaturePolicies = useCallback(() => {
    const now = new Date().toISOString();
    const restored = INITIAL_FEATURE_POLICIES.map((cat) => ({
      ...cat,
      lastUpdated: now,
      updatedBy: state.adminProfile.name,
    }));
    setState((prev) => ({
      ...prev,
      featurePolicies: restored,
    }));
    addToast('All system feature policies restored to enabled defaults', 'info');
  }, [state.adminProfile.name, addToast]);

  const saveIndividualFeatureOverrides = useCallback(
    (
      entityType: IndividualEntityType,
      entityId: string,
      permissionStates: Record<string, boolean>
    ) => {
      let personName = '';
      if (entityType === 'student') {
        const match = state.students.find(
          (s) => s.id === entityId && s.school_id === activeSchoolId
        );
        if (!match) return;
        personName = match.name;
      } else if (entityType === 'conductor') {
        const match = state.conductors.find(
          (c) => c.id === entityId && c.school_id === activeSchoolId
        );
        if (!match) return;
        personName = match.name;
      } else {
        const match = state.fleetManagers.find(
          (fm) => fm.id === entityId && fm.school_id === activeSchoolId
        );
        if (!match) return;
        personName = match.name;
      }

      const allowedPerms = getIndividualEditablePermissions(state.featurePolicies, entityType);
      const nextOverridesForEntity: IndividualFeatureOverride[] = [];

      for (const perm of allowedPerms) {
        // Mandatory security safeguards cannot be overridden
        if (perm.locked) continue;
        if (typeof permissionStates[perm.key] !== 'boolean') continue;
        const desiredValue = permissionStates[perm.key];
        // Store sparse overrides only when value differs from the current global default
        if (desiredValue !== perm.enabled) {
          nextOverridesForEntity.push({
            id: `${activeSchoolId}:${entityType}:${entityId}:${perm.key}`,
            school_id: activeSchoolId,
            entityType,
            entityId,
            permissionKey: perm.key,
            enabled: desiredValue,
          });
        }
      }

      setState((prev) => {
        const remaining = prev.individualFeatureOverrides.filter(
          (ov) =>
            !(
              ov.school_id === activeSchoolId &&
              ov.entityType === entityType &&
              ov.entityId === entityId
            )
        );
        return {
          ...prev,
          individualFeatureOverrides: [...remaining, ...nextOverridesForEntity],
        };
      });

      const overrideCount = nextOverridesForEntity.length;
      if (overrideCount === 0) {
        addToast(`${personName} restored to global ${ENTITY_TYPE_LABELS[entityType]} defaults`, 'info');
      } else {
        addToast(
          `Saved ${overrideCount} individual ${overrideCount === 1 ? 'override' : 'overrides'} for ${personName}`
        );
      }
    },
    [
      activeSchoolId,
      state.students,
      state.conductors,
      state.fleetManagers,
      state.featurePolicies,
      addToast,
    ]
  );

  const resetIndividualPermission = useCallback(
    (entityType: IndividualEntityType, entityId: string, permissionKey: string) => {
      const permDef = getIndividualEditablePermissions(state.featurePolicies, entityType).find(
        (p) => p.key === permissionKey
      );
      setState((prev) => ({
        ...prev,
        individualFeatureOverrides: prev.individualFeatureOverrides.filter(
          (ov) =>
            !(
              ov.school_id === activeSchoolId &&
              ov.entityType === entityType &&
              ov.entityId === entityId &&
              ov.permissionKey === permissionKey
            )
        ),
      }));
      addToast(
        `${permDef?.label ?? 'Permission'} reset to global default`,
        'info'
      );
    },
    [activeSchoolId, state.featurePolicies, addToast]
  );

  const resetAllIndividualOverrides = useCallback(
    (entityType: IndividualEntityType, entityId: string) => {
      setState((prev) => ({
        ...prev,
        individualFeatureOverrides: prev.individualFeatureOverrides.filter(
          (ov) =>
            !(
              ov.school_id === activeSchoolId &&
              ov.entityType === entityType &&
              ov.entityId === entityId
            )
        ),
      }));
      addToast('Individual permissions reset to global defaults', 'info');
    },
    [activeSchoolId, addToast]
  );

  const resetDemoData = useCallback(() => {
    localStorage.removeItem(STORAGE_KEY);
    setState({
      auth: INITIAL_AUTH,
      adminProfile: INITIAL_ADMIN_PROFILE,
      schoolProfile: INITIAL_SCHOOL_PROFILE,
      preferences: INITIAL_PREFERENCES,
      buses: INITIAL_BUSES,
      students: INITIAL_STUDENTS,
      conductors: INITIAL_CONDUCTORS,
      fleetManagers: INITIAL_FLEET_MANAGERS,
      trips: INITIAL_TRIPS,
      routes: INITIAL_ROUTES,
      attendance: INITIAL_ATTENDANCE,
      offlineAttendanceQueue: [],
      alerts: INITIAL_ALERTS,
      featurePolicies: INITIAL_FEATURE_POLICIES,
      individualFeatureOverrides: [],
    });
    setTelemetryResetSignal((n) => n + 1);
    addToast('Demo data restored to default state', 'info');
  }, [addToast]);

  const toastStateValue = useMemo<ToastStateContextValue>(
    () => ({
      toasts,
      dismissToast,
    }),
    [toasts, dismissToast]
  );

  const value = useMemo<TransitContextValue>(
    () => ({
      route,
      navigate,
      selectedBusIdForNav,
      setSelectedBusIdForNav,
      selectedRouteIdForNav,
      setSelectedRouteIdForNav,
      routeFilterForNav,
      setRouteFilterForNav,
      auth: state.auth,
      adminProfile: state.adminProfile,
      schoolProfile: state.schoolProfile,
      preferences: state.preferences,
      activeSchoolId,
      isBrowserOnline,
      isEffectivelyOffline,
      buses: scopedBuses,
      students: scopedStudents,
      conductors: scopedConductors,
      fleetManagers: scopedFleetManagers,
      trips: scopedTrips,
      routes: scopedRoutes,
      attendance: scopedAttendance,
      offlineAttendanceQueue: scopedOfflineQueue,
      alerts: scopedAlerts,
      featurePolicies: state.featurePolicies,
      individualFeatureOverrides: scopedIndividualOverrides,
      addToast,
      dismissToast,
      login,
      logout,
      saveStudent,
      deleteStudent,
      importStudentsBatch,
      saveBus,
      deleteBus,
      saveConductor,
      toggleConductorStatus,
      resetConductorPassword,
      saveTrip,
      markAttendance,
      syncOfflineAttendance,
      updateFeatureCategory,
      toggleFeatureCategoryState,
      resetFeaturePolicies,
      saveIndividualFeatureOverrides,
      resetIndividualPermission,
      resetAllIndividualOverrides,
      updateAdminProfile,
      updateSchoolProfile,
      updatePreferences,
      resetDemoData,
    }),
    [
      route,
      navigate,
      selectedBusIdForNav,
      selectedRouteIdForNav,
      routeFilterForNav,
      state.auth,
      state.adminProfile,
      state.schoolProfile,
      state.preferences,
      state.featurePolicies,
      activeSchoolId,
      isBrowserOnline,
      isEffectivelyOffline,
      scopedBuses,
      scopedStudents,
      scopedConductors,
      scopedFleetManagers,
      scopedTrips,
      scopedRoutes,
      scopedAttendance,
      scopedOfflineQueue,
      scopedAlerts,
      scopedIndividualOverrides,
      addToast,
      dismissToast,
      login,
      logout,
      saveStudent,
      deleteStudent,
      importStudentsBatch,
      saveBus,
      deleteBus,
      saveConductor,
      toggleConductorStatus,
      resetConductorPassword,
      saveTrip,
      markAttendance,
      syncOfflineAttendance,
      updateFeatureCategory,
      toggleFeatureCategoryState,
      resetFeaturePolicies,
      saveIndividualFeatureOverrides,
      resetIndividualPermission,
      resetAllIndividualOverrides,
      updateAdminProfile,
      updateSchoolProfile,
      updatePreferences,
      resetDemoData,
    ]
  );

  return (
    <TransitContext.Provider value={value}>
      <TelemetryProvider
        buses={state.buses}
        activeSchoolId={activeSchoolId}
        telemetryStreamEnabled={state.preferences.telemetryStreamEnabled}
        addToast={addToast}
      >
        <TelemetryBridge resetSignal={telemetryResetSignal} />
        <ToastStateContext.Provider value={toastStateValue}>{children}</ToastStateContext.Provider>
      </TelemetryProvider>
    </TransitContext.Provider>
  );
};

export function useTransit(): TransitContextValue {
  const ctx = useContext(TransitContext);
  if (!ctx) {
    throw new Error('useTransit must be used within TransitProvider');
  }
  return ctx;
}
