import React, { useEffect, useMemo, useState } from 'react';
import { Download, Loader2, RotateCcw } from 'lucide-react';
import { CURRENT_TRANSIT_DATE, useTransit } from '../store/TransitContext';
import { exportRowsToExcel } from '../utils/excel';
import { Modal } from './Modal';
import { MultiSelect } from './MultiSelect';

export type ExportEntity = 'students' | 'buses' | 'conductors' | 'attendance' | 'trips';

export interface ExportInitialFilters {
  search?: string;
  buses?: string[];
  classes?: string[];
  sections?: string[];
  stops?: string[];
  statuses?: string[];
  dates?: string[];
  types?: string[];
  routes?: string[];
  conductors?: string[];
  syncStates?: string[];
}

interface ExportModalProps {
  open: boolean;
  entity: ExportEntity | null;
  onClose: () => void;
  initialFilters?: ExportInitialFilters;
}

const ENTITY_TITLES: Record<ExportEntity, { title: string; subtitle: string }> = {
  students: {
    title: 'Export Students to Excel',
    subtitle: 'Select any combination of filters below before generating the spreadsheet.',
  },
  buses: {
    title: 'Export Buses to Excel',
    subtitle: 'Filter vehicles by status, capacity, or search query before downloading.',
  },
  conductors: {
    title: 'Export Conductors to Excel',
    subtitle: 'Filter conductors by assigned bus, account status, or search term.',
  },
  attendance: {
    title: 'Export Attendance to Excel',
    subtitle: 'Filter daily boarding logs by date, bus, class, section, status, or sync state.',
  },
  trips: {
    title: 'Export Trip Records to Excel',
    subtitle: 'Filter trips by status, type, bus, route, conductor, or date before exporting.',
  },
};

