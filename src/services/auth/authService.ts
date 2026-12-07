import { batchMap } from '../../data/schemes';
import type { Branch, Role, SchemeId } from '../../types';
import { deviceLabel, hashPassword, PBKDF2_ITERATIONS, passwordStrength, randomCode, randomId, verifyPassword } from './password';
import type { AuthAccount, AuthResult, AuthSession, AuthUser, CodePurpose, RegisterInput, SimpleResult, VerificationCode } from './types';

/**
 * SIMULATED AUTHENTICATION SERVICE
 *
 * There is no backend in this prototype. Accounts, password hashes, verification codes and
 * sessions live in this browser and are fictional. Passwords are hashed with PBKDF2-SHA-256
 * through the Web Crypto API; plaintext is never stored. The opaque session id is kept in
 * sessionStorage (or localStorage when "Remember me" is ticked).
 *
 * This is NOT production security: there is no server, no HttpOnly cookie, no CSRF token and
 * no server-side authorization. Every method below is a replaceable boundary: a FastAPI +
 * PostgreSQL or an identity provider can implement the same interface (see AuthService).
 */

const K_ACCOUNTS = 'ruletime-auth-accounts-v1';
const K_SESSIONS = 'ruletime-auth-sessions-v1';
const K_SESSION_ID = 'ruletime-auth-session-v1';
const K_CODES = 'ruletime-auth-codes-v1';
const K_RESETS = 'ruletime-auth-resets-v1';

export const SESSION_MS = 8 * 60 * 60 * 1000;
export const REMEMBER_MS = 30 * 24 * 60 * 60 * 1000;
export const DEMO_MS = 4 * 60 * 60 * 1000;
export const CODE_TTL_MS = 10 * 60 * 1000;
export const RESEND_MS = 30 * 1000;
export const LOCK_MS = 60 * 1000;
export const MAX_ATTEMPTS = 5;
export const DEMO_PASSWORD = 'Demo@RuleTime2026';

export const DEMO_ACCOUNTS: { role: Role; name: string; email: string; department: string; schemeId?: SchemeId; batchId?: string; branch?: Branch }[] = [
  { role: 'student', name: 'Ardra S. Nair', email: 'ardra.nair@ruletime.demo', department: 'B.Tech CSE · 2023 admission', schemeId: 'SCHEME-2021', batchId: 'B23-CSE', branch: 'CSE' },
  { role: 'faculty', name: 'Prof. Vivek Krishnan', email: 'vivek.krishnan@ruletime.demo', department: 'Department of Computer Science and Engineering', schemeId: 'SCHEME-2021', branch: 'CSE' },
  { role: 'administrator', name: 'Dr. Ananya Menon', email: 'ananya.menon@ruletime.demo', department: 'Office of the Registrar' },
];

export interface AuthService {
  readonly simulated: boolean;
  restoreSession(): Promise<{ user: AuthUser; session: AuthSession } | { expired?: boolean; invalid?: boolean }>;
  login(email: string, password: string, remember: boolean): Promise<AuthResult>;
  loginDemo(role: Role): Promise<AuthResult>;
  register(input: RegisterInput): Promise<{ ok: true; email: string; code: string } | { ok: false; error: string; field?: string }>;
  verifyEmail(email: string, code: string, remember?: boolean): Promise<AuthResult>;
  resendCode(email: string, purpose: CodePurpose): Promise<{ ok: boolean; code?: string; error?: string }>;
  requestPasswordReset(email: string): Promise<{ ok: boolean; code?: string }>;
  verifyResetCode(email: string, code: string): Promise<{ ok: true; token: string } | { ok: false; error: string; code: 'invalid-code' | 'expired-code' }>;
  resetPassword(email: string, token: string, newPassword: string): Promise<SimpleResult>;
  changePassword(userId: string, currentPassword: string, newPassword: string): Promise<SimpleResult>;
  updateProfile(userId: string, patch: Partial<Pick<AuthUser, 'name' | 'institution' | 'department' | 'schemeId' | 'batchId' | 'branch' | 'avatar'>>): Promise<AuthUser | null>;
  listSessions(userId: string): AuthSession[];
  revokeSession(sessionId: string): void;
  revokeOtherSessions(userId: string, keepSessionId: string): void;
  touchSession(sessionId: string): void;
  logout(sessionId: string): void;
  provisionAccount(input: { name: string; email: string; role: Role; department: string; password: string }): Promise<{ ok: true; user: AuthUser } | { ok: false; error: string }>;
  setAccountRole(userId: string, role: Role): void;
  setAccountStatus(userId: string, active: boolean): void;
  listAccounts(): AuthUser[];
  emailExists(email: string): boolean;
}

