import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { authService } from '../services/auth/authService';
import type { AuthReason, AuthResult, AuthSession, AuthStatus, AuthUser, CodePurpose, RegisterInput, SimpleResult, SimulatedEmail } from '../services/auth/types';
import type { Role } from '../types';

const K_INBOX = 'ruletime-auth-inbox-v1';

interface AuthContextValue {
  status: AuthStatus;
  user: AuthUser | null;
  session: AuthSession | null;
  reason: AuthReason;
  /** Always true in this prototype: authentication is simulated in the browser. */
  simulated: boolean;
  inbox: SimulatedEmail | null;
  clearReason: () => void;
  login: (email: string, password: string, remember: boolean) => Promise<AuthResult>;
  loginDemo: (role: Role) => Promise<AuthResult>;
  register: (input: RegisterInput) => Promise<{ ok: true; email: string; user: AuthUser } | { ok: false; error: string; field?: string }>;
  verifyEmail: (email: string, code: string) => Promise<AuthResult>;
  resendCode: (email: string, purpose: CodePurpose) => Promise<{ ok: boolean; error?: string }>;
  requestPasswordReset: (email: string) => Promise<{ ok: boolean }>;
  verifyResetCode: (email: string, code: string) => Promise<{ ok: true; token: string } | { ok: false; error: string; code: string }>;
  resetPassword: (email: string, token: string, newPassword: string) => Promise<SimpleResult>;
  changePassword: (currentPassword: string, newPassword: string) => Promise<SimpleResult>;
  updateProfile: (patch: Partial<Pick<AuthUser, 'name' | 'institution' | 'department' | 'schemeId' | 'batchId' | 'branch' | 'avatar'>>) => Promise<AuthUser | null>;
  sessions: () => AuthSession[];
  revokeSession: (id: string) => void;
  revokeOtherSessions: () => void;
  logout: () => void;
  refresh: () => Promise<void>;
  clearInbox: () => void;
}

const AuthContext = createContext<AuthContextValue | null>(null);