export const ExportModal: React.FC<ExportModalProps> = ({
  open,
  entity,
  onClose,
  initialFilters,
}) => {
  const { students, buses, conductors, attendance, trips, routes, addToast } = useTransit();

  const [search, setSearch] = useState('');
  const [busFilters, setBusFilters] = useState<string[]>([]);
  const [classFilters, setClassFilters] = useState<string[]>([]);
  const [sectionFilters, setSectionFilters] = useState<string[]>([]);
  const [stopFilters, setStopFilters] = useState<string[]>([]);
  const [statusFilters, setStatusFilters] = useState<string[]>([]);
  const [dateFilters, setDateFilters] = useState<string[]>([]);
  const [typeFilters, setTypeFilters] = useState<string[]>([]);
  const [routeFilters, setRouteFilters] = useState<string[]>([]);
  const [conductorFilters, setConductorFilters] = useState<string[]>([]);
  const [syncFilters, setSyncFilters] = useState<string[]>([]);
  const [minCapacity, setMinCapacity] = useState('');
  const [isExporting, setIsExporting] = useState(false);

  useEffect(() => {
    if (!open || !entity) return;
    setSearch(initialFilters?.search ?? '');
    setBusFilters(initialFilters?.buses ?? []);
    setClassFilters(initialFilters?.classes ?? []);
    setSectionFilters(initialFilters?.sections ?? []);
    setStopFilters(initialFilters?.stops ?? []);
    setStatusFilters(initialFilters?.statuses ?? []);
    setDateFilters(initialFilters?.dates ?? []);
    setTypeFilters(initialFilters?.types ?? []);
    setRouteFilters(initialFilters?.routes ?? []);
    setConductorFilters(initialFilters?.conductors ?? []);
    setSyncFilters(initialFilters?.syncStates ?? []);
    setMinCapacity('');
  }, [open, entity, initialFilters]);

  const resetAll = () => {
    setSearch('');
    setBusFilters([]);
    setClassFilters([]);
    setSectionFilters([]);
    setStopFilters([]);
    setStatusFilters([]);
    setDateFilters([]);
    setTypeFilters([]);
    setRouteFilters([]);
    setConductorFilters([]);
    setSyncFilters([]);
    setMinCapacity('');
  };

  // Option lists derived from live state
  const studentBusOptions = useMemo(
    () => Array.from(new Set([...buses.map((b) => b.number), 'Unassigned'])),
    [buses]
  );
  const classOptions = useMemo(
    () =>
      Array.from(
        new Set(['Grade 4', 'Grade 5', 'Grade 6', 'Grade 7', 'Grade 8', ...students.map((s) => s.grade)])
      ),
    [students]
  );
  const sectionOptions = useMemo(
    () => Array.from(new Set(['A', 'B', 'C', ...students.map((s) => s.section)])).sort(),
    [students]
  );
  const stopOptions = useMemo(
    () => Array.from(new Set(students.map((s) => s.stop).filter(Boolean))).sort(),
    [students]
  );
  const attendanceDateOptions = useMemo(
    () => Array.from(new Set([CURRENT_TRANSIT_DATE, ...attendance.map((a) => a.date)])).sort(),
    [attendance]
  );
  const tripDateOptions = useMemo(
    () => Array.from(new Set([CURRENT_TRANSIT_DATE, ...trips.map((t) => t.date)])).sort(),
    [trips]
  );
  const routeNameOptions = useMemo(
    () => Array.from(new Set([...routes.map((r) => r.name), ...trips.map((t) => t.route)])),
    [routes, trips]
  );
  const conductorNameOptions = useMemo(
    () => Array.from(new Set([...conductors.map((c) => c.name), ...trips.map((t) => t.conductor)])),
    [conductors, trips]
  );

  // Filtered datasets per entity
  const filteredStudents = useMemo(() => {
    const q = search.trim().toLowerCase();
    return students.filter((s) => {
      const matchQ =
        !q ||
        s.name.toLowerCase().includes(q) ||
        s.adm.toLowerCase().includes(q) ||
        s.parent.toLowerCase().includes(q) ||
        s.stop.toLowerCase().includes(q);
      const matchBus = busFilters.length === 0 || busFilters.includes(s.bus);
      const matchClass = classFilters.length === 0 || classFilters.includes(s.grade);
      const matchSec =
        sectionFilters.length === 0 ||
        sectionFilters.some((sec) => sec.toUpperCase() === s.section.toUpperCase());
      const matchStop = stopFilters.length === 0 || stopFilters.includes(s.stop);
      return matchQ && matchBus && matchClass && matchSec && matchStop;
    });
  }, [students, search, busFilters, classFilters, sectionFilters, stopFilters]);

  const filteredBuses = useMemo(() => {
    const q = search.trim().toLowerCase();
    const minCap = minCapacity ? Number(minCapacity) : 0;
    return buses.filter((b) => {
      const matchQ =
        !q || b.number.toLowerCase().includes(q) || b.reg.toLowerCase().includes(q);
      const matchStatus = statusFilters.length === 0 || statusFilters.includes(b.status);
      const matchCap = !minCap || b.capacity >= minCap;
      return matchQ && matchStatus && matchCap;
    });
  }, [buses, search, statusFilters, minCapacity]);

  const filteredConductors = useMemo(() => {
    const q = search.trim().toLowerCase();
    return conductors.filter((c) => {
      const matchQ =
        !q ||
        c.name.toLowerCase().includes(q) ||
        c.id.toLowerCase().includes(q) ||
        c.phone.toLowerCase().includes(q);
      const matchBus = busFilters.length === 0 || busFilters.includes(c.bus);
      const matchStatus = statusFilters.length === 0 || statusFilters.includes(c.status);
      return matchQ && matchBus && matchStatus;
    });
  }, [conductors, search, busFilters, statusFilters]);

  const filteredAttendance = useMemo(() => {
    const q = search.trim().toLowerCase();
    return attendance.filter((a) => {
      const matchQ =
        !q || a.name.toLowerCase().includes(q) || a.adm.toLowerCase().includes(q);
      const matchDate = dateFilters.length === 0 || dateFilters.includes(a.date);
      const matchBus = busFilters.length === 0 || busFilters.includes(a.bus);
      const matchClass = classFilters.length === 0 || classFilters.includes(a.grade);
      const matchSec =
        sectionFilters.length === 0 ||
        sectionFilters.some((sec) => sec.toUpperCase() === a.section.toUpperCase());
      const matchStatus = statusFilters.length === 0 || statusFilters.includes(a.status);
      const syncLabel = a.synced ? 'Synced' : 'Queued Offline';
      const matchSync = syncFilters.length === 0 || syncFilters.includes(syncLabel);
      return (
        matchQ &&
        matchDate &&
        matchBus &&
        matchClass &&
        matchSec &&
        matchStatus &&
        matchSync
      );
    });
  }, [attendance, search, dateFilters, busFilters, classFilters, sectionFilters, statusFilters, syncFilters]);

  const filteredTrips = useMemo(() => {
    const q = search.trim().toLowerCase();
    return trips.filter((t) => {
      const matchQ =
        !q ||
        t.name.toLowerCase().includes(q) ||
        t.id.toLowerCase().includes(q) ||
        t.route.toLowerCase().includes(q);
      const matchStatus = statusFilters.length === 0 || statusFilters.includes(t.status);
      const matchType = typeFilters.length === 0 || typeFilters.includes(t.type);
      const matchBus = busFilters.length === 0 || busFilters.includes(t.bus);
      const matchRoute = routeFilters.length === 0 || routeFilters.includes(t.route);
      const matchConductor =
        conductorFilters.length === 0 || conductorFilters.includes(t.conductor);
      const matchDate = dateFilters.length === 0 || dateFilters.includes(t.date);
      return (
        matchQ &&
        matchStatus &&
        matchType &&
        matchBus &&
        matchRoute &&
        matchConductor &&
        matchDate
      );
    });
  }, [trips, search, statusFilters, typeFilters, busFilters, routeFilters, conductorFilters, dateFilters]);

  const matchingCount = useMemo(() => {
    if (entity === 'students') return filteredStudents.length;
    if (entity === 'buses') return filteredBuses.length;
    if (entity === 'conductors') return filteredConductors.length;
    if (entity === 'attendance') return filteredAttendance.length;
    if (entity === 'trips') return filteredTrips.length;
    return 0;
  }, [
    entity,
    filteredStudents.length,
    filteredBuses.length,
    filteredConductors.length,
    filteredAttendance.length,
    filteredTrips.length,
  ]);

  const handleExport = async () => {
    if (!entity || matchingCount === 0 || isExporting) return;
    setIsExporting(true);

    try {
      if (entity === 'students') {
        await exportRowsToExcel(
          'oakridge_students.xlsx',
          'Students',
          filteredStudents.map((s) => ({
            'Admission Number': s.adm,
            'Student Name': s.name,
            Class: s.grade.replace(/^Grade\s+/i, ''),
            Section: s.section,
            'Assigned Bus': s.bus,
            'Assigned Stop': s.stop,
            Parent: s.parent,
            Phone: s.phone,
          }))
        );
        addToast(`Exported ${filteredStudents.length} Student record(s)`);
      } else if (entity === 'buses') {
        await exportRowsToExcel(
          'oakridge_buses.xlsx',
          'Buses',
          filteredBuses.map((b) => ({
            'Bus ID': b.id,
            'Bus Number': b.number,
            Registration: b.reg,
            Capacity: b.capacity,
            Status: b.status,
            ETA: b.etaMinutes !== null ? `${b.etaMinutes} min` : '—',
          }))
        );
        addToast(`Exported ${filteredBuses.length} Bus record(s)`);
      } else if (entity === 'conductors') {
        await exportRowsToExcel(
          'oakridge_conductors.xlsx',
          'Conductors',
          filteredConductors.map((c) => ({
            'Conductor ID': c.id,
            Name: c.name,
            Phone: c.phone,
            'Assigned Bus': c.bus,
            Status: c.status,
          }))
        );
        addToast(`Exported ${filteredConductors.length} Conductor record(s)`);
      } else if (entity === 'attendance') {
        await exportRowsToExcel(
          'oakridge_attendance.xlsx',
          'Attendance',
          filteredAttendance.map((a) => ({
            Date: a.date,
            'Admission No.': a.adm,
            Name: a.name,
            Class: a.grade.replace(/^Grade\s+/i, ''),
            Section: a.section,
            Bus: a.bus,
            Status: a.status,
            'Boarding Time': a.time,
            Sync: a.synced ? 'Synced' : 'Queued Offline',
          }))
        );
        addToast(`Exported ${filteredAttendance.length} Attendance record(s)`);
      } else if (entity === 'trips') {
        await exportRowsToExcel(
          'oakridge_trips.xlsx',
          'Trips',
          filteredTrips.map((t) => ({
            'Trip ID': t.id,
            'Trip Name': t.name,
            Type: t.type,
            Route: t.route,
            Bus: t.bus,
            Conductor: t.conductor,
            Status: t.status,
            Time: t.scheduledTime,
            Date: t.date,
          }))
        );
        addToast(`Exported ${filteredTrips.length} Trip record(s)`);
      }
      onClose();
    } catch {
      addToast('Failed to export Excel spreadsheet.', 'error');
    } finally {
      setIsExporting(false);
    }
  };

  if (!entity) return null;
  const meta = ENTITY_TITLES[entity];

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={meta.title}
      subtitle={meta.subtitle}
      maxWidthClass="max-w-2xl"
      footer={
        <div className="w-full flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <span className="text-body-sm text-on-surface-variant tabular-nums">
              Matching records: <strong className="text-on-surface">{matchingCount}</strong>
            </span>
            <button
              type="button"
              onClick={resetAll}
              className="inline-flex items-center gap-1 text-label-md text-primary hover:underline"
            >
              <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Reset Export Filters</span>
            </button>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded bg-surface border border-outline-variant font-label text-label-lg text-on-surface hover:bg-surface-container-low active:scale-[0.97] transition-[background-color,transform] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
            >
              Cancel
            </button>
            <button
              type="button"
              disabled={matchingCount === 0 || isExporting}
              onClick={handleExport}
              className="inline-flex items-center gap-2 px-4 py-2 rounded bg-primary text-on-primary font-label text-label-lg hover:bg-primary-navy active:scale-[0.97] transition-[background-color,transform] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary disabled:opacity-50 disabled:pointer-events-none"
            >
              {isExporting ? (
                <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />
              ) : (
                <Download className="w-4 h-4" aria-hidden="true" />
              )}
              <span>{isExporting ? 'Exporting...' : `Export Excel (${matchingCount})`}</span>
            </button>
          </div>
        </div>
      }
    >
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div className="sm:col-span-2">
          <label className="block font-label text-label-md text-on-surface-variant mb-1">
            Search Keyword
          </label>
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder={
              entity === 'students'
                ? 'Name, Admission No., Stop, or Parent...'
                : entity === 'buses'
                  ? 'Bus number or registration...'
                  : entity === 'conductors'
                    ? 'Conductor name, ID, or phone...'
                    : entity === 'attendance'
                      ? 'Student name or Admission No...'
                      : 'Trip name, ID, or route...'
            }
            className="w-full rounded border border-outline-variant px-3 py-2 text-body-sm transition-colors focus:border-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
          />
        </div>

        {entity === 'students' && (
          <>
            <div>
              <label className="block font-label text-label-md text-on-surface-variant mb-1">
                Bus Number
              </label>
              <MultiSelect
                options={studentBusOptions}
                selected={busFilters}
                onChange={setBusFilters}
                placeholder="All Buses"
              />
            </div>
            <div>
              <label className="block font-label text-label-md text-on-surface-variant mb-1">
                Class
              </label>
              <MultiSelect
                options={classOptions.map((c) => ({
                  value: c,
                  label: c.replace(/^Grade\s+/i, 'Class '),
                }))}
                selected={classFilters}
                onChange={setClassFilters}
                placeholder="All Classes"
              />
            </div>
            <div>
              <label className="block font-label text-label-md text-on-surface-variant mb-1">
                Section
              </label>
              <MultiSelect
                options={sectionOptions.map((s) => ({ value: s, label: `Section ${s}` }))}
                selected={sectionFilters}
                onChange={setSectionFilters}
                placeholder="All Sections"
              />
            </div>
            <div>
              <label className="block font-label text-label-md text-on-surface-variant mb-1">
                Assigned Stop
              </label>
              <MultiSelect
                options={stopOptions}
                selected={stopFilters}
                onChange={setStopFilters}
                placeholder="All Stops"
              />
            </div>
          </>
        )}

        {entity === 'buses' && (
          <>
            <div>
              <label className="block font-label text-label-md text-on-surface-variant mb-1">
                Fleet Status
              </label>
              <MultiSelect
                options={['Online', 'Inactive', 'Offline']}
                selected={statusFilters}
                onChange={setStatusFilters}
                placeholder="All Statuses"
              />
            </div>
            <div>
              <label className="block font-label text-label-md text-on-surface-variant mb-1">
                Minimum Seat Capacity
              </label>
              <input
                type="number"
                min={0}
                max={100}
                value={minCapacity}
                onChange={(e) => setMinCapacity(e.target.value)}
                placeholder="Any capacity"
                className="w-full rounded border border-outline-variant px-3 py-2 text-body-sm transition-colors focus:border-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
              />
            </div>
          </>
        )}

        {entity === 'conductors' && (
          <>
            <div>
              <label className="block font-label text-label-md text-on-surface-variant mb-1">
                Assigned Bus
              </label>
              <MultiSelect
                options={studentBusOptions}
                selected={busFilters}
                onChange={setBusFilters}
                placeholder="All Buses"
              />
            </div>
            <div>
              <label className="block font-label text-label-md text-on-surface-variant mb-1">
                Account Status
              </label>
              <MultiSelect
                options={['Active', 'Disabled']}
                selected={statusFilters}
                onChange={setStatusFilters}
                placeholder="All Statuses"
              />
            </div>
          </>
        )}

        {entity === 'attendance' && (
          <>
            <div>
              <label className="block font-label text-label-md text-on-surface-variant mb-1">
                Date(s)
              </label>
              <MultiSelect
                options={attendanceDateOptions}
                selected={dateFilters}
                onChange={setDateFilters}
                placeholder="All Dates"
              />
            </div>
            <div>
              <label className="block font-label text-label-md text-on-surface-variant mb-1">
                Bus Number
              </label>
              <MultiSelect
                options={buses.map((b) => b.number)}
                selected={busFilters}
                onChange={setBusFilters}
                placeholder="All Buses"
              />
            </div>
            <div>
              <label className="block font-label text-label-md text-on-surface-variant mb-1">
                Class
              </label>
              <MultiSelect
                options={classOptions.map((c) => ({
                  value: c,
                  label: c.replace(/^Grade\s+/i, 'Class '),
                }))}
                selected={classFilters}
                onChange={setClassFilters}
                placeholder="All Classes"
              />
            </div>
            <div>
              <label className="block font-label text-label-md text-on-surface-variant mb-1">
                Section
              </label>
              <MultiSelect
                options={sectionOptions.map((s) => ({ value: s, label: `Section ${s}` }))}
                selected={sectionFilters}
                onChange={setSectionFilters}
                placeholder="All Sections"
              />
            </div>
            <div>
              <label className="block font-label text-label-md text-on-surface-variant mb-1">
                Attendance Status
              </label>
              <MultiSelect
                options={['Present (Boarded)', 'Yet to Board', 'Absent']}
                selected={statusFilters}
                onChange={setStatusFilters}
                placeholder="All Statuses"
              />
            </div>
            <div>
              <label className="block font-label text-label-md text-on-surface-variant mb-1">
                Sync Status
              </label>
              <MultiSelect
                options={['Synced', 'Queued Offline']}
                selected={syncFilters}
                onChange={setSyncFilters}
                placeholder="All Sync States"
              />
            </div>
          </>
        )}

        {entity === 'trips' && (
          <>
            <div>
              <label className="block font-label text-label-md text-on-surface-variant mb-1">
                Trip Status
              </label>
              <MultiSelect
                options={['Active', 'Inactive']}
                selected={statusFilters}
                onChange={setStatusFilters}
                placeholder="All Statuses"
              />
            </div>
            <div>
              <label className="block font-label text-label-md text-on-surface-variant mb-1">
                Trip Type
              </label>
              <MultiSelect
                options={['Pickup', 'Drop']}
                selected={typeFilters}
                onChange={setTypeFilters}
                placeholder="All Types"
              />
            </div>
            <div>
              <label className="block font-label text-label-md text-on-surface-variant mb-1">
                Bus Number
              </label>
              <MultiSelect
                options={buses.map((b) => b.number)}
                selected={busFilters}
                onChange={setBusFilters}
                placeholder="All Buses"
              />
            </div>
            <div>
              <label className="block font-label text-label-md text-on-surface-variant mb-1">
                Conductor
              </label>
              <MultiSelect
                options={conductorNameOptions}
                selected={conductorFilters}
                onChange={setConductorFilters}
                placeholder="All Conductors"
              />
            </div>
            <div>
              <label className="block font-label text-label-md text-on-surface-variant mb-1">
                Route
              </label>
              <MultiSelect
                options={routeNameOptions}
                selected={routeFilters}
                onChange={setRouteFilters}
                placeholder="All Routes"
              />
            </div>
            <div>
              <label className="block font-label text-label-md text-on-surface-variant mb-1">
                Trip Date(s)
              </label>
              <MultiSelect
                options={tripDateOptions}
                selected={dateFilters}
                onChange={setDateFilters}
                placeholder="All Dates"
              />
            </div>
          </>
        )}
      </div>
    </Modal>
  );
};
