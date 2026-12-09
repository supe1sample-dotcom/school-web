import React, { useDeferredValue, useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowLeftRight,
  Bell,
  Bus,
  BusFront,
  ChevronDown,
  ClipboardCheck,
  LayoutDashboard,
  Lock,
  LogOut,
  MapPin,
  Menu,
  Navigation,
  Route,
  Search,
  Settings,
  SlidersHorizontal,
  User,
  UserCheck,
  Users,
  X,
} from 'lucide-react';
import {
  isAppEnabledForCategory,
  isFeaturePermissionActive,
} from '../store/featurePolicies';
import { useTransit } from '../store/TransitContext';
import { AppRoute } from '../types/transit';

interface AppShellProps {
  title: string;
  parentCrumb?: string;
  children: React.ReactNode;
}

const NAV_ITEMS: { route: AppRoute; label: string; icon: React.FC<{ className?: string }> }[] = [
  { route: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { route: 'students', label: 'Students', icon: Users },
  { route: 'buses', label: 'Buses', icon: BusFront },
  { route: 'conductors', label: 'Conductors', icon: UserCheck },
  { route: 'trips', label: 'Trips', icon: Route },
  { route: 'live-tracking', label: 'Live Tracking', icon: MapPin },
  { route: 'attendance', label: 'Attendance', icon: ClipboardCheck },
  { route: 'routes', label: 'Routes', icon: Navigation },
  { route: 'import-export', label: 'Import & Export', icon: ArrowLeftRight },
  { route: 'alerts', label: 'Alerts', icon: Bell },
];

const SYSTEM_NAV_ITEMS: {
  route: AppRoute;
  label: string;
  icon: React.FC<{ className?: string }>;
}[] = [
  { route: 'settings', label: 'Settings', icon: Settings },
  { route: 'feature-management', label: 'Feature Management', icon: SlidersHorizontal },
];

const FOCUSABLE_SELECTOR = [
  'a[href]',
  'button:not([disabled])',
  'textarea:not([disabled])',
  'input:not([disabled]):not([type="hidden"])',
  'select:not([disabled])',
  '[tabindex]:not([tabindex="-1"])',
].join(', ');

function getFocusableElements(container: HTMLElement): HTMLElement[] {
  return Array.from(container.querySelectorAll<HTMLElement>(FOCUSABLE_SELECTOR)).filter(
    (el) =>
      !el.hasAttribute('disabled') &&
      el.getAttribute('aria-hidden') !== 'true' &&
      el.offsetParent !== null
  );
}

interface QuickSearchResultItem {
  key: string;
  title: string;
  subtitle: string;
  badge: string;
  onSelect: () => void;
}

export const AppShell: React.FC<AppShellProps> = ({ title, parentCrumb, children }) => {
  const {
    route,
    navigate,
    adminProfile,
    schoolProfile,
    activeSchoolId,
    buses,
    students,
    conductors,
    routes,
    alerts,
    featurePolicies,
    logout,
    setSelectedBusIdForNav,
    setSelectedRouteIdForNav,
  } = useTransit();

  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);
  const [quickSearchOpen, setQuickSearchOpen] = useState(false);
  const [quickQuery, setQuickQuery] = useState('');
  const deferredQuickQuery = useDeferredValue(quickQuery);
  const [activeResultIndex, setActiveResultIndex] = useState(0);

  const notifRef = useRef<HTMLDivElement>(null);
  const profileRef = useRef<HTMLDivElement>(null);
  const searchInputRef = useRef<HTMLInputElement>(null);
  const quickSearchPanelRef = useRef<HTMLDivElement>(null);
  const previousSearchFocusRef = useRef<HTMLElement | null>(null);
  const resultRefs = useRef<(HTMLButtonElement | null)[]>([]);

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (notifRef.current && !notifRef.current.contains(e.target as Node)) {
        setNotifOpen(false);
      }
      if (profileRef.current && !profileRef.current.contains(e.target as Node)) {
        setProfileOpen(false);
      }
    };
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setNotifOpen(false);
        setProfileOpen(false);
        setQuickSearchOpen(false);
        setMobileMenuOpen(false);
      }
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setQuickQuery('');
        setQuickSearchOpen(true);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    document.addEventListener('keydown', handleKey);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      document.removeEventListener('keydown', handleKey);
    };
  }, []);

  // Lock body scroll while mobile sidebar is open
  useEffect(() => {
    if (!mobileMenuOpen) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = prevOverflow;
    };
  }, [mobileMenuOpen]);

  // Quick Search focus trap, initial focus, restore focus, and scroll lock
  useEffect(() => {
    if (!quickSearchOpen) return;

    previousSearchFocusRef.current = document.activeElement as HTMLElement | null;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    const timer = window.setTimeout(() => searchInputRef.current?.focus(), 15);

    const handleTrap = (e: KeyboardEvent) => {
      if (e.key !== 'Tab') return;
      const panel = quickSearchPanelRef.current;
      if (!panel) return;
      const focusable = getFocusableElements(panel);
      if (focusable.length === 0) {
        e.preventDefault();
        panel.focus();
        return;
      }
      const first = focusable[0];
      const last = focusable[focusable.length - 1];
      const active = document.activeElement as HTMLElement | null;

      if (e.shiftKey) {
        if (!active || active === first || active === panel || !panel.contains(active)) {
          e.preventDefault();
          last.focus();
        }
      } else if (!active || active === last || !panel.contains(active)) {
        e.preventDefault();
        first.focus();
      }
    };

    document.addEventListener('keydown', handleTrap);
    return () => {
      window.clearTimeout(timer);
      document.removeEventListener('keydown', handleTrap);
      document.body.style.overflow = prevOverflow;
      const prevEl = previousSearchFocusRef.current;
      if (prevEl && document.contains(prevEl) && typeof prevEl.focus === 'function') {
        prevEl.focus();
      }
    };
  }, [quickSearchOpen]);

  const handleSidebarToggle = () => {
    if (window.innerWidth < 1024) {
      setMobileMenuOpen((v) => !v);
    } else {
      setSidebarCollapsed((v) => !v);
    }
  };

  const handleNavClick = (target: AppRoute) => {
    setMobileMenuOpen(false);
    navigate(target);
  };

  const searchResults = useMemo<QuickSearchResultItem[]>(() => {
    const q = deferredQuickQuery.trim().toLowerCase();
    const matchedBuses = buses
      .filter(
        (b) =>
          b.number.toLowerCase().includes(q) ||
          b.reg.toLowerCase().includes(q) ||
          b.location.toLowerCase().includes(q)
      )
      .slice(0, 4)
      .map((b) => ({
        key: `bus-${b.id}`,
        title: `${b.number} · ${b.location}`,
        subtitle: b.reg,
        badge: 'Track',
        onSelect: () => {
          setQuickSearchOpen(false);
          setSelectedBusIdForNav(b.id);
          navigate('live-tracking');
        },
      }));

    const matchedStudents = students
      .filter(
        (s) =>
          s.name.toLowerCase().includes(q) ||
          s.adm.toLowerCase().includes(q) ||
          s.bus.toLowerCase().includes(q)
      )
      .slice(0, 5)
      .map((s) => ({
        key: `stu-${s.id}`,
        title: s.name,
        subtitle: `${s.adm} · ${s.bus}`,
        badge: 'Student',
        onSelect: () => {
          setQuickSearchOpen(false);
          navigate('students');
        },
      }));

    const matchedConductors = conductors
      .filter((c) => c.name.toLowerCase().includes(q) || c.id.toLowerCase().includes(q))
      .slice(0, 3)
      .map((c) => ({
        key: `cnd-${c.id}`,
        title: c.name,
        subtitle: `${c.id} · ${c.bus}`,
        badge: 'Conductor',
        onSelect: () => {
          setQuickSearchOpen(false);
          navigate('conductors');
        },
      }));

    const matchedRoutes = routes
      .filter((r) => r.name.toLowerCase().includes(q) || r.bus.toLowerCase().includes(q))
      .slice(0, 3)
      .map((r) => ({
        key: `rte-${r.id}`,
        title: r.name,
        subtitle: `${r.bus} · ${r.stops.length} stops`,
        badge: 'Route',
        onSelect: () => {
          setQuickSearchOpen(false);
          setSelectedRouteIdForNav(r.id);
          navigate('routes');
        },
      }));

    return [...matchedBuses, ...matchedStudents, ...matchedConductors, ...matchedRoutes];
  }, [
    deferredQuickQuery,
    buses,
    students,
    conductors,
    routes,
    navigate,
    setSelectedBusIdForNav,
    setSelectedRouteIdForNav,
  ]);

  useEffect(() => {
    setActiveResultIndex(0);
  }, [deferredQuickQuery, quickSearchOpen]);

  useEffect(() => {
    if (!quickSearchOpen || searchResults.length === 0) return;
    const clamped = Math.min(activeResultIndex, searchResults.length - 1);
    resultRefs.current[clamped]?.scrollIntoView({ block: 'nearest' });
  }, [activeResultIndex, quickSearchOpen, searchResults.length]);

  const safeActiveIndex =
    searchResults.length === 0 ? -1 : Math.min(activeResultIndex, searchResults.length - 1);

  const handleQuickSearchKeyDown = (e: React.KeyboardEvent) => {
    if (searchResults.length === 0) return;
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      setActiveResultIndex((prev) => (prev + 1) % searchResults.length);
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setActiveResultIndex((prev) => (prev - 1 + searchResults.length) % searchResults.length);
    } else if (e.key === 'Home') {
      e.preventDefault();
      setActiveResultIndex(0);
    } else if (e.key === 'End') {
      e.preventDefault();
      setActiveResultIndex(searchResults.length - 1);
    } else if (e.key === 'Enter' && safeActiveIndex >= 0) {
      if (document.activeElement === searchInputRef.current) {
        e.preventDefault();
        searchResults[safeActiveIndex]?.onSelect();
      }
    }
  };

  const isNavItemActive = (itemRoute: AppRoute) => {
    if (itemRoute === 'import-export' && route === 'import-export-excel') return true;
    return route === itemRoute;
  };

  const notificationsEnabled = isFeaturePermissionActive(
    featurePolicies,
    'schoolDashboard',
    'notifications',
    'schoolDashboard'
  );

  const isNavRouteRestricted = (target: AppRoute): boolean => {
    switch (target) {
      case 'students':
        return !isFeaturePermissionActive(
          featurePolicies,
          'schoolDashboard',
          'studentManagement',
          'schoolDashboard'
        );
      case 'buses':
        return !isFeaturePermissionActive(
          featurePolicies,
          'schoolDashboard',
          'busManagement',
          'schoolDashboard'
        );
      case 'conductors':
        return !isFeaturePermissionActive(
          featurePolicies,
          'schoolDashboard',
          'conductorManagement',
          'schoolDashboard'
        );
      case 'trips':
        return !isFeaturePermissionActive(
          featurePolicies,
          'schoolDashboard',
          'tripManagement',
          'schoolDashboard'
        );
      case 'live-tracking':
        return (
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
        );
      case 'attendance':
        return (
          !isFeaturePermissionActive(
            featurePolicies,
            'schoolDashboard',
            'attendanceMonitoring',
            'schoolDashboard'
          ) || !isAppEnabledForCategory(featurePolicies, 'attendance', 'schoolDashboard')
        );
      case 'import-export':
        return !isFeaturePermissionActive(
          featurePolicies,
          'schoolDashboard',
          'excelImportExport',
          'schoolDashboard'
        );
      case 'alerts':
        return !notificationsEnabled;
      default:
        return false;
    }
  };

  return (
    <div className="min-h-screen bg-background text-on-surface overflow-x-clip">
      {/* Mobile Sidebar Backdrop */}
      {mobileMenuOpen && (
        <div
          className="fixed inset-0 z-40 bg-primary-navy/40 lg:hidden modal-backdrop-enter"
          onClick={() => setMobileMenuOpen(false)}
          aria-hidden="true"
        />
      )}

      {/* Fixed Left Sidebar */}
      <aside
        className={`fixed inset-y-0 left-0 z-50 bg-primary-navy text-on-primary-navy border-r border-on-primary-navy/10 dark:border-outline-variant flex flex-col justify-between transition-[width,transform] duration-200 ease-out ${
          sidebarCollapsed ? 'lg:w-[72px]' : 'lg:w-64'
        } w-64 ${mobileMenuOpen ? 'translate-x-0' : '-translate-x-full lg:translate-x-0'}`}
      >
        <div className="flex flex-col min-h-0 flex-1">
          {/* Brand Header */}
          <div className="h-16 px-gutter-md flex items-center justify-between gap-3 border-b border-on-primary-navy/10 shrink-0">
            <button
              type="button"
              onClick={() => handleNavClick('dashboard')}
              className="flex items-center gap-3 min-w-0 text-left rounded py-1 pr-1 active:scale-[0.97] transition-transform focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
            >
              <div className="w-9 h-9 rounded bg-primary text-on-primary flex items-center justify-center shrink-0">
                <Bus className="w-5 h-5" aria-hidden="true" />
              </div>
              {!sidebarCollapsed && (
                <div className="min-w-0">
                  <p className="font-title text-title-sm text-on-primary-navy truncate">
                    {schoolProfile.name}
                  </p>
                  <p className="font-mono text-label-md text-on-primary-navy/70 truncate">
                    {activeSchoolId}
                  </p>
                </div>
              )}
            </button>
            <button
              type="button"
              onClick={() => setMobileMenuOpen(false)}
              aria-label="Close navigation menu"
              className="min-h-11 min-w-11 sm:min-h-0 sm:min-w-0 inline-flex items-center justify-center p-2 rounded text-on-primary-navy/80 hover:bg-surface/10 active:scale-[0.97] transition-[background-color,transform] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary lg:hidden"
            >
              <X className="w-4 h-4" aria-hidden="true" />
            </button>
          </div>

          {/* Primary Navigation */}
          <nav
            aria-label="Primary Navigation"
            className="p-3 flex flex-col gap-1 overflow-y-auto overscroll-contain flex-1"
          >
            {NAV_ITEMS.map((item) => {
              const Icon = item.icon;
              const active = isNavItemActive(item.route);
              const restricted = isNavRouteRestricted(item.route);
              return (
                <button
                  key={item.route}
                  type="button"
                  onClick={() => handleNavClick(item.route)}
                  aria-current={active ? 'page' : undefined}
                  title={
                    sidebarCollapsed
                      ? restricted
                        ? `${item.label} (Restricted)`
                        : item.label
                      : undefined
                  }
                  className={`flex items-center justify-between gap-2 px-3 py-2.5 rounded text-left whitespace-nowrap shrink-0 active:scale-[0.97] transition-[background-color,color,transform] duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary ${
                    active
                      ? 'bg-primary text-on-primary shadow-xs'
                      : restricted
                        ? 'text-on-primary-navy/45 hover:bg-surface/10 hover:text-on-primary-navy/80'
                        : 'text-on-primary-navy/80 hover:bg-surface/10 hover:text-on-primary-navy'
                  } ${sidebarCollapsed ? 'lg:justify-center lg:px-2' : ''}`}
                >
                  <span className="flex items-center gap-3 min-w-0">
                    <Icon className="w-4 h-4 shrink-0" aria-hidden="true" />
                    {!sidebarCollapsed && (
                      <span className="font-label text-label-lg truncate">{item.label}</span>
                    )}
                  </span>
                  {!sidebarCollapsed && restricted && (
                    <Lock className="w-3.5 h-3.5 shrink-0 opacity-75" aria-label="Restricted by policy" />
                  )}
                </button>
              );
            })}

            <div className="my-2 border-t border-on-primary-navy/15 pt-2">
              {!sidebarCollapsed && (
                <p className="px-3 pb-1.5 font-label text-label-sm uppercase tracking-wider text-on-primary-navy/50">
                  System Settings
                </p>
              )}
              <div className="flex flex-col gap-1">
                {SYSTEM_NAV_ITEMS.map((item) => {
                  const Icon = item.icon;
                  const active = isNavItemActive(item.route);
                  return (
                    <button
                      key={item.route}
                      type="button"
                      onClick={() => handleNavClick(item.route)}
                      aria-current={active ? 'page' : undefined}
                      title={sidebarCollapsed ? item.label : undefined}
                      className={`flex items-center gap-3 px-3 py-2.5 rounded text-left whitespace-nowrap shrink-0 active:scale-[0.97] transition-[background-color,color,transform] duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary ${
                        active
                          ? 'bg-primary text-on-primary shadow-xs'
                          : 'text-on-primary-navy/80 hover:bg-surface/10 hover:text-on-primary-navy'
                      } ${sidebarCollapsed ? 'lg:justify-center lg:px-2' : ''}`}
                    >
                      <Icon className="w-4 h-4 shrink-0" aria-hidden="true" />
                      {!sidebarCollapsed && (
                        <span className="font-label text-label-lg truncate">{item.label}</span>
                      )}
                    </button>
                  );
                })}
              </div>
            </div>
          </nav>
        </div>

        {/* Bottom Admin Identity */}
        <div className="p-3 border-t border-on-primary-navy/10 shrink-0">
          <button
            type="button"
            onClick={() => handleNavClick('settings')}
            className={`w-full flex items-center gap-3 px-2 py-1.5 rounded hover:bg-surface/10 text-left active:scale-[0.97] transition-[background-color,transform] duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary ${
              sidebarCollapsed ? 'lg:justify-center' : ''
            }`}
          >
            <div className="w-8 h-8 rounded-full bg-secondary border border-on-primary-navy/20 text-on-secondary flex items-center justify-center shrink-0 font-label text-label-md">
              {adminProfile.initials}
            </div>
            {!sidebarCollapsed && (
              <div className="min-w-0">
                <p className="font-title text-title-sm text-on-primary-navy truncate">
                  {adminProfile.name}
                </p>
                <p className="font-label text-label-md text-on-primary-navy/70 truncate">
                  {adminProfile.role}
                </p>
              </div>
            )}
          </button>
        </div>
      </aside>

      {/* Main Content Shell */}
      <div
        className={`min-h-screen flex flex-col transition-[padding] duration-200 ease-out ${
          sidebarCollapsed ? 'lg:pl-[72px]' : 'lg:pl-64'
        }`}
      >
        {/* Top Bar */}
        <header className="sticky top-0 z-30 h-16 bg-surface border-b border-outline-variant px-gutter-md lg:px-gutter-lg flex items-center justify-between gap-gutter-md">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={handleSidebarToggle}
              aria-label="Toggle sidebar"
              className="min-h-11 min-w-11 sm:min-h-0 sm:min-w-0 inline-flex items-center justify-center p-2 rounded text-on-surface-variant hover:bg-surface-container hover:text-on-surface active:scale-[0.97] transition-[background-color,color,transform] duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
            >
              <Menu className="w-5 h-5" aria-hidden="true" />
            </button>
            <div className="flex items-center gap-2 min-w-0">
              <span className="hidden sm:inline font-body text-body-sm text-on-surface-variant whitespace-nowrap">
                {parentCrumb || schoolProfile.name}
              </span>
              <span className="hidden sm:inline text-on-surface-variant" aria-hidden="true">
                /
              </span>
              <span className="font-title text-title-md text-on-surface truncate">{title}</span>
            </div>
          </div>

          <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
            <span className="hidden md:inline-flex px-2.5 py-1 rounded bg-primary-container text-on-primary-container font-mono text-mono-sm whitespace-nowrap">
              {activeSchoolId}
            </span>

            {/* Global Quick Search */}
            <button
              type="button"
              onClick={() => {
                setQuickQuery('');
                setQuickSearchOpen(true);
              }}
              aria-label="Global search"
              title="Quick Search (Ctrl+K)"
              className="min-h-11 min-w-11 sm:min-h-0 sm:min-w-0 inline-flex items-center justify-center p-2 rounded text-on-surface-variant hover:bg-surface-container hover:text-on-surface active:scale-[0.97] transition-[background-color,color,transform] duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
            >
              <Search className="w-5 h-5" aria-hidden="true" />
            </button>

            {/* Recent Events Popover */}
            <div className="relative" ref={notifRef}>
              <button
                type="button"
                onClick={() => {
                  setProfileOpen(false);
                  setNotifOpen((v) => !v);
                }}
                aria-label="Recent fleet events"
                aria-haspopup="menu"
                aria-expanded={notifOpen}
                className="relative min-h-11 min-w-11 sm:min-h-0 sm:min-w-0 inline-flex items-center justify-center p-2 rounded text-on-surface-variant hover:bg-surface-container hover:text-on-surface active:scale-[0.97] transition-[background-color,color,transform] duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
              >
                <Bell className="w-5 h-5" aria-hidden="true" />
              </button>
              {notifOpen && (
                <div
                  role="menu"
                  aria-label="Recent fleet events"
                  className="dropdown-enter absolute right-0 mt-2 w-80 bg-surface border border-outline-variant rounded-lg shadow-lg z-50 overflow-hidden"
                >
                  <div className="px-4 py-3 border-b border-outline-variant flex items-center justify-between">
                    <span className="font-title text-title-sm text-on-surface">
                      Recent Fleet Events
                    </span>
                    <button
                      type="button"
                      onClick={() => {
                        setNotifOpen(false);
                        navigate('alerts');
                      }}
                      className="font-label text-label-md text-primary hover:underline active:scale-[0.97] transition-transform rounded focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
                    >
                      View History
                    </button>
                  </div>
                  <div className="divide-y divide-outline-variant max-h-72 overflow-y-auto overscroll-contain">
                    {!notificationsEnabled ? (
                      <div className="p-4 text-center flex flex-col items-center gap-2">
                        <p className="font-title text-title-sm text-on-surface">
                          Notifications Disabled
                        </p>
                        <p className="font-body text-body-sm text-on-surface-variant">
                          Fleet alerts are disabled in Feature Management.
                        </p>
                        <button
                          type="button"
                          onClick={() => {
                            setNotifOpen(false);
                            navigate('feature-management');
                          }}
                          className="font-label text-label-md text-primary hover:underline"
                        >
                          Configure in Feature Management
                        </button>
                      </div>
                    ) : (
                      alerts.slice(0, 4).map((al) => (
                        <button
                          key={al.id}
                          type="button"
                          role="menuitem"
                          onClick={() => {
                            setNotifOpen(false);
                            navigate('alerts');
                          }}
                          className="w-full text-left block px-4 py-3 hover:bg-surface-container-low active:scale-[0.99] transition-[background-color,transform] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-inset"
                        >
                          <p className="font-title text-title-sm text-on-surface">{al.title}</p>
                          <p className="font-body text-body-sm text-on-surface-variant mt-0.5">
                            {al.bus} · {al.time}
                          </p>
                        </button>
                      ))
                    )}
                  </div>
                </div>
              )}
            </div>

            {/* Profile Dropdown */}
            <div className="relative" ref={profileRef}>
              <button
                type="button"
                onClick={() => {
                  setNotifOpen(false);
                  setProfileOpen((v) => !v);
                }}
                aria-label="Account menu"
                aria-haspopup="menu"
                aria-expanded={profileOpen}
                className="min-h-11 sm:min-h-0 flex items-center gap-2 pl-2 pr-2.5 py-1.5 rounded hover:bg-surface-container active:scale-[0.97] transition-[background-color,transform] duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
              >
                <div className="w-8 h-8 rounded-full bg-primary-navy text-on-primary-navy flex items-center justify-center font-label text-label-md">
                  {adminProfile.initials}
                </div>
                <span className="hidden md:inline font-label text-label-lg text-on-surface whitespace-nowrap">
                  {adminProfile.name}
                </span>
                <ChevronDown
                  className={`w-4 h-4 text-on-surface-variant transition-transform duration-150 ${
                    profileOpen ? 'rotate-180' : ''
                  }`}
                  aria-hidden="true"
                />
              </button>
              {profileOpen && (
                <div
                  role="menu"
                  aria-label="Account options"
                  className="dropdown-enter absolute right-0 mt-2 w-48 bg-surface border border-outline-variant rounded-lg shadow-lg z-50 py-1"
                >
                  <button
                    type="button"
                    role="menuitem"
                    onClick={() => {
                      setProfileOpen(false);
                      navigate('settings');
                    }}
                    className="w-full flex items-center gap-2.5 px-4 py-2 font-body text-body-md text-on-surface hover:bg-surface-container-low text-left active:scale-[0.97] transition-[background-color,transform] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-inset"
                  >
                    <User className="w-4 h-4 text-on-surface-variant" aria-hidden="true" />
                    <span>My Profile</span>
                  </button>
                  <button
                    type="button"
                    role="menuitem"
                    onClick={() => {
                      setProfileOpen(false);
                      navigate('settings');
                    }}
                    className="w-full flex items-center gap-2.5 px-4 py-2 font-body text-body-md text-on-surface hover:bg-surface-container-low text-left active:scale-[0.97] transition-[background-color,transform] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-inset"
                  >
                    <Settings className="w-4 h-4 text-on-surface-variant" aria-hidden="true" />
                    <span>Settings</span>
                  </button>
                  <button
                    type="button"
                    role="menuitem"
                    onClick={() => {
                      setProfileOpen(false);
                      navigate('feature-management');
                    }}
                    className="w-full flex items-center gap-2.5 px-4 py-2 font-body text-body-md text-on-surface hover:bg-surface-container-low text-left active:scale-[0.97] transition-[background-color,transform] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-inset"
                  >
                    <SlidersHorizontal
                      className="w-4 h-4 text-on-surface-variant"
                      aria-hidden="true"
                    />
                    <span>Feature Management</span>
                  </button>
                  <div className="my-1 border-t border-outline-variant" />
                  <button
                    type="button"
                    role="menuitem"
                    onClick={() => {
                      setProfileOpen(false);
                      logout();
                    }}
                    className="w-full flex items-center gap-2.5 px-4 py-2 font-body text-body-md text-error hover:bg-error-container/50 text-left active:scale-[0.97] transition-[background-color,transform] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-inset"
                  >
                    <LogOut className="w-4 h-4" aria-hidden="true" />
                    <span>Logout</span>
                  </button>
                </div>
              )}
            </div>
          </div>
        </header>

        {/* Main Workspace */}
        <main className="flex-1 flex flex-col min-w-0">
          <div key={route} className="page-enter fade-in flex-1 flex flex-col min-w-0">
            {children}
          </div>
        </main>
      </div>

      {/* Global Quick Search Modal */}
      {quickSearchOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Global quick search"
          className="modal-backdrop-enter fixed inset-0 z-50 flex items-start justify-center pt-16 sm:pt-20 p-4 bg-primary-navy/40 backdrop-blur-[1px]"
          onMouseDown={(e) => {
            if (e.target === e.currentTarget) setQuickSearchOpen(false);
          }}
        >
          <div
            ref={quickSearchPanelRef}
            tabIndex={-1}
            onKeyDown={handleQuickSearchKeyDown}
            className="modal-panel-enter modal-in rounded-lg bg-surface text-on-surface border border-outline-variant shadow-xl w-full max-w-lg overflow-hidden focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
          >
            <div className="p-gutter-md border-b border-outline-variant flex items-center gap-3">
              <Search className="w-5 h-5 text-on-surface-variant shrink-0" aria-hidden="true" />
              <input
                ref={searchInputRef}
                type="text"
                role="combobox"
                aria-expanded={searchResults.length > 0}
                aria-controls="quick-search-results"
                aria-activedescendant={
                  safeActiveIndex >= 0 ? `quick-search-opt-${safeActiveIndex}` : undefined
                }
                value={quickQuery}
                onChange={(e) => setQuickQuery(e.target.value)}
                placeholder="Search buses, students, conductors, or routes..."
                className="w-full rounded px-2 py-1 border-0 font-body text-body-md text-on-surface bg-transparent focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
              />
              <button
                type="button"
                onClick={() => setQuickSearchOpen(false)}
                aria-label="Close search"
                className="min-h-11 min-w-11 sm:min-h-0 sm:min-w-0 inline-flex items-center justify-center p-1.5 rounded text-on-surface-variant hover:bg-surface-container hover:text-on-surface active:scale-[0.97] transition-[background-color,color,transform] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
              >
                <X className="w-4 h-4" aria-hidden="true" />
              </button>
            </div>
            <div
              id="quick-search-results"
              role="listbox"
              aria-label="Search results"
              className="p-2 max-h-80 overflow-y-auto overscroll-contain divide-y divide-outline-variant"
            >
              {searchResults.length === 0 ? (
                <p className="p-4 text-body-sm text-on-surface-variant text-center">
                  No matching buses, students, conductors, or routes found.
                </p>
              ) : (
                searchResults.map((item, idx) => {
                  const isActive = idx === safeActiveIndex;
                  return (
                    <button
                      key={item.key}
                      id={`quick-search-opt-${idx}`}
                      ref={(el) => {
                        resultRefs.current[idx] = el;
                      }}
                      type="button"
                      role="option"
                      aria-selected={isActive}
                      onMouseEnter={() => setActiveResultIndex(idx)}
                      onClick={item.onSelect}
                      className={`w-full px-3 py-2.5 flex items-center justify-between rounded text-left active:scale-[0.99] transition-[background-color,transform] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary ${
                        isActive ? 'bg-surface-container-low' : 'hover:bg-surface-container-low'
                      }`}
                    >
                      <div className="min-w-0 pr-3">
                        <p className="font-title text-title-sm text-on-surface truncate">
                          {item.title}
                        </p>
                        <p className="font-mono text-mono-sm text-on-surface-variant truncate">
                          {item.subtitle}
                        </p>
                      </div>
                      <span className="font-label text-label-md text-primary shrink-0">
                        {item.badge}
                      </span>
                    </button>
                  );
                })
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
