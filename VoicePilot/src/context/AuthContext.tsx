import React, { createContext, useContext, useEffect, useState } from 'react';
import { api, setApiToken } from '../api/client';
import {
  deleteSessionValue,
  getSessionValue,
  setSessionValue
} from '../storage/sessionStorage';
import type { User } from '../types';

type SessionResponse = { token: string; user: User };
type StoredSession = SessionResponse;

type AuthValue = {
  user: User | null;
  token: string | null;
  loading: boolean;
  signup: (input: Omit<User, 'id' | 'verified' | 'availability' | 'voiceIntroText'>, password: string) => Promise<void>;
  login: (email: string, password: string) => Promise<void>;
  logout: () => Promise<void>;
  verify: (code: string) => Promise<void>;
  resendVerification: () => Promise<string>;
  oauth: (provider: 'Google' | 'Apple') => Promise<void>;
  requestOtp: (phone: string) => Promise<string>;
  verifyOtp: (phone: string, code: string) => Promise<void>;
};

const AuthContext = createContext<AuthValue | null>(null);
const KEY = 'voicepilot.session.v2';

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [token, setToken] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  const saveSession = async (session: StoredSession | null) => {
    setUser(session?.user ?? null);
    setToken(session?.token ?? null);
    setApiToken(session?.token ?? null);
    if (session) await setSessionValue(KEY, JSON.stringify(session));
    else await deleteSessionValue(KEY);
  };

  useEffect(() => {
    (async () => {
      try {
        const value = await getSessionValue(KEY);
        if (!value) return;
        const session = JSON.parse(value) as StoredSession;
        setApiToken(session.token);
        const response = await api<{ user: User }>('/api/me');
        await saveSession({ token: session.token, user: response.user });
      } catch {
        await saveSession(null);
      } finally {
        setLoading(false);
      }
    })();
  }, []);

  const signup: AuthValue['signup'] = async (input, password) => {
    const response = await api<SessionResponse>('/api/auth/signup', {
      method: 'POST',
      auth: false,
      body: { ...input, password }
    });
    await saveSession(response);
  };

  const login = async (email: string, password: string) => {
    const response = await api<SessionResponse>('/api/auth/login', {
      method: 'POST',
      auth: false,
      body: { email, password }
    });
    await saveSession(response);
  };

  const logout = async () => {
    try {
      if (token) await api('/api/auth/logout', { method: 'POST' });
    } finally {
      await saveSession(null);
    }
  };

  const verify = async (code: string) => {
    const response = await api<{ user: User }>('/api/auth/verify-email', {
      method: 'POST',
      body: { code }
    });
    if (!token) throw new Error('Session is missing.');
    await saveSession({ token, user: response.user });
  };

  const resendVerification = async () => {
    const response = await api<{ message: string; devVerificationCode?: string }>(
      '/api/auth/resend-verification',
      { method: 'POST' }
    );
    return response.devVerificationCode ?? 'sent';
  };

  const oauth = async (provider: 'Google' | 'Apple') => {
    const response = await api<SessionResponse>('/api/auth/oauth', {
      method: 'POST',
      auth: false,
      body: { provider: provider.toUpperCase() }
    });
    await saveSession(response);
  };

  const requestOtp = async (phone: string) => {
    const response = await api<{ devCode?: string }>('/api/auth/phone/request', {
      method: 'POST',
      auth: false,
      body: { phone }
    });
    return response.devCode ?? 'sent';
  };

  const verifyOtp = async (phone: string, code: string) => {
    const response = await api<SessionResponse>('/api/auth/phone/verify', {
      method: 'POST',
      auth: false,
      body: { phone, code }
    });
    await saveSession(response);
  };

  return (
    <AuthContext.Provider value={{
      user, token, loading, signup, login, logout, verify,
      resendVerification, oauth, requestOtp, verifyOtp
    }}>
      {children}
    </AuthContext.Provider>
  );
}

export const useAuth = () => {
  const value = useContext(AuthContext);
  if (!value) throw new Error('AuthProvider missing');
  return value;
};
