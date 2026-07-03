import { useEffect, useState } from 'react';
import { apiFetch } from '../api/client';

export interface SessionUser {
  id: string;
  email: string;
  role: 'admin' | 'doctor' | 'patient';
  name: string;
}

export function useSession() {
  const [user, setUser] = useState<SessionUser | null | undefined>(undefined); // undefined = loading

  useEffect(() => {
    apiFetch('/api/auth/me')
      .then((d) => setUser(d.user))
      .catch(() => setUser(null));
  }, []);

  return { user, loading: user === undefined };
}
