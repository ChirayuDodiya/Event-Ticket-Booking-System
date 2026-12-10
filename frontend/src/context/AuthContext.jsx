import { createContext, useContext, useState } from 'react';
import {
  clearAuthSession,
  getStoredToken,
  getStoredUser,
  saveAuthSession,
} from '../api/client';
import { loginRequest, registerRequest } from '../api/auth.api';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [token, setToken] = useState(() => getStoredToken());
  const [user, setUser] = useState(() => getStoredUser());

  function applySession(session) {
    saveAuthSession(session);
    setToken(session.token);
    setUser(session.user);
    return session;
  }

  async function login(credentials) {
    const session = await loginRequest(credentials);
    return applySession(session);
  }

  async function register(details) {
    const session = await registerRequest(details);
    return applySession(session);
  }

  function logout() {
    clearAuthSession();
    setToken(null);
    setUser(null);
  }

  const value = {
    user,
    token,
    isAuthenticated: Boolean(token && user),
    isAdmin: user?.role === 'admin',
    login,
    register,
    logout,
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth must be used inside AuthProvider');
  }
  return ctx;
}
