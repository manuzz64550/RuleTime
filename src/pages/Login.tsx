import type { FormEvent } from 'react';
import { useState } from 'react';
import { Link, Navigate, useLocation, useNavigate, useSearchParams } from 'react-router-dom';
import { AlertTriangle, ChevronDown, ChevronRight, GraduationCap, Lock, ShieldCheck, UserCog } from 'lucide-react';
import { AuthLayout } from '../components/auth/AuthLayout';
import { AuthSplash } from '../components/auth/RequireAuth';
import { AuthNotice, Field, PasswordInput, TextInput } from '../components/auth/fields';
import { Button } from '../components/ui/primitives';
import { canAccess } from '../lib/access';
import { ROLE_LABEL } from '../lib/labels';
import { DEMO_PASSWORD } from '../services/auth/authService';
import { useAuth } from '../store/auth';
import { useApp } from '../store/store';
import type { Role } from '../types';

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

const DEMO_OPTIONS: { role: Role; label: string; hint: string; icon: typeof GraduationCap }[] = [
  { role: 'student', label: 'Continue as Demo Student', hint: 'Ardra S. Nair · B.Tech CSE 2023', icon: GraduationCap },
  { role: 'faculty', label: 'Continue as Demo Faculty', hint: 'Prof. Vivek Krishnan · CSE', icon: UserCog },
  { role: 'administrator', label: 'Continue as Demo Administrator', hint: 'Dr. Ananya Menon · Registrar', icon: ShieldCheck },
];

