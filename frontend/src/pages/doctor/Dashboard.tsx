import { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import Nav from '../../components/Nav';
import { apiFetch } from '../../api/client';
import { useSession } from '../../api/useSession';

const API_BASE = import.meta.env.VITE_API_BASE_URL || '';

export default function DoctorDashboard() {
  const { user } = useSession();
  const [appointments, setAppointments] = useState<any[]>([]);
  const [notesDraft, setNotesDraft] = useState<Record<string, string>>({});
  const [submittingId, setSubmittingId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [searchParams] = useSearchParams();
  const calendarStatus = searchParams.get('calendar');

  async function load() {
    const d = await apiFetch('/api/appointments');
    setAppointments(d.appointments || []);
  }

  useEffect(() => {
    load();
  }, []);

  async function submitSummary(id: string) {
    const notes = notesDraft[id];
    if (!notes || notes.length < 3) return;
    setSubmittingId(id);
    setError(null);
    try {
      await apiFetch(`/api/appointments/${id}/summary`, { method: 'POST', body: JSON.stringify({ notes }) });
      await load();
    } catch (err: any) {
      setError(err.message);
    } finally {
      setSubmittingId(null);
    }
  }

  const active = appointments.filter((a) => a.status === 'active');
  const completed = appointments.filter((a) => a.status === 'completed');

  return (
    <>
      <Nav role={user?.role} name={user?.name} />
      <main className="max-w-4xl mx-auto px-6 py-10">
        <div className="flex items-center justify-between mb-6">
          <h1 className="text-2xl font-bold">Doctor Dashboard</h1>
          <div className="flex gap-2">
            <Link to="/doctor/leave" className="btn-secondary">Manage leave</Link>
            <a href={`${API_BASE}/api/google/oauth`} className="btn-primary">
              {calendarStatus === 'connected' ? '✓ Calendar connected' : 'Connect Google Calendar'}
            </a>
          </div>
        </div>
        {calendarStatus === 'error' && <p className="text-red-600 text-sm mb-4">Google Calendar connection failed — please try again.</p>}
        {error && <p className="text-red-600 text-sm mb-4">{error}</p>}

        <h2 className="font-semibold mb-3">Upcoming appointments</h2>
        <div className="space-y-4 mb-10">
          {active.map((a) => (
            <div key={a._id} className="card">
              <p className="font-semibold">{a.patientId.name}</p>
              <p className="text-sm text-slate-500">{new Date(a.slotId.startTime).toLocaleString()}</p>
              <p className="text-sm mt-2">Symptoms: {a.symptoms}</p>
              {a.preVisitSummary && (
                <p className="text-sm mt-1">
                  <b>AI triage:</b> {a.preVisitSummary.urgency} urgency — {a.preVisitSummary.chiefComplaint}
                </p>
              )}
              <div className="mt-3">
                <label className="text-sm font-medium">Post-visit clinical notes</label>
                <textarea
                  className="input"
                  rows={3}
                  placeholder="Write your raw clinical notes; AI will generate a patient-friendly summary + medication schedule."
                  value={notesDraft[a._id] || ''}
                  onChange={(e) => setNotesDraft({ ...notesDraft, [a._id]: e.target.value })}
                />
                <button className="btn-primary mt-2" disabled={submittingId === a._id} onClick={() => submitSummary(a._id)}>
                  {submittingId === a._id ? 'Generating summary...' : 'Complete visit & generate summary'}
                </button>
              </div>
            </div>
          ))}
          {active.length === 0 && <p className="text-slate-500">No upcoming appointments.</p>}
        </div>

        <h2 className="font-semibold mb-3">Recently completed</h2>
        <div className="space-y-3">
          {completed.slice(0, 5).map((a) => (
            <div key={a._id} className="card">
              <p className="font-semibold">{a.patientId.name}</p>
              <p className="text-sm text-slate-500">{new Date(a.slotId.startTime).toLocaleString()}</p>
              {a.postVisitSummary?.unavailable && <p className="text-amber-600 text-sm mt-1">AI summary temporarily unavailable — raw notes saved.</p>}
            </div>
          ))}
        </div>
      </main>
    </>
  );
}
