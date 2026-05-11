import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { authClient, clearAuthToken, setAuthToken } from '../api/client';

const AuthContext = createContext(null);

function readStoredAuth() {
  const token = localStorage.getItem('token');
  const rawUser = localStorage.getItem('user');

  if (!token) {
    clearAuthToken();
    return { token: null, user: null };
  }

  try {
    const user = rawUser ? JSON.parse(rawUser) : null;
    setAuthToken(token);
    return { token, user };
  } catch {
    clearAuthToken();
    return { token: null, user: null };
  }
}

function mapProfileToUser(profile) {
  const user = profile?.user || {};
  return {
    user_id: user.user_id,
    username: user.username,
    full_name: user.full_name,
    email: user.email,
    phone: user.phone,
    user_role: user.user_role || user.user_type,
    user_type: user.user_type,
    linked_entity_id: user.linked_entity_id,
    can_create_order: user.can_create_order,
    can_approve_order: user.can_approve_order,
    can_create_lead: user.can_create_lead,
    can_assign: user.can_assign,
    status: user.status,
    manager: profile?.manager || null,
    hunter: profile?.hunter || null,
  };
}

export function AuthProvider({ children }) {
  const initialAuth = useMemo(() => readStoredAuth(), []);
  const [authState, setAuthState] = useState(initialAuth);
  const [authLoading, setAuthLoading] = useState(Boolean(initialAuth.token));

  const persistAuth = useCallback((token, user) => {
    setAuthToken(token);
    localStorage.setItem('user', JSON.stringify(user));
    setAuthState({ token, user });
  }, []);

  const loadCurrentUser = useCallback(async (accessToken) => {
    const response = await authClient.get('/auth/me/profile', {
      headers: { Authorization: `Bearer ${accessToken}` },
    });
    return mapProfileToUser(response.data);
  }, []);

  useEffect(() => {
    let active = true;

    async function bootstrap() {
      if (!initialAuth.token) {
        setAuthLoading(false);
        return;
      }

      try {
        const user = await loadCurrentUser(initialAuth.token);
        if (active) {
          persistAuth(initialAuth.token, user);
        }
      } catch {
        if (active) {
          clearAuthToken();
          setAuthState({ token: null, user: null });
        }
      } finally {
        if (active) {
          setAuthLoading(false);
        }
      }
    }

    bootstrap();
    return () => {
      active = false;
    };
  }, [initialAuth.token, loadCurrentUser, persistAuth]);

  const login = useCallback(async (email, password) => {
    const response = await authClient.post('/auth/login', { email, password });
    const accessToken = response.data.access_token;
    const user = await loadCurrentUser(accessToken);
    persistAuth(accessToken, user);
    return user;
  }, [loadCurrentUser, persistAuth]);

  const logout = useCallback(() => {
    clearAuthToken();
    setAuthState({ token: null, user: null });
    setAuthLoading(false);
  }, []);

  const value = useMemo(() => ({
    user: authState.user,
    manager: authState.user?.manager || null,
    hunter: authState.user?.hunter || null,
    token: authState.token,
    authLoading,
    isAuthenticated: Boolean(authState.token && authState.user),
    login,
    logout,
  }), [authLoading, authState.token, authState.user, login, logout]);

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within AuthProvider');
  }
  return context;
}
