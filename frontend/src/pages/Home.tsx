import { Link } from 'react-router-dom';
import Nav from '../components/Nav';
import { useSession } from '../api/useSession';

export default function Home() {
  const { user } = useSession();

  return (
    <>
      <Nav role={user?.role} name={user?.name} />
      <main className="max-w-4xl mx-auto px-6 py-16 text-center">
        <h1 className="text-4xl font-bold mb-4">Healthcare Appointment & Follow-up Manager</h1>
        <p className="text-slate-600 mb-8">
          Book doctor appointments, get AI-powered symptom triage before your visit, and
          receive a friendly summary with medication reminders afterward.
        </p>
        <div className="flex justify-center gap-4">
          <Link to="/register" className="btn-primary">Get Started</Link>
          <Link to="/login" className="btn-secondary">Login</Link>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mt-16 text-left">
          <div className="card">
            <h3 className="font-semibold mb-2">🗓️ For Patients</h3>
            <p className="text-sm text-slate-600">Find a slot, hold it for 5 minutes, and confirm — no double-booking, ever.</p>
          </div>
          <div className="card">
            <h3 className="font-semibold mb-2">🩺 For Doctors</h3>
            <p className="text-sm text-slate-600">Manage schedules, mark leave days, and auto-cancel affected appointments.</p>
          </div>
          <div className="card">
            <h3 className="font-semibold mb-2">🛠️ For Admins</h3>
            <p className="text-sm text-slate-600">Oversee all doctors, appointments, and system notification health.</p>
          </div>
        </div>
      </main>
    </>
  );
}