const delay = (ms = 320) => new Promise((r) => setTimeout(r, ms));

function read<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    return raw ? (JSON.parse(raw) as T) : fallback;
  } catch {
    return fallback;
  }
}

function write(key: string, value: unknown) {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // storage unavailable: the prototype keeps working in memory for the current page
  }
}

const toUser = (a: AuthAccount): AuthUser => ({
  id: a.id,
  name: a.name,
  email: a.email,
  role: a.role,
  institution: a.institution,
  department: a.department,
  schemeId: a.schemeId,
  batchId: a.batchId,
  branch: a.branch,
  avatar: a.avatar,
  emailVerified: a.emailVerified,
  active: a.active,
  demo: a.demo,
  createdAt: a.createdAt,
  updatedAt: a.updatedAt,
});

const CRYPTO_ERROR = 'Secure password hashing is unavailable in this browser context. Web Crypto requires HTTPS or localhost.';

/** Hashing can fail when Web Crypto is unavailable; callers turn null into a friendly error. */
async function safeHash(password: string) {
  try {
    return await hashPassword(password);
  } catch {
    return null;
  }
}

async function safeVerify(password: string, salt: string, hash: string, iterations: number): Promise<boolean | null> {
  try {
    return await verifyPassword(password, salt, hash, iterations);
  } catch {
    return null;
  }
}

class SimulatedAuthService implements AuthService {
  readonly simulated = true;
  private seeded: Promise<void> | null = null;

  private accounts(): AuthAccount[] {
    return read<AuthAccount[]>(K_ACCOUNTS, []);
  }

  private saveAccounts(list: AuthAccount[]) {
    write(K_ACCOUNTS, list);
  }

  private sessions(): AuthSession[] {
    return read<AuthSession[]>(K_SESSIONS, []);
  }

  private saveSessions(list: AuthSession[]) {
    write(K_SESSIONS, list);
  }

  private codes(): VerificationCode[] {
    return read<VerificationCode[]>(K_CODES, []);
  }

  private saveCodes(list: VerificationCode[]) {
    write(K_CODES, list);
  }

  private ensureSeeded(): Promise<void> {
    if (!this.seeded) {
      this.seeded = (async () => {
        const existing = this.accounts();
        const byEmail = new Set(existing.map((a) => a.email.toLowerCase()));
        const additions: AuthAccount[] = [];
        const now = new Date().toISOString();
        for (const d of DEMO_ACCOUNTS) {
          if (byEmail.has(d.email.toLowerCase())) continue;
          const hashed = await safeHash(DEMO_PASSWORD);
          if (!hashed) return;
          const { hash, salt, iterations } = hashed;
          additions.push({
            id: `U-DEMO-${d.role.toUpperCase()}`,
            name: d.name,
            email: d.email,
            role: d.role,
            institution: 'APJ Abdul Kalam Technological University (synthetic demo)',
            department: d.department,
            schemeId: d.schemeId,
            batchId: d.batchId,
            branch: d.branch,
            emailVerified: true,
            active: true,
            demo: true,
            createdAt: now,
            updatedAt: now,
            salt,
            passwordHash: hash,
            iterations,
            failedAttempts: 0,
          });
        }
        if (additions.length) this.saveAccounts([...existing, ...additions]);
      })();
    }
    return this.seeded;
  }

  private issueCode(email: string, purpose: CodePurpose): string {
    const code = randomCode();
    const rest = this.codes().filter((c) => !(c.email.toLowerCase() === email.toLowerCase() && c.purpose === purpose));
    const now = new Date();
    this.saveCodes([...rest, { email, purpose, code, sentAt: now.toISOString(), expiresAt: new Date(now.getTime() + CODE_TTL_MS).toISOString(), attempts: 0 }]);
    return code;
  }

