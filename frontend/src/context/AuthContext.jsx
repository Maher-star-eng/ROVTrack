/**
 * AuthContext.jsx
 * Tracks auth/setup state for the single-user app. Exposes login, setup,
 * logout, and the booleans the router needs to gate pages.
 */

import { createContext, useContext, useEffect, useState, useCallback } from 'react';
import client, { unwrap } from '../api/client';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [loading, setLoading] = useState(true);
  const [authenticated, setAuthenticated] = useState(false);
  const [needsSetup, setNeedsSetup] = useState(false);
  const [user, setUser] = useState(null);

  const refresh = useCallback(async () => {
    try {
      const status = await unwrap(client.get('/auth/status'));
      setNeedsSetup(status.needsSetup);
      setAuthenticated(status.authenticated);
      if (status.authenticated) {
        try {
          setUser(await unwrap(client.get('/auth/me')));
        } catch {
          setUser(null);
        }
      }
    } catch {
      setAuthenticated(false);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    refresh();
  }, [refresh]);

  const login = async (username, password) => {
    await unwrap(client.post('/auth/login', { username, password }));
    await refresh();
  };

  const setup = async (payload) => {
    await unwrap(client.post('/auth/setup', payload));
    await refresh();
  };

  const logout = async () => {
    try {
      await client.post('/auth/logout');
    } finally {
      setAuthenticated(false);
      setUser(null);
    }
  };

  const value = { loading, authenticated, needsSetup, user, login, setup, logout, refresh };
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used within AuthProvider');
  return ctx;
}
