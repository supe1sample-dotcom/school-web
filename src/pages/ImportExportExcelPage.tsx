import React, { useMemo, useState } from 'react';
import { ArrowLeft, Download, FileSpreadsheet, Loader2 } from 'lucide-react';
import { ExportModal } from '../components/ExportModal';
import { isFeaturePermissionActive } from '../store/featurePolicies';
import { useTransit } from '../store/TransitContext';
import { Student } from '../types/transit';
import { parseSpreadsheetFile } from '../utils/excel';

interface PreviewRow {
  adm: string;
  name: string;
  grade: string;
  section: string;
  bus: string;
  stop: string;
  parent: string;
  phone: string;
}

const SAMPLE_PREVIEW: PreviewRow[] = [
  {
    adm: 'ADM-2026-021',
    name: 'Liam Carter',
    grade: 'Grade 5',
    section: 'B',
    bus: 'Bus 02',
    stop: 'Maple Grove Stop B',
    parent: 'Claire Carter',
    phone: '+1 555-0121',
  },
  {
    adm: 'ADM-2026-022',
    name: 'Nora Jenkins',
    grade: 'Grade 6',
    section: 'A',
    bus: 'Bus 01',
    stop: 'Oakwood Gate 2',
    parent: 'David Jenkins',
    phone: '+1 555-0122',
  },
  {
    adm: 'ADM-2026-001',
    name: 'Duplicate Row',
    grade: 'Grade 6',
    section: 'A',
    bus: 'Bus 01',
    stop: 'Oakwood Gate 2',
    parent: 'Rajesh Sharma',
    phone: '+1 555-0101',
  },
];