  private checkCode(email: string, purpose: CodePurpose, code: string): { ok: true } | { ok: false; error: string; code: 'invalid-code' | 'expired-code' } {
    const all = this.codes();
    const entry = all.find((c) => c.email.toLowerCase() === email.toLowerCase() && c.purpose === purpose);
    if (!entry) return { ok: false, error: 'This verification code is no longer valid. Request a new one.', code: 'expired-code' };
    if (new Date(entry.expiresAt).getTime() <= Date.now()) return { ok: false, error: 'This verification code has expired.', code: 'expired-code' };
    if (entry.attempts >= MAX_ATTEMPTS) return { ok: false, error: 'Too many incorrect attempts. Request a new code.', code: 'expired-code' };
    if (entry.code !== code.trim()) {
      this.saveCodes(all.map((c) => (c === entry ? { ...c, attempts: c.attempts + 1 } : c)));
      return { ok: false, error: 'The code does not match. Check the digits and try again.', code: 'invalid-code' };
    }
    this.saveCodes(all.filter((c) => c !== entry));
    return { ok: true };
  }

  private createSession(account: AuthAccount, remember: boolean, demo = false): AuthSession {
    const now = Date.now();
    const duration = demo ? DEMO_MS : remember ? REMEMBER_MS : SESSION_MS;
    const session: AuthSession = {
      id: randomId('sess'),
      userId: account.id,
      createdAt: new Date(now).toISOString(),
      lastActiveAt: new Date(now).toISOString(),
      expiresAt: new Date(now + duration).toISOString(),
      remember,
      device: deviceLabel(),
      demo,
    };
    const live = this.sessions().filter((s) => new Date(s.expiresAt).getTime() > now);
    this.saveSessions([session, ...live]);
    try {
      sessionStorage.removeItem(K_SESSION_ID);
      localStorage.removeItem(K_SESSION_ID);
      (remember ? localStorage : sessionStorage).setItem(K_SESSION_ID, session.id);
    } catch {
      // ignore
    }
    return session;
  }

  async restoreSession(): Promise<{ user: AuthUser; session: AuthSession } | { expired?: boolean; invalid?: boolean }> {
    await this.ensureSeeded();
    await delay(180);
    let id: string | null = null;
    try {
      id = sessionStorage.getItem(K_SESSION_ID) ?? localStorage.getItem(K_SESSION_ID);
    } catch {
      id = null;
    }
    if (!id) return {};
    const session = this.sessions().find((s) => s.id === id);
    if (!session) return { invalid: true };
    if (new Date(session.expiresAt).getTime() <= Date.now()) {
      this.revokeSession(id);
      return { expired: true };
    }
    const account = this.accounts().find((a) => a.id === session.userId);
    if (!account || !account.active) {
      this.revokeSession(id);
      return { invalid: true };
    }
    return { user: toUser(account), session };
  }

  async login(email: string, password: string, remember: boolean): Promise<AuthResult> {
    await this.ensureSeeded();
    await delay();
    const list = this.accounts();
    const idx = list.findIndex((a) => a.email.toLowerCase() === email.trim().toLowerCase());
    if (idx < 0) return { ok: false, error: 'Incorrect email or password.', code: 'invalid-credentials' };
    const account = list[idx];
    if (account.lockedUntil && new Date(account.lockedUntil).getTime() > Date.now()) {
      const retryInSeconds = Math.ceil((new Date(account.lockedUntil).getTime() - Date.now()) / 1000);
      return { ok: false, error: `Too many failed attempts. Try again in ${retryInSeconds} seconds.`, code: 'locked', retryInSeconds };
    }
    if (!account.active) return { ok: false, error: 'This account has been suspended by an administrator.', code: 'suspended' };
    const valid = await safeVerify(password, account.salt, account.passwordHash, account.iterations);
    if (valid === null) return { ok: false, error: CRYPTO_ERROR, code: 'unknown' };
    if (!valid) {
      const failedAttempts = account.failedAttempts + 1;
      const lockedUntil = failedAttempts >= MAX_ATTEMPTS ? new Date(Date.now() + LOCK_MS).toISOString() : undefined;
      list[idx] = { ...account, failedAttempts, lockedUntil };
      this.saveAccounts(list);
      if (lockedUntil) return { ok: false, error: `Too many failed attempts. Try again in ${LOCK_MS / 1000} seconds.`, code: 'locked', retryInSeconds: LOCK_MS / 1000 };
      return { ok: false, error: 'Incorrect email or password.', code: 'invalid-credentials' };
    }
    if (!account.emailVerified) return { ok: false, error: 'Verify your email address before signing in.', code: 'not-verified' };
    list[idx] = { ...account, failedAttempts: 0, lockedUntil: undefined };
    this.saveAccounts(list);
    return { ok: true, user: toUser(list[idx]), session: this.createSession(list[idx], remember) };
  }

