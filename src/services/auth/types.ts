import type { Branch, Role, SchemeId } from '../../types';

export interface AuthUser {
  id: string;
  name: string;
  email: string;
  role: Role;
  institution: string;
  department: string;
  schemeId?: SchemeId;
  batchId?: string;
  branch?: Branch;
  /** Small data URL produced by the avatar uploader. */
  avatar?: string;
  emailVerified: boolean;
  active: boolean;
  demo?: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface AuthAccount extends AuthUser {
  /** base64 PBKDF2 salt */
  salt: string;
  /** base64 PBKDF2-SHA-256 derived key. Plaintext passwords are never stored. */
  passwordHash: string;
  iterations: number;
  failedAttempts: number;
  lockedUntil?: string;
}

export interface AuthSession {
  id: string;
  userId: string;
  createdAt: string;
  lastActiveAt: string;
  expiresAt: string;
  remember: boolean;
  device: string;
  demo: boolean;
}

export type AuthStatus = 'loading' | 'authenticated' | 'unauthenticated';
export type AuthReason = 'expired' | 'invalid' | null;
export type CodePurpose = 'verify' | 'reset';

export interface VerificationCode {
  email: string;
  purpose: CodePurpose;
  code: string;
  sentAt: string;
  expiresAt: string;
  attempts: number;
}

export interface RegisterInput {
  name: string;
  email: string;
  institution: string;
  role: 'student' | 'faculty';
  department: string;
  schemeId?: SchemeId;
  batchId?: string;
  branch?: Branch;
  password: string;
}

export type AuthErrorCode =
  | 'invalid-credentials'
  | 'locked'
  | 'not-verified'
  | 'suspended'
  | 'unknown'
  | 'invalid-code'
  | 'expired-code'
  | 'duplicate-email'
  | 'invalid-token'
  | 'weak-password';

export type AuthResult = { ok: true; user: AuthUser; session: AuthSession } | { ok: false; error: string; code: AuthErrorCode; retryInSeconds?: number };

export type SimpleResult = { ok: true } | { ok: false; error: string; code?: AuthErrorCode };

export interface SimulatedEmail {
  email: string;
  purpose: CodePurpose;
  code: string;
  expiresAt: string;
  sentAt: string;
}
