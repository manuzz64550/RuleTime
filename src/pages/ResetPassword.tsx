import { useState, type FormEvent } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { AlertTriangle, CheckCircle2, KeyRound } from 'lucide-react';
import { AuthLayout } from '../components/auth/AuthLayout';
import { AuthNotice, Field, PasswordInput, PasswordStrengthMeter } from '../components/auth/fields';
import { Button } from '../components/ui/primitives';
import { passwordStrength } from '../services/auth/password';
import { useAuth } from '../store/auth';
import { useApp } from '../store/store';

export default function ResetPassword() {
  const [params] = useSearchParams();
  const navigate = useNavigate();
  const { resetPassword } = useAuth();
  const { toast } = useApp();

  const email = params.get('email') ?? '';
  const token = params.get('token') ?? '';
  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [touched, setTouched] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [expired, setExpired] = useState(!token || !email);
  const [done, setDone] = useState(false);

  const strength = passwordStrength(password);
  const passwordError = touched && !strength.acceptable ? 'Choose a stronger password.' : undefined;
  const confirmError = touched && confirm !== password ? 'Passwords do not match.' : undefined;

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    setTouched(true);
    if (!strength.acceptable || confirm !== password) return;
    setLoading(true);
    setError('');
    const res = await resetPassword(email, token, password);
    setLoading(false);
    if (res.ok) {
      setDone(true);
      toast({ title: 'Password updated', description: 'All existing sessions were signed out.', variant: 'success' });
    } else if (res.code === 'invalid-token') {
      setExpired(true);
    } else {
      setError(res.error);
    }
  };

  if (expired) {
    return (
      <AuthLayout title="This reset link has expired" subtitle="Password reset links are valid for ten minutes and can be used once.">
        <div className="space-y-3">
          <div className="flex items-start gap-2 rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-xs text-amber-900 dark:border-amber-500/30 dark:bg-amber-500/10 dark:text-amber-200" role="alert">
            <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0" aria-hidden />
            Request a new code to choose a password.
          </div>
          <Link to="/forgot-password" className="btn btn-primary h-10 w-full text-sm">
            Request a new code
          </Link>
          <Link to="/login" className="btn btn-secondary h-10 w-full text-sm">
            Back to sign in
          </Link>
        </div>
      </AuthLayout>
    );
  }

  if (done) {
    return (
      <AuthLayout title="Password reset complete" subtitle="Your password has been updated and every existing session was signed out.">
        <div className="space-y-4">
          <div className="flex items-start gap-2 rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-2 text-xs text-emerald-800 dark:border-emerald-500/30 dark:bg-emerald-500/10 dark:text-emerald-200" role="status">
            <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" aria-hidden />
            You can now sign in with your new password.
          </div>
          <Button variant="primary" size="lg" className="w-full" onClick={() => navigate(`/login?email=${encodeURIComponent(email)}&reset=1`, { replace: true })}>
            Continue to sign in
          </Button>
        </div>
      </AuthLayout>
    );
  }

  return (
    <AuthLayout
      title="Choose a new password"
      subtitle={`For ${email}`}
      footer={<AuthNotice />}
    >
      {error && (
        <div className="mb-4 rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-700 dark:border-red-500/30 dark:bg-red-500/10 dark:text-red-300" role="alert">
          {error}
        </div>
      )}
      <form onSubmit={submit} className="space-y-4" noValidate>
        <Field id="rp-password" label="New password" error={passwordError} required>
          <PasswordInput id="rp-password" value={password} onChange={setPassword} autoComplete="new-password" invalid={Boolean(passwordError)} />
          <PasswordStrengthMeter password={password} />
        </Field>
        <Field id="rp-confirm" label="Confirm new password" error={confirmError} required>
          <PasswordInput id="rp-confirm" value={confirm} onChange={setConfirm} autoComplete="new-password" invalid={Boolean(confirmError)} />
        </Field>
        <Button type="submit" variant="primary" size="lg" className="w-full" loading={loading} icon={KeyRound}>
          Reset password
        </Button>
      </form>
    </AuthLayout>
  );
}
