import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import Nav from '../../components/Nav';
import { apiFetch } from '../../api/client';
import { useSession } from '../../api/useSession';

export default function PatientDashboard() {
  const { user } = useSession();
  const [appointments, setAppointments] = useState<any[]>([]);

  useEffect(() => {
    apiFetch('/api/appointments').then((d) => setAppointments(d.appointments || []));
  }, []);

  const upcoming = appointments.filter((a) => a.status === 'active');

  return (
    <>
      <Nav role={user?.role} name={user?.name} />
      <main className="max-w-4xl mx-auto px-6 py-10">
        <div className="flex items-center justify-between mb-6">
          <h1 className="text-2xl font-bold">My Appointments</h1>
          <Link to="/patient/book" className="btn-primary">Book new appointment</Link>
        </div>

        {upcoming.length === 0 && <p className="text-slate-500">No upcoming appointments yet.</p>}

        <div className="space-y-4">
          {upcoming.map((a) => (
            <div key={a._id} className="card">
              <div className="flex justify-between items-start">
                <div>
                  <p className="font-semibold">Dr. {a.doctorId.userId.name}</p>
                  <p className="text-sm text-slate-500">{new Date(a.slotId.startTime).toLocaleString()}</p>
                  <p className="text-sm mt-2">Symptoms: {a.symptoms}</p>
                </div>
                {a.preVisitSummary && (
                  <span
                    className={`badge ${
                      a.preVisitSummary.urgency === 'High'
                        ? 'bg-red-100 text-red-700'
                        : a.preVisitSummary.urgency === 'Medium'
                        ? 'bg-amber-100 text-amber-700'
                        : 'bg-green-100 text-green-700'
                    }`}
                  >
                    {a.preVisitSummary.urgency} urgency
                  </span>
                )}
              </div>
              {a.preVisitSummary?.suggestedQuestions?.length > 0 && (
                <div className="mt-3 text-sm">
                  <p className="font-medium">Suggested questions for your doctor:</p>
                  <ul className="list-disc list-inside text-slate-600">
                    {a.preVisitSummary.suggestedQuestions.map((q: string, i: number) => (
                      <li key={i}>{q}</li>
                    ))}
                  </ul>
                </div>
              )}
            </div>
          ))}
        </div>

        <div className="mt-8">
          <Link to="/patient/appointments" className="text-brand-700 text-sm">
            View full history & past summaries →
          </Link>
        </div>
      </main>
    </>
  );
}
