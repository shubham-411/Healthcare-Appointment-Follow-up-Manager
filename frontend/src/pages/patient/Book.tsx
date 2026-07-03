import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import Nav from '../../components/Nav';
import { apiFetch } from '../../api/client';
import { useSession } from '../../api/useSession';

export default function BookAppointment() {
  const navigate = useNavigate();
  const { user } = useSession();
  const [doctors, setDoctors] = useState<any[]>([]);
  const [doctorId, setDoctorId] = useState('');
  const [date, setDate] = useState(new Date().toISOString().slice(0, 10));
  const [slots, setSlots] = useState<any[]>([]);
  const [onLeave, setOnLeave] = useState(false);
  const [heldSlot, setHeldSlot] = useState<any>(null);
  const [secondsLeft, setSecondsLeft] = useState(0);
  const [symptoms, setSymptoms] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [confirming, setConfirming] = useState(false);
  const [confirmedAppointment, setConfirmedAppointment] = useState<any>(null);

  useEffect(() => {
    apiFetch('/api/doctors').then((d) => {
      setDoctors(d.doctors || []);
      if (d.doctors?.[0]) setDoctorId(d.doctors[0]._id);
    });
  }, []);

  useEffect(() => {
    if (!doctorId || !date) return;
    setHeldSlot(null);
    setError(null);
    apiFetch(`/api/doctors/${doctorId}/slots?date=${date}`).then((d) => {
      setSlots(d.slots || []);
      setOnLeave(d.onLeave);
    });
  }, [doctorId, date]);

  useEffect(() => {
    if (!heldSlot) return;
    const expiry = new Date(heldSlot.holdExpiresAt).getTime();
    const tick = () => setSecondsLeft(Math.max(0, Math.round((expiry - Date.now()) / 1000)));
    tick();
    const interval = setInterval(tick, 1000);
    return () => clearInterval(interval);
  }, [heldSlot]);

  async function selectSlot(slot: any) {
    setError(null);
    try {
      const data = await apiFetch('/api/slots/hold', { method: 'POST', body: JSON.stringify({ slotId: slot._id }) });
      setHeldSlot(data.slot);
    } catch (err: any) {
      setError(err.message);
    }
  }

  async function confirm() {
    if (!heldSlot) return;
    setConfirming(true);
    setError(null);
    try {
      const data = await apiFetch('/api/appointments', {
        method: 'POST',
        body: JSON.stringify({ slotId: heldSlot._id, symptoms })
      });
      setConfirmedAppointment(data.appointment);
    } catch (err: any) {
      setError(err.message);
      setHeldSlot(null);
    } finally {
      setConfirming(false);
    }
  }

  if (confirmedAppointment) {
    return (
      <>
        <Nav role={user?.role} name={user?.name} />
        <main className="max-w-2xl mx-auto px-6 py-16">
          <div className="card text-center">
            <h1 className="text-2xl font-bold mb-2">✅ Appointment Confirmed</h1>
            <p className="text-slate-600 mb-6">You'll receive an email confirmation shortly.</p>
            {confirmedAppointment.preVisitSummary && (
              <div className="text-left bg-slate-50 rounded-lg p-4 mb-6">
                <p><b>Urgency:</b> {confirmedAppointment.preVisitSummary.urgency}</p>
                <p><b>Chief complaint:</b> {confirmedAppointment.preVisitSummary.chiefComplaint}</p>
                {confirmedAppointment.preVisitSummary.suggestedQuestions?.length > 0 && (
                  <>
                    <p className="mt-2 font-medium">Questions to ask your doctor:</p>
                    <ul className="list-disc list-inside">
                      {confirmedAppointment.preVisitSummary.suggestedQuestions.map((q: string, i: number) => (
                        <li key={i}>{q}</li>
                      ))}
                    </ul>
                  </>
                )}
              </div>
            )}
            <button className="btn-primary" onClick={() => navigate('/patient/dashboard')}>Back to dashboard</button>
          </div>
        </main>
      </>
    );
  }

  return (
    <>
      <Nav role={user?.role} name={user?.name} />
      <main className="max-w-3xl mx-auto px-6 py-10">
        <h1 className="text-2xl font-bold mb-6">Book an Appointment</h1>

        <div className="card space-y-4 mb-6">
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="text-sm font-medium">Doctor</label>
              <select className="input" value={doctorId} onChange={(e) => setDoctorId(e.target.value)}>
                {doctors.map((d) => (
                  <option key={d._id} value={d._id}>
                    Dr. {d.userId.name} — {d.specialisation}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="text-sm font-medium">Date</label>
              <input className="input" type="date" value={date} onChange={(e) => setDate(e.target.value)} min={new Date().toISOString().slice(0, 10)} />
            </div>
          </div>

          {onLeave && <p className="text-amber-600 text-sm">This doctor is on leave on the selected date. Please pick another date.</p>}

          {!onLeave && (
            <div>
              <label className="text-sm font-medium block mb-2">Available slots</label>
              <div className="grid grid-cols-4 gap-2">
                {slots.filter((s) => s.status === 'available').map((s) => (
                  <button
                    key={s._id}
                    onClick={() => selectSlot(s)}
                    className={`text-sm py-2 rounded-lg border ${heldSlot?._id === s._id ? 'bg-brand-600 text-white border-brand-600' : 'border-slate-300 hover:bg-slate-100'}`}
                  >
                    {new Date(s.startTime).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                  </button>
                ))}
                {slots.filter((s) => s.status === 'available').length === 0 && (
                  <p className="text-slate-500 text-sm col-span-4">No available slots for this date.</p>
                )}
              </div>
            </div>
          )}
        </div>

        {heldSlot && (
          <div className="card space-y-4">
            <p className="text-sm text-amber-700 bg-amber-50 rounded-lg px-3 py-2">
              🔒 Slot held — complete booking within <b>{secondsLeft}s</b> or it will be released automatically.
            </p>
            <div>
              <label className="text-sm font-medium">Describe your symptoms</label>
              <textarea className="input" rows={4} value={symptoms} onChange={(e) => setSymptoms(e.target.value)} placeholder="e.g. persistent headache for 3 days, mild fever..." />
            </div>
            {error && <p className="text-red-600 text-sm">{error}</p>}
            <button className="btn-primary w-full" disabled={confirming || symptoms.length < 3 || secondsLeft === 0} onClick={confirm}>
              {confirming ? 'Confirming (analyzing symptoms)...' : 'Confirm booking'}
            </button>
          </div>
        )}
        {!heldSlot && error && <p className="text-red-600 text-sm mt-2">{error}</p>}
      </main>
    </>
  );
}
