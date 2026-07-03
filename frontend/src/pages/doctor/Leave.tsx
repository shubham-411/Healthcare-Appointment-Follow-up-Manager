import { useEffect, useState } from 'react';
import Nav from '../../components/Nav';
import { apiFetch } from '../../api/client';
import { useSession } from '../../api/useSession';

export default function DoctorLeave() {
  const { user } = useSession();
  const [doctorProfile, setDoctorProfile] = useState<any>(null);
  const [date, setDate] = useState(new Date().toISOString().slice(0, 10));
  const [submitting, setSubmitting] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!user) return;
    apiFetch('/api/doctors').then((d) => {
      const mine = d.doctors.find((doc: any) => doc.userId._id === user.id);
      setDoctorProfile(mine);
    });
  }, [user]);

  async function markLeave() {
    if (!doctorProfile) return;
    setSubmitting(true);
    setError(null);
    setMessage(null);
    try {
      await apiFetch(`/api/doctors/${doctorProfile._id}/leave`, { method: 'POST', body: JSON.stringify({ date }) });
      setMessage(`Marked ${date} as leave. Any existing appointments that day will be automatically cancelled and patients notified by email.`);
    } catch (err: any) {
      setError(err.message);
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <>
      <Nav role={user?.role} name={user?.name} />
      <main className="max-w-2xl mx-auto px-6 py-10">
        <h1 className="text-2xl font-bold mb-6">Manage Leave</h1>
        <div className="card space-y-4">
          <p className="text-sm text-slate-600">
            Marking a day as leave will automatically cancel any active appointments booked on that
            date and notify affected patients — handled by a background job so this page stays fast.
          </p>
          <div>
            <label className="text-sm font-medium">Leave date</label>
            <input className="input" type="date" value={date} onChange={(e) => setDate(e.target.value)} min={new Date().toISOString().slice(0, 10)} />
          </div>
          {message && <p className="text-green-700 text-sm bg-green-50 rounded-lg px-3 py-2">{message}</p>}
          {error && <p className="text-red-600 text-sm">{error}</p>}
          <button className="btn-primary" disabled={submitting || !doctorProfile} onClick={markLeave}>
            {submitting ? 'Marking...' : 'Mark as leave'}
          </button>
        </div>
      </main>
    </>
  );
}
