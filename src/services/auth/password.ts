/**
 * Password helpers.
 * Hashing uses the Web Crypto API (PBKDF2 with SHA-256 and a per-account random salt).
 * The plaintext password never leaves this module and is never written to storage.
 */

const encoder = new TextEncoder();

function toBase64(bytes: Uint8Array): string {
  let s = '';
  for (const b of bytes) s += String.fromCharCode(b);
  return btoa(s);
}

function fromBase64(b64: string): Uint8Array {
  const s = atob(b64);
  const out = new Uint8Array(s.length);
  for (let i = 0; i < s.length; i++) out[i] = s.charCodeAt(i);
  return out;
}

export function randomBytes(length: number): Uint8Array {
  const out = new Uint8Array(length);
  crypto.getRandomValues(out);
  return out;
}

export function randomId(prefix: string): string {
  const bytes = randomBytes(12);
  return `${prefix}-${Array.from(bytes, (b) => b.toString(16).padStart(2, '0')).join('')}`;
}

export function randomCode(): string {
  const n = new Uint32Array(1);
  crypto.getRandomValues(n);
  return String(100000 + (n[0] % 900000));
}

export const PBKDF2_ITERATIONS = 120000;

export async function hashPassword(password: string, salt?: Uint8Array, iterations = PBKDF2_ITERATIONS): Promise<{ hash: string; salt: string; iterations: number }> {
  if (!crypto?.subtle) throw new Error('Web Crypto is unavailable in this browser context.');
  const s = salt ?? randomBytes(16);
  const key = await crypto.subtle.importKey('raw', encoder.encode(password), 'PBKDF2', false, ['deriveBits']);
  const bits = await crypto.subtle.deriveBits({ name: 'PBKDF2', salt: s as BufferSource, iterations, hash: 'SHA-256' }, key, 256);
  return { hash: toBase64(new Uint8Array(bits)), salt: toBase64(s), iterations };
}

export async function verifyPassword(password: string, salt: string, hash: string, iterations: number): Promise<boolean> {
  const derived = await hashPassword(password, fromBase64(salt), iterations);
  const a = derived.hash;
  const b = hash;
  if (a.length !== b.length) return false;
  // Constant-time comparison
  let diff = 0;
  for (let i = 0; i < a.length; i++) diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return diff === 0;
}

export interface PasswordStrength {
  score: 0 | 1 | 2 | 3 | 4;
  label: 'Very weak' | 'Weak' | 'Fair' | 'Good' | 'Strong';
  checks: { label: string; ok: boolean }[];
  acceptable: boolean;
}

export function passwordStrength(password: string): PasswordStrength {
  const checks = [
    { label: 'At least 10 characters', ok: password.length >= 10 },
    { label: 'An uppercase letter', ok: /[A-Z]/.test(password) },
    { label: 'A lowercase letter', ok: /[a-z]/.test(password) },
    { label: 'A number', ok: /\d/.test(password) },
    { label: 'A symbol', ok: /[^A-Za-z0-9]/.test(password) },
  ];
  let score = checks.filter((c) => c.ok).length;
  if (password.length >= 14 && score >= 4) score = 5;
  const normalized = Math.max(0, Math.min(4, score - 1)) as 0 | 1 | 2 | 3 | 4;
  const label = (['Very weak', 'Weak', 'Fair', 'Good', 'Strong'] as const)[normalized];
  return { score: normalized, label, checks, acceptable: checks[0].ok && checks.filter((c) => c.ok).length >= 4 };
}

export function deviceLabel(): string {
  const ua = typeof navigator !== 'undefined' ? navigator.userAgent : '';
  const browser = /Edg\//.test(ua) ? 'Edge' : /Chrome\//.test(ua) ? 'Chrome' : /Firefox\//.test(ua) ? 'Firefox' : /Safari\//.test(ua) ? 'Safari' : 'Browser';
  const os = /Windows/.test(ua) ? 'Windows' : /Mac OS X/.test(ua) ? 'macOS' : /Android/.test(ua) ? 'Android' : /iPhone|iPad/.test(ua) ? 'iOS' : /Linux/.test(ua) ? 'Linux' : 'Unknown OS';
  return `${browser} on ${os}`;
}
