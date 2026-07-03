import { Navigate } from 'react-router-dom';
import { useSession } from '../api/useSession';

export default function ProtectedRoute({
  roles,
  children
}: {
  roles: Array<'admin' | 'doctor' | 'patient'>;
  children: React.ReactNode;
}) {
  const { user, loading } = useSession();

  if (loading) return <div className="p-10 text-center text-slate-500">Loading...</div>;
  if (!user) return <Navigate to="/login" replace />;
  if (!roles.includes(user.role)) return <Navigate to="/" replace />;

  return <>{children}</>;
}
