import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import api, { setAuthToken } from '../api/client';
import type { User } from '../types';

interface SetupStatus {
  needsAdminSetup: boolean;
  passcodeRequired: boolean;
}

interface AuthContextValue {
  user: User | null;
  token: string | null;
  loading: boolean;
  setupStatus: SetupStatus;
  login: (email: string, password: string) => Promise<User>;
  register: (payload: {
    name: string;
    email: string;
    password: string;
    phone?: string;
    address?: string;
  }) => Promise<string>;
  setupAdmin: (payload: {
    name: string;
    email: string;
    password: string;
    passcode?: string;
  }) => Promise<User>;
  logout: () => void;
  updateUserState: (nextUser: User) => void;
  refreshSetupStatus: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [token, setToken] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [setupStatus, setSetupStatus] = useState<SetupStatus>({
    needsAdminSetup: false,
    passcodeRequired: false,
  });

  const refreshSetupStatus = useCallback(async () => {
    try {
      const { data } = await api.get<SetupStatus>('/auth/setup-status');
      setSetupStatus(data);
    } catch {
      // ignore on boot if offline
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    refreshSetupStatus();
  }, [refreshSetupStatus]);

  const login = useCallback(async (email: string, password: string) => {
    const { data } = await api.post<{ token: string; user: User }>('/auth/login', {
      email,
      password,
    });
    setAuthToken(data.token);
    setToken(data.token);
    setUser(data.user);
    return data.user;
  }, []);

  const register = useCallback(
    async (payload: {
      name: string;
      email: string;
      password: string;
      phone?: string;
      address?: string;
    }) => {
      const { data } = await api.post<{ message: string }>('/auth/register', payload);
      return data.message;
    },
    []
  );

  const setupAdmin = useCallback(
    async (payload: {
      name: string;
      email: string;
      password: string;
      passcode?: string;
    }) => {
      const { data } = await api.post<{ token: string; user: User }>(
        '/auth/setup-admin',
        payload
      );
      setAuthToken(data.token);
      setToken(data.token);
      setUser(data.user);
      setSetupStatus((prev) => ({ ...prev, needsAdminSetup: false }));
      return data.user;
    },
    []
  );

  const logout = useCallback(() => {
    setAuthToken(null);
    setToken(null);
    setUser(null);
  }, []);

  const updateUserState = useCallback((nextUser: User) => {
    setUser(nextUser);
  }, []);

  return (
    <AuthContext.Provider
      value={{
        user,
        token,
        loading,
        setupStatus,
        login,
        register,
        setupAdmin,
        logout,
        updateUserState,
        refreshSetupStatus,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider');
  return ctx;
}
