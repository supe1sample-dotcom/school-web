import React, { useMemo, useState } from 'react';
import {
  ArrowRight,
  Calendar,
  Maximize2,
  Minimize2,
  Radio,
  RefreshCw,
  School,
  Bus as BusIcon,
  X,
} from 'lucide-react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Legend,
  Line,
  LineChart,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { Modal } from '../components/Modal';
import { CURRENT_TRANSIT_DATE, useTransit } from '../store/TransitContext';
import { Bus } from '../types/transit';

export const DashboardPage: React.FC = () => {
  const {
    buses,
    students,
    trips,
    attendance,
    schoolProfile,
    preferences,
    updatePreferences,
    refreshBusPositions,
    navigate,
    setSelectedBusIdForNav,
    addToast,
  } = useTransit();

  const [selectedDate, setSelectedDate] = useState<string>(CURRENT_TRANSIT_DATE);
  const [popupBusId, setPopupBusId] = useState<string | null>(null);
  const [detailBusId, setDetailBusId] = useState<string | null>(null);
  const [isFullscreenMap, setIsFullscreenMap] = useState(false);

  // Derived Fleet Status metrics
  const fleetCounts = useMemo(() => {
    const online = buses.filter((b) => b.status === 'Online').length;
    const inactive = buses.filter((b) => b.status === 'Inactive').length;
    const offline = buses.filter((b) => b.status === 'Offline').length;
    return { online, inactive, offline, total: buses.length };
  }, [buses]);

  const fleetChartData = useMemo(
    () => [
      { name: 'Online', value: fleetCounts.online, color: '#157F3D' },
      { name: 'Inactive', value: fleetCounts.inactive, color: '#B35209' },
      { name: 'Offline', value: fleetCounts.offline, color: '#94A3B8' },
    ],
    [fleetCounts]
  );

  // Derived Student Boarding Status metrics for selectedDate
  const dateAttendance = useMemo(
    () => attendance.filter((a) => a.date === selectedDate),
    [attendance, selectedDate]
  );

  const boardingCounts = useMemo(() => {
    const statusByStudent = new Map(dateAttendance.map((a) => [a.studentId, a.status]));
    let boarded = 0;
    let yetToBoard = 0;
    let absent = 0;

    students.forEach((s) => {
      const st = statusByStudent.get(s.id);
      if (st === 'Present (Boarded)') boarded += 1;
      else if (st === 'Absent') absent += 1;
      else yetToBoard += 1;
    });

    return { boarded, yetToBoard, absent, total: students.length };
  }, [students, dateAttendance]);

  const studentChartData = useMemo(
    () => [
      { name: 'Boarded', value: boardingCounts.boarded, color: '#157F3D' },
      { name: 'Yet to Board', value: boardingCounts.yetToBoard, color: '#1E6FA8' },
      { name: 'Absent', value: boardingCounts.absent, color: '#DC2626' },
    ],
    [boardingCounts]
  );

  // Bus Boarding Bar Chart data (derived from same dataset)
  const busLoadBarData = useMemo(() => {
    return buses.map((b) => {
      const assignedStudents = students.filter((s) => s.bus === b.number);
      const boardedCount = dateAttendance.filter(
        (a) => a.bus === b.number && a.status === 'Present (Boarded)'
      ).length;
      return {
        bus: b.number,
        Boarded: boardedCount,
        Assigned: assignedStudents.length,
        Capacity: b.capacity,
      };
    });
  }, [buses, students, dateAttendance]);

  // Daily Boarding Trend Line Chart data (derived from attendance records)
  const attendanceTrendData = useMemo(() => {
    const dates = Array.from(new Set(attendance.map((a) => a.date))).sort();
    return dates.map((d) => {
      const rows = attendance.filter((a) => a.date === d);
      return {
        date: d,
        Boarded: rows.filter((r) => r.status === 'Present (Boarded)').length,
        Absent: rows.filter((r) => r.status === 'Absent').length,
        YetToBoard: rows.filter((r) => r.status === 'Yet to Board').length,
      };
    });
  }, [attendance]);

  const getBusTripInfo = (bus: Bus) => {
    const activeTrip = trips.find((t) => t.bus === bus.number && t.status === 'Active');
    const fallbackTrip = trips.find((t) => t.bus === bus.number);
    const trip = activeTrip || fallbackTrip;
    const assigned = students.filter((s) => s.bus === bus.number).length;
    const boarded = dateAttendance.filter(
      (a) => a.bus === bus.number && a.status === 'Present (Boarded)'
    ).length;
    return {
      tripName: trip?.name || 'Unassigned Route',
      tripType: trip?.type || 'Pickup',
      assigned,
      boarded,
      etaLabel: bus.status === 'Online' && bus.etaMinutes !== null ? `${bus.etaMinutes} min` : '—',
    };
  };

  const popupBus = buses.find((b) => b.id === popupBusId) || null;
  const detailBus = buses.find((b) => b.id === detailBusId) || null;

  const pct = (part: number, total: number) =>
    total === 0 ? '0%' : `${((part / total) * 100).toFixed(1).replace(/\.0$/, '')}%`;

  const toggleTelemetry = () => {
    const next = !preferences.telemetryStreamEnabled;
    updatePreferences({ telemetryStreamEnabled: next });
    addToast(
      next
        ? 'Simulated live telemetry stream enabled'
        : 'Telemetry paused (displaying last known positions)',
      'info'
    );
  };

  return (
    <div className="p-gutter-md lg:p-gutter-lg flex flex-col gap-section max-w-7xl w-full mx-auto">
      {/* A. Welcome Section & Date Filter */}
      <section className="flex flex-col sm:flex-row sm:items-end justify-between gap-gutter-sm">
        <div>
          <h1 className="font-headline text-headline-lg text-on-surface">
            Good Morning, Administrator
          </h1>
          <p className="font-body text-body-md text-on-surface-variant mt-1">
            Here is your school&apos;s transportation overview for {schoolProfile.name}.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2 self-start sm:self-auto">
          <label
            htmlFor="dashboard-date"
            className="inline-flex items-center gap-2 px-3 py-1.5 rounded bg-surface border border-outline-variant text-on-surface-variant"
          >
            <Calendar className="w-4 h-4 text-primary shrink-0" aria-hidden="true" />
            <input
              id="dashboard-date"
              type="date"
              value={selectedDate}
              onChange={(e) => setSelectedDate(e.target.value)}
              className="border-0 p-0 bg-transparent font-label text-label-md text-on-surface focus:outline-none focus:ring-0"
            />
          </label>
        </div>
      </section>

      {/* B1. Fleet & Student Status Doughnut Charts */}
      <section
        aria-label="Fleet and Student Status Charts"
        className="grid grid-cols-1 lg:grid-cols-2 gap-gutter-md items-stretch"
      >
        {/* Bus Fleet Status Chart */}
        <article className="bg-surface border border-outline-variant rounded-lg p-gutter-lg flex flex-col justify-between gap-4">
          <div className="flex items-center justify-between gap-2">
            <div>
              <h2 className="font-title text-title-md text-on-surface">Bus Fleet Status</h2>
              <p className="font-body text-body-sm text-on-surface-variant">
                Online, inactive, and offline buses
              </p>
            </div>
            <span className="px-2.5 py-1 rounded-full bg-surface-container-low border border-outline-variant font-label text-label-md text-on-surface tabular-nums">
              {fleetCounts.total} Total
            </span>
          </div>

          <div className="flex flex-col sm:flex-row items-center gap-6">
            <div className="relative w-40 h-40 shrink-0">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={fleetChartData}
                    dataKey="value"
                    nameKey="name"
                    cx="50%"
                    cy="50%"
                    innerRadius={44}
                    outerRadius={66}
                    paddingAngle={2}
                    strokeWidth={0}
                  >
                    {fleetChartData.map((entry) => (
                      <Cell key={entry.name} fill={entry.color} />
                    ))}
                  </Pie>
                  <Tooltip
                    formatter={(value, name) => [`${value ?? 0} buses`, String(name ?? '')]}
                    contentStyle={{
                      borderRadius: '8px',
                      border: '1px solid #D5DEE8',
                      fontSize: '12px',
                    }}
                  />
                </PieChart>
              </ResponsiveContainer>
              <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none">
                <span className="font-headline text-headline-md text-on-surface tabular-nums leading-none">
                  {fleetCounts.total}
                </span>
                <span className="font-label text-label-sm text-on-surface-variant mt-0.5">
                  Buses
                </span>
              </div>
            </div>

            <div className="flex-1 w-full flex flex-col gap-2.5 text-body-sm">
              <div className="flex items-center justify-between">
                <span className="inline-flex items-center gap-2 text-on-surface">
                  <span className="w-2.5 h-2.5 rounded-full bg-success" />
                  Online
                </span>
                <span className="font-title text-title-sm text-on-surface tabular-nums">
                  {fleetCounts.online}{' '}
                  <span className="text-on-surface-variant font-body">
                    ({pct(fleetCounts.online, fleetCounts.total)})
                  </span>
                </span>
              </div>
              <div className="flex items-center justify-between">
                <span className="inline-flex items-center gap-2 text-on-surface">
                  <span className="w-2.5 h-2.5 rounded-full bg-warning" />
                  Inactive
                </span>
                <span className="font-title text-title-sm text-on-surface tabular-nums">
                  {fleetCounts.inactive}{' '}
                  <span className="text-on-surface-variant font-body">
                    ({pct(fleetCounts.inactive, fleetCounts.total)})
                  </span>
                </span>
              </div>
              <div className="flex items-center justify-between">
                <span className="inline-flex items-center gap-2 text-on-surface">
                  <span className="w-2.5 h-2.5 rounded-full bg-offline" />
                  Offline
                </span>
                <span className="font-title text-title-sm text-on-surface tabular-nums">
                  {fleetCounts.offline}{' '}
                  <span className="text-on-surface-variant font-body">
                    ({pct(fleetCounts.offline, fleetCounts.total)})
                  </span>
                </span>
              </div>
            </div>
          </div>
        </article>

        {/* Student Boarding Status Chart */}
        <article className="bg-surface border border-outline-variant rounded-lg p-gutter-lg flex flex-col justify-between gap-4">
          <div className="flex items-center justify-between gap-2">
            <div>
              <h2 className="font-title text-title-md text-on-surface">Student Boarding Status</h2>
              <p className="font-body text-body-sm text-on-surface-variant">
                Boarded, yet to board, and absent ({selectedDate})
              </p>
            </div>
            <span className="px-2.5 py-1 rounded-full bg-surface-container-low border border-outline-variant font-label text-label-md text-on-surface tabular-nums">
              {boardingCounts.total} Total
            </span>
          </div>

          <div className="flex flex-col sm:flex-row items-center gap-6">
            <div className="relative w-40 h-40 shrink-0">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={studentChartData}
                    dataKey="value"
                    nameKey="name"
                    cx="50%"
                    cy="50%"
                    innerRadius={44}
                    outerRadius={66}
                    paddingAngle={2}
                    strokeWidth={0}
                  >
                    {studentChartData.map((entry) => (
                      <Cell key={entry.name} fill={entry.color} />
                    ))}
                  </Pie>
                  <Tooltip
                    formatter={(value, name) => [`${value ?? 0} students`, String(name ?? '')]}
                    contentStyle={{
                      borderRadius: '8px',
                      border: '1px solid #D5DEE8',
                      fontSize: '12px',
                    }}
                  />
                </PieChart>
              </ResponsiveContainer>
              <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none">
                <span className="font-headline text-headline-md text-on-surface tabular-nums leading-none">
                  {boardingCounts.total}
                </span>
                <span className="font-label text-label-sm text-on-surface-variant mt-0.5">
                  Students
                </span>
              </div>
            </div>

            <div className="flex-1 w-full flex flex-col gap-2.5 text-body-sm">
              <div className="flex items-center justify-between">
                <span className="inline-flex items-center gap-2 text-on-surface">
                  <span className="w-2.5 h-2.5 rounded-full bg-success" />
                  Boarded
                </span>
                <span className="font-title text-title-sm text-on-surface tabular-nums">
                  {boardingCounts.boarded}{' '}
                  <span className="text-on-surface-variant font-body">
                    ({pct(boardingCounts.boarded, boardingCounts.total)})
                  </span>
                </span>
              </div>
              <div className="flex items-center justify-between">
                <span className="inline-flex items-center gap-2 text-on-surface">
                  <span className="w-2.5 h-2.5 rounded-full bg-primary" />
                  Yet to Board
                </span>
                <span className="font-title text-title-sm text-on-surface tabular-nums">
                  {boardingCounts.yetToBoard}{' '}
                  <span className="text-on-surface-variant font-body">
                    ({pct(boardingCounts.yetToBoard, boardingCounts.total)})
                  </span>
                </span>
              </div>
              <div className="flex items-center justify-between">
                <span className="inline-flex items-center gap-2 text-on-surface">
                  <span className="w-2.5 h-2.5 rounded-full bg-error" />
                  Absent
                </span>
                <span className="font-title text-title-sm text-on-surface tabular-nums">
                  {boardingCounts.absent}{' '}
                  <span className="text-on-surface-variant font-body">
                    ({pct(boardingCounts.absent, boardingCounts.total)})
                  </span>
                </span>
              </div>
            </div>
          </div>
        </article>
      </section>

      {/* B2. Bar & Line Analytics Charts */}
      <section
        aria-label="Boarding and Fleet Capacity Analytics"
        className="grid grid-cols-1 lg:grid-cols-2 gap-gutter-md items-stretch"
      >
        <article className="bg-surface border border-outline-variant rounded-lg p-gutter-lg flex flex-col gap-4">
          <div className="flex items-center justify-between gap-2">
            <div>
              <h2 className="font-title text-title-md text-on-surface">
                Bus Boarding vs Assigned Load
              </h2>
              <p className="font-body text-body-sm text-on-surface-variant">
                Live boarding progress against assigned roster on {selectedDate}
              </p>
            </div>
          </div>
          <div className="h-56 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={busLoadBarData} margin={{ top: 8, right: 8, left: -18, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                <XAxis dataKey="bus" tick={{ fontSize: 11, fill: '#576779' }} />
                <YAxis tick={{ fontSize: 11, fill: '#576779' }} allowDecimals={false} />
                <Tooltip
                  contentStyle={{
                    borderRadius: '8px',
                    border: '1px solid #D5DEE8',
                    fontSize: '12px',
                  }}
                />
                <Legend wrapperStyle={{ fontSize: '12px' }} />
                <Bar dataKey="Boarded" fill="#157F3D" radius={[4, 4, 0, 0]} />
                <Bar dataKey="Assigned" fill="#1E6FA8" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </article>

        <article className="bg-surface border border-outline-variant rounded-lg p-gutter-lg flex flex-col gap-4">
          <div className="flex items-center justify-between gap-2">
            <div>
              <h2 className="font-title text-title-md text-on-surface">
                Daily Boarding Attendance Trend
              </h2>
              <p className="font-body text-body-sm text-on-surface-variant">
                Synced attendance history across recorded school transit days
              </p>
            </div>
          </div>
          <div className="h-56 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart
                data={attendanceTrendData}
                margin={{ top: 8, right: 12, left: -18, bottom: 0 }}
              >
                <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                <XAxis dataKey="date" tick={{ fontSize: 11, fill: '#576779' }} />
                <YAxis tick={{ fontSize: 11, fill: '#576779' }} allowDecimals={false} />
                <Tooltip
                  contentStyle={{
                    borderRadius: '8px',
                    border: '1px solid #D5DEE8',
                    fontSize: '12px',
                  }}
                />
                <Legend wrapperStyle={{ fontSize: '12px' }} />
                <Line
                  type="monotone"
                  dataKey="Boarded"
                  stroke="#157F3D"
                  strokeWidth={2.5}
                  dot={{ r: 4 }}
                />
                <Line
                  type="monotone"
                  dataKey="YetToBoard"
                  name="Yet to Board"
                  stroke="#1E6FA8"
                  strokeWidth={2}
                  dot={{ r: 3 }}
                />
                <Line
                  type="monotone"
                  dataKey="Absent"
                  stroke="#DC2626"
                  strokeWidth={2}
                  dot={{ r: 3 }}
                />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </article>
      </section>

      {/* C. Live Bus Overview Section */}
      <section
        className={`bg-surface border border-outline-variant rounded-lg overflow-hidden flex flex-col ${
          isFullscreenMap ? 'fixed inset-4 z-50 shadow-2xl' : ''
        }`}
      >
        {/* Map Header */}
        <div className="px-gutter-lg py-gutter-md border-b border-outline-variant flex flex-wrap items-center justify-between gap-gutter-md">
          <div className="flex flex-wrap items-center gap-gutter-md">
            <h2 className="font-headline text-headline-md text-on-surface">Live Bus Overview</h2>
            <div className="flex items-center gap-2">
              <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-success-container text-on-success-container font-label text-label-md tabular-nums">
                <span className="w-1.5 h-1.5 rounded-full bg-success" aria-hidden="true" />
                <span>{fleetCounts.online} Online</span>
              </span>
              <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-offline-container text-on-offline-container font-label text-label-md tabular-nums">
                <span className="w-1.5 h-1.5 rounded-full bg-offline" aria-hidden="true" />
                <span>{fleetCounts.offline + fleetCounts.inactive} Offline / Inactive</span>
              </span>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={toggleTelemetry}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded border font-label text-label-md transition-colors ${
                preferences.telemetryStreamEnabled
                  ? 'bg-primary-container border-primary/30 text-on-primary-container'
                  : 'bg-surface border-outline-variant text-on-surface hover:bg-surface-container-low'
              }`}
            >
              <Radio className="w-4 h-4" aria-hidden="true" />
              <span>
                {preferences.telemetryStreamEnabled
                  ? 'Simulated Stream: On'
                  : 'Simulated Stream: Off'}
              </span>
            </button>
            <button
              type="button"
              onClick={() => {
                refreshBusPositions();
                setPopupBusId(null);
              }}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded bg-surface border border-outline-variant text-on-surface hover:bg-surface-container-low transition-colors"
            >
              <RefreshCw className="w-4 h-4 text-on-surface-variant" aria-hidden="true" />
              <span className="font-label text-label-md">Refresh</span>
            </button>
            <button
              type="button"
              onClick={() => setIsFullscreenMap((v) => !v)}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded bg-surface border border-outline-variant text-on-surface hover:bg-surface-container-low transition-colors"
            >
              {isFullscreenMap ? (
                <Minimize2 className="w-4 h-4 text-on-surface-variant" aria-hidden="true" />
              ) : (
                <Maximize2 className="w-4 h-4 text-on-surface-variant" aria-hidden="true" />
              )}
              <span className="font-label text-label-md">
                {isFullscreenMap ? 'Exit Full-screen' : 'Full-screen'}
              </span>
            </button>
          </div>
        </div>

        {/* Interactive Map Viewport */}
        <div
          className={`relative w-full bg-surface-container-low overflow-hidden select-none ${
            isFullscreenMap ? 'flex-1' : 'h-96'
          }`}
        >
          <svg
            viewBox="0 0 1000 500"
            className="w-full h-full object-cover"
            aria-label="Interactive School Bus Map"
          >
            <rect width="1000" height="500" fill="#F8FAFC" />
            <rect x="60" y="50" width="170" height="120" rx="8" fill="#ECFDF5" stroke="#D1FAE5" />
            <rect x="740" y="290" width="190" height="140" rx="8" fill="#EFF6FF" stroke="#DBEAFE" />
            <g stroke="#E2E8F0" strokeWidth="6" fill="none">
              <path d="M0 110 H1000" />
              <path d="M0 245 H1000" />
              <path d="M0 390 H1000" />
              <path d="M180 0 V500" />
              <path d="M460 0 V500" />
              <path d="M720 0 V500" />
              <path d="M880 0 V500" />
            </g>
            <g stroke="#CBD5E1" strokeWidth="2" strokeDasharray="6 6" fill="none">
              <path d="M180 110 L460 245 L720 245" />
              <path d="M180 390 L460 245 L880 110" />
            </g>
            <path
              d="M140 110 H460 V245 H500"
              stroke="#2563EB"
              strokeWidth="3"
              strokeLinecap="round"
              fill="none"
              opacity="0.65"
            />
            <path
              d="M840 390 H720 V245 H500"
              stroke="#0F766E"
              strokeWidth="3"
              strokeLinecap="round"
              fill="none"
              opacity="0.65"
            />
            <path
              d="M220 390 H460 V245 H500"
              stroke="#2563EB"
              strokeWidth="3"
              strokeLinecap="round"
              fill="none"
              opacity="0.55"
            />
            <g fill="#64748B" fontFamily="Plus Jakarta Sans, sans-serif" fontSize="11" fontWeight="500">
              <text x="24" y="100">Oakwood Ave</text>
              <text x="24" y="235">Oakridge Blvd</text>
              <text x="24" y="380">Cedar Park Rd</text>
              <text x="468" y="32">North Ridge Hwy</text>
              <text x="728" y="32">Maple Grove Pkwy</text>
            </g>
          </svg>

          {/* Telemetry Notice */}
          <div className="absolute left-3 bottom-3 z-10 px-2.5 py-1 rounded bg-surface/95 border border-outline-variant font-label text-label-sm text-on-surface-variant shadow-sm">
            {preferences.telemetryStreamEnabled
              ? 'Telemetry Source: Simulated Fleet Stream (ETA updates continuously)'
              : 'Telemetry Source: Last Known Position (Hardware GPS not paired)'}
          </div>

          {/* School Campus Marker */}
          <div
            style={{ left: '50%', top: '49%' }}
            className="absolute -translate-x-1/2 -translate-y-1/2 z-10 flex flex-col items-center pointer-events-none"
          >
            <div className="w-10 h-10 rounded-full bg-primary-navy text-on-primary-navy border-2 border-surface shadow-md flex items-center justify-center">
              <School className="w-5 h-5" aria-hidden="true" />
            </div>
            <span className="mt-1 px-2 py-0.5 rounded bg-primary-navy text-on-primary-navy font-label text-label-sm shadow-sm whitespace-nowrap">
              {schoolProfile.name}
            </span>
          </div>

          {/* Dynamic Bus Markers */}
          {buses.map((bus) => {
            const isOnline = bus.status === 'Online';
            return (
              <button
                key={bus.id}
                type="button"
                onClick={() => setPopupBusId(bus.id)}
                style={{ left: `${bus.x}%`, top: `${bus.y}%` }}
                className="absolute -translate-x-1/2 -translate-y-1/2 z-10 flex flex-col items-center transition-transform hover:scale-110 focus:outline-none"
              >
                <span
                  className={`px-2 py-1 rounded-full border-2 border-surface shadow-md flex items-center gap-1 font-label text-label-sm whitespace-nowrap ${
                    isOnline ? 'bg-primary text-on-primary' : 'bg-offline text-on-offline'
                  }`}
                >
                  <BusIcon className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>{bus.number}</span>
                </span>
              </button>
            );
          })}

          {/* Map Marker Popup */}
          {popupBus && (
            <div
              style={{
                left: `${Math.min(Math.max(popupBus.x, 18), 68)}%`,
                top: `${Math.min(Math.max(popupBus.y + 6, 15), 55)}%`,
              }}
              className="absolute z-20 w-72 bg-surface border border-outline-variant rounded-lg shadow-xl p-gutter-md"
            >
              {(() => {
                const info = getBusTripInfo(popupBus);
                return (
                  <>
                    <div className="flex items-start justify-between gap-2 pb-2 border-b border-outline-variant">
                      <div>
                        <h3 className="font-title text-title-md text-on-surface">
                          {popupBus.number}
                        </h3>
                        <p className="font-mono text-mono-sm text-on-surface-variant">
                          {popupBus.reg}
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => setPopupBusId(null)}
                        aria-label="Close popup"
                        className="p-1 rounded text-on-surface-variant hover:bg-surface-container"
                      >
                        <X className="w-4 h-4" aria-hidden="true" />
                      </button>
                    </div>
                    <div className="pt-2.5 flex flex-col gap-1.5 text-body-sm">
                      <div className="flex justify-between gap-2">
                        <span className="text-on-surface-variant">Trip</span>
                        <span className="font-title text-title-sm text-on-surface text-right">
                          {info.tripName}
                        </span>
                      </div>
                      <div className="flex justify-between gap-2">
                        <span className="text-on-surface-variant">Type / Status</span>
                        <span
                          className={`font-label text-label-md ${
                            popupBus.status === 'Online'
                              ? 'text-on-success-container'
                              : 'text-on-offline-container'
                          }`}
                        >
                          {info.tripType} · {popupBus.status}
                        </span>
                      </div>
                      <div className="flex justify-between gap-2">
                        <span className="text-on-surface-variant">Boarded</span>
                        <span className="font-body text-body-sm text-on-surface tabular-nums">
                          {info.boarded} / {info.assigned}
                        </span>
                      </div>
                      <div className="flex justify-between gap-2">
                        <span className="text-on-surface-variant">ETA to School</span>
                        <span className="font-title text-title-sm text-primary tabular-nums">
                          {info.etaLabel}
                        </span>
                      </div>
                      <div className="pt-2 mt-1 border-t border-outline-variant flex justify-end">
                        <button
                          type="button"
                          onClick={() => {
                            setSelectedBusIdForNav(popupBus.id);
                            navigate('live-tracking');
                          }}
                          className="font-label text-label-md text-primary hover:underline"
                        >
                          Open in Live Tracking →
                        </button>
                      </div>
                    </div>
                  </>
                );
              })()}
            </div>
          )}
        </div>
      </section>

      {/* D. Active Fleet Overview Cards */}
      <section aria-label="Active Bus Overview" className="flex flex-col gap-gutter-md">
        <div className="flex items-center justify-between gap-2">
          <h2 className="font-headline text-headline-md text-on-surface">Active Fleet Overview</h2>
          <button
            type="button"
            onClick={() => navigate('buses')}
            className="font-label text-label-lg text-primary hover:underline inline-flex items-center gap-1 whitespace-nowrap"
          >
            <span>Manage All Buses</span>
            <ArrowRight className="w-4 h-4" aria-hidden="true" />
          </button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-gutter-md items-stretch">
          {buses.map((bus) => {
            const info = getBusTripInfo(bus);
            const isOnline = bus.status === 'Online';
            const isInactive = bus.status === 'Inactive';
            const badgeClass = isOnline
              ? 'bg-success-container text-on-success-container'
              : isInactive
                ? 'bg-warning-container text-on-warning-container'
                : 'bg-offline-container text-on-offline-container';
            const dotClass = isOnline
              ? 'bg-success'
              : isInactive
                ? 'bg-warning'
                : 'bg-offline';

            return (
              <div
                key={bus.id}
                role="button"
                tabIndex={0}
                onClick={() => setDetailBusId(bus.id)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    setDetailBusId(bus.id);
                  }
                }}
                className="bg-surface border border-outline-variant rounded-lg p-gutter-md flex flex-col justify-between gap-gutter-sm hover:border-primary hover:shadow-sm transition-all cursor-pointer h-full text-left"
              >
                <header className="flex items-start justify-between gap-2">
                  <div>
                    <h3 className="font-title text-title-md text-on-surface">{bus.number}</h3>
                    <p className="font-mono text-mono-sm text-on-surface-variant">{bus.reg}</p>
                  </div>
                  <span
                    className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full font-label text-label-md ${badgeClass}`}
                  >
                    <span className={`w-1.5 h-1.5 rounded-full ${dotClass}`} />
                    <span>{bus.status}</span>
                  </span>
                </header>
                <div className="flex flex-col gap-1">
                  <p className="font-body text-body-sm text-on-surface-variant">
                    {info.tripType} Trip · {info.tripName}
                  </p>
                </div>
                <footer className="pt-2 border-t border-outline-variant flex items-center justify-between text-body-sm tabular-nums">
                  <span className="text-on-surface-variant">
                    Boarded:{' '}
                    <strong className="text-on-surface">
                      {info.boarded} / {info.assigned}
                    </strong>
                  </span>
                  <span className="font-label text-label-md text-primary">ETA {info.etaLabel}</span>
                </footer>
              </div>
            );
          })}
        </div>
      </section>

      {/* Bus Details Modal */}
      <Modal
        open={Boolean(detailBus)}
        onClose={() => setDetailBusId(null)}
        title={detailBus ? `${detailBus.number} — ${getBusTripInfo(detailBus).tripName}` : ''}
        subtitle={detailBus?.reg}
        maxWidthClass="max-w-md"
        footer={
          <>
            <button
              type="button"
              onClick={() => setDetailBusId(null)}
              className="px-4 py-2 rounded bg-surface border border-outline-variant text-on-surface font-label text-label-lg"
            >
              Close
            </button>
            <button
              type="button"
              onClick={() => {
                if (detailBus) {
                  setSelectedBusIdForNav(detailBus.id);
                  setDetailBusId(null);
                  navigate('live-tracking');
                }
              }}
              className="px-4 py-2 rounded bg-primary text-on-primary font-label text-label-lg hover:bg-primary-navy transition-colors"
            >
              Track on Live Map
            </button>
          </>
        }
      >
        {detailBus && (
          <div className="grid grid-cols-2 gap-3 text-body-sm">
            <div className="p-3 rounded bg-surface-container-low border border-outline-variant">
              <span className="block text-on-surface-variant font-label text-label-md">Status</span>
              <span className="font-title text-title-sm text-on-surface">
                {detailBus.status} ({getBusTripInfo(detailBus).tripType})
              </span>
            </div>
            <div className="p-3 rounded bg-surface-container-low border border-outline-variant">
              <span className="block text-on-surface-variant font-label text-label-md">
                ETA to School
              </span>
              <span className="font-title text-title-sm text-primary tabular-nums">
                {getBusTripInfo(detailBus).etaLabel}
              </span>
            </div>
            <div className="p-3 rounded bg-surface-container-low border border-outline-variant">
              <span className="block text-on-surface-variant font-label text-label-md">
                Boarded Students
              </span>
              <span className="font-title text-title-sm text-on-surface tabular-nums">
                {getBusTripInfo(detailBus).boarded} / {getBusTripInfo(detailBus).assigned}
              </span>
            </div>
            <div className="p-3 rounded bg-surface-container-low border border-outline-variant">
              <span className="block text-on-surface-variant font-label text-label-md">
                Current Location
              </span>
              <span className="font-title text-title-sm text-on-surface">{detailBus.location}</span>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
};
