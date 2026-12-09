import React, { useMemo, useState } from 'react';
import { useTransit } from '../store/TransitContext';
import { AlertType } from '../types/transit';

const TONE_MAP: Record<AlertType, string> = {
  'GPS Problem': 'bg-error-container text-on-error-container',
  'Attendance Pending': 'bg-warning-container text-on-warning-container',
  'Bus Inactive': 'bg-warning-container text-on-warning-container',
  'Bus Reconnected': 'bg-success-container text-on-success-container',
  'Attendance Synced': 'bg-success-container text-on-success-container',
  'Trip Started': 'bg-primary-container text-on-primary-container',
  'Trip Ended': 'bg-offline-container text-on-offline-container',
};

export const AlertsPage: React.FC = () => {
  const { alerts, buses } = useTransit();

  const [dateFilter, setDateFilter] = useState('');
  const [busFilter, setBusFilter] = useState('');
  const [typeFilter, setTypeFilter] = useState('');

  const filtered = useMemo(() => {
    return alerts.filter(
      (a) =>
        (!dateFilter || a.date === dateFilter) &&
        (!busFilter || a.bus === busFilter) &&
        (!typeFilter || a.type === typeFilter)
    );
  }, [alerts, dateFilter, busFilter, typeFilter]);

  return (
    <div className="p-gutter-md lg:p-gutter-lg flex flex-col gap-section max-w-5xl w-full mx-auto">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="font-headline text-headline-lg text-on-surface">
            Alerts &amp; Event History
          </h1>
          <p className="font-body text-body-md text-on-surface-variant mt-1">
            Chronological historical log of bus, GPS, trip, and attendance events.
          </p>
        </div>
        {(dateFilter || busFilter || typeFilter) && (
          <button
            type="button"
            onClick={() => {
              setDateFilter('');
              setBusFilter('');
              setTypeFilter('');
            }}
            className="px-3 py-1.5 rounded bg-surface border border-outline-variant font-label text-label-md text-on-surface hover:bg-surface-container-low"
          >
            Reset Filters
          </button>
        )}
      </div>

      {/* Filters */}
      <section className="bg-surface border border-outline-variant rounded-xl p-gutter-md grid grid-cols-1 sm:grid-cols-3 gap-3">
        <div>
          <label
            htmlFor="al-date"
            className="block font-label text-label-md text-on-surface-variant mb-1"
          >
            Date
          </label>
          <input
            id="al-date"
            type="date"
            value={dateFilter}
            onChange={(e) => setDateFilter(e.target.value)}
            className="w-full rounded border border-outline-variant px-3 py-2 text-body-md"
          />
        </div>
        <div>
          <label
            htmlFor="al-bus"
            className="block font-label text-label-md text-on-surface-variant mb-1"
          >
            Bus Number
          </label>
          <select
            id="al-bus"
            value={busFilter}
            onChange={(e) => setBusFilter(e.target.value)}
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
            htmlFor="al-type"
            className="block font-label text-label-md text-on-surface-variant mb-1"
          >
            Alert Type
          </label>
          <select
            id="al-type"
            value={typeFilter}
            onChange={(e) => setTypeFilter(e.target.value)}
            className="w-full rounded border border-outline-variant px-3 py-2 text-body-md bg-surface"
          >
            <option value="">All Event Types</option>
            <option value="GPS Problem">GPS Problem</option>
            <option value="Bus Inactive">Bus Inactive</option>
            <option value="Bus Reconnected">Bus Reconnected</option>
            <option value="Trip Started">Trip Started</option>
            <option value="Trip Ended">Trip Ended</option>
            <option value="Attendance Pending">Attendance Pending</option>
            <option value="Attendance Synced">Attendance Synced</option>
          </select>
        </div>
      </section>

      {/* Historical Event List (No read/unread or acknowledge actions) */}
      <section className="bg-surface border border-outline-variant rounded-xl divide-y divide-outline-variant">
        {filtered.length === 0 ? (
          <p className="p-6 text-center text-body-sm text-on-surface-variant">
            No historical events match the selected filters.
          </p>
        ) : (
          filtered.map((a) => (
            <div
              key={a.id}
              className="p-gutter-md flex flex-col sm:flex-row sm:items-center justify-between gap-3"
            >
              <div>
                <p className="font-title text-title-sm text-on-surface">{a.title}</p>
                <p className="font-body text-body-sm text-on-surface-variant">{a.desc}</p>
              </div>
              <div className="flex flex-wrap items-center gap-3 shrink-0 text-body-sm">
                <span className="font-mono text-mono-sm text-on-surface">{a.bus}</span>
                <span className="text-on-surface-variant tabular-nums">
                  {a.date} · {a.time}
                </span>
                <span
                  className={`px-2.5 py-0.5 rounded-full font-label text-label-md ${
                    TONE_MAP[a.type] || 'bg-offline-container text-on-offline-container'
                  }`}
                >
                  {a.type}
                </span>
              </div>
            </div>
          ))
        )}
      </section>
    </div>
  );
};
