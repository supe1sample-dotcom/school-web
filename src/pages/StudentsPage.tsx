import React, { useMemo, useState } from 'react';
import {
  ArrowUpDown,
  Download,
  Eye,
  FileSpreadsheet,
  Pencil,
  Plus,
  Search,
  Trash2,
  Upload,
} from 'lucide-react';
import { Modal } from '../components/Modal';
import { useTransit } from '../store/TransitContext';
import { Student } from '../types/transit';
import { exportRowsToExcel, parseSpreadsheetFile } from '../utils/excel';

type SortKey = 'adm' | 'name' | 'grade' | 'bus';

export const StudentsPage: React.FC = () => {
  const {
    students,
    buses,
    saveStudent,
    deleteStudent,
    importStudentsBatch,
    navigate,
    addToast,
  } = useTransit();

  const [searchQuery, setSearchQuery] = useState('');
  const [busFilter, setBusFilter] = useState('');
  const [classFilter, setClassFilter] = useState('');
  const [sectionFilter, setSectionFilter] = useState('');
  const [admFilter, setAdmFilter] = useState('');
  const [sortKey, setSortKey] = useState<SortKey>('adm');
  const [sortAsc, setSortAsc] = useState(true);
  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize, setPageSize] = useState(8);
  const [selectedIds, setSelectedIds] = useState<string[]>([]);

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

  const [viewTarget, setViewTarget] = useState<Student | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<Student | null>(null);

  // Quick Excel Import Modal
  const [importOpen, setImportOpen] = useState(false);
  const [importFilename, setImportFilename] = useState('No file selected');
  const [importPreviewRows, setImportPreviewRows] = useState<Omit<Student, 'id' | 'school_id'>[]>(
    []
  );

  const busOptions = useMemo(
    () => Array.from(new Set([...buses.map((b) => b.number), 'Unassigned'])),
    [buses]
  );

  const filteredStudents = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const admQ = admFilter.trim().toLowerCase();
    const list = students.filter((s) => {
      const matchQ = !q || s.name.toLowerCase().includes(q) || s.adm.toLowerCase().includes(q);
      const matchBus = !busFilter || s.bus === busFilter;
      const matchCls = !classFilter || s.grade === classFilter;
      const matchSec = !sectionFilter || s.section.toUpperCase() === sectionFilter.toUpperCase();
      const matchAdm = !admQ || s.adm.toLowerCase().includes(admQ);
      return matchQ && matchBus && matchCls && matchSec && matchAdm;
    });
    return [...list].sort((a, b) => {
      const valA = a[sortKey].toLowerCase();
      const valB = b[sortKey].toLowerCase();
      return sortAsc ? valA.localeCompare(valB) : valB.localeCompare(valA);
    });
  }, [students, searchQuery, busFilter, classFilter, sectionFilter, admFilter, sortKey, sortAsc]);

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
    setBusFilter('');
    setClassFilter('');
    setSectionFilter('');
    setAdmFilter('');
    setCurrentPage(1);
    addToast('Filters cleared', 'info');
  };

  const openAddModal = () => {
    setEditingStudent(null);
    setFormError('');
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

  const openEditModal = (s: Student) => {
    setEditingStudent(s);
    setFormError('');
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
  };

  const handleFormSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const res = saveStudent({
      id: editingStudent?.id,
      ...formState,
    });
    if (!res.ok) {
      setFormError(res.error || 'Unable to save student.');
      return;
    }
    setFormOpen(false);
  };

  const handleExportExcel = () => {
    const rows = filteredStudents.map((s) => ({
      'Admission Number': s.adm,
      'Student Name': s.name,
      Class: s.grade,
      Section: s.section,
      'Assigned Bus': s.bus,
      'Assigned Stop': s.stop,
      Parent: s.parent,
      Phone: s.phone,
    }));
    exportRowsToExcel('oakridge_students.xlsx', 'Students', rows);
    addToast(`Exported ${filteredStudents.length} student record(s) to Excel`);
  };

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setImportFilename(file.name);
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
    }
  };

  const handleConfirmImport = () => {
    if (importPreviewRows.length === 0) {
      addToast('Please select a file containing student rows first.', 'warning');
      return;
    }
    importStudentsBatch(importPreviewRows);
    setImportOpen(false);
    setImportPreviewRows([]);
    setImportFilename('No file selected');
  };

  const toggleSelectAll = (checked: boolean) => {
    if (checked) {
      setSelectedIds(pageRows.map((r) => r.id));
    } else {
      setSelectedIds([]);
    }
  };

  const toggleSelectOne = (id: string) => {
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]
    );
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
            onClick={() => {
              setImportFilename('No file selected');
              setImportPreviewRows([]);
              setImportOpen(true);
            }}
            className="inline-flex items-center gap-2 px-3.5 py-2 rounded bg-surface border border-outline-variant text-on-surface hover:bg-surface-container-low transition-colors"
          >
            <Upload className="w-4 h-4 text-on-surface-variant" aria-hidden="true" />
            <span className="font-label text-label-lg">Import Excel</span>
          </button>
          <button
            type="button"
            onClick={handleExportExcel}
            className="inline-flex items-center gap-2 px-3.5 py-2 rounded bg-surface border border-outline-variant text-on-surface hover:bg-surface-container-low transition-colors"
          >
            <Download className="w-4 h-4 text-on-surface-variant" aria-hidden="true" />
            <span className="font-label text-label-lg">Export Excel</span>
          </button>
          <button
            type="button"
            onClick={openAddModal}
            className="inline-flex items-center gap-2 px-4 py-2 rounded bg-primary text-on-primary hover:bg-primary-navy transition-colors"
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
                className="w-full pl-9 pr-3 py-2 rounded border border-outline-variant text-body-md text-on-surface focus:border-primary focus:outline-none"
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
            <select
              id="filter-bus"
              value={busFilter}
              onChange={(e) => {
                setBusFilter(e.target.value);
                setCurrentPage(1);
              }}
              className="w-full py-2 px-3 rounded border border-outline-variant text-body-md text-on-surface bg-surface focus:border-primary focus:outline-none"
            >
              <option value="">All Buses</option>
              {busOptions.map((b) => (
                <option key={b} value={b}>
                  {b}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label
              htmlFor="filter-class"
              className="block font-label text-label-md text-on-surface-variant mb-1"
            >
              Class
            </label>
            <select
              id="filter-class"
              value={classFilter}
              onChange={(e) => {
                setClassFilter(e.target.value);
                setCurrentPage(1);
              }}
              className="w-full py-2 px-3 rounded border border-outline-variant text-body-md text-on-surface bg-surface focus:border-primary focus:outline-none"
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
            <label
              htmlFor="filter-section"
              className="block font-label text-label-md text-on-surface-variant mb-1"
            >
              Section
            </label>
            <select
              id="filter-section"
              value={sectionFilter}
              onChange={(e) => {
                setSectionFilter(e.target.value);
                setCurrentPage(1);
              }}
              className="w-full py-2 px-3 rounded border border-outline-variant text-body-md text-on-surface bg-surface focus:border-primary focus:outline-none"
            >
              <option value="">All Sections</option>
              <option value="A">Section A</option>
              <option value="B">Section B</option>
              <option value="C">Section C</option>
            </select>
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
              className="w-full py-2 px-3 rounded border border-outline-variant text-body-md text-on-surface focus:border-primary focus:outline-none"
            />
          </div>
        </div>
        <div className="mt-3 pt-3 border-t border-outline-variant flex flex-wrap items-center justify-between gap-2">
          <div className="text-body-sm text-on-surface-variant">
            {selectedIds.length > 0 && (
              <span className="font-label text-primary">
                {selectedIds.length} row(s) selected
              </span>
            )}
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={handleClearFilters}
              className="px-3 py-1.5 rounded bg-surface border border-outline-variant font-label text-label-md text-on-surface hover:bg-surface-container-low"
            >
              Clear Filters
            </button>
            <button
              type="button"
              onClick={() => navigate('import-export-excel')}
              className="px-3.5 py-1.5 rounded bg-primary-container text-on-primary-container font-label text-label-md hover:opacity-90"
            >
              Bulk Excel Tool
            </button>
          </div>
        </div>
      </section>

      {/* D. Student Table */}
      <section className="bg-surface border border-outline-variant rounded-lg overflow-hidden flex flex-col">
        <div className="overflow-x-auto max-h-[520px] overflow-y-auto">
          <table className="w-full text-left border-collapse min-w-[820px]">
            <thead className="bg-surface-container-low border-b border-outline-variant sticky top-0 z-10">
              <tr>
                <th scope="col" className="px-3 py-3 w-10">
                  <input
                    type="checkbox"
                    aria-label="Select all students on page"
                    checked={pageRows.length > 0 && pageRows.every((r) => selectedIds.includes(r.id))}
                    onChange={(e) => toggleSelectAll(e.target.checked)}
                    className="rounded border-outline text-primary focus:ring-primary"
                  />
                </th>
                <th
                  scope="col"
                  onClick={() => handleSort('adm')}
                  className="px-3 py-3 font-label text-label-md text-on-surface-variant cursor-pointer hover:text-on-surface whitespace-nowrap"
                >
                  <span className="inline-flex items-center gap-1">
                    Admission No. <ArrowUpDown className="w-3.5 h-3.5" aria-hidden="true" />
                  </span>
                </th>
                <th
                  scope="col"
                  onClick={() => handleSort('name')}
                  className="px-3 py-3 font-label text-label-md text-on-surface-variant cursor-pointer hover:text-on-surface whitespace-nowrap"
                >
                  <span className="inline-flex items-center gap-1">
                    Student Name <ArrowUpDown className="w-3.5 h-3.5" aria-hidden="true" />
                  </span>
                </th>
                <th
                  scope="col"
                  onClick={() => handleSort('grade')}
                  className="px-3 py-3 font-label text-label-md text-on-surface-variant cursor-pointer hover:text-on-surface whitespace-nowrap"
                >
                  <span className="inline-flex items-center gap-1">
                    Class <ArrowUpDown className="w-3.5 h-3.5" aria-hidden="true" />
                  </span>
                </th>
                <th scope="col" className="px-3 py-3 font-label text-label-md text-on-surface-variant">
                  Sec
                </th>
                <th
                  scope="col"
                  onClick={() => handleSort('bus')}
                  className="px-3 py-3 font-label text-label-md text-on-surface-variant cursor-pointer hover:text-on-surface whitespace-nowrap"
                >
                  <span className="inline-flex items-center gap-1">
                    Bus <ArrowUpDown className="w-3.5 h-3.5" aria-hidden="true" />
                  </span>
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
                  <td colSpan={9} className="px-4 py-10 text-center text-body-md text-on-surface-variant">
                    No students match the current filters.
                  </td>
                </tr>
              ) : (
                pageRows.map((s) => (
                  <tr
                    key={s.id}
                    className="hover:bg-surface-container-low transition-colors cursor-pointer"
                    onClick={() => setViewTarget(s)}
                  >
                    <td className="px-3 py-3" onClick={(e) => e.stopPropagation()}>
                      <input
                        type="checkbox"
                        aria-label={`Select ${s.name}`}
                        checked={selectedIds.includes(s.id)}
                        onChange={() => toggleSelectOne(s.id)}
                        className="rounded border-outline text-primary focus:ring-primary"
                      />
                    </td>
                    <td className="px-3 py-3 font-mono text-mono-sm text-on-surface tabular-nums whitespace-nowrap">
                      {s.adm}
                    </td>
                    <td className="px-3 py-3 font-title text-title-sm text-on-surface">{s.name}</td>
                    <td className="px-3 py-3 font-body text-body-md text-on-surface">{s.grade}</td>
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
                    <td className="px-3 py-3 font-body text-body-sm text-on-surface-variant">
                      {s.stop}
                    </td>
                    <td className="px-3 py-3">
                      <p className="font-body text-body-sm text-on-surface">{s.parent}</p>
                      <p className="font-body text-label-md text-on-surface-variant tabular-nums">
                        {s.phone}
                      </p>
                    </td>
                    <td
                      className="px-3 py-3 text-right whitespace-nowrap"
                      onClick={(e) => e.stopPropagation()}
                    >
                      <div className="inline-flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() => setViewTarget(s)}
                          aria-label={`View ${s.name}`}
                          className="p-1.5 rounded text-on-surface-variant hover:bg-surface-container hover:text-primary"
                        >
                          <Eye className="w-4 h-4" aria-hidden="true" />
                        </button>
                        <button
                          type="button"
                          onClick={() => openEditModal(s)}
                          aria-label={`Edit ${s.name}`}
                          className="p-1.5 rounded text-on-surface-variant hover:bg-surface-container hover:text-primary"
                        >
                          <Pencil className="w-4 h-4" aria-hidden="true" />
                        </button>
                        <button
                          type="button"
                          onClick={() => setDeleteTarget(s)}
                          aria-label={`Delete ${s.name}`}
                          className="p-1.5 rounded text-on-surface-variant hover:bg-error-container hover:text-error"
                        >
                          <Trash2 className="w-4 h-4" aria-hidden="true" />
                        </button>
                      </div>
                    </td>
                  </tr>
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
              className="py-1 px-2 rounded border border-outline-variant text-body-sm text-on-surface bg-surface"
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
              className="px-3 py-1.5 rounded border border-outline-variant bg-surface text-label-md text-on-surface hover:bg-surface-container disabled:bg-surface-container disabled:text-on-surface-variant disabled:cursor-not-allowed"
            >
              Previous
            </button>
            <button
              type="button"
              disabled={safePage >= maxPage}
              onClick={() => setCurrentPage((p) => Math.min(maxPage, p + 1))}
              className="px-3 py-1.5 rounded border border-outline-variant bg-surface text-label-md text-on-surface hover:bg-surface-container disabled:bg-surface-container disabled:text-on-surface-variant disabled:cursor-not-allowed"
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
              className="w-full rounded border border-outline-variant px-3 py-2 text-body-md focus:border-primary focus:outline-none"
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
              className="w-full rounded border border-outline-variant px-3 py-2 font-mono text-mono-sm focus:border-primary focus:outline-none"
            />
          </div>
          <div>
            <label className="block font-label text-label-md text-on-surface mb-1">Class *</label>
            <select
              value={formState.grade}
              onChange={(e) => setFormState((p) => ({ ...p, grade: e.target.value }))}
              className="w-full rounded border border-outline-variant px-3 py-2 text-body-md bg-surface focus:border-primary focus:outline-none"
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
              className="w-full rounded border border-outline-variant px-3 py-2 text-body-md focus:border-primary focus:outline-none"
            />
          </div>
          <div>
            <label className="block font-label text-label-md text-on-surface mb-1">
              Assigned Bus
            </label>
            <select
              value={formState.bus}
              onChange={(e) => setFormState((p) => ({ ...p, bus: e.target.value }))}
              className="w-full rounded border border-outline-variant px-3 py-2 text-body-md bg-surface focus:border-primary focus:outline-none"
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
              className="w-full rounded border border-outline-variant px-3 py-2 text-body-md focus:border-primary focus:outline-none"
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
              className="w-full rounded border border-outline-variant px-3 py-2 text-body-md focus:border-primary focus:outline-none"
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
              className="w-full rounded border border-outline-variant px-3 py-2 text-body-md focus:border-primary focus:outline-none"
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
              className="px-4 py-2 rounded bg-surface border border-outline-variant font-label text-label-lg text-on-surface"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-4 py-2 rounded bg-primary text-on-primary font-label text-label-lg hover:bg-primary-navy transition-colors"
            >
              Save Student
            </button>
          </div>
        </form>
      </Modal>

      {/* View Student Modal */}
      <Modal
        open={Boolean(viewTarget)}
        onClose={() => setViewTarget(null)}
        title={viewTarget ? `${viewTarget.name} (${viewTarget.adm})` : ''}
        maxWidthClass="max-w-md"
        footer={
          <button
            type="button"
            onClick={() => setViewTarget(null)}
            className="px-4 py-2 rounded bg-surface border border-outline-variant font-label text-label-lg"
          >
            Close
          </button>
        }
      >
        {viewTarget && (
          <div className="grid grid-cols-2 gap-3 text-body-sm">
            <div>
              <span className="text-on-surface-variant block">Admission No.</span>
              <strong className="font-mono">{viewTarget.adm}</strong>
            </div>
            <div>
              <span className="text-on-surface-variant block">Class &amp; Section</span>
              <strong>
                {viewTarget.grade} - {viewTarget.section}
              </strong>
            </div>
            <div>
              <span className="text-on-surface-variant block">Assigned Bus</span>
              <strong>{viewTarget.bus}</strong>
            </div>
            <div>
              <span className="text-on-surface-variant block">Assigned Stop</span>
              <strong>{viewTarget.stop}</strong>
            </div>
            <div>
              <span className="text-on-surface-variant block">Parent</span>
              <strong>{viewTarget.parent}</strong>
            </div>
            <div>
              <span className="text-on-surface-variant block">Phone</span>
              <strong className="tabular-nums">{viewTarget.phone}</strong>
            </div>
          </div>
        )}
      </Modal>

      {/* Delete Confirmation Dialog */}
      <Modal
        open={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        title="Delete Student Record?"
        maxWidthClass="max-w-md"
        footer={
          <>
            <button
              type="button"
              onClick={() => setDeleteTarget(null)}
              className="px-4 py-2 rounded bg-surface border border-outline-variant font-label text-label-lg"
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={() => {
                if (deleteTarget) {
                  deleteStudent(deleteTarget.id);
                  setDeleteTarget(null);
                }
              }}
              className="px-4 py-2 rounded bg-error text-on-error font-label text-label-lg"
            >
              Delete Student
            </button>
          </>
        }
      >
        {deleteTarget && (
          <p className="font-body text-body-md text-on-surface-variant">
            Are you sure you want to remove <strong>{deleteTarget.name}</strong> (
            <span className="font-mono">{deleteTarget.adm}</span>) from active transportation
            records?
          </p>
        )}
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
              className="px-4 py-2 rounded bg-surface border border-outline-variant font-label text-label-lg"
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={handleConfirmImport}
              disabled={importPreviewRows.length === 0}
              className="px-4 py-2 rounded bg-primary text-on-primary font-label text-label-lg disabled:opacity-50"
            >
              Import Records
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
                <p key={i} className="text-on-surface-variant">
                  {r.adm || 'Missing Adm'} · {r.name || 'Missing Name'} · {r.grade}-{r.section} ·{' '}
                  {r.bus}
                </p>
              ))}
            </div>
          )}
        </div>
      </Modal>
    </div>
  );
};