  async loginDemo(role: Role): Promise<AuthResult> {
    await this.ensureSeeded();
    await delay(260);
    const account = this.accounts().find((a) => a.demo && a.role === role);
    if (!account) return { ok: false, error: 'The demo account is unavailable.', code: 'unknown' };
    return { ok: true, user: toUser(account), session: this.createSession(account, false, true) };
  }

  async register(input: RegisterInput) {
    await this.ensureSeeded();
    await delay(420);
    const email = input.email.trim().toLowerCase();
    if (this.accounts().some((a) => a.email.toLowerCase() === email)) return { ok: false as const, error: 'An account with this email already exists.', field: 'email' };
    if (!passwordStrength(input.password).acceptable) return { ok: false as const, error: 'Choose a stronger password.', field: 'password' };
    const hashed = await safeHash(input.password);
    if (!hashed) return { ok: false as const, error: CRYPTO_ERROR };
    const { hash, salt, iterations } = hashed;
    const now = new Date().toISOString();
    const account: AuthAccount = {
      id: randomId('usr'),
      name: input.name.trim(),
      email,
      role: input.role,
      institution: input.institution.trim(),
      department: input.department.trim(),
      schemeId: input.schemeId,
      batchId: input.batchId,
      branch: input.branch,
      emailVerified: false,
      active: true,
      createdAt: now,
      updatedAt: now,
      salt,
      passwordHash: hash,
      iterations,
      failedAttempts: 0,
    };
    this.saveAccounts([...this.accounts(), account]);
    const code = this.issueCode(email, 'verify');
    return { ok: true as const, email, code };
  }

  async verifyEmail(email: string, code: string, remember = false): Promise<AuthResult> {
    await this.ensureSeeded();
    await delay();
    const list = this.accounts();
    const idx = list.findIndex((a) => a.email.toLowerCase() === email.trim().toLowerCase());
    if (idx < 0) return { ok: false, error: 'No account matches this email address.', code: 'unknown' };
    const check = this.checkCode(email, 'verify', code);
    if (!check.ok) return { ok: false, error: check.error, code: check.code };
    list[idx] = { ...list[idx], emailVerified: true, updatedAt: new Date().toISOString() };
    this.saveAccounts(list);
    return { ok: true, user: toUser(list[idx]), session: this.createSession(list[idx], remember) };
  }

  async resendCode(email: string, purpose: CodePurpose): Promise<{ ok: boolean; code?: string; error?: string }> {
    await this.ensureSeeded();
    await delay(260);
    // Rate limit: one code per email and purpose every RESEND_MS.
    const previous = this.codes().find((c) => c.email.toLowerCase() === email.trim().toLowerCase() && c.purpose === purpose);
    if (previous?.sentAt) {
      const wait = Math.ceil((RESEND_MS - (Date.now() - new Date(previous.sentAt).getTime())) / 1000);
      if (wait > 0) return { ok: false, error: `Please wait ${wait} seconds before requesting another code.` };
    }
    const exists = this.accounts().some((a) => a.email.toLowerCase() === email.trim().toLowerCase());
    if (purpose === 'verify' && !exists) return { ok: false, error: 'No account matches this email address.' };
    if (!exists) return { ok: true };
    return { ok: true, code: this.issueCode(email.trim().toLowerCase(), purpose) };
  }

  async requestPasswordReset(email: string): Promise<{ ok: boolean; code?: string }> {
    return this.resendCode(email, 'reset');
  }