function loadInbox(): SimulatedEmail | null {
  try {
    const raw = sessionStorage.getItem(K_INBOX);
    return raw ? (JSON.parse(raw) as SimulatedEmail) : null;
  } catch {
    return null;
  }
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [status, setStatus] = useState<AuthStatus>('loading');
  const [user, setUser] = useState<AuthUser | null>(null);
  const [session, setSession] = useState<AuthSession | null>(null);
  const [reason, setReason] = useState<AuthReason>(null);
  const [inbox, setInbox] = useState<SimulatedEmail | null>(() => loadInbox());
  const lastTouch = useRef(0);

  const saveInbox = useCallback((mail: SimulatedEmail | null) => {
    setInbox(mail);
    try {
      if (mail) sessionStorage.setItem(K_INBOX, JSON.stringify(mail));
      else sessionStorage.removeItem(K_INBOX);
    } catch {
      // ignore
    }
  }, []);

  const apply = useCallback((result: AuthResult): AuthResult => {
    if (result.ok) {
      setUser(result.user);
      setSession(result.session);
      setStatus('authenticated');
      setReason(null);
      saveInbox(null);
    }
    return result;
  }, [saveInbox]);

  const applyRestore = useCallback((res: Awaited<ReturnType<typeof authService.restoreSession>>) => {
    if ('user' in res) {
      setUser(res.user);
      setSession(res.session);
      setStatus('authenticated');
      setReason(null);
    } else {
      setUser(null);
      setSession(null);
      setStatus('unauthenticated');
      setReason(res.expired ? 'expired' : res.invalid ? 'invalid' : null);
    }
  }, []);

  const restore = useCallback(async () => {
    applyRestore(await authService.restoreSession());
  }, [applyRestore]);

  useEffect(() => {
    let active = true;
    authService.restoreSession().then((res) => {
      if (active) applyRestore(res);
    });
    return () => {
      active = false;
    };
  }, [applyRestore]);

  useEffect(() => {
    const onRefresh = () => void restore();
    window.addEventListener('ruletime:auth-refresh', onRefresh);
    return () => window.removeEventListener('ruletime:auth-refresh', onRefresh);
  }, [restore]);

  // Signing out or revoking a session in another tab must also end this tab's session.
  useEffect(() => {
    const onStorage = (e: StorageEvent) => {
      if (e.key === 'ruletime-auth-sessions-v1' || e.key === 'ruletime-auth-session-v1') void restore();
    };
    window.addEventListener('storage', onStorage);
    return () => window.removeEventListener('storage', onStorage);
  }, [restore]);

  // Session expiration: poll while signed in and on tab focus.
  useEffect(() => {
    if (status !== 'authenticated' || !session) return;
    const check = () => {
      const expired = new Date(session.expiresAt).getTime() <= Date.now();
      // Re-read storage so a session revoked elsewhere is detected here too.
      const live = authService.listSessions(session.userId).some((s) => s.id === session.id);
      if (!expired && live) return;
      if (!live) authService.revokeSession(session.id);
      else authService.logout(session.id);
      setUser(null);
      setSession(null);
      setStatus('unauthenticated');
      setReason(expired ? 'expired' : 'invalid');
    };
    const timer = setInterval(check, 20000);
    const onVisibility = () => document.visibilityState === 'visible' && check();
    document.addEventListener('visibilitychange', onVisibility);
    return () => {
      clearInterval(timer);
      document.removeEventListener('visibilitychange', onVisibility);
    };
  }, [status, session]);

  // Sliding session: touch at most once a minute on user activity.
  useEffect(() => {
    if (status !== 'authenticated' || !session) return;
    const touch = () => {
      const now = Date.now();
      if (now - lastTouch.current < 60000) return;
      lastTouch.current = now;
      authService.touchSession(session.id);
      const fresh = authService.listSessions(session.userId).find((s) => s.id === session.id);
      if (fresh) setSession(fresh);
    };
    window.addEventListener('pointerdown', touch);
    window.addEventListener('keydown', touch);
    return () => {
      window.removeEventListener('pointerdown', touch);
      window.removeEventListener('keydown', touch);
    };
  }, [status, session]);

  const value = useMemo<AuthContextValue>(
    () => ({
      status,
      user,
      session,
      reason,
      simulated: authService.simulated,
      inbox,
      clearReason: () => setReason(null),
      login: async (email, password, remember) => apply(await authService.login(email, password, remember)),
      loginDemo: async (role) => apply(await authService.loginDemo(role)),
      register: async (input) => {
        const res = await authService.register(input);
        if (!res.ok) return res;
        const account = authService.listAccounts().find((a) => a.email === res.email);
        saveInbox({ email: res.email, purpose: 'verify', code: res.code, sentAt: new Date().toISOString(), expiresAt: new Date(Date.now() + 10 * 60 * 1000).toISOString() });
        return { ok: true as const, email: res.email, user: account! };
      },
      verifyEmail: async (email, code) => apply(await authService.verifyEmail(email, code, true)),
      resendCode: async (email, purpose) => {
        const res = await authService.resendCode(email, purpose);
        if (res.ok && res.code) saveInbox({ email: email.trim().toLowerCase(), purpose, code: res.code, sentAt: new Date().toISOString(), expiresAt: new Date(Date.now() + 10 * 60 * 1000).toISOString() });
        return { ok: res.ok, error: res.error };
      },
      requestPasswordReset: async (email) => {
        const res = await authService.requestPasswordReset(email);
        if (res.ok && res.code) saveInbox({ email: email.trim().toLowerCase(), purpose: 'reset', code: res.code, sentAt: new Date().toISOString(), expiresAt: new Date(Date.now() + 10 * 60 * 1000).toISOString() });
        return { ok: res.ok };
      },
      verifyResetCode: (email, code) => authService.verifyResetCode(email, code),
      resetPassword: (email, token, newPassword) => authService.resetPassword(email, token, newPassword),
      changePassword: async (currentPassword, newPassword) => {
        if (!user) return { ok: false, error: 'Not signed in.' };
        const res = await authService.changePassword(user.id, currentPassword, newPassword);
        if (res.ok) window.dispatchEvent(new CustomEvent('ruletime:auth-refresh'));
        return res;
      },
      updateProfile: async (patch) => {
        if (!user) return null;
        const updated = await authService.updateProfile(user.id, patch);
        if (updated) setUser(updated);
        return updated;
      },
      sessions: () => (user ? authService.listSessions(user.id) : []),
      revokeSession: (id) => {
        authService.revokeSession(id);
        if (session && id === session.id) {
          setUser(null);
          setSession(null);
          setStatus('unauthenticated');
        } else if (session) {
          setSession({ ...session });
        }
      },
      revokeOtherSessions: () => {
        if (user && session) authService.revokeOtherSessions(user.id, session.id);
      },
      logout: () => {
        if (session) authService.logout(session.id);
        saveInbox(null);
        setUser(null);
        setSession(null);
        setStatus('unauthenticated');
        setReason(null);
      },
      refresh: restore,
      clearInbox: () => saveInbox(null),
    }),
    [status, user, session, reason, inbox, apply, restore, saveInbox],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider');
  return ctx;
}
