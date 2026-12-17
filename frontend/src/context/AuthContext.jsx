import React, { createContext, useContext, useEffect, useState } from 'react';
import { api, clearCache, refreshSession, setAccessToken } from '../services/api';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  // Default period matches the seeded Vespera dataset month (2026-12) and stays user-selectable.
  const [period, setPeriod] = useState('2026-12');

  useEffect(() => {
    refreshSession()
      .then((res) => setUser(res?.user || null))
      .catch(() => setUser(null))
      .finally(() => setLoading(false));
  }, []);

  async function login(credentials) {
    clearCache();
    const res = await api.auth.login(credentials);
    setAccessToken(res.accessToken);
    setUser(res.user);
    return res.user;
  }

  async function register(payload) {
    clearCache();
    const res = await api.auth.register(payload);
    setAccessToken(res.accessToken);
    setUser(res.user);
    return res.user;
  }

  async function logout() {
    await api.auth.logout().catch(() => {});
    setAccessToken(null);
    clearCache();
    setUser(null);
  }

  return (
    <AuthContext.Provider value={{ user, loading, period, setPeriod, login, register, logout }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  return useContext(AuthContext);
}
