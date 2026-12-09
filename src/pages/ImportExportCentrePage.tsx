import React, { useState } from 'react';
import { FileSpreadsheet, Loader2 } from 'lucide-react';
import { ExportEntity, ExportModal } from '../components/ExportModal';
import { Modal } from '../components/Modal';
import { isFeaturePermissionActive } from '../store/featurePolicies';
import { useTransit } from '../store/TransitContext';
import { exportRowsToExcel, parseSpreadsheetFile } from '../utils/excel';

export const ImportExportCentrePage: React.FC = () => {
  const {
    students,
    buses,
    conductors,
    attendance,
    trips,
    featurePolicies,
    saveBus,
    saveConductor,
    navigate,
    addToast,
  } = useTransit();

  const reportsEnabled = isFeaturePermissionActive(
    featurePolicies,
    'schoolDashboard',
    'reports',
    'schoolDashboard'
  );

  const [importEntity, setImportEntity] = useState<'Buses' | 'Conductors' | null>(null);
  const [exportEntity, setExportEntity] = useState<ExportEntity | null>(null);
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [parsedRows, setParsedRows] = useState<Record<string, string>[]>([]);
  const [downloadingTemplate, setDownloadingTemplate] = useState<
    'students' | 'buses' | 'conductors' | null
  >(null);
  const [isParsingFile, setIsParsingFile] = useState(false);
  const [isImporting, setIsImporting] = useState(false);

  const downloadStudentsTemplate = async () => {
    if (downloadingTemplate) return;
    setDownloadingTemplate('students');
    try {
      await exportRowsToExcel('students_import_template.xlsx', 'StudentsTemplate', [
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
    } catch {
      addToast('Failed to generate Students template', 'error');
    } finally {
      setDownloadingTemplate(null);
    }
  };

  const downloadBusesTemplate = async () => {
    if (downloadingTemplate) return;
    setDownloadingTemplate('buses');
    try {
      await exportRowsToExcel('buses_import_template.xlsx', 'BusesTemplate', [
        {
          'Bus Number': 'Bus 09',
          'Registration Number': 'KA-01-SB-9012',
          Capacity: 40,
        },
      ]);
      addToast('Downloaded Buses import template (.xlsx)');
    } catch {
      addToast('Failed to generate Buses template', 'error');
    } finally {
      setDownloadingTemplate(null);
    }
  };

  const downloadConductorsTemplate = async () => {
    if (downloadingTemplate) return;
    setDownloadingTemplate('conductors');
    try {
      await exportRowsToExcel('conductors_import_template.xlsx', 'ConductorsTemplate', [
        {
          'Full Name': 'Nina Patel',
          Phone: '+1 555-0299',
          'Assigned Bus': 'Bus 06',
        },
      ]);
      addToast('Downloaded Conductors import template (.xlsx)');
    } catch {
      addToast('Failed to generate Conductors template', 'error');
    } finally {
      setDownloadingTemplate(null);
    }
  };

  const handleFilePick = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setSelectedFile(file);
    setIsParsingFile(true);
    try {
      const rows = await parseSpreadsheetFile(file);
      setParsedRows(rows);
    } catch {
      addToast('Failed to parse file. Please upload a valid .xlsx or .csv file.', 'error');
    } finally {
      setIsParsingFile(false);
    }
  };

  const handleConfirmEntityImport = () => {
    if (!importEntity || parsedRows.length === 0 || isImporting) return;
    setIsImporting(true);
    let added = 0;
    if (importEntity === 'Buses') {
      parsedRows.forEach((r) => {
        const rawStatus = r['Status'] || r['status'];
        const status =
          rawStatus === 'Online' || rawStatus === 'Offline' ? rawStatus : 'Inactive';
        const res = saveBus({
          number: r['Bus Number'] || r['number'] || '',
          reg: r['Registration Number'] || r['Registration'] || r['reg'] || '',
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
    setIsImporting(false);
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
        <div className="overflow-auto max-h-[65vh]">
          <table className="w-full text-left border-collapse min-w-[780px]">
            <thead className="sticky top-0 z-10 bg-surface-container-low border-b border-outline-variant shadow-[inset_0_-1px_0_var(--color-outline-variant)]">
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
              <tr className="table-row-hover hover:bg-surface-container-low transition-colors">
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
                      className="px-3 py-1.5 rounded bg-primary text-on-primary hover:bg-primary-navy font-label text-label-md active:scale-[0.97] transition-[background-color,transform] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
                    >
                      Import
                    </button>
                    <button
                      type="button"
                      disabled={downloadingTemplate !== null}
                      onClick={downloadStudentsTemplate}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded bg-surface border border-outline-variant hover:bg-surface-container-low hover:border-outline font-label text-label-md active:scale-[0.97] transition-[background-color,border-color,transform] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary disabled:opacity-60"
                    >
                      {downloadingTemplate === 'students' && (
                        <Loader2 className="w-3.5 h-3.5 animate-spin" aria-hidden="true" />
                      )}
                      <span>Template</span>
                    </button>
                  </div>
                </td>
                <td className="px-gutter-lg py-4">
                  <button
                    type="button"
                    disabled={!reportsEnabled}
                    title={
                      reportsEnabled
                        ? 'Configure and export Excel or CSV report'
                        : 'Reports & Filtered Exports are disabled in Feature Management'
                    }
                    onClick={() => setExportEntity('students')}
                    className="px-3 py-1.5 rounded bg-secondary text-on-secondary hover:opacity-90 font-label text-label-md active:scale-[0.97] transition-[opacity,transform] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary disabled:opacity-50"
                  >
                    Export Excel/CSV
                  </button>
                </td>
              </tr>

              <tr className="table-row-hover hover:bg-surface-container-low transition-colors">
                <td className="px-gutter-lg py-4">
                  <p className="font-title text-title-sm">Buses</p>
                  <p className="text-body-sm text-on-surface-variant">
                    Vehicle numbers, registration, capacity, status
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
                      className="px-3 py-1.5 rounded bg-primary text-on-primary hover:bg-primary-navy font-label text-label-md active:scale-[0.97] transition-[background-color,transform] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
                    >
                      Import
                    </button>
                    <button
                      type="button"
                      disabled={downloadingTemplate !== null}
                      onClick={downloadBusesTemplate}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded bg-surface border border-outline-variant hover:bg-surface-container-low hover:border-outline font-label text-label-md active:scale-[0.97] transition-[background-color,border-color,transform] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary disabled:opacity-60"
                    >
                      {downloadingTemplate === 'buses' && (
                        <Loader2 className="w-3.5 h-3.5 animate-spin" aria-hidden="true" />
                      )}
                      <span>Template</span>
                    </button>
                  </div>
                </td>
                <td className="px-gutter-lg py-4">
                  <button
                    type="button"
                    disabled={!reportsEnabled}
                    title={
                      reportsEnabled
                        ? 'Configure and export Excel or CSV report'
                        : 'Reports & Filtered Exports are disabled in Feature Management'
                    }
                    onClick={() => setExportEntity('buses')}
                    className="px-3 py-1.5 rounded bg-secondary text-on-secondary hover:opacity-90 font-label text-label-md active:scale-[0.97] transition-[opacity,transform] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary disabled:opacity-50"
                  >
                    Export Excel/CSV
                  </button>
                </td>
              </tr>

              <tr className="table-row-hover hover:bg-surface-container-low transition-colors">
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
                      className="px-3 py-1.5 rounded bg-primary text-on-primary hover:bg-primary-navy font-label text-label-md active:scale-[0.97] transition-[background-color,transform] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
                    >
                      Import
                    </button>
                    <button
                      type="button"
                      disabled={downloadingTemplate !== null}
                      onClick={downloadConductorsTemplate}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded bg-surface border border-outline-variant hover:bg-surface-container-low hover:border-outline font-label text-label-md active:scale-[0.97] transition-[background-color,border-color,transform] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary disabled:opacity-60"
                    >
                      {downloadingTemplate === 'conductors' && (
                        <Loader2 className="w-3.5 h-3.5 animate-spin" aria-hidden="true" />
                      )}
                      <span>Template</span>
                    </button>
                  </div>
                </td>
                <td className="px-gutter-lg py-4">
                  <button
                    type="button"
                    disabled={!reportsEnabled}
                    title={
                      reportsEnabled
                        ? 'Configure and export Excel or CSV report'
                        : 'Reports & Filtered Exports are disabled in Feature Management'
                    }
                    onClick={() => setExportEntity('conductors')}
                    className="px-3 py-1.5 rounded bg-secondary text-on-secondary hover:opacity-90 font-label text-label-md active:scale-[0.97] transition-[opacity,transform] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary disabled:opacity-50"
                  >
                    Export Excel/CSV
                  </button>
                </td>
              </tr>

              <tr className="table-row-hover hover:bg-surface-container-low transition-colors">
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
                    disabled={!reportsEnabled}
                    title={
                      reportsEnabled
                        ? 'Configure and export Excel or CSV report'
                        : 'Reports & Filtered Exports are disabled in Feature Management'
                    }
                    onClick={() => setExportEntity('attendance')}
                    className="px-3 py-1.5 rounded bg-secondary text-on-secondary hover:opacity-90 font-label text-label-md active:scale-[0.97] transition-[opacity,transform] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary disabled:opacity-50"
                  >
                    Export Excel/CSV
                  </button>
                </td>
              </tr>

              <tr className="table-row-hover hover:bg-surface-container-low transition-colors">
                <td className="px-gutter-lg py-4">
                  <p className="font-title text-title-sm">Trip Records</p>
                  <p className="text-body-sm text-on-surface-variant">
                    Active and inactive trip schedules &amp; logs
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
                    disabled={!reportsEnabled}
                    title={
                      reportsEnabled
                        ? 'Configure and export Excel or CSV report'
                        : 'Reports & Filtered Exports are disabled in Feature Management'
                    }
                    onClick={() => setExportEntity('trips')}
                    className="px-3 py-1.5 rounded bg-secondary text-on-secondary hover:opacity-90 font-label text-label-md active:scale-[0.97] transition-[opacity,transform] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary disabled:opacity-50"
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
              className="px-4 py-2 rounded bg-surface border border-outline-variant font-label text-label-lg text-on-surface hover:bg-surface-container-low active:scale-[0.97] transition-[background-color,transform] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
            >
              Cancel
            </button>
            <button
              type="button"
              disabled={isImporting || isParsingFile || parsedRows.length === 0}
              onClick={handleConfirmEntityImport}
              className="inline-flex items-center gap-2 px-4 py-2 rounded bg-primary text-on-primary hover:bg-primary-navy font-label text-label-lg active:scale-[0.97] transition-[background-color,transform] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary disabled:opacity-50"
            >
              {isImporting && <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />}
              <span>
                {isImporting
                  ? 'Importing...'
                  : `Import ${parsedRows.length > 0 ? `(${parsedRows.length})` : ''}`}
              </span>
            </button>
          </>
        }
      >
        <div className="flex flex-col gap-4">
          <label className="border-2 border-dashed border-outline rounded-lg p-6 text-center cursor-pointer hover:border-primary transition-colors focus-within:ring-2 focus-within:ring-primary">
            {isParsingFile ? (
              <Loader2 className="w-8 h-8 text-primary mx-auto mb-2 animate-spin" aria-hidden="true" />
            ) : (
              <FileSpreadsheet className="w-8 h-8 text-primary mx-auto mb-2" aria-hidden="true" />
            )}
            <p className="font-title text-title-sm text-on-surface">
              {isParsingFile ? 'Reading spreadsheet...' : 'Choose Excel or CSV file'}
            </p>
            <p className="font-body text-body-sm text-on-surface-variant mt-1">
              {selectedFile ? selectedFile.name : 'No file selected'}
            </p>
            <input
              type="file"
              accept=".xlsx,.xls,.csv"
              disabled={isParsingFile || isImporting}
              className="sr-only"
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

      <ExportModal
        open={Boolean(exportEntity)}
        entity={exportEntity}
        onClose={() => setExportEntity(null)}
      />
    </div>
  );
};
