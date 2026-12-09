import React, { useCallback, useDeferredValue, useMemo, useState } from 'react';
import {
  ArrowUpDown,
  Download,
  FileSpreadsheet,
  Loader2,
  Pencil,
  Plus,
  Search,
  Trash2,
  Upload,
} from 'lucide-react';
import { ExportModal } from '../components/ExportModal';
import { LongPressButton } from '../components/LongPressButton';
import { Modal } from '../components/Modal';
import { MultiSelect } from '../components/MultiSelect';
import { isFeaturePermissionActive } from '../store/featurePolicies';
import { useTransit } from '../store/TransitContext';
import { Student } from '../types/transit';
import { parseSpreadsheetFile } from '../utils/excel';

type SortKey = 'adm' | 'name' | 'grade' | 'bus';

interface StudentRowProps {
  student: Student;
  onEdit: (s: Student) => void;
  onDelete: (id: string) => void;
}

const StudentRow = React.memo<StudentRowProps>(({ student: s, onEdit, onDelete }) => (
  <tr className="table-row-hover hover:bg-surface-container-low transition-colors">
    <td className="px-3 py-3 font-mono text-mono-sm text-on-surface tabular-nums whitespace-nowrap">
      {s.adm}
    </td>
    <td className="px-3 py-3 font-title text-title-sm text-on-surface">{s.name}</td>
    <td className="px-3 py-3 font-body text-body-md text-on-surface tabular-nums">
      {s.grade.replace(/^Grade\s+/i, '')}
    </td>
    <td className="px-3 py-3 font-body text-body-md text-on-surface">{s.section}</td>
    <td className="px-3 py-3">
      {s.bus === 'Unassigned' ? (
        <span className="px-2 py-0.5 rounded-full bg-warning-container text-on-warning-container font-label text-label-md whitespace-nowrap">
          Unassigned
        </span>
      ) : (
        <span className="px-2 py-0.5 rounded-full bg-primary-container text-on-primary-container font-label text-label-md whitespace-nowrap">
          {s.bus}
        </span>
      )}
    </td>
    <td className="px-3 py-3 font-body text-body-sm text-on-surface-variant">{s.stop}</td>
    <td className="px-3 py-3">
      <p className="font-body text-body-sm text-on-surface">{s.parent}</p>
      <p className="font-body text-label-md text-on-surface-variant tabular-nums">{s.phone}</p>
    </td>
    <td className="px-3 py-3 text-right whitespace-nowrap">
      <div className="inline-flex items-center gap-1.5">
        <button
          type="button"
          onClick={() => onEdit(s)}
          aria-label={`Edit ${s.name}`}
          title="Edit Student"
          className="min-h-11 min-w-11 sm:min-h-0 sm:min-w-0 inline-flex items-center justify-center p-2 rounded text-on-surface-variant hover:bg-surface-container hover:text-primary active:scale-[0.97] transition-[background-color,color,transform] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
        >
          <Pencil className="w-4 h-4" aria-hidden="true" />
        </button>
        <LongPressButton
          durationMs={2500}
          onLongPress={() => onDelete(s.id)}
          ariaLabel={`Hold 2.5s to delete ${s.name}`}
          title="Hold for 2.5s to delete student"
          fillClassName="bg-error/25"
          className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded border border-outline-variant bg-surface text-on-surface-variant hover:border-error/50 hover:text-error font-label text-label-sm"
        >
          <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
          <span>Delete</span>
        </LongPressButton>
      </div>
    </td>
  </tr>
));
StudentRow.displayName = 'StudentRow';

