import React, { useEffect, useRef, useState } from 'react';
import {
  ArrowLeftRight,
  Bell,
  Bus,
  BusFront,
  ChevronDown,
  ClipboardCheck,
  LayoutDashboard,
  LogOut,
  MapPin,
  Menu,
  Navigation,
  Route,
  Search,
  Settings,
  User,
  UserCheck,
  Users,
  X,
} from 'lucide-react';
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
  { route: 'settings', label: 'Settings', icon: Settings },
];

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

  const notifRef = useRef<HTMLDivElement>(null);
  const profileRef = useRef<HTMLDivElement>(null);
  const searchInputRef = useRef<HTMLInputElement>(null);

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

  useEffect(() => {
    if (quickSearchOpen) {
      setTimeout(() => searchInputRef.current?.focus(), 40);
    }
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

  const q = quickQuery.trim().toLowerCase();
  const matchedBuses = buses.filter(
    (b) =>
      b.number.toLowerCase().includes(q) ||
      b.reg.toLowerCase().includes(q) ||
      b.location.toLowerCase().includes(q)
  );
  const matchedStudents = students
    .filter(
      (s) =>
        s.name.toLowerCase().includes(q) ||
        s.adm.toLowerCase().includes(q) ||
        s.bus.toLowerCase().includes(q)
    )
    .slice(0, 5);
  const matchedConductors = conductors
    .filter((c) => c.name.toLowerCase().includes(q) || c.id.toLowerCase().includes(q))
    .slice(0, 3);
  const matchedRoutes = routes
    .filter((r) => r.name.toLowerCase().includes(q) || r.bus.toLowerCase().includes(q))
    .slice(0, 3);

  const isNavItemActive = (itemRoute: AppRoute) => {
    if (itemRoute === 'import-export' && route === 'import-export-excel') return true;
    return route === itemRoute;
  };

  return (
    <div className="min-h-screen bg-background text-on-surface">
      {/* Mobile Sidebar Backdrop */}
      {mobileMenuOpen && (
        <div
          className="fixed inset-0 z-40 bg-primary-navy/40 lg:hidden"
          onClick={() => setMobileMenuOpen(false)}
          aria-hidden="true"
        />
      )}

      {/* Fixed Left Sidebar */}
      <aside
        className={`fixed inset-y-0 left-0 z-50 bg-primary-navy text-on-primary-navy flex flex-col justify-between transition-all duration-200 ${
          sidebarCollapsed ? 'lg:w-[72px]' : 'lg:w-64'
        } w-64 ${mobileMenuOpen ? 'translate-x-0' : '-translate-x-full lg:translate-x-0'}`}
      >
        <div className="flex flex-col min-h-0 flex-1">
          {/* Brand Header */}
          <div className="h-16 px-gutter-md flex items-center justify-between gap-3 border-b border-on-primary-navy/10 shrink-0">
            <button
              type="button"
              onClick={() => handleNavClick('dashboard')}
              className="flex items-center gap-3 min-w-0 text-left focus:outline-none"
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
              className="p-1.5 rounded text-on-primary-navy/80 hover:bg-surface/10 lg:hidden"
            >
              <X className="w-4 h-4" aria-hidden="true" />
            </button>
          </div>

          {/* Primary Navigation */}
          <nav aria-label="Primary Navigation" className="p-3 flex flex-col gap-1 overflow-y-auto flex-1">
            {NAV_ITEMS.map((item) => {
              const Icon = item.icon;
              const active = isNavItemActive(item.route);
              return (
                <button
                  key={item.route}
                  type="button"
                  onClick={() => handleNavClick(item.route)}
                  aria-current={active ? 'page' : undefined}
                  title={sidebarCollapsed ? item.label : undefined}
                  className={`flex items-center gap-3 px-3 py-2 rounded transition-colors text-left whitespace-nowrap shrink-0 ${
                    active
                      ? 'bg-primary text-on-primary'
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
          </nav>
        </div>

        {/* Bottom Admin Identity */}
        <div className="p-3 border-t border-on-primary-navy/10 shrink-0">
          <button
            type="button"
            onClick={() => handleNavClick('settings')}
            className={`w-full flex items-center gap-3 px-2 py-1.5 rounded hover:bg-surface/10 transition-colors text-left ${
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
        className={`min-h-screen flex flex-col transition-[padding] duration-200 ${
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
              className="p-2 rounded text-on-surface-variant hover:bg-surface-container hover:text-on-surface transition-colors"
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

          <div className="flex items-center gap-2 shrink-0">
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
              className="p-2 rounded text-on-surface-variant hover:bg-surface-container hover:text-on-surface transition-colors"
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
                aria-expanded={notifOpen}
                className="relative p-2 rounded text-on-surface-variant hover:bg-surface-container hover:text-on-surface transition-colors"
              >
                <Bell className="w-5 h-5" aria-hidden="true" />
              </button>
              {notifOpen && (
                <div className="absolute right-0 mt-2 w-80 bg-surface border border-outline-variant rounded-lg shadow-lg z-50 overflow-hidden">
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
                      className="font-label text-label-md text-primary hover:underline"
                    >
                      View History
                    </button>
                  </div>
                  <div className="divide-y divide-outline-variant max-h-72 overflow-y-auto">
                    {alerts.slice(0, 4).map((al) => (
                      <button
                        key={al.id}
                        type="button"
                        onClick={() => {
                          setNotifOpen(false);
                          navigate('alerts');
                        }}
                        className="w-full text-left block px-4 py-3 hover:bg-surface-container-low transition-colors"
                      >
                        <p className="font-title text-title-sm text-on-surface">{al.title}</p>
                        <p className="font-body text-body-sm text-on-surface-variant mt-0.5">
                          {al.bus} · {al.time}
                        </p>
                      </button>
                    ))}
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
                aria-expanded={profileOpen}
                className="flex items-center gap-2 pl-2 pr-2.5 py-1.5 rounded hover:bg-surface-container transition-colors"
              >
                <div className="w-8 h-8 rounded-full bg-primary-navy text-on-primary-navy flex items-center justify-center font-label text-label-md">
                  {adminProfile.initials}
                </div>
                <span className="hidden md:inline font-label text-label-lg text-on-surface whitespace-nowrap">
                  {adminProfile.name}
                </span>
                <ChevronDown className="w-4 h-4 text-on-surface-variant" aria-hidden="true" />
              </button>
              {profileOpen && (
                <div className="absolute right-0 mt-2 w-48 bg-surface border border-outline-variant rounded-lg shadow-lg z-50 py-1">
                  <button
                    type="button"
                    onClick={() => {
                      setProfileOpen(false);
                      navigate('settings');
                    }}
                    className="w-full flex items-center gap-2.5 px-4 py-2 font-body text-body-md text-on-surface hover:bg-surface-container-low text-left"
                  >
                    <User className="w-4 h-4 text-on-surface-variant" aria-hidden="true" />
                    <span>My Profile</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setProfileOpen(false);
                      navigate('settings');
                    }}
                    className="w-full flex items-center gap-2.5 px-4 py-2 font-body text-body-md text-on-surface hover:bg-surface-container-low text-left"
                  >
                    <Settings className="w-4 h-4 text-on-surface-variant" aria-hidden="true" />
                    <span>Settings</span>
                  </button>
                  <div className="my-1 border-t border-outline-variant" />
                  <button
                    type="button"
                    onClick={() => {
                      setProfileOpen(false);
                      logout();
                    }}
                    className="w-full flex items-center gap-2.5 px-4 py-2 font-body text-body-md text-error hover:bg-error-container/50 text-left"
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
        <main className="flex-1 flex flex-col min-w-0">{children}</main>
      </div>

      {/* Global Quick Search Modal */}
      {quickSearchOpen && (
        <div
          className="fixed inset-0 z-50 flex items-start justify-center pt-20 p-4 bg-primary-navy/40"
          onMouseDown={(e) => {
            if (e.target === e.currentTarget) setQuickSearchOpen(false);
          }}
        >
          <div className="rounded-lg bg-surface text-on-surface border border-outline-variant shadow-xl w-full max-w-lg overflow-hidden">
            <div className="p-gutter-md border-b border-outline-variant flex items-center gap-3">
              <Search className="w-5 h-5 text-on-surface-variant shrink-0" aria-hidden="true" />
              <input
                ref={searchInputRef}
                type="text"
                value={quickQuery}
                onChange={(e) => setQuickQuery(e.target.value)}
                placeholder="Search buses, students, conductors, or routes..."
                className="w-full border-0 focus:outline-none focus:ring-0 font-body text-body-md text-on-surface bg-transparent"
              />
              <button
                type="button"
                onClick={() => setQuickSearchOpen(false)}
                aria-label="Close search"
                className="p-1 rounded text-on-surface-variant hover:bg-surface-container"
              >
                <X className="w-4 h-4" aria-hidden="true" />
              </button>
            </div>
            <div className="p-2 max-h-80 overflow-y-auto divide-y divide-outline-variant">
              {matchedBuses.length === 0 &&
              matchedStudents.length === 0 &&
              matchedConductors.length === 0 &&
              matchedRoutes.length === 0 ? (
                <p className="p-4 text-body-sm text-on-surface-variant text-center">
                  No matching buses, students, conductors, or routes found.
                </p>
              ) : (
                <>
                  {matchedBuses.slice(0, 4).map((b) => (
                    <button
                      key={b.id}
                      type="button"
                      onClick={() => {
                        setQuickSearchOpen(false);
                        setSelectedBusIdForNav(b.id);
                        navigate('live-tracking');
                      }}
                      className="w-full px-3 py-2.5 flex items-center justify-between hover:bg-surface-container-low rounded text-left"
                    >
                      <div>
                        <p className="font-title text-title-sm text-on-surface">
                          {b.number} · {b.location}
                        </p>
                        <p className="font-mono text-mono-sm text-on-surface-variant">{b.reg}</p>
                      </div>
                      <span className="font-label text-label-md text-primary">Track</span>
                    </button>
                  ))}
                  {matchedStudents.map((s) => (
                    <button
                      key={s.id}
                      type="button"
                      onClick={() => {
                        setQuickSearchOpen(false);
                        navigate('students');
                      }}
                      className="w-full px-3 py-2.5 flex items-center justify-between hover:bg-surface-container-low rounded text-left"
                    >
                      <div>
                        <p className="font-title text-title-sm text-on-surface">{s.name}</p>
                        <p className="font-mono text-mono-sm text-on-surface-variant">
                          {s.adm} · {s.bus}
                        </p>
                      </div>
                      <span className="font-label text-label-md text-primary">Student</span>
                    </button>
                  ))}
                  {matchedConductors.map((c) => (
                    <button
                      key={c.id}
                      type="button"
                      onClick={() => {
                        setQuickSearchOpen(false);
                        navigate('conductors');
                      }}
                      className="w-full px-3 py-2.5 flex items-center justify-between hover:bg-surface-container-low rounded text-left"
                    >
                      <div>
                        <p className="font-title text-title-sm text-on-surface">{c.name}</p>
                        <p className="font-mono text-mono-sm text-on-surface-variant">
                          {c.id} · {c.bus}
                        </p>
                      </div>
                      <span className="font-label text-label-md text-primary">Conductor</span>
                    </button>
                  ))}
                  {matchedRoutes.map((r) => (
                    <button
                      key={r.id}
                      type="button"
                      onClick={() => {
                        setQuickSearchOpen(false);
                        setSelectedRouteIdForNav(r.id);
                        navigate('routes');
                      }}
                      className="w-full px-3 py-2.5 flex items-center justify-between hover:bg-surface-container-low rounded text-left"
                    >
                      <div>
                        <p className="font-title text-title-sm text-on-surface">{r.name}</p>
                        <p className="font-mono text-mono-sm text-on-surface-variant">
                          {r.bus} · {r.stops.length} stops
                        </p>
                      </div>
                      <span className="font-label text-label-md text-primary">Route</span>
                    </button>
                  ))}
                </>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