export default function Login() {
  const { status, user, login, loginDemo, reason, clearReason } = useAuth();
  const { toast } = useApp();
  const navigate = useNavigate();
  const location = useLocation();
  const [params] = useSearchParams();
  const from = (location.state as { from?: string } | null)?.from ?? '/overview';

  const [email, setEmail] = useState(params.get('email') ?? '');
  const [password, setPassword] = useState('');
  const [remember, setRemember] = useState(true);
  const [touched, setTouched] = useState(false);
  const [error, setError] = useState('');
  const [needsVerify, setNeedsVerify] = useState(false);
  const [loading, setLoading] = useState(false);
  const [demoLoading, setDemoLoading] = useState<Role | null>(null);
  const [demoOpen, setDemoOpen] = useState(true);

  // Signed-in users go straight to their destination; while the session is being restored show a splash, not the form.
  if (status === 'loading') return <AuthSplash />;
  if (status === 'authenticated' && user) return <Navigate to={canAccess(from, user.role) ? from : '/overview'} replace />;

  const emailError = touched && !EMAIL_RE.test(email.trim()) ? 'Enter a valid email address.' : undefined;
  const passwordError = touched && !password ? 'Enter your password.' : undefined;

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    setTouched(true);
    if (!EMAIL_RE.test(email.trim()) || !password) return;
    setLoading(true);
    setError('');
    setNeedsVerify(false);
    const res = await login(email.trim(), password, remember);
    setLoading(false);
    if (res.ok) {
      clearReason();
      toast({ title: `Welcome back, ${res.user.name.split(' ')[0]}`, description: `Signed in as ${ROLE_LABEL[res.user.role]}.`, variant: 'success' });
      navigate(canAccess(from, res.user.role) ? from : '/overview', { replace: true });
    } else {
      setError(res.error);
      setNeedsVerify(res.code === 'not-verified');
      toast({ title: 'Sign in failed', description: res.error, variant: 'error' });
    }
  };

  const demo = async (role: Role) => {
    setDemoLoading(role);
    const res = await loginDemo(role);
    setDemoLoading(null);
    if (res.ok) {
      clearReason();
      toast({ title: `Demo ${ROLE_LABEL[res.user.role].toLowerCase()} session`, description: 'Synthetic dataset only. No real administrative resource exists.', variant: 'success' });
      navigate(canAccess(from, res.user.role) ? from : '/overview', { replace: true });
    } else {
      toast({ title: 'Demo unavailable', description: res.error, variant: 'error' });
    }
  };

  return (
    <AuthLayout
      title="Welcome back"
      subtitle="Sign in to your RuleTime workspace."
      footer={
        <div className="space-y-4">
          <p className="text-center text-xs text-slate-500 dark:text-slate-400">
            New to RuleTime?{' '}
            <Link to="/register" className="link font-medium">
              Create an account
            </Link>
          </p>
          <AuthNotice />
        </div>
      }
    >
      <div className="space-y-3">
        {reason === 'expired' && (
          <div className="flex items-start gap-2 rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-xs text-amber-900 dark:border-amber-500/30 dark:bg-amber-500/10 dark:text-amber-200" role="status">
            <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0" aria-hidden />
            Your session expired. Sign in again to continue.
          </div>
        )}
        {reason === 'invalid' && (
          <div className="flex items-start gap-2 rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-xs text-amber-900 dark:border-amber-500/30 dark:bg-amber-500/10 dark:text-amber-200" role="status">
            <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0" aria-hidden />
            Your session is no longer valid. Please sign in again.
          </div>
        )}
        {params.get('reset') === '1' && (
          <div className="rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-2 text-xs text-emerald-800 dark:border-emerald-500/30 dark:bg-emerald-500/10 dark:text-emerald-200" role="status">
            Password updated. Sign in with your new password.
          </div>
        )}
        {error && (
          <div className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-700 dark:border-red-500/30 dark:bg-red-500/10 dark:text-red-300" role="alert">
            {error}
            {needsVerify && (
              <Link to={`/verify-email?email=${encodeURIComponent(email.trim())}&purpose=verify`} className="link ml-1 font-medium">
                Verify your email
              </Link>
            )}
          </div>
        )}
      </div>

      <form onSubmit={submit} className="mt-4 space-y-4" noValidate>
        <Field id="login-email" label="Email address" error={emailError} required>
          <TextInput
            id="login-email"
            type="email"
            autoComplete="email"
            placeholder="you@university.edu"
            value={email}
            invalid={Boolean(emailError)}
            aria-describedby={emailError ? 'login-email-error' : undefined}
            onChange={(e) => setEmail(e.target.value)}
            onBlur={() => setTouched(true)}
          />
        </Field>
        <Field id="login-password" label="Password" error={passwordError} required>
          <PasswordInput id="login-password" value={password} onChange={setPassword} autoComplete="current-password" placeholder="••••••••••" invalid={Boolean(passwordError)} />
        </Field>

        <div className="flex items-center justify-between">
          <label className="flex cursor-pointer items-center gap-2 text-xs text-slate-600 dark:text-slate-300">
            <input type="checkbox" checked={remember} onChange={(e) => setRemember(e.target.checked)} className="h-3.5 w-3.5 rounded border-slate-300 text-indigo-600 focus:ring-indigo-500" />
            Remember me
          </label>
          <Link to="/forgot-password" className="link text-xs">
            Forgot password?
          </Link>
        </div>

        <Button type="submit" variant="primary" size="lg" className="w-full" loading={loading}>
          Sign in
        </Button>
      </form>

      <div className="my-5 flex items-center gap-3">
        <span className="h-px flex-1 bg-slate-200 dark:bg-slate-800" aria-hidden />
        <span className="text-[11px] text-slate-400">or continue with</span>
        <span className="h-px flex-1 bg-slate-200 dark:bg-slate-800" aria-hidden />
      </div>

      <div className="grid grid-cols-2 gap-2">
        {['Google', 'Microsoft'].map((p) => (
          <button
            key={p}
            type="button"
            disabled
            title="Single sign-on is not connected in this prototype"
            className="flex h-9 cursor-not-allowed items-center justify-center gap-2 rounded-lg border border-slate-200 text-xs font-medium text-slate-400 dark:border-slate-800"
          >
            <Lock className="h-3.5 w-3.5" aria-hidden />
            {p}
          </button>
        ))}
      </div>
      <p className="mt-1.5 text-center text-[10px] text-slate-400">Single sign-on is not connected in this prototype.</p>

      <div className="mt-5 rounded-lg border border-slate-200 dark:border-slate-800">
        <button
          type="button"
          onClick={() => setDemoOpen((o) => !o)}
          aria-expanded={demoOpen}
          className="flex w-full items-center gap-2 px-3 py-2.5 text-left text-xs font-medium text-slate-700 hover:bg-slate-50 dark:text-slate-200 dark:hover:bg-slate-900"
        >
          {demoOpen ? <ChevronDown className="h-3.5 w-3.5 text-slate-400" /> : <ChevronRight className="h-3.5 w-3.5 text-slate-400" />}
          Explore Demo Accounts
          <span className="ml-auto text-[10px] text-slate-400">fictional data</span>
        </button>
        {demoOpen && (
          <div className="space-y-1.5 border-t border-slate-100 px-3 py-2.5 dark:border-slate-800">
            {DEMO_OPTIONS.map((d) => (
              <button
                key={d.role}
                type="button"
                onClick={() => demo(d.role)}
                disabled={demoLoading !== null}
                className="flex w-full items-center gap-2.5 rounded-md border border-slate-200 px-2.5 py-2 text-left transition-colors hover:border-indigo-300 hover:bg-indigo-50/40 focus-visible:ring-2 focus-visible:ring-indigo-500 focus-visible:outline-none disabled:opacity-60 dark:border-slate-700 dark:hover:border-indigo-500/40 dark:hover:bg-indigo-500/5"
              >
                <d.icon className="h-4 w-4 shrink-0 text-indigo-600 dark:text-indigo-400" aria-hidden />
                <span className="min-w-0 flex-1">
                  <span className="block text-xs font-medium text-slate-800 dark:text-slate-100">{d.label}</span>
                  <span className="block truncate text-[10px] text-slate-400">{d.hint}</span>
                </span>
                {demoLoading === d.role && <span className="h-3.5 w-3.5 animate-spin rounded-full border-2 border-indigo-600 border-t-transparent" aria-hidden />}
              </button>
            ))}
            <p className="pt-1 text-[10px] leading-relaxed text-slate-400">
              Demo accounts use the synthetic dataset only and grant no access to real administrative resources. Password for all demo accounts: <code className="font-mono">{DEMO_PASSWORD}</code>
            </p>
          </div>
        )}
      </div>
    </AuthLayout>
  );
}