export const StudentsPage: React.FC = () => {
  const {
    students,
    buses,
    featurePolicies,
    saveStudent,
    deleteStudent,
    importStudentsBatch,
    addToast,
  } = useTransit();

  const excelEnabled = isFeaturePermissionActive(
    featurePolicies,
    'schoolDashboard',
    'excelImportExport',
    'schoolDashboard'
  );
  const reportsEnabled = isFeaturePermissionActive(
    featurePolicies,
    'schoolDashboard',
    'reports',
    'schoolDashboard'
  );

  const [searchQuery, setSearchQuery] = useState('');
  const deferredSearchQuery = useDeferredValue(searchQuery);
  const [busFilters, setBusFilters] = useState<string[]>([]);
  const [classFilters, setClassFilters] = useState<string[]>([]);
  const [sectionFilters, setSectionFilters] = useState<string[]>([]);
  const [admFilter, setAdmFilter] = useState('');
  const deferredAdmFilter = useDeferredValue(admFilter);
  const [sortKey, setSortKey] = useState<SortKey>('adm');
  const [sortAsc, setSortAsc] = useState(true);
  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize, setPageSize] = useState(8);
  const [exportOpen, setExportOpen] = useState(false);

  // Modals
  const [formOpen, setFormOpen] = useState(false);
  const [editingStudent, setEditingStudent] = useState<Student | null>(null);
  const [formState, setFormState] = useState({
    name: '',
    adm: '',
    grade: 'Grade 6',
    section: 'A',
    bus: 'Bus 01',
    stop: '',
    parent: '',
    phone: '',
  });
  const [formError, setFormError] = useState('');
  const [isSaving, setIsSaving] = useState(false);

  // Quick Excel Import Modal
  const [importOpen, setImportOpen] = useState(false);
  const [importFilename, setImportFilename] = useState('No file selected');
  const [importPreviewRows, setImportPreviewRows] = useState<Omit<Student, 'id' | 'school_id'>[]>(
    []
  );
  const [isParsingFile, setIsParsingFile] = useState(false);
  const [isImporting, setIsImporting] = useState(false);

  const busOptions = useMemo(
    () => Array.from(new Set([...buses.map((b) => b.number), 'Unassigned'])),
    [buses]
  );

  const filteredStudents = useMemo(() => {
    const q = deferredSearchQuery.trim().toLowerCase();
    const admQ = deferredAdmFilter.trim().toLowerCase();
    const list = students.filter((s) => {
      const matchQ = !q || s.name.toLowerCase().includes(q) || s.adm.toLowerCase().includes(q);
      const matchBus = busFilters.length === 0 || busFilters.includes(s.bus);
      const matchCls = classFilters.length === 0 || classFilters.includes(s.grade);
      const matchSec =
        sectionFilters.length === 0 ||
        sectionFilters.some((sec) => sec.toUpperCase() === s.section.toUpperCase());
      const matchAdm = !admQ || s.adm.toLowerCase().includes(admQ);
      return matchQ && matchBus && matchCls && matchSec && matchAdm;
    });
    return [...list].sort((a, b) => {
      const valA = a[sortKey].toLowerCase();
      const valB = b[sortKey].toLowerCase();
      return sortAsc ? valA.localeCompare(valB) : valB.localeCompare(valA);
    });
  }, [
    students,
    deferredSearchQuery,
    busFilters,
    classFilters,
    sectionFilters,
    deferredAdmFilter,
    sortKey,
    sortAsc,
  ]);

  const maxPage = Math.max(1, Math.ceil(filteredStudents.length / pageSize));
  const safePage = Math.min(currentPage, maxPage);
  const sliceStart = (safePage - 1) * pageSize;
  const pageRows = filteredStudents.slice(sliceStart, sliceStart + pageSize);

  const handleSort = (key: SortKey) => {
    if (sortKey === key) setSortAsc((v) => !v);
    else {
      setSortKey(key);
      setSortAsc(true);
    }
  };

  const handleClearFilters = () => {
    setSearchQuery('');
    setBusFilters([]);
    setClassFilters([]);
    setSectionFilters([]);
    setAdmFilter('');
    setCurrentPage(1);
    addToast('Filters cleared', 'info');
  };

  const openAddModal = () => {
    setEditingStudent(null);
    setFormError('');
    setIsSaving(false);
    setFormState({
      name: '',
      adm: '',
      grade: 'Grade 6',
      section: 'A',
      bus: buses[0]?.number || 'Unassigned',
      stop: '',
      parent: '',
      phone: '',
    });
    setFormOpen(true);
  };

  const openEditModal = useCallback((s: Student) => {
    setEditingStudent(s);
    setFormError('');
    setIsSaving(false);
    setFormState({
      name: s.name,
      adm: s.adm,
      grade: s.grade,
      section: s.section,
      bus: s.bus,
      stop: s.stop === '—' ? '' : s.stop,
      parent: s.parent,
      phone: s.phone,
    });
    setFormOpen(true);
  }, []);

  const handleFormSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (isSaving) return;
    setIsSaving(true);
    const res = saveStudent({
      id: editingStudent?.id,
      ...formState,
    });
    if (!res.ok) {
      setIsSaving(false);
      setFormError(res.error || 'Unable to save student.');
      return;
    }
    setIsSaving(false);
    setFormOpen(false);
  };

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setImportFilename(file.name);
    setIsParsingFile(true);
    try {
      const parsed = await parseSpreadsheetFile(file);
      const mapped: Omit<Student, 'id' | 'school_id'>[] = parsed.map((r) => ({
        adm: r['Admission Number'] || r['adm'] || r['Admission No.'] || '',
        name: r['Student Name'] || r['name'] || r['Name'] || '',
        grade: r['Class'] || r['grade'] || 'Grade 6',
        section: r['Section'] || r['section'] || 'A',
        bus: r['Assigned Bus'] || r['bus'] || 'Unassigned',
        stop: r['Assigned Stop'] || r['stop'] || '—',
        parent: r['Parent'] || r['parent'] || 'Guardian',
        phone: r['Phone'] || r['phone'] || '+1 555-0100',
      }));
      setImportPreviewRows(mapped);
    } catch {
      addToast('Could not read file. Use a valid .xlsx, .xls, or .csv file.', 'error');
    } finally {
      setIsParsingFile(false);
    }
  };

  const handleConfirmImport = () => {
    if (isImporting) return;
    if (importPreviewRows.length === 0) {
      addToast('Please select a file containing student rows first.', 'warning');
      return;
    }
    setIsImporting(true);
    importStudentsBatch(importPreviewRows);
    setIsImporting(false);
    setImportOpen(false);
    setImportPreviewRows([]);
    setImportFilename('No file selected');
  };

  return (
    <div className="p-gutter-md lg:p-gutter-lg flex flex-col gap-section max-w-7xl w-full mx-auto">
      {/* A. Page Header */}
      <section className="flex flex-col md:flex-row md:items-center justify-between gap-gutter-md">
        <div>
          <h1 className="font-headline text-headline-lg text-on-surface">Student Management</h1>
          <p className="font-body text-body-md text-on-surface-variant mt-1">
            Manage your school&apos;s registered students ({students.length} total).
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            disabled={!excelEnabled}
            title={
              excelEnabled
                ? 'Import student roster from Excel or CSV'
                : 'Excel Import & Export is disabled in Feature Management'
            }
            onClick={() => {
              setImportFilename('No file selected');
              setImportPreviewRows([]);
              setImportOpen(true);
            }}
            className="inline-flex items-center gap-2 px-3.5 py-2 rounded bg-surface border border-outline-variant text-on-surface hover:bg-surface-container-low active:scale-[0.97] transition-[background-color,transform] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary disabled:opacity-50"
          >
            <Upload className="w-4 h-4 text-on-surface-variant" aria-hidden="true" />
            <span className="font-label text-label-lg">Import Excel</span>
          </button>
          <button
            type="button"
            disabled={!excelEnabled && !reportsEnabled}
            title={
              excelEnabled || reportsEnabled
                ? 'Export student roster to Excel or CSV'
                : 'Exports and reports are disabled in Feature Management'
            }
            onClick={() => setExportOpen(true)}
            className="inline-flex items-center gap-2 px-3.5 py-2 rounded bg-surface border border-outline-variant text-on-surface hover:bg-surface-container-low active:scale-[0.97] transition-[background-color,transform] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary disabled:opacity-50"
          >
            <Download className="w-4 h-4 text-on-surface-variant" aria-hidden="true" />
            <span className="font-label text-label-lg">Export Excel</span>
          </button>
          <button
            type="button"
            onClick={openAddModal}
            className="inline-flex items-center gap-2 px-4 py-2 rounded bg-primary text-on-primary hover:bg-primary-navy active:scale-[0.97] transition-[background-color,transform] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
          >
            <Plus className="w-4 h-4" aria-hidden="true" />
            <span className="font-label text-label-lg">Add Student</span>
          </button>
        </div>
      </section>

      {/* C. Search and Filters */}
      <section className="bg-surface border border-outline-variant rounded-lg p-gutter-md">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-6 gap-3 items-end">
          <div className="lg:col-span-2">
            <label
              htmlFor="search-input"
              className="block font-label text-label-md text-on-surface-variant mb-1"
            >
              Search Name or Admission Number
            </label>
            <div className="relative">
              <Search
                className="w-4 h-4 text-on-surface-variant absolute left-3 top-1/2 -translate-y-1/2"
                aria-hidden="true"
              />
              <input
                id="search-input"
                type="text"
                value={searchQuery}
                onChange={(e) => {
                  setSearchQuery(e.target.value);
                  setCurrentPage(1);
                }}
                placeholder="e.g. Aarav or ADM-2026-001"
                className="w-full pl-9 pr-3 py-2 rounded border border-outline-variant text-body-md text-on-surface transition-colors focus:border-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
              />
            </div>
          </div>
          <div>
            <label
              htmlFor="filter-bus"
              className="block font-label text-label-md text-on-surface-variant mb-1"
            >
              Bus Number
            </label>
            <MultiSelect
              id="filter-bus"
              options={busOptions}
              selected={busFilters}
              onChange={(next) => {
                setBusFilters(next);
                setCurrentPage(1);
              }}
              placeholder="All Buses"
            />
          </div>
          <div>
            <label
              htmlFor="filter-class"
              className="block font-label text-label-md text-on-surface-variant mb-1"
            >
              Class
            </label>
            <MultiSelect
              id="filter-class"
              options={['Grade 4', 'Grade 5', 'Grade 6', 'Grade 7', 'Grade 8'].map((g) => ({
                value: g,
                label: g,
              }))}
              selected={classFilters}
              onChange={(next) => {
                setClassFilters(next);
                setCurrentPage(1);
              }}
              placeholder="All Classes"
            />
          </div>
          <div>
            <label
              htmlFor="filter-section"
              className="block font-label text-label-md text-on-surface-variant mb-1"
            >
              Section
            </label>
            <MultiSelect
              id="filter-section"
              options={[
                { value: 'A', label: 'Section A' },
                { value: 'B', label: 'Section B' },
                { value: 'C', label: 'Section C' },
              ]}
              selected={sectionFilters}
              onChange={(next) => {
                setSectionFilters(next);
                setCurrentPage(1);
              }}
              placeholder="All Sections"
            />
          </div>
          <div>
            <label
              htmlFor="filter-adm"
              className="block font-label text-label-md text-on-surface-variant mb-1"
            >
              Admission No.
            </label>
            <input
              id="filter-adm"
              type="text"
              value={admFilter}
              onChange={(e) => {
                setAdmFilter(e.target.value);
                setCurrentPage(1);
              }}
              placeholder="ADM-..."
              className="w-full py-2 px-3 rounded border border-outline-variant text-body-md text-on-surface transition-colors focus:border-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
            />
          </div>
        </div>
        <div className="mt-3 pt-3 border-t border-outline-variant flex items-center justify-end gap-2">
          <button
            type="button"
            onClick={handleClearFilters}
            className="px-3.5 py-2 rounded bg-surface border border-outline-variant font-label text-label-md text-on-surface hover:bg-surface-container-low hover:border-outline active:scale-[0.97] transition-[background-color,border-color,transform] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
          >
            Clear Filters
          </button>
        </div>
      </section>

      {/* D. Student Table */}
      <section className="bg-surface border border-outline-variant rounded-lg overflow-hidden flex flex-col">
        <div className="overflow-auto max-h-[65vh]">
          <table className="w-full text-left border-collapse min-w-[780px]">
            <thead className="sticky top-0 z-10 bg-surface-container-low border-b border-outline-variant shadow-[inset_0_-1px_0_var(--color-outline-variant)]">
              <tr>
                <th scope="col" className="px-3 py-3 font-label text-label-md text-on-surface-variant whitespace-nowrap">
                  <button
                    type="button"
                    onClick={() => handleSort('adm')}
                    className="inline-flex items-center gap-1 hover:text-on-surface active:scale-[0.97] transition-transform rounded focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
                  >
                    <span>Admission No.</span>
                    <ArrowUpDown className="w-3.5 h-3.5" aria-hidden="true" />
                  </button>
                </th>
                <th scope="col" className="px-3 py-3 font-label text-label-md text-on-surface-variant whitespace-nowrap">
                  <button
                    type="button"
                    onClick={() => handleSort('name')}
                    className="inline-flex items-center gap-1 hover:text-on-surface active:scale-[0.97] transition-transform rounded focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
                  >
                    <span>Student Name</span>
                    <ArrowUpDown className="w-3.5 h-3.5" aria-hidden="true" />
                  </button>
                </th>
                <th scope="col" className="px-3 py-3 font-label text-label-md text-on-surface-variant whitespace-nowrap">
                  <button
                    type="button"
                    onClick={() => handleSort('grade')}
                    className="inline-flex items-center gap-1 hover:text-on-surface active:scale-[0.97] transition-transform rounded focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
                  >
                    <span>Class</span>
                    <ArrowUpDown className="w-3.5 h-3.5" aria-hidden="true" />
                  </button>
                </th>
                <th scope="col" className="px-3 py-3 font-label text-label-md text-on-surface-variant">
                  Sec
                </th>
                <th scope="col" className="px-3 py-3 font-label text-label-md text-on-surface-variant whitespace-nowrap">
                  <button
                    type="button"
                    onClick={() => handleSort('bus')}
                    className="inline-flex items-center gap-1 hover:text-on-surface active:scale-[0.97] transition-transform rounded focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
                  >
                    <span>Bus</span>
                    <ArrowUpDown className="w-3.5 h-3.5" aria-hidden="true" />
                  </button>
                </th>
                <th scope="col" className="px-3 py-3 font-label text-label-md text-on-surface-variant whitespace-nowrap">
                  Stop
                </th>
                <th scope="col" className="px-3 py-3 font-label text-label-md text-on-surface-variant">
                  Parent
                </th>
                <th scope="col" className="px-3 py-3 font-label text-label-md text-on-surface-variant text-right">
                  Actions
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-outline-variant">
              {pageRows.length === 0 ? (
                <tr>
                  <td colSpan={8} className="px-4 py-10 text-center text-body-md text-on-surface-variant">
                    No students match the current filters.
                  </td>
                </tr>
              ) : (
                pageRows.map((s) => (
                  <StudentRow
                    key={s.id}
                    student={s}
                    onEdit={openEditModal}
                    onDelete={deleteStudent}
                  />
                ))
              )}
            </tbody>
          </table>
        </div>

        {/* Pagination Footer */}
        <div className="px-4 py-3 border-t border-outline-variant bg-surface-container-low flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2 text-body-sm text-on-surface-variant">
            <span>Rows per page:</span>
            <select
              value={pageSize}
              onChange={(e) => {
                setPageSize(Number(e.target.value));
                setCurrentPage(1);
              }}
              className="py-1 px-2 rounded border border-outline-variant text-body-sm text-on-surface bg-surface focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
            >
              <option value={5}>5</option>
              <option value={8}>8</option>
              <option value={15}>15</option>
            </select>
            <span className="tabular-nums ml-2">
              {filteredStudents.length === 0
                ? '0 records'
                : `Showing ${sliceStart + 1}–${Math.min(
                    filteredStudents.length,
                    sliceStart + pageRows.length
                  )} of ${filteredStudents.length}`}
            </span>
          </div>
          <div className="flex items-center gap-1">
            <button
              type="button"
              disabled={safePage <= 1}
              onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
              className="px-3 py-1.5 rounded border border-outline-variant bg-surface text-label-md text-on-surface hover:bg-surface-container active:scale-[0.97] transition-[background-color,transform] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary disabled:bg-surface-container disabled:text-on-surface-variant disabled:cursor-not-allowed"
            >
              Previous
            </button>
            <button
              type="button"
              disabled={safePage >= maxPage}
              onClick={() => setCurrentPage((p) => Math.min(maxPage, p + 1))}
              className="px-3 py-1.5 rounded border border-outline-variant bg-surface text-label-md text-on-surface hover:bg-surface-container active:scale-[0.97] transition-[background-color,transform] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary disabled:bg-surface-container disabled:text-on-surface-variant disabled:cursor-not-allowed"
            >
              Next
            </button>
          </div>
        </div>
      </section>

      {/* Add / Edit Student Modal */}
      <Modal
        open={formOpen}
        onClose={() => setFormOpen(false)}
        title={editingStudent ? 'Edit Student' : 'Add Student'}
        subtitle="Enter student details and bus stop assignment."
        maxWidthClass="max-w-xl"
      >
        <form onSubmit={handleFormSubmit} className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div className="sm:col-span-2">
            <label className="block font-label text-label-md text-on-surface mb-1">
              Student Name *
            </label>
            <input
              type="text"
              value={formState.name}
              onChange={(e) => setFormState((p) => ({ ...p, name: e.target.value }))}
              placeholder="e.g. Aarav Sharma"
              className="w-full rounded border border-outline-variant px-3 py-2 text-body-md transition-colors focus:border-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
            />
          </div>
          <div className="sm:col-span-2">
            <label className="block font-label text-label-md text-on-surface mb-1">
              Admission Number *
            </label>
            <input
              type="text"
              value={formState.adm}
              onChange={(e) => setFormState((p) => ({ ...p, adm: e.target.value }))}
              placeholder="ADM-2026-113"
              className="w-full rounded border border-outline-variant px-3 py-2 font-mono text-mono-sm transition-colors focus:border-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
            />
          </div>
          <div>
            <label className="block font-label text-label-md text-on-surface mb-1">Class *</label>
            <select
              value={formState.grade}
              onChange={(e) => setFormState((p) => ({ ...p, grade: e.target.value }))}
              className="w-full rounded border border-outline-variant px-3 py-2 text-body-md bg-surface transition-colors focus:border-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
            >
              {['Grade 4', 'Grade 5', 'Grade 6', 'Grade 7', 'Grade 8'].map((g) => (
                <option key={g} value={g}>
                  {g}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="block font-label text-label-md text-on-surface mb-1">
              Section *
            </label>
            <input
              type="text"
              value={formState.section}
              onChange={(e) => setFormState((p) => ({ ...p, section: e.target.value }))}
              placeholder="A"
              className="w-full rounded border border-outline-variant px-3 py-2 text-body-md transition-colors focus:border-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
            />
          </div>
          <div>
            <label className="block font-label text-label-md text-on-surface mb-1">
              Assigned Bus
            </label>
            <select
              value={formState.bus}
              onChange={(e) => setFormState((p) => ({ ...p, bus: e.target.value }))}
              className="w-full rounded border border-outline-variant px-3 py-2 text-body-md bg-surface transition-colors focus:border-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
            >
              {busOptions.map((b) => (
                <option key={b} value={b}>
                  {b}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="block font-label text-label-md text-on-surface mb-1">
              Assigned Stop
            </label>
            <input
              type="text"
              value={formState.stop}
              onChange={(e) => setFormState((p) => ({ ...p, stop: e.target.value }))}
              placeholder="Oakwood Gate 2"
              className="w-full rounded border border-outline-variant px-3 py-2 text-body-md transition-colors focus:border-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
            />
          </div>
          <div>
            <label className="block font-label text-label-md text-on-surface mb-1">
              Parent Name *
            </label>
            <input
              type="text"
              value={formState.parent}
              onChange={(e) => setFormState((p) => ({ ...p, parent: e.target.value }))}
              placeholder="Rajesh Sharma"
              className="w-full rounded border border-outline-variant px-3 py-2 text-body-md transition-colors focus:border-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
            />
          </div>
          <div>
            <label className="block font-label text-label-md text-on-surface mb-1">
              Parent Phone Number *
            </label>
            <input
              type="tel"
              value={formState.phone}
              onChange={(e) => setFormState((p) => ({ ...p, phone: e.target.value }))}
              placeholder="+1 555-0142"
              className="w-full rounded border border-outline-variant px-3 py-2 text-body-md transition-colors focus:border-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
            />
          </div>
          {formError && (
            <p className="sm:col-span-2 p-2.5 rounded bg-error-container text-on-error-container font-body text-body-sm">
              {formError}
            </p>
          )}
          <div className="sm:col-span-2 flex items-center justify-end gap-2 pt-3 border-t border-outline-variant">
            <button
              type="button"
              onClick={() => setFormOpen(false)}
              className="px-4 py-2 rounded bg-surface border border-outline-variant font-label text-label-lg text-on-surface hover:bg-surface-container-low active:scale-[0.97] transition-[background-color,transform] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={isSaving}
              className="inline-flex items-center gap-2 px-4 py-2 rounded bg-primary text-on-primary font-label text-label-lg hover:bg-primary-navy active:scale-[0.97] transition-[background-color,transform] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary disabled:opacity-50"
            >
              {isSaving && <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />}
              <span>{isSaving ? 'Saving...' : 'Save Student'}</span>
            </button>
          </div>
        </form>
      </Modal>

      {/* Quick Import Modal */}
      <Modal
        open={importOpen}
        onClose={() => setImportOpen(false)}
        title="Import Students from Excel"
        subtitle="Select a .xlsx, .xls, or .csv roster file to preview and import."
        maxWidthClass="max-w-lg"
        footer={
          <>
            <button
              type="button"
              onClick={() => setImportOpen(false)}
              className="px-4 py-2 rounded bg-surface border border-outline-variant font-label text-label-lg active:scale-[0.97] transition-[background-color,transform] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={handleConfirmImport}
              disabled={importPreviewRows.length === 0 || isImporting || isParsingFile}
              className="inline-flex items-center gap-2 px-4 py-2 rounded bg-primary text-on-primary font-label text-label-lg active:scale-[0.97] transition-[background-color,transform] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary disabled:opacity-50"
            >
              {(isImporting || isParsingFile) && (
                <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />
              )}
              <span>
                {isParsingFile ? 'Reading...' : isImporting ? 'Importing...' : 'Import Records'}
              </span>
            </button>
          </>
        }
      >
        <div className="flex flex-col gap-4">
          <label className="border-2 border-dashed border-outline rounded-lg p-6 text-center cursor-pointer hover:border-primary transition-colors">
            <FileSpreadsheet className="w-8 h-8 text-primary mx-auto mb-2" aria-hidden="true" />
            <p className="font-title text-title-sm text-on-surface">Choose Excel or CSV file</p>
            <p className="font-body text-body-sm text-on-surface-variant mt-1">{importFilename}</p>
            <input
              type="file"
              accept=".xlsx,.xls,.csv"
              className="hidden"
              onChange={handleFileChange}
            />
          </label>
          {importPreviewRows.length > 0 && (
            <div className="rounded border border-outline-variant bg-surface-container-low p-3 text-body-sm max-h-40 overflow-y-auto">
              <p className="font-title text-title-sm text-on-surface mb-1">
                Preview ({importPreviewRows.length} row(s) detected)
              </p>
              {importPreviewRows.slice(0, 4).map((r, i) => (
                <p key={`${r.adm}-${r.name}-${i}`} className="text-on-surface-variant">
                  {r.adm || 'Missing Adm'} · {r.name || 'Missing Name'} · {r.grade}-{r.section} ·{' '}
                  {r.bus}
                </p>
              ))}
            </div>
          )}
        </div>
      </Modal>

      <ExportModal
        open={exportOpen}
        entity="students"
        onClose={() => setExportOpen(false)}
        initialFilters={{
          search: searchQuery || admFilter,
          buses: busFilters,
          classes: classFilters,
          sections: sectionFilters,
        }}
      />
    </div>
  );
};
