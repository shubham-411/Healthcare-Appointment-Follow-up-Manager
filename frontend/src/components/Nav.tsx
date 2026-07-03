import { Link, useNavigate } from 'react-router-dom';
import { apiFetch } from '../api/client';

export default function Nav({ role, name }: { role?: string; name?: string }) {
  const navigate = useNavigate();

  async function logout() {
    await apiFetch('/api/auth/logout', { method: 'POST' });
    navigate('/login');
  }

  return (
    <nav className="bg-white border-b border-slate-200 px-6 py-3 flex items-center justify-between">
      <Link to="/" className="font-bold text-brand-700">
        🩺 Healthcare Manager
      </Link>
      <div className="flex items-center gap-4 text-sm">
        {name && (
          <span className="text-slate-600">
            {name} · {role}
          </span>
        )}
        {name ? (
          <button onClick={logout} className="btn-secondary text-sm py-1">
            Logout
          </button>
        ) : (
          <>
            <Link to="/login" className="text-brand-700">
              Login
            </Link>
            <Link to="/register" className="btn-primary text-sm py-1">
              Sign up
            </Link>
          </>
        )}
      </div>
    </nav>
  );
}
