import React, { createContext, useContext, useState, useCallback } from 'react';
import { api, getStoredToken, setStoredToken } from '../services/api';

const USER_STORAGE_KEY = 'warung_user';
const AuthContext = createContext(null);

function loadStoredUser() {
  try {
    const raw = sessionStorage.getItem(USER_STORAGE_KEY);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

export function AuthProvider({ children }) {
  const [user, setUser] = useState(() => loadStoredUser());
  const [token, setToken] = useState(() => getStoredToken());

  const login = useCallback(async (identifier, password) => {
    const data = await api.login(identifier, password);
    setStoredToken(data.token);
    sessionStorage.setItem(USER_STORAGE_KEY, JSON.stringify(data.user));
    setToken(data.token);
    setUser(data.user);
    return data.user;
  }, []);

  const logout = useCallback(() => {
    setStoredToken('');
    sessionStorage.removeItem(USER_STORAGE_KEY);
    setToken('');
    setUser(null);
  }, []);

  const value = {
    user,
    token,
    isAuthenticated: Boolean(user && token),
    login,
    logout
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth harus digunakan di dalam AuthProvider');
  }
  return ctx;
}
