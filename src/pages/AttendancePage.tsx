import React, { memo, useDeferredValue, useMemo, useState } from 'react';
import {
  CheckCircle2,
  CloudOff,
  RefreshCcw,
  Wifi,
  WifiOff,
  XCircle,
} from 'lucide-react';
import { Cell, Pie, PieChart, ResponsiveContainer, Tooltip } from 'recharts';
import { FeatureLockedNotice } from '../components/FeatureLockedNotice';
import { LongPressButton } from '../components/LongPressButton';
import { MultiSelect } from '../components/MultiSelect';
import { isFeaturePermissionActive } from '../store/featurePolicies';
import { CURRENT_TRANSIT_DATE, useTransit } from '../store/TransitContext';
import { AttendanceRecord, AttendanceStatus } from '../types/transit';

type SortAttKey = 'adm' | 'name' | 'grade' | 'bus';

interface AttendanceRowProps {
  record: AttendanceRecord;
  dateFilter: string;
  canMarkBoarded: boolean;
  canMarkAbsent: boolean;
  onMarkAttendance: (studentId: string, date: string, status: AttendanceStatus) => void;
}

const AttendanceRow = memo<AttendanceRowProps>(
  ({ record: r, dateFilter, canMarkBoarded, canMarkAbsent, onMarkAttendance }) => {
  const isPresent = r.status === 'Present (Boarded)';
  const isAbsent = r.status === 'Absent';
  const badgeCls = isPresent
    ? 'bg-success-container text-on-success-container'
    : isAbsent
      ? 'bg-error-container text-on-error-container'
      : 'bg-primary-container text-on-primary-container';

  return (
    <tr className="table-row-hover hover:bg-surface-container-low transition-colors">
      <td className="px-3 py-3 font-mono text-mono-sm text-on-surface tabular-nums whitespace-nowrap">
        {r.adm}
      </td>
      <td className="px-3 py-3 font-title text-title-sm text-on-surface">{r.name}</td>
      <td className="px-3 py-3 font-body text-body-md text-on-surface">{r.grade}</td>
      <td className="px-3 py-3 font-body text-body-md text-on-surface">{r.section}</td>
      <td className="px-3 py-3 font-body text-body-md text-on-surface whitespace-nowrap">
        {r.bus}
      </td>
      <td className="px-3 py-3">
        <div className="flex items-center gap-2">
          <span
            className={`inline-flex items-center px-2.5 py-0.5 rounded-full font-label text-label-md whitespace-nowrap ${badgeCls}`}
          >
            {r.status}
          </span>
          {!r.synced && (
            <span className="font-label text-label-sm text-warning whitespace-nowrap">
              Queued
            </span>
          )}
        </div>
      </td>
      <td className="px-3 py-3 font-body text-body-sm text-on-surface-variant tabular-nums whitespace-nowrap">
        {r.time}
      </td>
      <td className="px-3 py-3 text-right whitespace-nowrap">
        <div className="inline-flex items-center gap-1.5">
          <LongPressButton
            durationMs={2500}
            disabled={!canMarkBoarded}
            onLongPress={() => onMarkAttendance(r.studentId, dateFilter, 'Present (Boarded)')}
            ariaLabel={`Hold 2.5s to mark ${r.name} Present`}
            title={
              canMarkBoarded
                ? 'Hold for 2.5s to mark Present'
                : 'Boarded marking or attendance editing is disabled by Feature Policy'
            }
            fillClassName="bg-success/25"
            className={`min-h-11 sm:min-h-0 inline-flex items-center gap-1 px-2.5 py-1.5 rounded border font-label text-label-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary ${
              isPresent
                ? 'border-success/40 bg-success-container text-on-success-container'
                : 'border-outline-variant bg-surface text-on-surface-variant hover:border-success/50 hover:text-on-success-container'
            }`}
          >
            <CheckCircle2 className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Present</span>
          </LongPressButton>
          <LongPressButton
            durationMs={2500}
            disabled={!canMarkAbsent}
            onLongPress={() => onMarkAttendance(r.studentId, dateFilter, 'Absent')}
            ariaLabel={`Hold 2.5s to mark ${r.name} Absent`}
            title={
              canMarkAbsent
                ? 'Hold for 2.5s to mark Absent'
                : 'Absent marking or attendance editing is disabled by Feature Policy'
            }
            fillClassName="bg-error/25"
            className={`min-h-11 sm:min-h-0 inline-flex items-center gap-1 px-2.5 py-1.5 rounded border font-label text-label-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary ${
              isAbsent
                ? 'border-error/40 bg-error-container text-on-error-container'
                : 'border-outline-variant bg-surface text-on-surface-variant hover:border-error/50 hover:text-error'
            }`}
          >
            <XCircle className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Absent</span>
          </LongPressButton>
        </div>
      </td>
    </tr>
  );
});
AttendanceRow.displayName = 'AttendanceRow';

