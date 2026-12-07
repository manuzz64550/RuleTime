import { useEffect, useState, type FormEvent } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { AlertTriangle, Info, MailCheck, Send } from 'lucide-react';
import { AuthLayout } from '../components/auth/AuthLayout';
import { AuthNotice, CodeInput, Field, SimulatedInbox, TextInput } from '../components/auth/fields';
import { Button } from '../components/ui/primitives';
import { RESEND_MS } from '../services/auth/authService';
import { useAuth } from '../store/auth';
import { useApp } from '../store/store';

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

export default function VerifyEmail() {
  const [params] = useSearchParams();
  const navigate = useNavigate();
  const { verifyEmail, verifyResetCode, resendCode, inbox } = useAuth();
  const { toast } = useApp();

  const email = params.get('email') ?? '';
  const purpose = params.get('purpose') === 'reset' ? 'reset' : 'verify';
  const [code, setCode] = useState(params.get('code') ?? '');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [resending, setResending] = useState(false);
  const [cooldown, setCooldown] = useState(0);
  const [now, setNow] = useState(() => Date.now());

  useEffect(() => {
    if (cooldown <= 0) return;
    const t = setInterval(() => setCooldown((c) => Math.max(0, c - 1)), 1000);
    return () => clearInterval(t);
  }, [cooldown]);

  useEffect(() => {
    const t = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(t);
  }, []);

  const hasMail = Boolean(inbox && inbox.email === email.trim().toLowerCase() && inbox.purpose === purpose);
  const codeExpired = Boolean(hasMail && inbox && new Date(inbox.expiresAt).getTime() <= now);
  const secondsLeft = inbox && inbox.email === email.trim().toLowerCase() && inbox.purpose === purpose ? Math.max(0, Math.ceil((new Date(inbox.expiresAt).getTime() - now) / 1000)) : null;

  if (!EMAIL_RE.test(email)) {
    return (
      <AuthLayout title="Invalid verification link" subtitle="The link is missing a valid email address.">
        <div className="space-y-3">
          <div className="flex items-start gap-2 rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-xs text-amber-900 dark:border-amber-500/30 dark:bg-amber-500/10 dark:text-amber-200">
            <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0" aria-hidden />
            Request a new code or create an account to continue.
          </div>
          <Link to="/login" className="btn btn-primary h-10 w-full text-sm">
            Go to sign in
          </Link>
          <Link to="/register" className="btn btn-secondary h-10 w-full text-sm">
            Create an account
          </Link>
        </div>
      </AuthLayout>
    );
  }

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    if (code.length !== 6) {
      setError('Enter the six-digit code.');
      return;
    }
    setLoading(true);
    setError('');
    if (purpose === 'verify') {
      const res = await verifyEmail(email, code);
      setLoading(false);
      if (res.ok) {
        toast({ title: 'Email verified', description: 'Your account is active.', variant: 'success' });
        navigate('/overview', { replace: true });
      } else {
        setError(res.error);
      }
    } else {
      const res = await verifyResetCode(email, code);
      setLoading(false);
      if (res.ok) navigate(`/reset-password?email=${encodeURIComponent(email)}&token=${encodeURIComponent(res.token)}`);
      else setError(res.error);
    }
  };

  const resend = async () => {
    setResending(true);
    setError('');
    const res = await resendCode(email, purpose);
    setResending(false);
    if (res.ok) {
      setCooldown(Math.round(RESEND_MS / 1000));
      toast({ title: 'Code resent', description: 'A new code is shown in the simulated inbox.', variant: 'default' });
    } else {
      setError(res.error ?? 'Could not resend the code.');
    }
  };

  return (
    <AuthLayout
      title={purpose === 'verify' ? 'Verify your email' : 'Enter your reset code'}
      subtitle={`Enter the one-time code for ${email}.`}
      footer={
        <div className="space-y-3">
          <p className="text-center text-xs text-slate-500 dark:text-slate-400">
            Wrong address?{' '}
            <Link to={purpose === 'verify' ? '/register' : '/forgot-password'} className="link font-medium">
              {purpose === 'verify' ? 'Register again' : 'Use another email'}
            </Link>
          </p>
          <AuthNotice />
        </div>
      }
    >
      <div className="space-y-4">
        <SimulatedInbox email={email} purpose={purpose} onFill={(c) => setCode(c)} />
        {!hasMail && (
          <div className="flex items-start gap-2 rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-xs text-slate-600 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-300">
            <Info className="mt-0.5 h-3.5 w-3.5 shrink-0" aria-hidden />
            If an account exists for this address, its code appears in the simulated inbox. Otherwise no code is generated.
          </div>
        )}

        {codeExpired && (
          <div className="flex items-start gap-2 rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-xs text-amber-900 dark:border-amber-500/30 dark:bg-amber-500/10 dark:text-amber-200" role="alert">
            <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0" aria-hidden />
            This verification code has expired. Request a new one.
          </div>
        )}
        {error && (
          <div className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-700 dark:border-red-500/30 dark:bg-red-500/10 dark:text-red-300" role="alert">
            {error}
          </div>
        )}

        <form onSubmit={submit} className="space-y-4">
          <Field id="verify-code" label="Verification code" hint={secondsLeft !== null && !codeExpired ? `Expires in ${Math.floor(secondsLeft / 60)}:${String(secondsLeft % 60).padStart(2, '0')}` : 'Six digits'} required>
            <CodeInput value={code} onChange={setCode} disabled={loading} />
          </Field>
          <Button type="submit" variant="primary" size="lg" className="w-full" loading={loading} icon={MailCheck}>
            {purpose === 'verify' ? 'Verify and continue' : 'Continue'}
          </Button>
        </form>

        <div className="flex items-center justify-between">
          <Button variant="ghost" size="sm" icon={Send} loading={resending} disabled={cooldown > 0} onClick={resend}>
            {cooldown > 0 ? `Resend in ${cooldown}s` : 'Resend code'}
          </Button>
          <Link to="/login" className="link text-xs">
            Back to sign in
          </Link>
        </div>
      </div>
    </AuthLayout>
  );
}