  async verifyResetCode(email: string, code: string) {
    await this.ensureSeeded();
    await delay();
    const check = this.checkCode(email, 'reset', code);
    if (!check.ok) return { ok: false as const, error: check.error, code: check.code };
    const token = randomId('rst');
    const rest = read<{ email: string; token: string; expiresAt: string }[]>(K_RESETS, []).filter((r) => new Date(r.expiresAt).getTime() > Date.now() && r.email !== email);
    write(K_RESETS, [...rest, { email: email.trim().toLowerCase(), token, expiresAt: new Date(Date.now() + CODE_TTL_MS).toISOString() }]);
    return { ok: true as const, token };
  }

  async resetPassword(email: string, token: string, newPassword: string): Promise<SimpleResult> {
    await this.ensureSeeded();
    await delay(380);
    const resets = read<{ email: string; token: string; expiresAt: string }[]>(K_RESETS, []);
    const entry = resets.find((r) => r.token === token && r.email === email.trim().toLowerCase());
    if (!entry || new Date(entry.expiresAt).getTime() <= Date.now()) return { ok: false, error: 'This password reset link has expired. Request a new code.', code: 'invalid-token' };
    if (!passwordStrength(newPassword).acceptable) return { ok: false, error: 'Choose a stronger password.', code: 'weak-password' };
    const list = this.accounts();
    const idx = list.findIndex((a) => a.email.toLowerCase() === entry.email);
    if (idx < 0) return { ok: false, error: 'No account matches this email address.', code: 'unknown' };
    const hashed = await safeHash(newPassword);
    if (!hashed) return { ok: false, error: CRYPTO_ERROR, code: 'unknown' };
    const { hash, salt, iterations } = hashed;
    list[idx] = { ...list[idx], salt, passwordHash: hash, iterations, failedAttempts: 0, lockedUntil: undefined, emailVerified: true, updatedAt: new Date().toISOString() };
    this.saveAccounts(list);
    write(K_RESETS, resets.filter((r) => r !== entry));
    // A password reset invalidates every existing session for the account.
    this.saveSessions(this.sessions().filter((s) => s.userId !== list[idx].id));
    return { ok: true };
  }

  async changePassword(userId: string, currentPassword: string, newPassword: string): Promise<SimpleResult> {
    await this.ensureSeeded();
    await delay(380);
    const list = this.accounts();
    const idx = list.findIndex((a) => a.id === userId);
    if (idx < 0) return { ok: false, error: 'Account not found.', code: 'unknown' };
    const ok = await safeVerify(currentPassword, list[idx].salt, list[idx].passwordHash, list[idx].iterations);
    if (ok === null) return { ok: false, error: CRYPTO_ERROR, code: 'unknown' };
    if (!ok) return { ok: false, error: 'Your current password is incorrect.', code: 'invalid-credentials' };
    if (!passwordStrength(newPassword).acceptable) return { ok: false, error: 'Choose a stronger password.', code: 'weak-password' };
    if (currentPassword === newPassword) return { ok: false, error: 'The new password must differ from the current one.', code: 'weak-password' };
    const hashed = await safeHash(newPassword);
    if (!hashed) return { ok: false, error: CRYPTO_ERROR, code: 'unknown' };
    const { hash, salt, iterations } = hashed;
    list[idx] = { ...list[idx], salt, passwordHash: hash, iterations, updatedAt: new Date().toISOString() };
    this.saveAccounts(list);
    return { ok: true };
  }

  async updateProfile(userId: string, patch: Partial<Pick<AuthUser, 'name' | 'institution' | 'department' | 'schemeId' | 'batchId' | 'branch' | 'avatar'>>): Promise<AuthUser | null> {
    await this.ensureSeeded();
    await delay(220);
    const list = this.accounts();
    const idx = list.findIndex((a) => a.id === userId);
    if (idx < 0) return null;
    list[idx] = { ...list[idx], ...patch, updatedAt: new Date().toISOString() };
    this.saveAccounts(list);
    return toUser(list[idx]);
  }

