import { createContext, useContext, useState, useEffect } from 'react';
import type { ReactNode } from 'react';
import { authApi } from './api';

interface User {
  id: string;
  first_name: string;
  last_name: string;
  full_name: string | null;
  email: string;
  role: string;
  user_type: string | null;
  user_role: string | null;
  linked_entity_id: string | null;
}

interface AuthContextType {
  user: User | null;
  loading: boolean;
  login: (email: string, password: string) => Promise<void>;
  logout: () => void;
  refreshUser: () => Promise<void>;
}

const AuthContext = createContext<AuthContextType>(null!);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const token = localStorage.getItem('manager_token');
    if (token) {
      authApi.me()
        .then(res => setUser(normalizeUser(res.data)))
        .catch(() => localStorage.removeItem('manager_token'))
        .finally(() => setLoading(false));
    } else {
      setLoading(false);
    }
  }, []);

  const normalizeUser = (data: any): User => {
    const fullName: string = data.full_name ?? '';
    const parts = fullName.trim().split(' ');
    const first_name = parts[0] ?? '';
    const last_name = parts.slice(1).join(' ') || '';
    const role = data.user_role ?? data.user_type ?? '';
    return {
      id: data.user_id,
      first_name,
      last_name,
      full_name: data.full_name ?? null,
      email: data.email,
      role,
      user_type: data.user_type ?? null,
      user_role: data.user_role ?? null,
      linked_entity_id: data.linked_entity_id ?? null,
    };
  };

  const login = async (email: string, password: string) => {
    const res = await authApi.login(email, password);
    const { access_token } = res.data;
    localStorage.setItem('manager_token', access_token);
    const me = await authApi.me();
    const role = (me.data.user_role ?? me.data.user_type ?? '').toLowerCase();
    if (!role.includes('manager')) {
      localStorage.removeItem('manager_token');
      throw new Error('Access restricted to managers only');
    }
    setUser(normalizeUser(me.data));
  };

  const logout = () => {
    localStorage.removeItem('manager_token');
    setUser(null);
  };

  const refreshUser = async () => {
    const res = await authApi.me();
    setUser(normalizeUser(res.data));
  };

  return (
    <AuthContext.Provider value={{ user, loading, login, logout, refreshUser }}>
      {children}
    </AuthContext.Provider>
  );
}

export const useAuth = () => useContext(AuthContext);
