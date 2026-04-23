import { createContext, useContext, useState, useCallback } from 'react';
import { jwtDecode } from 'jwt-decode';
import { authClient, setAuthToken, clearAuthToken } from '../api/client';

const AuthContext = createContext(null);

function getStoredAuth() {
  const savedToken = localStorage.getItem('token');
  const savedUser = localStorage.getItem('user');

  if (!savedToken || !savedUser) {
    clearAuthToken();
    return { token: null, user: null };
  }

  try {
    const parsedUser = JSON.parse(savedUser);
    setAuthToken(savedToken);
    return { token: savedToken, user: parsedUser };
  } catch {
    clearAuthToken();
    return { token: null, user: null };
  }
}

export function AuthProvider({ children }) {
  const [authState, setAuthState] = useState(() => getStoredAuth());
  const { user, token } = authState;

  const login = useCallback(async (username, password) => {
    const res = await authClient.post('/auth/login', { email: username, password });
    const { access_token } = res.data;

    // Decode JWT payload
    const decoded = jwtDecode(access_token);
    const userData = {
      user_id:           decoded.sub || decoded.user_id,
      user_role:         decoded.user_role || decoded.role,
      full_name:         decoded.full_name || decoded.name || username,
      linked_entity_id:  decoded.linked_entity_id,
    };

    setAuthToken(access_token);
    setAuthState({ user: userData, token: access_token });
    
    // Save to localStorage
    localStorage.setItem('user', JSON.stringify(userData));
    return userData;
  }, []);

  const logout = useCallback(() => {
    clearAuthToken();
    setAuthState({ user: null, token: null });
  }, []);

  return (
    <AuthContext.Provider value={{ user, token, login, logout, isAuthenticated: !!user && !!token }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used within AuthProvider');
  return ctx;
}