export function ForgotPassword() {
  const { requestPasswordReset } = useAuth();
  const { toast } = useApp();
  const navigate = useNavigate();
  const [email, setEmail] = useState('');
  const [touched, setTouched] = useState(false);
  const [loading, setLoading] = useState(false);
  const [sent, setSent] = useState(false);

  const invalid = touched && !EMAIL_RE.test(email.trim());

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    setTouched(true);
    if (!EMAIL_RE.test(email.trim())) return;
    setLoading(true);
    await requestPasswordReset(email.trim());
    setLoading(false);
    setSent(true);
    toast({ title: 'Reset code generated', description: 'Enter the code to choose a new password.', variant: 'default' });
    navigate(`/verify-email?email=${encodeURIComponent(email.trim())}&purpose=reset`);
  };

  return (
    <AuthLayout
      title="Reset your password"
      subtitle="Enter the email address of your RuleTime account."
      footer={
        <div className="space-y-3">
          <p className="text-center text-xs text-slate-500 dark:text-slate-400">
            Remembered it?{' '}
            <Link to="/login" className="link font-medium">
              Back to sign in
            </Link>
          </p>
          <AuthNotice />
        </div>
      }
    >
      {sent ? (
        <p className="text-xs text-slate-500">Redirecting to code entry…</p>
      ) : (
        <form onSubmit={submit} className="space-y-4" noValidate>
          <Field id="fp-email" label="Email address" error={invalid ? 'Enter a valid email address.' : undefined} hint="If an account exists for this address, a one-time code is generated." required>
            <TextInput id="fp-email" type="email" autoComplete="email" value={email} invalid={invalid} onChange={(e) => setEmail(e.target.value)} onBlur={() => setTouched(true)} data-autofocus />
          </Field>
          <Button type="submit" variant="primary" size="lg" className="w-full" loading={loading} icon={Send}>
            Send reset code
          </Button>
        </form>
      )}
    </AuthLayout>
  );
}
