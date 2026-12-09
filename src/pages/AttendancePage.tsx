import React, { useMemo, useState } from 'react';
import {
  CheckCircle2,
  CloudOff,
  RefreshCcw,
  Users,
  Wifi,
  WifiOff,
  XCircle,
} from 'lucide-react';
import { CURRENT_TRANSIT_DATE, useTransit } from '../store/TransitContext';
import { AttendanceRecord } from '../types/transit';

type SortAttKey = 'adm' | 'name' | 'grade' | 'bus';

export const AttendancePage: React.FC = () => {
  const {
    attendance,
    students,
    buses,
    preferences,
    updatePreferences,
    isEffectivelyOffline,
    offlineAttendanceQueue,
    markAttendance,
    syncOfflineAttendance,
    addToast,
  } = useTransit();

  const [search, setSearch] = useState('');
  const [dateFilter, setDateFilter] = useState(CURRENT_TRANSIT_DATE);
  const [busFilter, setBusFilter] = useState('');
  const [classFilter, setClassFilter] = useState('');
  const [sortKey, setSortKey] = useState<SortAttKey>('adm');
  const [sortAsc, setSortAsc] = useState(true);
  const [page, setPage] = useState(1);
  const pageSize = 8;

  // Build effective records for the chosen date (include assigned students even if date had no explicit row yet)
  const dateRecords = useMemo<AttendanceRecord[]>(() => {
    const existingForDate = attendance.filter((a) => a.date === dateFilter);
    const byStudent = new Map(existingForDate.map((a) => [a.studentId, a]));

    const combined: AttendanceRecord[] = [...existingForDate];
    students.forEach((s) => {
      if (s.bus !== 'Unassigned' && !byStudent.has(s.id)) {
        combined.push({
          id: `ATT-GEN-${dateFilter}-${s.id}`,
          school_id: s.school_id,
          studentId: s.id,
          adm: s.adm,
          name: s.name,
          grade: s.grade,
          section: s.section,
          bus: s.bus,
          date: dateFilter,
          status: 'Yet to Board',
          time: '—',
          synced: true,
        });
      }
    });
    return combined;
  }, [attendance, students, dateFilter]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    const list = dateRecords.filter((r) => {
      const matchQ = !q || r.name.toLowerCase().includes(q) || r.adm.toLowerCase().includes(q);
      const matchBus = !busFilter || r.bus === busFilter;
      const matchCls = !classFilter || r.grade === classFilter;
      return matchQ && matchBus && matchCls;
    });
    return [...list].sort((a, b) =>
      sortAsc ? a[sortKey].localeCompare(b[sortKey]) : b[sortKey].localeCompare(a[sortKey])
    );
  }, [dateRecords, search, busFilter, classFilter, sortKey, sortAsc]);

  const presentCount = useMemo(
    () => filtered.filter((r) => r.status === 'Present (Boarded)').length,
    [filtered]
  );
  const absentCount = useMemo(
    () => filtered.filter((r) => r.status === 'Absent').length,
    [filtered]
  );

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
    setBusFilter('');
    setClassFilter('');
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
            className={`inline-flex items-center gap-2 px-3 py-1.5 rounded border font-label text-label-md transition-colors ${
              isEffectivelyOffline
                ? 'bg-warning-container border-warning/30 text-on-warning-container'
                : 'bg-surface border-outline-variant text-on-surface hover:bg-surface-container-low'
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
              className="inline-flex items-center gap-2 px-3 py-1.5 rounded bg-primary text-on-primary font-label text-label-md"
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

      {/* B. Summary Cards */}
      <section className="grid grid-cols-1 sm:grid-cols-3 gap-gutter-md items-stretch">
        <article className="bg-surface border border-outline-variant rounded-lg p-gutter-md flex items-center justify-between">
          <div>
            <span className="font-label text-label-md text-on-surface-variant">Total Students</span>
            <p className="font-headline text-headline-md text-on-surface tabular-nums mt-0.5">
              {filtered.length}
            </p>
          </div>
          <div className="w-9 h-9 rounded bg-primary-container text-primary flex items-center justify-center">
            <Users className="w-4 h-4" aria-hidden="true" />
          </div>
        </article>
        <article className="bg-surface border border-outline-variant rounded-lg p-gutter-md flex items-center justify-between">
          <div>
            <span className="font-label text-label-md text-on-surface-variant">
              Present / Boarded
            </span>
            <p className="font-headline text-headline-md text-on-success-container tabular-nums mt-0.5">
              {presentCount}
            </p>
          </div>
          <div className="w-9 h-9 rounded bg-success-container text-on-success-container flex items-center justify-center">
            <CheckCircle2 className="w-4 h-4" aria-hidden="true" />
          </div>
        </article>
        <article className="bg-surface border border-outline-variant rounded-lg p-gutter-md flex items-center justify-between">
          <div>
            <span className="font-label text-label-md text-on-surface-variant">Absent</span>
            <p className="font-headline text-headline-md text-on-error-container tabular-nums mt-0.5">
              {absentCount}
            </p>
          </div>
          <div className="w-9 h-9 rounded bg-error-container text-on-error-container flex items-center justify-center">
            <XCircle className="w-4 h-4" aria-hidden="true" />
          </div>
        </article>
      </section>

      {/* C. Filters */}
      <section className="bg-surface border border-outline-variant rounded-lg p-gutter-md">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3 items-end">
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
              className="w-full rounded border border-outline-variant px-3 py-2 text-body-md"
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
              value={dateFilter}
              onChange={(e) => {
                setDateFilter(e.target.value);
                setPage(1);
              }}
              className="w-full rounded border border-outline-variant px-3 py-2 text-body-md"
            />
          </div>
          <div>
            <label
              htmlFor="att-bus"
              className="block font-label text-label-md text-on-surface-variant mb-1"
            >
              Bus Number
            </label>
            <select
              id="att-bus"
              value={busFilter}
              onChange={(e) => {
                setBusFilter(e.target.value);
                setPage(1);
              }}
              className="w-full rounded border border-outline-variant px-3 py-2 text-body-md bg-surface"
            >
              <option value="">All Buses</option>
              {buses.map((b) => (
                <option key={b.id} value={b.number}>
                  {b.number}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label
              htmlFor="att-class"
              className="block font-label text-label-md text-on-surface-variant mb-1"
            >
              Class
            </label>
            <select
              id="att-class"
              value={classFilter}
              onChange={(e) => {
                setClassFilter(e.target.value);
                setPage(1);
              }}
              className="w-full rounded border border-outline-variant px-3 py-2 text-body-md bg-surface"
            >
              <option value="">All Classes</option>
              {['Grade 4', 'Grade 5', 'Grade 6', 'Grade 7', 'Grade 8'].map((g) => (
                <option key={g} value={g}>
                  {g}
                </option>
              ))}
            </select>
          </div>
          <div>
            <button
              type="button"
              onClick={handleReset}
              className="w-full px-4 py-2 rounded bg-surface border border-outline-variant font-label text-label-lg text-on-surface hover:bg-surface-container-low"
            >
              Reset Filters
            </button>
          </div>
        </div>
      </section>

      {/* D. Attendance Table */}
      <section className="bg-surface border border-outline-variant rounded-lg overflow-hidden flex flex-col">
        <div className="overflow-x-auto max-h-[500px] overflow-y-auto">
          <table className="w-full text-left border-collapse min-w-[780px]">
            <thead className="bg-surface-container-low border-b border-outline-variant sticky top-0 z-10">
              <tr>
                <th
                  scope="col"
                  onClick={() => handleSort('adm')}
                  className="px-3 py-3 font-label text-label-md text-on-surface-variant cursor-pointer whitespace-nowrap"
                >
                  Admission No.
                </th>
                <th
                  scope="col"
                  onClick={() => handleSort('name')}
                  className="px-3 py-3 font-label text-label-md text-on-surface-variant cursor-pointer whitespace-nowrap"
                >
                  Student Name
                </th>
                <th
                  scope="col"
                  onClick={() => handleSort('grade')}
                  className="px-3 py-3 font-label text-label-md text-on-surface-variant cursor-pointer whitespace-nowrap"
                >
                  Class
                </th>
                <th
                  scope="col"
                  className="px-3 py-3 font-label text-label-md text-on-surface-variant whitespace-nowrap"
                >
                  Sec
                </th>
                <th
                  scope="col"
                  onClick={() => handleSort('bus')}
                  className="px-3 py-3 font-label text-label-md text-on-surface-variant cursor-pointer whitespace-nowrap"
                >
                  Bus Number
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
            <tbody className="divide-y divide-outline-variant">
              {pageRows.length === 0 ? (
                <tr>
                  <td colSpan={8} className="px-3 py-8 text-center text-body-md text-on-surface-variant">
                    No attendance records match your filters.
                  </td>
                </tr>
              ) : (
                pageRows.map((r) => {
                  const isPresent = r.status === 'Present (Boarded)';
                  const isAbsent = r.status === 'Absent';
                  const badgeCls = isPresent
                    ? 'bg-success-container text-on-success-container'
                    : isAbsent
                      ? 'bg-error-container text-on-error-container'
                      : 'bg-primary-container text-on-primary-container';

                  return (
                    <tr key={r.id} className="hover:bg-surface-container-low transition-colors">
                      <td className="px-3 py-3 font-mono text-mono-sm text-on-surface tabular-nums whitespace-nowrap">
                        {r.adm}
                      </td>
                      <td className="px-3 py-3 font-title text-title-sm text-on-surface">
                        {r.name}
                      </td>
                      <td className="px-3 py-3 font-body text-body-md text-on-surface">
                        {r.grade}
                      </td>
                      <td className="px-3 py-3 font-body text-body-md text-on-surface">
                        {r.section}
                      </td>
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
                        <div className="inline-flex items-center gap-1">
                          <button
                            type="button"
                            onClick={() =>
                              markAttendance(r.studentId, dateFilter, 'Present (Boarded)')
                            }
                            aria-label={`Mark ${r.name} Present`}
                            title="Mark Present"
                            className={`p-1.5 rounded ${
                              isPresent
                                ? 'bg-success-container text-on-success-container'
                                : 'text-on-surface-variant hover:bg-success-container hover:text-on-success-container'
                            }`}
                          >
                            <CheckCircle2 className="w-4 h-4" aria-hidden="true" />
                          </button>
                          <button
                            type="button"
                            onClick={() => markAttendance(r.studentId, dateFilter, 'Absent')}
                            aria-label={`Mark ${r.name} Absent`}
                            title="Mark Absent"
                            className={`p-1.5 rounded ${
                              isAbsent
                                ? 'bg-error-container text-on-error-container'
                                : 'text-on-surface-variant hover:bg-error-container hover:text-on-error-container'
                            }`}
                          >
                            <XCircle className="w-4 h-4" aria-hidden="true" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })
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
              className="px-3 py-1.5 rounded border border-outline-variant bg-surface text-label-md text-on-surface disabled:bg-surface-container disabled:text-on-surface-variant disabled:cursor-not-allowed"
            >
              Previous
            </button>
            <button
              type="button"
              disabled={safePage >= maxPage}
              onClick={() => setPage((p) => Math.min(maxPage, p + 1))}
              className="px-3 py-1.5 rounded border border-outline-variant bg-surface text-label-md text-on-surface disabled:bg-surface-container disabled:text-on-surface-variant disabled:cursor-not-allowed"
            >
              Next
            </button>
          </div>
        </div>
      </section>
    </div>
  );
};
