import React, { useState, useEffect } from 'react';
import { createPortal } from 'react-dom';
import { Calendar as CalendarIcon, Clock, Plus, CheckCircle2 } from 'lucide-react';
import { healthStore } from '../../services/healthStore';
import { HealthCalendarEvent, StudentProfileData } from '../../types';

export const MedicalCalendar: React.FC = () => {
  const [events, setEvents] = useState<HealthCalendarEvent[]>([]);
  const [profiles, setProfiles] = useState<StudentProfileData[]>([]);
  const [showAddModal, setShowAddModal] = useState(false);
  const [studentId, setStudentId] = useState('');
  const [title, setTitle] = useState('');
  const [eventType, setEventType] = useState<HealthCalendarEvent['eventType']>('Follow-up');
  const [date, setDate] = useState(new Date().toISOString().split('T')[0]);
  const [time, setTime] = useState('10:30 AM');
  const [notes, setNotes] = useState('');
  const [isSaving, setIsSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const load = () => {
      setEvents(healthStore.getCalendarEvents());
      setProfiles(healthStore.getAllStudentProfiles());
    };

    load();
    const unsub = healthStore.subscribe(load);
    return () => unsub();
  }, []);

  const handleCreateEvent = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!studentId || !title.trim() || isSaving) return;
    setError(null);
    setIsSaving(true);
    try {
      await healthStore.addCalendarEvent({
        studentId,
        title: title.trim(),
        date,
        time,
        eventType,
        status: 'Upcoming',
        notes: notes.trim()
      });
      setShowAddModal(false);
      setTitle('');
      setNotes('');
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Failed to schedule appointment.');
    } finally {
      setIsSaving(false);
    }
  };

  const handleMarkCompleted = async (id: string) => {
    try {
      await healthStore.updateCalendarEventStatus(id, 'Completed');
    } catch (err) {
      console.error('Failed to mark appointment completed:', err);
    }
  };

  return (
    <div className="space-y-6 theme-medical animate-fade-in pb-12">
      {/* Header */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 bg-white dark:bg-slate-900 p-6 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-xs">
        <div>
          <div className="flex items-center gap-2">
            <CalendarIcon className="w-6 h-6 text-sky-600" />
            <h1 className="text-2xl font-bold text-slate-800 dark:text-slate-100">Medical Centre Clinic Schedule</h1>
          </div>
          <p className="text-xs text-slate-500 mt-1">
            Doctor consultation appointments, follow-up slots, and lab test schedules.
          </p>
        </div>

        <button
          type="button"
          onClick={() => { setError(null); setShowAddModal(true); }}
          className="px-4 py-2.5 rounded-xl bg-sky-600 hover:bg-sky-700 text-white font-bold text-xs shadow-sm flex items-center gap-2 cursor-pointer"
        >
          <Plus className="w-4 h-4" />
          Schedule Appointment
        </button>
      </div>

      {/* Events Roster */}
      <div className="card-clinical p-6 space-y-4">
        <h3 className="font-bold text-sm text-slate-800 dark:text-slate-100 flex items-center gap-2">
          <Clock className="w-4 h-4 text-sky-600" /> Clinic Appointments Ledger
        </h3>

        {events.length === 0 ? (
          <p className="text-xs text-slate-400 py-4">No clinic appointments or follow-ups scheduled in database.</p>
        ) : (
          <div className="space-y-3">
            {events.map(ev => (
              <div key={ev.id} className="p-4 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-800 text-xs flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="space-y-1">
                  <div className="flex items-center gap-2 font-bold text-slate-800 dark:text-slate-100 text-sm flex-wrap">
                    <span>{ev.title}</span>
                    <span className="px-2 py-0.5 rounded-md bg-sky-100 dark:bg-sky-900/50 text-sky-800 dark:text-sky-300 text-[10px] font-bold">
                      {ev.eventType}
                    </span>
                    <span className="px-2 py-0.5 rounded-md bg-slate-200 dark:bg-slate-700 text-slate-700 dark:text-slate-200 text-[10px] font-mono">
                      {ev.studentId}
                    </span>
                  </div>
                  <div className="text-sky-600 dark:text-sky-400 font-semibold">{ev.date} at {ev.time}</div>
                  {ev.notes && <p className="text-slate-500 dark:text-slate-400 italic text-[11px]">{ev.notes}</p>}
                </div>

                <div className="flex items-center gap-2">
                  {ev.status === 'Upcoming' && (
                    <button
                      type="button"
                      onClick={() => handleMarkCompleted(ev.id)}
                      className="px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-[11px] font-bold inline-flex items-center gap-1 cursor-pointer"
                    >
                      <CheckCircle2 className="w-3.5 h-3.5" />
                      Mark Completed
                    </button>
                  )}
                  <span className={`px-2.5 py-1 rounded-md text-[10px] font-bold ${
                    ev.status === 'Completed'
                      ? 'bg-slate-200 dark:bg-slate-700 text-slate-700 dark:text-slate-300'
                      : 'bg-sky-600 text-white'
                  }`}>
                    {ev.status}
                  </span>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {showAddModal && createPortal(
        <div className="fixed inset-0 z-50 bg-slate-900/70 flex items-center justify-center p-4">
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl max-w-md w-full p-6 shadow-2xl space-y-4 text-xs">
            <h3 className="font-bold text-base text-slate-900 dark:text-white flex items-center gap-2">
              <CalendarIcon className="w-5 h-5 text-sky-600" />
              Schedule Clinic Appointment
            </h3>

            {error && (
              <div className="p-3 rounded-xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-800 text-rose-700 dark:text-rose-300 font-semibold">
                {error}
              </div>
            )}

            <form onSubmit={handleCreateEvent} className="space-y-3">
              <div>
                <label className="block font-bold text-slate-700 dark:text-slate-300 mb-1">Student *</label>
                <select
                  required
                  value={studentId}
                  onChange={e => setStudentId(e.target.value)}
                  className="w-full p-2.5 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 font-semibold text-slate-900 dark:text-white"
                >
                  <option value="">-- Select Student --</option>
                  {profiles.map(p => (
                    <option key={p.studentId} value={p.studentId}>{p.studentId} — {p.name}</option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block font-bold text-slate-700 dark:text-slate-300 mb-1">Title *</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Follow-up Checkup"
                  value={title}
                  onChange={e => setTitle(e.target.value)}
                  className="w-full p-2.5 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 font-semibold text-slate-900 dark:text-white"
                />
              </div>

              <div className="grid grid-cols-3 gap-2">
                <div>
                  <label className="block font-bold text-slate-700 dark:text-slate-300 mb-1">Type</label>
                  <select
                    value={eventType}
                    onChange={e => setEventType(e.target.value as HealthCalendarEvent['eventType'])}
                    className="w-full p-2.5 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 font-semibold text-slate-900 dark:text-white"
                  >
                    <option value="Follow-up">Follow-up</option>
                    <option value="Medication">Medication</option>
                    <option value="Lab Test">Lab Test</option>
                    <option value="Checkup">Checkup</option>
                  </select>
                </div>
                <div>
                  <label className="block font-bold text-slate-700 dark:text-slate-300 mb-1">Date *</label>
                  <input
                    type="date"
                    required
                    value={date}
                    onChange={e => setDate(e.target.value)}
                    className="w-full p-2.5 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 font-semibold text-slate-900 dark:text-white"
                  />
                </div>
                <div>
                  <label className="block font-bold text-slate-700 dark:text-slate-300 mb-1">Time *</label>
                  <input
                    type="text"
                    required
                    value={time}
                    onChange={e => setTime(e.target.value)}
                    className="w-full p-2.5 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 font-semibold text-slate-900 dark:text-white"
                  />
                </div>
              </div>

              <div>
                <label className="block font-bold text-slate-700 dark:text-slate-300 mb-1">Notes</label>
                <input
                  type="text"
                  placeholder="Optional clinical remarks"
                  value={notes}
                  onChange={e => setNotes(e.target.value)}
                  className="w-full p-2.5 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-white"
                />
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setShowAddModal(false)}
                  className="px-4 py-2 rounded-xl bg-slate-100 dark:bg-slate-800 font-bold text-slate-700 dark:text-slate-300 cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isSaving}
                  className="px-4 py-2 rounded-xl bg-sky-600 hover:bg-sky-700 text-white font-bold cursor-pointer disabled:opacity-50"
                >
                  {isSaving ? 'Scheduling…' : 'Schedule'}
                </button>
              </div>
            </form>
          </div>
        </div>,
        document.body
      )}
    </div>
  );
};
