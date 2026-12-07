import { useMemo, useState, type FormEvent } from 'react';
import { Link, Navigate, useNavigate } from 'react-router-dom';
import { AlertTriangle, Check, GraduationCap, ShieldAlert, UserCog } from 'lucide-react';
import { AuthLayout } from '../components/auth/AuthLayout';
import { AuthSplash } from '../components/auth/RequireAuth';
import { AuthNotice, Field, PasswordInput, PasswordStrengthMeter, TextInput } from '../components/auth/fields';
import { Button, Modal } from '../components/ui/primitives';
import { BATCHES, batchMap, SCHEMES } from '../data/schemes';
import { cn } from '../lib/utils';
import { authService } from '../services/auth/authService';
import { passwordStrength } from '../services/auth/password';
import { useAuth } from '../store/auth';
import { useApp } from '../store/store';
import type { Branch, SchemeId } from '../types';

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const BRANCHES: Branch[] = ['CSE', 'ECE', 'ME', 'EEE', 'CE'];
const BRANCH_DEPARTMENT: Record<Branch, string> = {
  CSE: 'Department of Computer Science and Engineering',
  ECE: 'Department of Electronics and Communication Engineering',
  ME: 'Department of Mechanical Engineering',
  EEE: 'Department of Electrical and Electronics Engineering',
  CE: 'Department of Civil Engineering',
};