export const ImportExportExcelPage: React.FC = () => {
  const { students, featurePolicies, importStudentsBatch, navigate, addToast } = useTransit();
  const reportsEnabled = isFeaturePermissionActive(
    featurePolicies,
    'schoolDashboard',
    'reports',
    'schoolDashboard'
  );

  const [fileLabel, setFileLabel] = useState('Sample loaded: oakridge_roster_dec2026.xlsx');
  const [rows, setRows] = useState<PreviewRow[]>(SAMPLE_PREVIEW);
  const [exportOpen, setExportOpen] = useState(false);
  const [isParsingFile, setIsParsingFile] = useState(false);
  const [isImporting, setIsImporting] = useState(false);

  const existingAdms = useMemo(
    () => new Set(students.map((s) => s.adm.toLowerCase())),
    [students]
  );

  const validatedRows = useMemo(() => {
    return rows.map((r) => {
      const isMissing = !r.adm.trim() || !r.name.trim();
      const isDuplicate = existingAdms.has(r.adm.trim().toLowerCase());
      return {
        ...r,
        status: isMissing
          ? ('Missing Required Fields' as const)
          : isDuplicate
            ? ('Duplicate Adm No.' as const)
            : ('Ready' as const),
      };
    });
  }, [rows, existingAdms]);

  const errorCount = validatedRows.filter((r) => r.status !== 'Ready').length;

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setFileLabel(`Selected: ${file.name}`);
    setIsParsingFile(true);
    try {
      const parsed = await parseSpreadsheetFile(file);
      const mapped: PreviewRow[] = parsed.map((r) => ({
        adm: r['Admission Number'] || r['adm'] || r['Admission No.'] || '',
        name: r['Student Name'] || r['name'] || r['Name'] || '',
        grade: r['Class'] || r['grade'] || 'Grade 6',
        section: r['Section'] || r['section'] || 'A',
        bus: r['Assigned Bus'] || r['bus'] || 'Unassigned',
        stop: r['Assigned Stop'] || r['stop'] || '—',
        parent: r['Parent'] || r['parent'] || 'Guardian',
        phone: r['Phone'] || r['phone'] || '+1 555-0100',
      }));
      setRows(mapped);
      addToast(`Loaded ${file.name} for preview`);
    } catch {
      addToast('Failed to parse file. Please select a valid Excel or CSV file.', 'error');
    } finally {
      setIsParsingFile(false);
    }
  };

  const handleConfirmImport = () => {
    if (isImporting || isParsingFile) return;
    const valid: Omit<Student, 'id' | 'school_id'>[] = validatedRows
      .filter((r) => r.status === 'Ready')
      .map(({ status: _s, ...rest }) => rest);
    setIsImporting(true);
    const res = importStudentsBatch(valid);
    if (res.added > 0) {
      navigate('students');
    } else {
      setIsImporting(false);
    }
  };

  return (
    <div className="p-gutter-md lg:p-gutter-lg flex flex-col gap-section max-w-5xl w-full mx-auto">
      <div className="flex items-center gap-3">
        <button
          type="button"
          onClick={() => navigate('students')}
          aria-label="Back to Student Management"
          className="min-h-11 min-w-11 sm:min-h-0 sm:min-w-0 inline-flex items-center justify-center p-2 rounded bg-surface border border-outline-variant text-on-surface-variant hover:bg-surface-container active:scale-[0.97] transition-[background-color,transform] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
        >
          <ArrowLeft className="w-4 h-4" aria-hidden="true" />
        </button>
        <div>
          <h1 className="font-headline text-headline-lg text-on-surface">
            Student Excel Import &amp; Export
          </h1>
          <p className="font-body text-body-md text-on-surface-variant mt-0.5">
            Bulk-upload student rosters with validation preview or export the active directory.
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-gutter-md items-start">
        {/* Import Upload Card */}
        <section className="lg:col-span-2 bg-surface border border-outline-variant rounded-lg p-gutter-lg flex flex-col gap-gutter-md">
          <h2 className="font-headline text-headline-md text-on-surface">Import Excel Roster</h2>
          <label className="border-2 border-dashed border-outline rounded-lg p-8 text-center cursor-pointer hover:border-primary transition-colors bg-surface-container-low focus-within:ring-2 focus-within:ring-primary">
            {isParsingFile ? (
              <Loader2 className="w-10 h-10 text-primary mx-auto mb-3 animate-spin" aria-hidden="true" />
            ) : (
              <FileSpreadsheet className="w-10 h-10 text-primary mx-auto mb-3" aria-hidden="true" />
            )}
            <p className="font-title text-title-sm text-on-surface">
              {isParsingFile ? 'Reading spreadsheet...' : 'Select an Excel (.xlsx, .xls) or CSV file'}
            </p>
            <p className="font-body text-body-sm text-on-surface-variant mt-1">{fileLabel}</p>
            <input
              type="file"
              accept=".xlsx,.xls,.csv"
              disabled={isParsingFile || isImporting}
              className="sr-only"
              onChange={handleFileChange}
            />
          </label>

          {/* Preview Table */}
          <div className="border border-outline-variant rounded-lg overflow-hidden">
            <div className="px-4 py-3 bg-surface-container-low border-b border-outline-variant flex items-center justify-between gap-2">
              <span className="font-title text-title-sm text-on-surface">Import Preview</span>
              <span
                className={`font-label text-label-md px-2.5 py-0.5 rounded-full ${
                  errorCount > 0
                    ? 'text-on-warning-container bg-warning-container'
                    : 'text-on-success-container bg-success-container'
                }`}
              >
                {validatedRows.length} row(s) · {errorCount} validation warning(s)
              </span>
            </div>
            <div className="overflow-auto max-h-80">
              <table className="w-full text-left border-collapse">
                <thead className="sticky top-0 z-10 bg-surface-container-low border-b border-outline-variant shadow-[inset_0_-1px_0_var(--color-outline-variant)]">
                  <tr>
                    <th className="px-4 py-2.5 font-label text-label-md text-on-surface-variant">
                      Admission Number
                    </th>
                    <th className="px-4 py-2.5 font-label text-label-md text-on-surface-variant">
                      Name
                    </th>
                    <th className="px-4 py-2.5 font-label text-label-md text-on-surface-variant">
                      Class / Sec
                    </th>
                    <th className="px-4 py-2.5 font-label text-label-md text-on-surface-variant">
                      Validation
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-outline-variant text-body-sm">
                  {validatedRows.map((row, idx) => (
                    <tr
                      key={`${row.adm}-${idx}`}
                      className={`table-row-hover transition-colors ${
                        row.status !== 'Ready'
                          ? 'bg-error-container/30 hover:bg-error-container/40'
                          : 'hover:bg-surface-container-low'
                      }`}
                    >
                      <td className="px-4 py-2.5 font-mono text-mono-sm">{row.adm}</td>
                      <td className="px-4 py-2.5 font-title text-title-sm">{row.name}</td>
                      <td className="px-4 py-2.5">
                        {row.grade} - {row.section}
                      </td>
                      <td className="px-4 py-2.5">
                        {row.status === 'Ready' ? (
                          <span className="px-2 py-0.5 rounded-full bg-success-container text-on-success-container font-label text-label-md">
                            Ready
                          </span>
                        ) : (
                          <span className="px-2 py-0.5 rounded-full bg-error-container text-on-error-container font-label text-label-md">
                            {row.status}
                          </span>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => navigate('students')}
              className="px-4 py-2 rounded bg-surface border border-outline-variant font-label text-label-lg text-on-surface hover:bg-surface-container-low active:scale-[0.97] transition-[background-color,transform] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={handleConfirmImport}
              disabled={isImporting || isParsingFile || validatedRows.every((r) => r.status !== 'Ready')}
              className="inline-flex items-center gap-2 px-4 py-2 rounded bg-primary text-on-primary font-label text-label-lg hover:bg-primary-navy active:scale-[0.97] transition-[background-color,transform] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary disabled:opacity-50"
            >
              {isImporting && <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />}
              <span>{isImporting ? 'Importing...' : 'Confirm Import'}</span>
            </button>
          </div>
        </section>

        {/* Export Card */}
        <section className="bg-surface border border-outline-variant rounded-lg p-gutter-lg flex flex-col gap-gutter-md">
          <h2 className="font-headline text-headline-md text-on-surface">Export Roster</h2>
          <p className="font-body text-body-sm text-on-surface-variant">
            Download the current student directory including bus and stop assignments.
          </p>
          <div className="p-3 rounded bg-surface-container-low border border-outline-variant text-body-sm flex flex-col gap-1">
            <div className="flex justify-between">
              <span className="text-on-surface-variant">Total Records</span>
              <strong className="tabular-nums">{students.length}</strong>
            </div>
            <div className="flex justify-between">
              <span className="text-on-surface-variant">Format</span>
              <strong>Excel (.xlsx / .csv)</strong>
            </div>
          </div>
          <button
            type="button"
            disabled={!reportsEnabled}
            title={
              reportsEnabled
                ? 'Export student directory'
                : 'Reports & Filtered Exports are disabled in Feature Management'
            }
            onClick={() => setExportOpen(true)}
            className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded bg-secondary text-on-secondary font-label text-label-lg hover:opacity-95 active:scale-[0.97] transition-[opacity,transform] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary disabled:opacity-50"
          >
            <Download className="w-4 h-4" aria-hidden="true" />
            <span>Download Student Excel</span>
          </button>
        </section>
      </div>

      <ExportModal
        open={exportOpen}
        entity="students"
        onClose={() => setExportOpen(false)}
      />
    </div>
  );
};