export const AttendancePage: React.FC = () => {
  const {
    attendance,
    students,
    buses,
    preferences,
    featurePolicies,
    updatePreferences,
    isEffectivelyOffline,
    offlineAttendanceQueue,
    markAttendance,
    syncOfflineAttendance,
    addToast,
  } = useTransit();

  const canMarkBoarded =
    isFeaturePermissionActive(
      featurePolicies,
      'attendance',
      'markBoarded',
      'schoolDashboard'
    ) &&
    isFeaturePermissionActive(
      featurePolicies,
      'attendance',
      'editAttendance',
      'schoolDashboard'
    );
  const canMarkAbsent =
    isFeaturePermissionActive(
      featurePolicies,
      'attendance',
      'markAbsent',
      'schoolDashboard'
    ) &&
    isFeaturePermissionActive(
      featurePolicies,
      'attendance',
      'editAttendance',
      'schoolDashboard'
    );
  const canViewHistory = isFeaturePermissionActive(
    featurePolicies,
    'attendance',
    'attendanceHistory',
    'schoolDashboard'
  );

  const [search, setSearch] = useState('');
  const deferredSearch = useDeferredValue(search);
  const [dateFilter, setDateFilter] = useState(CURRENT_TRANSIT_DATE);
  const effectiveDate = canViewHistory ? dateFilter : CURRENT_TRANSIT_DATE;
  const [busFilters, setBusFilters] = useState<string[]>([]);
  const [classFilters, setClassFilters] = useState<string[]>([]);
  const [statusFilters, setStatusFilters] = useState<string[]>([]);
  const [sortKey, setSortKey] = useState<SortAttKey>('adm');
  const [sortAsc, setSortAsc] = useState(true);
  const [page, setPage] = useState(1);
  const pageSize = 8;

  // Build effective records for the chosen date (include assigned students even if date had no explicit row yet)
  const dateRecords = useMemo<AttendanceRecord[]>(() => {
    const existingForDate = attendance.filter((a) => a.date === effectiveDate);
    const byStudent = new Map(existingForDate.map((a) => [a.studentId, a]));

    const combined: AttendanceRecord[] = [...existingForDate];
    students.forEach((s) => {
      if (s.bus !== 'Unassigned' && !byStudent.has(s.id)) {
        combined.push({
          id: `ATT-GEN-${effectiveDate}-${s.id}`,
          school_id: s.school_id,
          studentId: s.id,
          adm: s.adm,
          name: s.name,
          grade: s.grade,
          section: s.section,
          bus: s.bus,
          date: effectiveDate,
          status: 'Yet to Board',
          time: '—',
          synced: true,
        });
      }
    });
    return combined;
  }, [attendance, students, effectiveDate]);

  const filtered = useMemo(() => {
    const q = deferredSearch.trim().toLowerCase();
    const list = dateRecords.filter((r) => {
      const matchQ = !q || r.name.toLowerCase().includes(q) || r.adm.toLowerCase().includes(q);
      const matchBus = busFilters.length === 0 || busFilters.includes(r.bus);
      const matchCls = classFilters.length === 0 || classFilters.includes(r.grade);
      const matchSt = statusFilters.length === 0 || statusFilters.includes(r.status);
      return matchQ && matchBus && matchCls && matchSt;
    });
    return [...list].sort((a, b) =>
      sortAsc ? a[sortKey].localeCompare(b[sortKey]) : b[sortKey].localeCompare(a[sortKey])
    );
  }, [dateRecords, deferredSearch, busFilters, classFilters, statusFilters, sortKey, sortAsc]);

  const presentCount = useMemo(
    () => filtered.filter((r) => r.status === 'Present (Boarded)').length,
    [filtered]
  );
  const absentCount = useMemo(
    () => filtered.filter((r) => r.status === 'Absent').length,
    [filtered]
  );
  const yetToBoardCount = useMemo(
    () => filtered.filter((r) => r.status === 'Yet to Board').length,
    [filtered]
  );

  const attendanceChartData = useMemo(
    () => [
      { name: 'Present (Boarded)', value: presentCount, color: '#157F3D' },
      { name: 'Yet to Board', value: yetToBoardCount, color: '#1E6FA8' },
      { name: 'Absent', value: absentCount, color: '#DC2626' },
    ],
    [presentCount, yetToBoardCount, absentCount]
  );

  const pct = (part: number, total: number) =>
    total === 0 ? '0%' : `${((part / total) * 100).toFixed(1).replace(/\.0$/, '')}%`;

  const maxPage = Math.max(1, Math.ceil(filtered.length / pageSize));
  const safePage = Math.min(page, maxPage);
  const sliceStart = (safePage - 1) * pageSize;
  const pageRows = filtered.slice(sliceStart, sliceStart + pageSize);

  const handleSort = (key: SortAttKey) => {
    if (sortKey === key) setSortAsc((v) => !v);
    else {
      setSortKey(key);
      setSortAsc(true);
    }
  };

  const handleReset = () => {
    setSearch('');
    setBusFilters([]);
    setClassFilters([]);
    setStatusFilters([]);
    setDateFilter(CURRENT_TRANSIT_DATE);
    setPage(1);
    addToast('Attendance filters reset', 'info');
  };

  const toggleOfflineSim = () => {
    const next = !preferences.simulateOfflineAttendance;
    updatePreferences({ simulateOfflineAttendance: next });
    addToast(
      next
        ? 'Offline simulation active — updates will queue locally until reconnected'
        : 'Connectivity restored',
      next ? 'warning' : 'success'
    );
  };

  return (
    <div className="p-gutter-md lg:p-gutter-lg flex flex-col gap-section max-w-7xl w-full mx-auto">
      {/* A. Header */}
      <section className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
        <div>
          <h1 className="font-headline text-headline-lg text-on-surface">
            Attendance Monitoring
          </h1>
          <p className="font-body text-body-md text-on-surface-variant mt-1">
            Monitor student pickup &amp; boarding attendance across active routes.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={toggleOfflineSim}
            aria-pressed={isEffectivelyOffline}
            className={`inline-flex items-center gap-2 px-3 py-1.5 rounded border font-label text-label-md active:scale-[0.97] transition-[background-color,border-color,color,transform] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary ${
              isEffectivelyOffline
                ? 'bg-warning-container border-warning/30 text-on-warning-container hover:bg-warning-container/80'
                : 'bg-surface border-outline-variant text-on-surface hover:bg-surface-container-low hover:border-outline'
            }`}
          >
            {isEffectivelyOffline ? (
              <WifiOff className="w-3.5 h-3.5" aria-hidden="true" />
            ) : (
              <Wifi className="w-3.5 h-3.5 text-success" aria-hidden="true" />
            )}
            <span>{isEffectivelyOffline ? 'Offline Queue Mode' : 'Online · Synced'}</span>
          </button>

          {offlineAttendanceQueue.length > 0 && !isEffectivelyOffline ? (
            <button
              type="button"
              onClick={syncOfflineAttendance}
              className="inline-flex items-center gap-2 px-3 py-1.5 rounded bg-primary text-on-primary font-label text-label-md hover:bg-primary-navy active:scale-[0.97] transition-[background-color,transform] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
            >
              <RefreshCcw className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Sync Queued ({offlineAttendanceQueue.length})</span>
            </button>
          ) : (
            <span className="inline-flex items-center gap-2 px-3 py-1.5 rounded bg-secondary-container text-on-secondary-container font-label text-label-md">
              {offlineAttendanceQueue.length > 0 ? (
                <>
                  <CloudOff className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>{offlineAttendanceQueue.length} Queued Offline</span>
                </>
              ) : (
                <>
                  <RefreshCcw className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Synced from Bus App</span>
                </>
              )}
            </span>
          )}
        </div>
      </section>

      {(!canViewHistory || !canMarkBoarded || !canMarkAbsent) && (
        <FeatureLockedNotice
          compact
          title="Partial Attendance Policy Active"
          description={
            !canViewHistory
              ? 'Historical attendance browsing is restricted to the active transit date; restricted status actions are disabled.'
              : 'Some attendance marking or editing permissions are currently disabled.'
          }
          policyLabel="Attendance Management"
        />
      )}

      {/* B. Attendance Summary Pie Chart */}
      <section aria-label="Attendance Breakdown Chart">
        <article className="bg-surface border border-outline-variant rounded-lg p-gutter-lg flex flex-col sm:flex-row items-center gap-6">
          <div className="relative w-40 h-40 shrink-0">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={attendanceChartData}
                  dataKey="value"
                  nameKey="name"
                  cx="50%"
                  cy="50%"
                  innerRadius={44}
                  outerRadius={66}
                  paddingAngle={2}
                  strokeWidth={0}
                >
                  {attendanceChartData.map((entry) => (
                    <Cell key={entry.name} fill={entry.color} />
                  ))}
                </Pie>
                <Tooltip
                  formatter={(value, name) => [`${value ?? 0} students`, String(name ?? '')]}
                  contentStyle={{
                    backgroundColor: 'var(--color-surface)',
                    borderRadius: '8px',
                    border: '1px solid var(--color-outline-variant)',
                    color: 'var(--color-on-surface)',
                    fontSize: '12px',
                  }}
                  itemStyle={{ color: 'var(--color-on-surface)' }}
                />
              </PieChart>
            </ResponsiveContainer>
            <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none">
              <span className="font-headline text-headline-md text-on-surface tabular-nums leading-none">
                {filtered.length}
              </span>
              <span className="font-label text-label-sm text-on-surface-variant mt-0.5">
                Students
              </span>
            </div>
          </div>

          <div className="flex-1 w-full flex flex-col gap-3">
            <div className="flex items-center justify-between gap-2">
              <div>
                <h2 className="font-title text-title-md text-on-surface">
                  Daily Boarding Breakdown
                </h2>
                <p className="font-body text-body-sm text-on-surface-variant">
                  Attendance overview for {effectiveDate} ({filtered.length} filtered students)
                </p>
              </div>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-body-sm pt-1">
              <div className="flex items-center justify-between px-3 py-2 rounded-md bg-surface-container-low border border-outline-variant">
                <span className="inline-flex items-center gap-2 text-on-surface">
                  <span className="w-2.5 h-2.5 rounded-full bg-success" />
                  Present
                </span>
                <span className="font-title text-title-sm text-on-surface tabular-nums">
                  {presentCount}{' '}
                  <span className="text-on-surface-variant font-body">
                    ({pct(presentCount, filtered.length)})
                  </span>
                </span>
              </div>
              <div className="flex items-center justify-between px-3 py-2 rounded-md bg-surface-container-low border border-outline-variant">
                <span className="inline-flex items-center gap-2 text-on-surface">
                  <span className="w-2.5 h-2.5 rounded-full bg-primary" />
                  Yet to Board
                </span>
                <span className="font-title text-title-sm text-on-surface tabular-nums">
                  {yetToBoardCount}{' '}
                  <span className="text-on-surface-variant font-body">
                    ({pct(yetToBoardCount, filtered.length)})
                  </span>
                </span>
              </div>
              <div className="flex items-center justify-between px-3 py-2 rounded-md bg-surface-container-low border border-outline-variant">
                <span className="inline-flex items-center gap-2 text-on-surface">
                  <span className="w-2.5 h-2.5 rounded-full bg-error" />
                  Absent
                </span>
                <span className="font-title text-title-sm text-on-surface tabular-nums">
                  {absentCount}{' '}
                  <span className="text-on-surface-variant font-body">
                    ({pct(absentCount, filtered.length)})
                  </span>
                </span>
              </div>
            </div>
          </div>
        </article>
      </section>

      {/* C. Filters */}
      <section className="bg-surface border border-outline-variant rounded-lg p-gutter-md">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-6 gap-3 items-end">
          <div>
            <label
              htmlFor="att-search"
              className="block font-label text-label-md text-on-surface-variant mb-1"
            >
              Search Student
            </label>
            <input
              id="att-search"
              type="text"
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                setPage(1);
              }}
              placeholder="Name or ID..."
              className="w-full rounded border border-outline-variant px-3 py-2 text-body-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
            />
          </div>
          <div>
            <label
              htmlFor="att-date"
              className="block font-label text-label-md text-on-surface-variant mb-1"
            >
              Date
            </label>
            <input
              id="att-date"
              type="date"
              disabled={!canViewHistory}
              title={
                canViewHistory
                  ? 'Filter attendance by date'
                  : 'Attendance History Access is disabled in Feature Management'
              }
              value={effectiveDate}
              onChange={(e) => {
                setDateFilter(e.target.value);
                setPage(1);
              }}
              className="w-full rounded border border-outline-variant px-3 py-2 text-body-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary disabled:opacity-60 disabled:bg-surface-container-low"
            />
          </div>
          <div>
            <label
              htmlFor="att-bus"
              className="block font-label text-label-md text-on-surface-variant mb-1"
            >
              Bus Number
            </label>
            <MultiSelect
              id="att-bus"
              options={buses.map((b) => b.number)}
              selected={busFilters}
              onChange={(next) => {
                setBusFilters(next);
                setPage(1);
              }}
              placeholder="All Buses"
            />
          </div>
          <div>
            <label
              htmlFor="att-class"
              className="block font-label text-label-md text-on-surface-variant mb-1"
            >
              Class
            </label>
            <MultiSelect
              id="att-class"
              options={['Grade 4', 'Grade 5', 'Grade 6', 'Grade 7', 'Grade 8'].map((g) => ({
                value: g,
                label: g,
              }))}
              selected={classFilters}
              onChange={(next) => {
                setClassFilters(next);
                setPage(1);
              }}
              placeholder="All Classes"
            />
          </div>
          <div>
            <label
              htmlFor="att-status"
              className="block font-label text-label-md text-on-surface-variant mb-1"
            >
              Status
            </label>
            <MultiSelect
              id="att-status"
              options={['Present (Boarded)', 'Yet to Board', 'Absent']}
              selected={statusFilters}
              onChange={(next) => {
                setStatusFilters(next);
                setPage(1);
              }}
              placeholder="All Statuses"
            />
          </div>
          <div>
            <button
              type="button"
              onClick={handleReset}
              className="w-full px-4 py-2 rounded bg-surface border border-outline-variant font-label text-label-md text-on-surface hover:bg-surface-container-low hover:border-outline active:scale-[0.97] transition-[background-color,border-color,transform] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
            >
              Reset Filters
            </button>
          </div>
        </div>
      </section>

      {/* D. Attendance Table */}
      <section className="bg-surface border border-outline-variant rounded-lg overflow-hidden flex flex-col">
        <div className="overflow-auto max-h-[65vh]">
          <table className="w-full text-left border-collapse min-w-[780px]">
            <thead className="sticky top-0 z-10 bg-surface-container-low border-b border-outline-variant shadow-[inset_0_-1px_0_var(--color-outline-variant)]">
              <tr>
                <th
                  scope="col"
                  className="px-3 py-3 font-label text-label-md text-on-surface-variant whitespace-nowrap"
                >
                  <button
                    type="button"
                    onClick={() => handleSort('adm')}
                    className="inline-flex items-center gap-1 hover:text-on-surface focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary rounded px-1 -mx-1 cursor-pointer"
                  >
                    Admission No.
                  </button>
                </th>
                <th
                  scope="col"
                  className="px-3 py-3 font-label text-label-md text-on-surface-variant whitespace-nowrap"
                >
                  <button
                    type="button"
                    onClick={() => handleSort('name')}
                    className="inline-flex items-center gap-1 hover:text-on-surface focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary rounded px-1 -mx-1 cursor-pointer"
                  >
                    Student Name
                  </button>
                </th>
                <th
                  scope="col"
                  className="px-3 py-3 font-label text-label-md text-on-surface-variant whitespace-nowrap"
                >
                  <button
                    type="button"
                    onClick={() => handleSort('grade')}
                    className="inline-flex items-center gap-1 hover:text-on-surface focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary rounded px-1 -mx-1 cursor-pointer"
                  >
                    Class
                  </button>
                </th>
                <th
                  scope="col"
                  className="px-3 py-3 font-label text-label-md text-on-surface-variant whitespace-nowrap"
                >
                  Sec
                </th>
                <th
                  scope="col"
                  className="px-3 py-3 font-label text-label-md text-on-surface-variant whitespace-nowrap"
                >
                  <button
                    type="button"
                    onClick={() => handleSort('bus')}
                    className="inline-flex items-center gap-1 hover:text-on-surface focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary rounded px-1 -mx-1 cursor-pointer"
                  >
                    Bus Number
                  </button>
                </th>
                <th
                  scope="col"
                  className="px-3 py-3 font-label text-label-md text-on-surface-variant whitespace-nowrap"
                >
                  Attendance Status
                </th>
                <th
                  scope="col"
                  className="px-3 py-3 font-label text-label-md text-on-surface-variant whitespace-nowrap"
                >
                  Boarding Time
                </th>
                <th
                  scope="col"
                  className="px-3 py-3 font-label text-label-md text-on-surface-variant text-right whitespace-nowrap"
                >
                  Actions
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-outline-variant select-none">
              {pageRows.length === 0 ? (
                <tr>
                  <td colSpan={8} className="px-3 py-8 text-center text-body-md text-on-surface-variant">
                    No attendance records match your filters.
                  </td>
                </tr>
              ) : (
                pageRows.map((r) => (
                  <AttendanceRow
                    key={r.id}
                    record={r}
                    dateFilter={effectiveDate}
                    canMarkBoarded={canMarkBoarded}
                    canMarkAbsent={canMarkAbsent}
                    onMarkAttendance={markAttendance}
                  />
                ))
              )}
            </tbody>
          </table>
        </div>

        <div className="px-4 py-3 border-t border-outline-variant bg-surface-container-low flex items-center justify-between">
          <span className="font-body text-body-sm text-on-surface-variant tabular-nums">
            {filtered.length === 0
              ? '0 records'
              : `Showing ${sliceStart + 1}–${Math.min(
                  filtered.length,
                  sliceStart + pageRows.length
                )} of ${filtered.length}`}
          </span>
          <div className="flex items-center gap-1">
            <button
              type="button"
              disabled={safePage <= 1}
              onClick={() => setPage((p) => Math.max(1, p - 1))}
              className="px-3 py-1.5 rounded border border-outline-variant bg-surface text-label-md text-on-surface hover:bg-surface-container active:scale-[0.97] transition-[background-color,transform] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary disabled:bg-surface-container disabled:text-on-surface-variant disabled:cursor-not-allowed"
            >
              Previous
            </button>
            <button
              type="button"
              disabled={safePage >= maxPage}
              onClick={() => setPage((p) => Math.min(maxPage, p + 1))}
              className="px-3 py-1.5 rounded border border-outline-variant bg-surface text-label-md text-on-surface hover:bg-surface-container active:scale-[0.97] transition-[background-color,transform] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary disabled:bg-surface-container disabled:text-on-surface-variant disabled:cursor-not-allowed"
            >
              Next
            </button>
          </div>
        </div>
      </section>
    </div>
  );
};
