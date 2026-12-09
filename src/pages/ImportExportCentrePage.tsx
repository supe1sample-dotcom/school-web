import React, { useState } from 'react';
import { FileSpreadsheet } from 'lucide-react';
import { Modal } from '../components/Modal';
import { useTransit } from '../store/TransitContext';
import { exportRowsToExcel, parseSpreadsheetFile } from '../utils/excel';

export const ImportExportCentrePage: React.FC = () => {
  const {
    students,
    buses,
    conductors,
    attendance,
    trips,
    saveBus,
    saveConductor,
    navigate,
    addToast,
  } = useTransit();

  const [importEntity, setImportEntity] = useState<'Buses' | 'Conductors' | null>(null);
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [parsedRows, setParsedRows] = useState<Record<string, string>[]>([]);

  const downloadStudentsTemplate = () => {
    exportRowsToExcel('students_import_template.xlsx', 'StudentsTemplate', [
      {
        'Admission Number': 'ADM-2026-150',
        'Student Name': 'Liam Carter',
        Class: 'Grade 5',
        Section: 'B',
        'Assigned Bus': 'Bus 02',
        'Assigned Stop': 'Maple Grove Stop B',
        Parent: 'Claire Carter',
        Phone: '+1 555-0190',
      },
    ]);
    addToast('Downloaded Students import template (.xlsx)');
  };

  const downloadBusesTemplate = () => {
    exportRowsToExcel('buses_import_template.xlsx', 'BusesTemplate', [
      {
        'Bus Number': 'Bus 09',
        'Registration Number': 'KA-01-SB-9012',
        'Device ID': 'BUS-APP-DEV-09',
        Capacity: 40,
      },
    ]);
    addToast('Downloaded Buses import template (.xlsx)');
  };

  const downloadConductorsTemplate = () => {
    exportRowsToExcel('conductors_import_template.xlsx', 'ConductorsTemplate', [
      {
        'Full Name': 'Nina Patel',
        Phone: '+1 555-0299',
        'Assigned Bus': 'Bus 06',
      },
    ]);
    addToast('Downloaded Conductors import template (.xlsx)');
  };

  const exportStudents = () => {
    exportRowsToExcel(
      'oakridge_students.xlsx',
      'Students',
      students.map((s) => ({
        'Admission Number': s.adm,
        'Student Name': s.name,
        Class: s.grade,
        Section: s.section,
        'Assigned Bus': s.bus,
        'Assigned Stop': s.stop,
        Parent: s.parent,
        Phone: s.phone,
      }))
    );
    addToast(`Exported ${students.length} Student records`);
  };

  const exportBuses = () => {
    exportRowsToExcel(
      'oakridge_buses.xlsx',
      'Buses',
      buses.map((b) => ({
        'Bus ID': b.id,
        'Bus Number': b.number,
        Registration: b.reg,
        Device: b.device,
        Capacity: b.capacity,
        Status: b.status,
      }))
    );
    addToast(`Exported ${buses.length} Bus records`);
  };

  const exportConductors = () => {
    exportRowsToExcel(
      'oakridge_conductors.xlsx',
      'Conductors',
      conductors.map((c) => ({
        'Conductor ID': c.id,
        Name: c.name,
        Phone: c.phone,
        'Assigned Bus': c.bus,
        Status: c.status,
      }))
    );
    addToast(`Exported ${conductors.length} Conductor records`);
  };

  const exportAttendance = () => {
    exportRowsToExcel(
      'oakridge_attendance.xlsx',
      'Attendance',
      attendance.map((a) => ({
        Date: a.date,
        'Admission No.': a.adm,
        Name: a.name,
        Class: a.grade,
        Section: a.section,
        Bus: a.bus,
        Status: a.status,
        'Boarding Time': a.time,
      }))
    );
    addToast(`Exported ${attendance.length} Attendance records`);
  };

  const exportTrips = () => {
    exportRowsToExcel(
      'oakridge_trips.xlsx',
      'Trips',
      trips.map((t) => ({
        'Trip ID': t.id,
        'Trip Name': t.name,
        Type: t.type,
        Route: t.route,
        Bus: t.bus,
        Conductor: t.conductor,
        Status: t.status,
        Date: t.date,
      }))
    );
    addToast(`Exported ${trips.length} Trip records`);
  };

  const handleFilePick = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setSelectedFile(file);
    try {
      const rows = await parseSpreadsheetFile(file);
      setParsedRows(rows);
    } catch {
      addToast('Failed to parse file. Please upload a valid .xlsx or .csv file.', 'error');
    }
  };

  const handleConfirmEntityImport = () => {
    if (!importEntity || parsedRows.length === 0) return;
    let added = 0;
    if (importEntity === 'Buses') {
      parsedRows.forEach((r) => {
        const rawStatus = r['Status'] || r['status'];
        const status =
          rawStatus === 'Online' || rawStatus === 'Offline' ? rawStatus : 'Inactive';
        const res = saveBus({
          number: r['Bus Number'] || r['number'] || '',
          reg: r['Registration Number'] || r['Registration'] || r['reg'] || '',
          device: r['Device ID'] || r['Device'] || r['device'] || 'BUS-APP-DEV-NEW',
          capacity: Number(r['Capacity'] || r['capacity'] || 36),
          status,
        });
        if (res.ok) added += 1;
      });
    } else if (importEntity === 'Conductors') {
      parsedRows.forEach((r) => {
        const res = saveConductor({
          name: r['Full Name'] || r['Name'] || r['name'] || '',
          phone: r['Phone'] || r['phone'] || '',
          bus: r['Assigned Bus'] || r['bus'] || 'Unassigned',
        });
        if (res.ok) added += 1;
      });
    }
    addToast(`Imported ${added} ${importEntity.toLowerCase()} record(s)`);
    setImportEntity(null);
    setSelectedFile(null);
    setParsedRows([]);
  };

  return (
    <div className="p-gutter-md lg:p-gutter-lg flex flex-col gap-section max-w-6xl w-full mx-auto">
      <div>
        <h1 className="font-headline text-headline-lg text-on-surface">
          Import &amp; Export Centre
        </h1>
        <p className="font-body text-body-md text-on-surface-variant mt-1">
          Centralized Excel/CSV bulk operations for Students, Buses, Conductors, Attendance, and
          Trip records.
        </p>
      </div>

      <section className="bg-surface border border-outline-variant rounded-lg overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse min-w-[780px]">
            <thead className="bg-surface-container-low border-b border-outline-variant">
              <tr>
                <th className="px-gutter-lg py-3.5 font-label text-label-md text-on-surface-variant">
                  Data Module
                </th>
                <th className="px-gutter-lg py-3.5 font-label text-label-md text-on-surface-variant">
                  Records
                </th>
                <th className="px-gutter-lg py-3.5 font-label text-label-md text-on-surface-variant">
                  Import (Excel / CSV)
                </th>
                <th className="px-gutter-lg py-3.5 font-label text-label-md text-on-surface-variant">
                  Export (Excel / CSV)
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-outline-variant">
              <tr className="hover:bg-surface-container-low">
                <td className="px-gutter-lg py-4">
                  <p className="font-title text-title-sm">Students</p>
                  <p className="text-body-sm text-on-surface-variant">
                    Roster, bus &amp; stop assignments, parent contacts
                  </p>
                </td>
                <td className="px-gutter-lg py-4 font-mono text-mono-sm tabular-nums">
                  {students.length}
                </td>
                <td className="px-gutter-lg py-4">
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => navigate('import-export-excel')}
                      className="px-3 py-1.5 rounded bg-primary text-on-primary font-label text-label-md"
                    >
                      Import
                    </button>
                    <button
                      type="button"
                      onClick={downloadStudentsTemplate}
                      className="px-3 py-1.5 rounded bg-surface border border-outline-variant font-label text-label-md"
                    >
                      Template
                    </button>
                  </div>
                </td>
                <td className="px-gutter-lg py-4">
                  <button
                    type="button"
                    onClick={exportStudents}
                    className="px-3 py-1.5 rounded bg-secondary text-on-secondary font-label text-label-md"
                  >
                    Export Excel/CSV
                  </button>
                </td>
              </tr>

              <tr className="hover:bg-surface-container-low">
                <td className="px-gutter-lg py-4">
                  <p className="font-title text-title-sm">Buses</p>
                  <p className="text-body-sm text-on-surface-variant">
                    Vehicle numbers, registration, capacity, devices
                  </p>
                </td>
                <td className="px-gutter-lg py-4 font-mono text-mono-sm tabular-nums">
                  {buses.length}
                </td>
                <td className="px-gutter-lg py-4">
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        setSelectedFile(null);
                        setParsedRows([]);
                        setImportEntity('Buses');
                      }}
                      className="px-3 py-1.5 rounded bg-primary text-on-primary font-label text-label-md"
                    >
                      Import
                    </button>
                    <button
                      type="button"
                      onClick={downloadBusesTemplate}
                      className="px-3 py-1.5 rounded bg-surface border border-outline-variant font-label text-label-md"
                    >
                      Template
                    </button>
                  </div>
                </td>
                <td className="px-gutter-lg py-4">
                  <button
                    type="button"
                    onClick={exportBuses}
                    className="px-3 py-1.5 rounded bg-secondary text-on-secondary font-label text-label-md"
                  >
                    Export Excel/CSV
                  </button>
                </td>
              </tr>

              <tr className="hover:bg-surface-container-low">
                <td className="px-gutter-lg py-4">
                  <p className="font-title text-title-sm">Conductors</p>
                  <p className="text-body-sm text-on-surface-variant">
                    Conductor profiles, phone numbers, bus links
                  </p>
                </td>
                <td className="px-gutter-lg py-4 font-mono text-mono-sm tabular-nums">
                  {conductors.length}
                </td>
                <td className="px-gutter-lg py-4">
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        setSelectedFile(null);
                        setParsedRows([]);
                        setImportEntity('Conductors');
                      }}
                      className="px-3 py-1.5 rounded bg-primary text-on-primary font-label text-label-md"
                    >
                      Import
                    </button>
                    <button
                      type="button"
                      onClick={downloadConductorsTemplate}
                      className="px-3 py-1.5 rounded bg-surface border border-outline-variant font-label text-label-md"
                    >
                      Template
                    </button>
                  </div>
                </td>
                <td className="px-gutter-lg py-4">
                  <button
                    type="button"
                    onClick={exportConductors}
                    className="px-3 py-1.5 rounded bg-secondary text-on-secondary font-label text-label-md"
                  >
                    Export Excel/CSV
                  </button>
                </td>
              </tr>

              <tr className="hover:bg-surface-container-low">
                <td className="px-gutter-lg py-4">
                  <p className="font-title text-title-sm">Attendance</p>
                  <p className="text-body-sm text-on-surface-variant">
                    Daily pickup &amp; drop boarding logs
                  </p>
                </td>
                <td className="px-gutter-lg py-4 font-mono text-mono-sm tabular-nums">
                  {attendance.length}
                </td>
                <td className="px-gutter-lg py-4">
                  <span className="text-body-sm text-on-surface-variant">Synced from Bus App</span>
                </td>
                <td className="px-gutter-lg py-4">
                  <button
                    type="button"
                    onClick={exportAttendance}
                    className="px-3 py-1.5 rounded bg-secondary text-on-secondary font-label text-label-md"
                  >
                    Export Excel/CSV
                  </button>
                </td>
              </tr>

              <tr className="hover:bg-surface-container-low">
                <td className="px-gutter-lg py-4">
                  <p className="font-title text-title-sm">Trip Records</p>
                  <p className="text-body-sm text-on-surface-variant">
                    Scheduled, active, and completed trip logs
                  </p>
                </td>
                <td className="px-gutter-lg py-4 font-mono text-mono-sm tabular-nums">
                  {trips.length}
                </td>
                <td className="px-gutter-lg py-4">
                  <span className="text-body-sm text-on-surface-variant">Scheduled via Trips</span>
                </td>
                <td className="px-gutter-lg py-4">
                  <button
                    type="button"
                    onClick={exportTrips}
                    className="px-3 py-1.5 rounded bg-secondary text-on-secondary font-label text-label-md"
                  >
                    Export Excel/CSV
                  </button>
                </td>
              </tr>
            </tbody>
          </table>
        </div>
      </section>

      {/* Generic Importer Modal for Buses / Conductors */}
      <Modal
        open={Boolean(importEntity)}
        onClose={() => setImportEntity(null)}
        title={`Import ${importEntity ?? ''} from Excel / CSV`}
        subtitle="Upload an .xlsx, .xls, or .csv file matching the module template."
        footer={
          <>
            <button
              type="button"
              onClick={() => setImportEntity(null)}
              className="px-4 py-2 rounded bg-surface border border-outline-variant font-label text-label-lg"
            >
              Cancel
            </button>
            <button
              type="button"
              disabled={parsedRows.length === 0}
              onClick={handleConfirmEntityImport}
              className="px-4 py-2 rounded bg-primary text-on-primary font-label text-label-lg disabled:opacity-50"
            >
              Import {parsedRows.length > 0 ? `(${parsedRows.length})` : ''}
            </button>
          </>
        }
      >
        <div className="flex flex-col gap-4">
          <label className="border-2 border-dashed border-outline rounded-lg p-6 text-center cursor-pointer hover:border-primary transition-colors">
            <FileSpreadsheet className="w-8 h-8 text-primary mx-auto mb-2" aria-hidden="true" />
            <p className="font-title text-title-sm text-on-surface">
              Choose Excel or CSV file
            </p>
            <p className="font-body text-body-sm text-on-surface-variant mt-1">
              {selectedFile ? selectedFile.name : 'No file selected'}
            </p>
            <input
              type="file"
              accept=".xlsx,.xls,.csv"
              className="hidden"
              onChange={handleFilePick}
            />
          </label>
          {parsedRows.length > 0 && (
            <p className="text-body-sm text-on-surface-variant">
              Parsed <strong>{parsedRows.length}</strong> row(s) ready for import.
            </p>
          )}
        </div>
      </Modal>
    </div>
  );
};
