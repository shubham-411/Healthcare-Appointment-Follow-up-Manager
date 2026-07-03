import { useEffect, useState } from 'react';
import Nav from '../../components/Nav';
import { apiFetch } from '../../api/client';
import { useSession } from '../../api/useSession';

export default function AdminDoctors() {
  const { user } = useSession();
  const [doctors, setDoctors] = useState<any[]>([]);
  const [dateByDoctor, setDateByDoctor] = useState<Record<string, string>>({});
  const [busyId, setBusyId] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function load() {
    const d = await apiFetch('/api/doctors');
    setDoctors(d.doctors || []);
  }

  useEffect(() => {
    load();
  }, []);

  async function markLeave(doctorId: string) {
    const date = dateByDoctor[doctorId] || new Date().toISOString().slice(0, 10);
    setBusyId(doctorId);
    setError(null);
    setMessage(null);
    try {
      await apiFetch(`/api/doctors/${doctorId}/leave`, { method: 'POST', body: JSON.stringify({ date }) });
      setMessage(`Leave marked for ${date}. Affected appointments are being cancelled in the background.`);
      await load();
    } catch (err: any) {
      setError(err.message);
    } finally {
      setBusyId(null);
    }
  }

  return (
    <>
      <Nav role={user?.role} name={user?.name} />
      <main className="max-w-4xl mx-auto px-6 py-10">
        <h1 className="text-2xl font-bold mb-6">Doctors</h1>
        {message && <p className="text-green-700 text-sm bg-green-50 rounded-lg px-3 py-2 mb-4">{message}</p>}
        {error && <p className="text-red-600 text-sm mb-4">{error}</p>}

        <div className="space-y-4">
          {doctors.map((doc) => (
            <div key={doc._id} className="card">
              <div className="flex justify-between items-start">
                <div>
                  <p className="font-semibold">Dr. {doc.userId.name}</p>
                  <p className="text-sm text-slate-500">
                    {doc.specialisation} · {doc.workingHoursStart}–{doc.workingHoursEnd} · {doc.slotDurationMin}min slots
                  </p>
                  {doc.leaveDays?.length > 0 && (
                    <p className="text-xs text-amber-600 mt-1">
                      On leave: {doc.leaveDays.map((d: string) => new Date(d).toLocaleDateString()).join(', ')}
                    </p>
                  )}
                </div>
                <div className="flex items-center gap-2">
                  <input
                    type="date"
                    className="input py-1 text-sm"
                    value={dateByDoctor[doc._id] || new Date().toISOString().slice(0, 10)}
                    onChange={(e) => setDateByDoctor({ ...dateByDoctor, [doc._id]: e.target.value })}
                  />
                  <button className="btn-secondary text-sm py-1" disabled={busyId === doc._id} onClick={() => markLeave(doc._id)}>
                    {busyId === doc._id ? 'Marking...' : 'Mark leave'}
                  </button>
                </div>
              </div>
            </div>
          ))}
          {doctors.length === 0 && <p className="text-slate-500">No doctors registered yet.</p>}
        </div>
      </main>
    </>
  );
}
