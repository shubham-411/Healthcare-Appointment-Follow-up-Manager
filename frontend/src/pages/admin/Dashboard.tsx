import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import Nav from '../../components/Nav';
import { apiFetch } from '../../api/client';
import { useSession } from '../../api/useSession';

export default function AdminDashboard() {
  const { user } = useSession();
  const [appointments, setAppointments] = useState<any[]>([]);
  const [doctors, setDoctors] = useState<any[]>([]);

  useEffect(() => {
    apiFetch('/api/appointments').then((d) => setAppointments(d.appointments || []));
    apiFetch('/api/doctors').then((d) => setDoctors(d.doctors || []));
  }, []);

  const active = appointments.filter((a) => a.status === 'active').length;
  const cancelled = appointments.filter((a) => a.status === 'cancelled').length;
  const completed = appointments.filter((a) => a.status === 'completed').length;

  return (
    <>
      <Nav role={user?.role} name={user?.name} />
      <main className="max-w-5xl mx-auto px-6 py-10">
        <div className="flex items-center justify-between mb-6">
          <h1 className="text-2xl font-bold">Admin Overview</h1>
          <Link to="/admin/doctors" className="btn-primary">Manage doctors & leave</Link>
        </div>

        <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-10">
          <div className="card text-center">
            <p className="text-3xl font-bold">{doctors.length}</p>
            <p className="text-sm text-slate-500">Doctors</p>
          </div>
          <div className="card text-center">
            <p className="text-3xl font-bold text-blue-600">{active}</p>
            <p className="text-sm text-slate-500">Active appointments</p>
          </div>
          <div className="card text-center">
            <p className="text-3xl font-bold text-green-600">{completed}</p>
            <p className="text-sm text-slate-500">Completed</p>
          </div>
          <div className="card text-center">
            <p className="text-3xl font-bold text-slate-500">{cancelled}</p>
            <p className="text-sm text-slate-500">Cancelled</p>
          </div>
        </div>

        <h2 className="font-semibold mb-3">All appointments</h2>
        <div className="space-y-3">
          {appointments.slice(0, 20).map((a) => (
            <div key={a._id} className="card flex justify-between items-center">
              <div>
                <p className="font-medium">{a.patientId.name} → Dr. {a.doctorId.userId.name}</p>
                <p className="text-sm text-slate-500">{new Date(a.slotId.startTime).toLocaleString()}</p>
              </div>
              <span className="badge bg-slate-100 text-slate-700">{a.status}</span>
            </div>
          ))}
        </div>
      </main>
    </>
  );
}