export default function Register() {
  const { status, user, register } = useAuth();
  const { actions, toast } = useApp();
  const navigate = useNavigate();

  const [role, setRole] = useState<'student' | 'faculty'>('student');
  const [form, setForm] = useState({
    name: '',
    email: '',
    institution: '',
    department: BRANCH_DEPARTMENT.CSE,
    schemeId: 'SCHEME-2021' as SchemeId,
    batchId: 'B23-CSE',
    branch: 'CSE' as Branch,
    password: '',
    confirm: '',
    terms: false,
  });
  const [touched, setTouched] = useState<Record<string, boolean>>({});
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [emailTaken, setEmailTaken] = useState(false);
  const [termsOpen, setTermsOpen] = useState(false);

  const batches = useMemo(() => BATCHES.filter((b) => b.schemeId === form.schemeId), [form.schemeId]);

  if (status === 'loading') return <AuthSplash />;
  if (status === 'authenticated' && user) return <Navigate to="/overview" replace />;

  const set = (patch: Partial<typeof form>) => setForm((f) => ({ ...f, ...patch }));
  const mark = (k: string) => setTouched((t) => ({ ...t, [k]: true }));

  const strength = passwordStrength(form.password);
  const errors: Record<string, string> = {};
  if (form.name.trim().length < 2) errors.name = 'Enter your full name.';
  if (!EMAIL_RE.test(form.email.trim())) errors.email = 'Enter a valid email address.';
  else if (emailTaken) errors.email = 'An account with this email already exists.';
  if (form.institution.trim().length < 2) errors.institution = 'Enter your university or institution.';
  if (form.department.trim().length < 2) errors.department = 'Enter your department or branch.';
  if (role === 'student' && !form.batchId) errors.batchId = 'Select your admission batch.';
  if (!strength.acceptable) errors.password = 'Choose a stronger password.';
  if (form.confirm !== form.password) errors.confirm = 'Passwords do not match.';
  if (!form.terms) errors.terms = 'Accept the terms and privacy policy to continue.';

  const show = (k: string): string | undefined => ((touched[k] || touched.submit) && errors[k]) || undefined;

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    setTouched((t) => ({ ...t, submit: true }));
    setError('');
    if (Object.keys(errors).length) return;
    setSubmitting(true);
    const res = await register({
      name: form.name,
      email: form.email,
      institution: form.institution,
      role,
      department: form.department,
      schemeId: form.schemeId,
      batchId: role === 'student' ? form.batchId : undefined,
      branch: form.branch,
      password: form.password,
    });
    setSubmitting(false);
    if (!res.ok) {
      setError(res.error);
      if (res.field) mark(res.field);
      toast({ title: 'Registration failed', description: res.error, variant: 'error' });
      return;
    }
    await actions.addUser({ id: res.user.id, name: res.user.name, email: res.user.email, role: res.user.role, department: res.user.department, status: 'active', batchId: res.user.batchId }, undefined, 'Self-registration');
    toast({ title: 'Account created', description: 'Verify your email address to activate the account.', variant: 'success' });
    navigate(`/verify-email?email=${encodeURIComponent(res.email)}&purpose=verify`);
  };

  return (
    <AuthLayout
      title="Create your account"
      subtitle="Student and faculty accounts can be created here. Administrator accounts are provisioned by an existing administrator."
      footer={
        <div className="space-y-4">
          <p className="text-center text-xs text-slate-500 dark:text-slate-400">
            Already have an account?{' '}
            <Link to="/login" className="link font-medium">
              Sign in
            </Link>
          </p>
          <AuthNotice />
        </div>
      }
    >
      {error && (
        <div className="mb-4 rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-700 dark:border-red-500/30 dark:bg-red-500/10 dark:text-red-300" role="alert">
          {error}
        </div>
      )}

      <form onSubmit={submit} className="space-y-4" noValidate>
        <fieldset>
          <legend className="label">Role</legend>
          <div className="grid grid-cols-2 gap-2">
            {(
              [
                { id: 'student', label: 'Student', hint: 'Ask, explore, check eligibility', icon: GraduationCap },
                { id: 'faculty', label: 'Faculty', hint: 'Analyse, review, report', icon: UserCog },
              ] as const
            ).map((r) => (
              <button
                key={r.id}
                type="button"
                role="radio"
                aria-checked={role === r.id}
                onClick={() => {
                  setRole(r.id);
                  if (r.id === 'faculty') set({ department: BRANCH_DEPARTMENT[form.branch] });
                }}
                className={cn(
                  'rounded-lg border p-2.5 text-left transition-colors focus-visible:ring-2 focus-visible:ring-indigo-500 focus-visible:outline-none',
                  role === r.id ? 'border-indigo-500 bg-indigo-50/50 dark:bg-indigo-500/10' : 'border-slate-200 hover:border-slate-300 dark:border-slate-700',
                )}
              >
                <span className="flex items-center gap-1.5 text-xs font-semibold text-slate-800 dark:text-slate-100">
                  <r.icon className="h-3.5 w-3.5 text-indigo-600 dark:text-indigo-400" aria-hidden />
                  {r.label}
                </span>
                <span className="mt-0.5 block text-[10px] text-slate-500 dark:text-slate-400">{r.hint}</span>
              </button>
            ))}
          </div>
          <p className="mt-1.5 flex items-center gap-1 text-[10px] text-slate-400">
            <ShieldAlert className="h-3 w-3" aria-hidden />
            Administrator accounts are provisioned by authorized administrators, never through public registration.
          </p>
        </fieldset>

        <Field id="reg-name" label="Full name" error={show('name')} required>
          <TextInput id="reg-name" autoComplete="name" value={form.name} invalid={Boolean(show('name'))} onChange={(e) => set({ name: e.target.value })} onBlur={() => mark('name')} />
        </Field>

        <Field id="reg-email" label="Email address" error={show('email')} required>
          <TextInput
            id="reg-email"
            type="email"
            autoComplete="email"
            value={form.email}
            invalid={Boolean(show('email'))}
            onChange={(e) => {
              set({ email: e.target.value });
              setEmailTaken(false);
            }}
            onBlur={() => {
              mark('email');
              if (EMAIL_RE.test(form.email.trim())) setEmailTaken(authService.emailExists(form.email));
            }}
          />
        </Field>

        <Field id="reg-inst" label="University or institution" error={show('institution')} required>
          <TextInput id="reg-inst" autoComplete="organization" placeholder="APJ Abdul Kalam Technological University" value={form.institution} invalid={Boolean(show('institution'))} onChange={(e) => set({ institution: e.target.value })} onBlur={() => mark('institution')} />
        </Field>

        <div className="grid gap-3 sm:grid-cols-2">
          <Field id="reg-branch" label="Branch" required>
            <select
              id="reg-branch"
              value={form.branch}
              onChange={(e) => {
                const branch = e.target.value as Branch;
                set({ branch, department: BRANCH_DEPARTMENT[branch], batchId: role === 'student' ? (BATCHES.find((b) => b.schemeId === form.schemeId && b.branch === branch)?.id ?? form.batchId) : form.batchId });
              }}
              className="input h-10"
            >
              {BRANCHES.map((b) => (
                <option key={b} value={b}>
                  {b}
                </option>
              ))}
            </select>
          </Field>
          <Field id="reg-dept" label="Department" error={show('department')} required>
            <TextInput id="reg-dept" value={form.department} invalid={Boolean(show('department'))} onChange={(e) => set({ department: e.target.value })} onBlur={() => mark('department')} />
          </Field>
        </div>

        <Field id="reg-scheme" label={role === 'student' ? 'Academic scheme' : 'Academic scheme you teach'} hint={role === 'faculty' ? 'Used to scope conflict and impact views.' : undefined} required>
          <select
            id="reg-scheme"
            value={form.schemeId}
            onChange={(e) => {
              const schemeId = e.target.value as SchemeId;
              const first = BATCHES.find((b) => b.schemeId === schemeId && b.branch === form.branch) ?? BATCHES.find((b) => b.schemeId === schemeId);
              set({ schemeId, batchId: first?.id ?? '' });
            }}
            className="input h-10"
          >
            {SCHEMES.map((s) => (
              <option key={s.id} value={s.id}>
                {s.name}
              </option>
            ))}
          </select>
        </Field>

        {role === 'student' && (
          <Field id="reg-batch" label="Admission batch" error={show('batchId')} required>
            <select id="reg-batch" value={form.batchId} onChange={(e) => set({ batchId: e.target.value })} className="input h-10">
              <option value="">Select batch</option>
              {batches.map((b) => (
                <option key={b.id} value={b.id}>
                  {b.label}
                </option>
              ))}
            </select>
            {form.batchId && <p className="mt-1 text-[10px] text-slate-400">Current semester {batchMap[form.batchId]?.currentSemester}</p>}
          </Field>
        )}

        <Field id="reg-password" label="Password" error={show('password')} required>
          <PasswordInput id="reg-password" value={form.password} onChange={(v) => set({ password: v })} autoComplete="new-password" invalid={Boolean(show('password'))} />
          <PasswordStrengthMeter password={form.password} />
        </Field>

        <Field id="reg-confirm" label="Confirm password" error={show('confirm')} required>
          <PasswordInput id="reg-confirm" value={form.confirm} onChange={(v) => set({ confirm: v })} autoComplete="new-password" invalid={Boolean(show('confirm'))} />
        </Field>

        <div>
          <label className="flex cursor-pointer items-start gap-2 text-xs text-slate-600 dark:text-slate-300">
            <input type="checkbox" checked={form.terms} onChange={(e) => set({ terms: e.target.checked })} className="mt-0.5 h-3.5 w-3.5 rounded border-slate-300 text-indigo-600 focus:ring-indigo-500" />
            <span>
              I agree to the{' '}
              <button type="button" onClick={() => setTermsOpen(true)} className="link">
                terms of use and privacy policy
              </button>
              .
            </span>
          </label>
          {show('terms') && (
            <p className="mt-1 text-[11px] text-red-600 dark:text-red-400" role="alert">
              {errors.terms}
            </p>
          )}
        </div>

        <Button type="submit" variant="primary" size="lg" className="w-full" loading={submitting} icon={Check}>
          Create Account
        </Button>
      </form>

      <Modal open={termsOpen} onClose={() => setTermsOpen(false)} title="Terms of use and privacy" description="Plain-language summary for this prototype.">
        <div className="space-y-3 text-xs leading-relaxed text-slate-600 dark:text-slate-300">
          <p>
            <strong className="font-semibold text-slate-800 dark:text-slate-100">Prototype.</strong> RuleTime is a student project demonstration. Every regulation, clause and threshold in the application is synthetic and must not be used for real academic decisions.
          </p>
          <p>
            <strong className="font-semibold text-slate-800 dark:text-slate-100">Local data only.</strong> Your account, password hash, bookmarks, settings and uploaded documents are stored in this browser. Nothing is transmitted to a server.
          </p>
          <p>
            <strong className="font-semibold text-slate-800 dark:text-slate-100">Passwords.</strong> Passwords are hashed with PBKDF2-SHA-256 before storage. Plaintext passwords are never written to storage. Because there is no server, this is not production-grade security.
          </p>
          <p>
            <strong className="font-semibold text-slate-800 dark:text-slate-100">Deletion.</strong> You can remove your account data at any time from Settings → Data → Reset demo data, which clears every local record.
          </p>
          <p className="flex items-start gap-1.5 text-[11px] text-slate-400">
            <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0" aria-hidden />
            Do not enter real passwords or personal data.
          </p>
        </div>
      </Modal>
    </AuthLayout>
  );
}
