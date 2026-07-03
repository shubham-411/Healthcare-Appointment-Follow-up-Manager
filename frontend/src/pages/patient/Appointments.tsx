import { useEffect, useState } from 'react';
import Nav from '../../components/Nav';
import { apiFetch } from '../../api/client';
import { useSession } from '../../api/useSession';

const STATUS_STYLES: Record<string, string> = {
  active: 'bg-blue-100 text-blue-700',
  completed: 'bg-green-100 text-green-700',
  cancelled: 'bg-slate-200 text-slate-600'
};

export default function PatientAppointments() {
  const { user } = useSession();
  const [appointments, setAppointments] = useState<any[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [cancellingId, setCancellingId] = useState<string | null>(null);

  async function load() {
    const d = await apiFetch('/api/appointments');
    setAppointments(d.appointments || []);
  }

  useEffect(() => {
    load();
  }, []);

  async function cancel(id: string) {
    setError(null);
    setCancellingId(id);
    try {
      await apiFetch(`/api/appointments/${id}/cancel`, { method: 'POST' });
      await load();
    } catch (err: any) {
      setError(err.message);
    } finally {
      setCancellingId(null);
    }
  }

  return (
    <>
      <Nav role={user?.role} name={user?.name} />
      <main className="max-w-4xl mx-auto px-6 py-10">
        <h1 className="text-2xl font-bold mb-6">Appointment History</h1>
        {error && <p className="text-red-600 text-sm mb-4">{error}</p>}

        <div className="space-y-4">
          {appointments.map((a) => (
            <div key={a._id} className="card">
              <div className="flex justify-between items-start">
                <div>
                  <p className="font-semibold">Dr. {a.doctorId.userId.name}</p>
                  <p className="text-sm text-slate-500">{new Date(a.slotId.startTime).toLocaleString()}</p>
                </div>
                <div className="flex items-center gap-2">
                  <span className={`badge ${STATUS_STYLES[a.status]}`}>{a.status}</span>
                  {a.status === 'active' && (
                    <button className="btn-secondary text-xs py-1" disabled={cancellingId === a._id} onClick={() => cancel(a._id)}>
                      {cancellingId === a._id ? 'Cancelling...' : 'Cancel'}
                    </button>
                  )}
                </div>
              </div>

              {a.cancelReason && <p className="text-sm text-red-600 mt-2">Reason: {a.cancelReason}</p>}
              <p className="text-sm mt-2">Symptoms: {a.symptoms}</p>

              {a.postVisitSummary && (
                <div className="mt-3 bg-slate-50 rounded-lg p-3 text-sm">
                  <p className="font-medium mb-1">Visit summary</p>
                  <p>{a.postVisitSummary.summary}</p>
                  {a.postVisitSummary.medicationSchedule?.length > 0 && (
                    <>
                      <p className="font-medium mt-2">Medications</p>
                      <ul className="list-disc list-inside">
                        {a.postVisitSummary.medicationSchedule.map((m: any, i: number) => (
                          <li key={i}>{m.medication} — {m.dosage} ({m.timing})</li>
                        ))}
                      </ul>
                    </>
                  )}
                  {a.postVisitSummary.followUpSteps?.length > 0 && (
                    <>
                      <p className="font-medium mt-2">Follow-up steps</p>
                      <ul className="list-disc list-inside">
                        {a.postVisitSummary.followUpSteps.map((s: string, i: number) => (
                          <li key={i}>{s}</li>
                        ))}
                      </ul>
                    </>
                  )}
                </div>
              )}
            </div>
          ))}
          {appointments.length === 0 && <p className="text-slate-500">No appointments yet.</p>}
        </div>
      </main>
    </>
  );
}