  listSessions(userId: string): AuthSession[] {
    const now = Date.now();
    return this.sessions()
      .filter((s) => s.userId === userId && new Date(s.expiresAt).getTime() > now)
      .sort((a, b) => b.lastActiveAt.localeCompare(a.lastActiveAt));
  }

  revokeSession(sessionId: string) {
    this.saveSessions(this.sessions().filter((s) => s.id !== sessionId));
    try {
      if (sessionStorage.getItem(K_SESSION_ID) === sessionId) sessionStorage.removeItem(K_SESSION_ID);
      if (localStorage.getItem(K_SESSION_ID) === sessionId) localStorage.removeItem(K_SESSION_ID);
    } catch {
      // ignore
    }
  }

  revokeOtherSessions(userId: string, keepSessionId: string) {
    this.saveSessions(this.sessions().filter((s) => s.userId !== userId || s.id === keepSessionId));
  }

  touchSession(sessionId: string) {
    const list = this.sessions();
    const idx = list.findIndex((s) => s.id === sessionId);
    if (idx < 0) return;
    const s = list[idx];
    const duration = s.demo ? DEMO_MS : s.remember ? REMEMBER_MS : SESSION_MS;
    const now = Date.now();
    const extended = Math.min(new Date(s.expiresAt).getTime(), now + duration);
    list[idx] = { ...s, lastActiveAt: new Date(now).toISOString(), expiresAt: new Date(Math.max(extended, now + 60_000)).toISOString() };
    this.saveSessions(list);
  }

  logout(sessionId: string) {
    this.revokeSession(sessionId);
  }

  async provisionAccount(input: { name: string; email: string; role: Role; department: string; password: string }) {
    await this.ensureSeeded();
    await delay(380);
    const email = input.email.trim().toLowerCase();
    if (this.accounts().some((a) => a.email.toLowerCase() === email)) return { ok: false as const, error: 'An account with this email already exists.' };
    if (!passwordStrength(input.password).acceptable) return { ok: false as const, error: 'Choose a stronger password (10+ characters, mixed case, number and symbol).' };
    const hashed = await safeHash(input.password);
    if (!hashed) return { ok: false as const, error: CRYPTO_ERROR };
    const { hash, salt, iterations } = hashed;
    const now = new Date().toISOString();
    const account: AuthAccount = {
      id: randomId('usr'),
      name: input.name.trim(),
      email,
      role: input.role,
      institution: 'APJ Abdul Kalam Technological University (synthetic demo)',
      department: input.department.trim() || '—',
      emailVerified: true,
      active: true,
      createdAt: now,
      updatedAt: now,
      salt,
      passwordHash: hash,
      iterations,
      failedAttempts: 0,
    };
    this.saveAccounts([...this.accounts(), account]);
    return { ok: true as const, user: toUser(account) };
  }

  setAccountRole(userId: string, role: Role) {
    const list = this.accounts();
    const idx = list.findIndex((a) => a.id === userId);
    if (idx < 0 || list[idx].demo) return;
    list[idx] = { ...list[idx], role, updatedAt: new Date().toISOString() };
    this.saveAccounts(list);
  }

  setAccountStatus(userId: string, active: boolean) {
    const list = this.accounts();
    const idx = list.findIndex((a) => a.id === userId);
    if (idx < 0 || list[idx].demo) return;
    list[idx] = { ...list[idx], active, updatedAt: new Date().toISOString() };
    this.saveAccounts(list);
    if (!active) this.saveSessions(this.sessions().filter((s) => s.userId !== userId));
  }

  listAccounts(): AuthUser[] {
    return this.accounts().map(toUser);
  }

  emailExists(email: string): boolean {
    return this.accounts().some((a) => a.email.toLowerCase() === email.trim().toLowerCase());
  }
}

export const authService: AuthService = new SimulatedAuthService();
export { PBKDF2_ITERATIONS };

export function academicSummary(user: AuthUser): string {
  const parts: string[] = [];
  if (user.schemeId) parts.push(`Scheme ${user.schemeId.replace('SCHEME-', '')}`);
  if (user.batchId && batchMap[user.batchId]) parts.push(batchMap[user.batchId].label);
  if (user.branch) parts.push(user.branch);
  return parts.join(' · ') || 'Not set';
}
