import { createContext, useCallback, useContext, useMemo, useState } from 'react';
import * as authApi from '../api/auth';
import { useToast } from './ToastContext';

const AuthContext = createContext(null);

const TOKEN_KEY = 'authToken';
const USER_KEY = 'currentUser';

function readStoredSession() {
  try {
    const token = localStorage.getItem(TOKEN_KEY);
    const rawUser = localStorage.getItem(USER_KEY);

    if (token && rawUser) {
      return { token, user: JSON.parse(rawUser) };
    }

    // Clean up half-written sessions.
    if (token || rawUser) {
      localStorage.removeItem(TOKEN_KEY);
      localStorage.removeItem(USER_KEY);
    }
  } catch {
    localStorage.removeItem(TOKEN_KEY);
    localStorage.removeItem(USER_KEY);
  }
  return { token: null, user: null };
}

export function AuthProvider({ children }) {
  const { showNotification } = useToast();
  const [session, setSession] = useState(readStoredSession);

  const persistSession = useCallback((user, token) => {
    localStorage.setItem(TOKEN_KEY, token);
    localStorage.setItem(USER_KEY, JSON.stringify(user));
    setSession({ user, token });
  }, []);

  const login = useCallback(
    async ({ email, password }) => {
      const response = await authApi.login({ email, password });
      persistSession(response.user, response.token);
      showNotification('Signed in. Welcome back!', 'success');
      return response;
    },
    [persistSession, showNotification],
  );

  const register = useCallback(
    async ({ name, email, password }) => {
      const response = await authApi.register({ name, email, password });
      persistSession(response.user, response.token);
      showNotification('Account created. Happy reading!', 'success');
      return response;
    },
    [persistSession, showNotification],
  );

  const logout = useCallback(() => {
    localStorage.removeItem(TOKEN_KEY);
    localStorage.removeItem(USER_KEY);
    setSession({ user: null, token: null });
    showNotification("You've been signed out.", 'info');
  }, [showNotification]);

  const value = useMemo(
    () => ({
      currentUser: session.user,
      token: session.token,
      isAuthenticated: Boolean(session.user && session.token),
      login,
      register,
      logout,
    }),
    [session, login, register, logout],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) throw new Error('useAuth must be used within an AuthProvider');
  return context;
}
