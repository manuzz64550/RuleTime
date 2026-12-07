import type { InputHTMLAttributes, ReactNode } from 'react';
import { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { Check, Eye, EyeOff, Mail, ShieldAlert } from 'lucide-react';
import { passwordStrength } from '../../services/auth/password';
import { useAuth } from '../../store/auth';
import { cn } from '../../lib/utils';
import { Badge, Button } from '../ui/primitives';
import { MOTION, useMotionMode } from '../motion/MotionSystem';

export function Field({ id, label, error, hint, children, required }: { id: string; label: string; error?: string; hint?: string; children: ReactNode; required?: boolean }) {
  return (
    <div>
      <label className="mb-1.5 block text-xs font-medium text-slate-700 dark:text-slate-300" htmlFor={id}>
        {label}
        {required && <span className="ml-0.5 text-red-500">*</span>}
      </label>
      {children}
      {error ? (
        <p id={`${id}-error`} className="mt-1 text-[11px] text-red-600 dark:text-red-400" role="alert">
          {error}
        </p>
      ) : hint ? (
        <p id={`${id}-hint`} className="mt-1 text-[11px] text-slate-500 dark:text-slate-400">
          {hint}
        </p>
      ) : null}
    </div>
  );
}

export function TextInput({ className, invalid, ...props }: InputHTMLAttributes<HTMLInputElement> & { invalid?: boolean }) {
  return (
    <input
      className={cn(
        'h-10 w-full rounded-lg border bg-white px-3 text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 dark:bg-slate-900 dark:text-slate-100 dark:placeholder:text-slate-500',
        invalid ? 'border-red-400 focus:border-red-500 focus:ring-red-500/20 dark:border-red-500/60' : 'border-slate-200 focus:border-indigo-500 focus:ring-indigo-500/20 dark:border-slate-700',
        className,
      )}
      aria-invalid={invalid || undefined}
      {...props}
    />
  );
}

export function PasswordInput({ id, value, onChange, autoComplete, placeholder, invalid, disabled }: { id: string; value: string; onChange: (v: string) => void; autoComplete?: string; placeholder?: string; invalid?: boolean; disabled?: boolean }) {
  const [show, setShow] = useState(false);
  const mode = useMotionMode();
  return (
    <div className="relative">
      <input
        id={id}
        type={show ? 'text' : 'password'}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        autoComplete={autoComplete}
        placeholder={placeholder}
        disabled={disabled}
        aria-invalid={invalid || undefined}
        className={cn(
          'h-10 w-full rounded-lg border bg-white pr-10 pl-3 text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 dark:bg-slate-900 dark:text-slate-100 dark:placeholder:text-slate-500',
          invalid ? 'border-red-400 focus:border-red-500 focus:ring-red-500/20 dark:border-red-500/60' : 'border-slate-200 focus:border-indigo-500 focus:ring-indigo-500/20 dark:border-slate-700',
        )}
      />
      <button
        type="button"
        onClick={() => setShow((s) => !s)}
        className="absolute top-1/2 right-2 -translate-y-1/2 rounded p-1 text-slate-400 hover:text-slate-600 focus-visible:ring-2 focus-visible:ring-indigo-500 focus-visible:outline-none dark:hover:text-slate-200"
        aria-label={show ? 'Hide password' : 'Show password'}
        aria-pressed={show}
      >
        <AnimatePresence mode="wait" initial={false}>
          <motion.span
            key={show ? 'visible' : 'hidden'}
            className="inline-flex"
            initial={mode === 'full' ? { opacity: 0, scale: 0.75, rotate: show ? -18 : 18 } : false}
            animate={{ opacity: 1, scale: 1, rotate: 0 }}
            exit={mode === 'full' ? { opacity: 0, scale: 0.75, rotate: show ? 18 : -18 } : { opacity: 0 }}
            transition={{ duration: mode === 'full' ? MOTION.fast : 0.1 }}
          >
            {show ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
          </motion.span>
        </AnimatePresence>
      </button>
    </div>
  );
}

export function PasswordStrengthMeter({ password }: { password: string }) {
  const s = passwordStrength(password);
  const colors = ['bg-red-500', 'bg-red-500', 'bg-amber-500', 'bg-sky-500', 'bg-emerald-500'];
  return (
    <div className="mt-2" aria-live="polite">
      <div className="flex gap-1" role="progressbar" aria-valuenow={s.score} aria-valuemin={0} aria-valuemax={4} aria-label="Password strength">
        {[0, 1, 2, 3].map((i) => (
          <span key={i} className={cn('h-1 flex-1 rounded-full transition-colors', password.length === 0 ? 'bg-slate-200 dark:bg-slate-800' : i < s.score + 1 ? colors[s.score] : 'bg-slate-200 dark:bg-slate-800')} />
        ))}
      </div>
      <div className="mt-1.5 flex items-center justify-between">
        <span className="text-[11px] text-slate-500 dark:text-slate-400">{password.length === 0 ? 'Use 10+ characters with mixed case, a number and a symbol.' : s.label}</span>
      </div>
      <ul className="mt-1.5 grid grid-cols-2 gap-x-3 gap-y-0.5">
        {s.checks.map((c) => (
          <li key={c.label} className={cn('flex items-center gap-1 text-[10px]', c.ok ? 'text-emerald-600 dark:text-emerald-400' : 'text-slate-400')}>
            <Check className={cn('h-3 w-3', !c.ok && 'opacity-40')} aria-hidden />
            {c.label}
          </li>
        ))}
      </ul>
    </div>
  );
}

/** Single numeric input for one-time codes: paste, autofill and keyboard entry all work. */
export function CodeInput({ value, onChange, disabled }: { value: string; onChange: (v: string) => void; disabled?: boolean }) {
  return (
    <input
      id="verify-code"
      value={value}
      disabled={disabled}
      inputMode="numeric"
      autoComplete="one-time-code"
      maxLength={6}
      placeholder="000000"
      aria-label="Six-digit verification code"
      aria-describedby="verify-code-hint"
      onChange={(e) => onChange(e.target.value.replace(/\D/g, '').slice(0, 6))}
      className="h-12 w-full rounded-lg border border-slate-200 bg-white text-center font-mono text-xl font-semibold tracking-[0.5em] text-slate-900 placeholder:text-slate-300 focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20 focus:outline-none dark:border-slate-700 dark:bg-slate-900 dark:text-white dark:placeholder:text-slate-600"
    />
  );
}

/**
 * No email service is connected. Verification codes are shown here so the flow can be
 * demonstrated end to end. This panel is the simulated inbox.
 */
export function SimulatedInbox({ email, purpose, onFill }: { email: string; purpose: 'verify' | 'reset'; onFill?: (code: string) => void }) {
  const { inbox } = useAuth();
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const t = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(t);
  }, []);
  if (!inbox || inbox.email !== email.trim().toLowerCase() || inbox.purpose !== purpose) return null;
  const expired = new Date(inbox.expiresAt).getTime() <= now;
  return (
    <div className="rounded-lg border border-amber-200 bg-amber-50/70 p-3 text-xs dark:border-amber-500/30 dark:bg-amber-500/5">
      <div className="flex items-center gap-1.5 font-semibold text-amber-900 dark:text-amber-200">
        <Mail className="h-3.5 w-3.5" aria-hidden />
        Simulated inbox
        <Badge tone="warning" className="ml-auto">
          no email is sent
        </Badge>
      </div>
      <p className="mt-1 text-[11px] leading-relaxed text-amber-900/80 dark:text-amber-200/80">
        No mail service is connected in this prototype. Your one-time code is shown here instead.
      </p>
      <div className="mt-2 flex items-center gap-2">
        <span className={cn('font-mono text-base font-semibold tracking-[0.3em]', expired ? 'text-slate-400 line-through' : 'text-amber-900 dark:text-amber-100')}>{inbox.code}</span>
        {onFill && !expired && (
          <Button variant="secondary" size="xs" onClick={() => onFill(inbox.code)}>
            Fill code
          </Button>
        )}
        {expired && <span className="text-[11px] text-red-600 dark:text-red-400">expired</span>}
      </div>
    </div>
  );
}

export function AuthNotice({ className }: { className?: string }) {
  return (
    <div className={cn('flex items-start gap-2 rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-[11px] leading-relaxed text-slate-500 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-400', className)}>
      <ShieldAlert className="mt-0.5 h-3.5 w-3.5 shrink-0 text-slate-400" aria-hidden />
      <span>
        <strong className="font-medium text-slate-700 dark:text-slate-300">Simulated authentication.</strong> Accounts are fictional and stored in this browser. Passwords are hashed with PBKDF2-SHA-256 (Web Crypto); no plaintext is stored. This is not production security: there is no server, no HttpOnly cookie and no server-side authorization.
      </span>
    </div>
  );
}
