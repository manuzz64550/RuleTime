import { useRef, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { Bell, Camera, Database, Info, LogOut, Palette, Settings as SettingsIcon, Shield, Trash2, Upload, User } from 'lucide-react';
import { PageHeader } from '../components/common/Common';
import { PasswordInput, PasswordStrengthMeter } from '../components/auth/fields';
import { Badge, Button, Card, CardBody, CardHeader, CardTitle, Input, Select, Switch, Tabs } from '../components/ui/primitives';
import { BATCHES, batchMap, SCHEMES } from '../data/schemes';
import { ROLE_LABEL } from '../lib/labels';
import { downloadFile, formatDateTime } from '../lib/utils';
import { SERVICE_STATUS } from '../services/interfaces';
import { passwordStrength } from '../services/auth/password';
import { useAuth } from '../store/auth';
import { useApp } from '../store/store';
import type { Branch, Clause, CohortStudent, NotificationCategory, RegulationDocument, Role, SchemeId, Settings } from '../types';

const NOTIF_LABEL: Record<NotificationCategory, { label: string; desc: string }> = {
  conflict: { label: 'Conflicts', desc: 'New or resolved contradictions' },
  amendment: { label: 'Amendments', desc: 'Draft and approved amendments' },
  review: { label: 'Review queue', desc: 'Documents awaiting verification' },
  batch: { label: 'Batch notices', desc: 'Circulars and exam notices for your batches' },
  system: { label: 'System', desc: 'Engine and maintenance messages' },
};

const BRANCHES: Branch[] = ['CSE', 'ECE', 'ME', 'EEE', 'CE'];
const SUPPLEMENTAL_COHORT_KEY = 'ruletime-supplemental-cohort-v1';
const SYNTHETIC_DISCLAIMER = 'SYNTHETIC DEMONSTRATION DATA — NOT AN OFFICIAL UNIVERSITY REGULATION.';

interface SupplementalPack {
  format: 'ruletime-supplemental-v1';
  disclaimer: string;
  documents: RegulationDocument[];
  clauses: Clause[];
  cohort: CohortStudent[];
}

function isSupplementalPack(value: unknown): value is SupplementalPack {
  if (!value || typeof value !== 'object') return false;
  const pack = value as Partial<SupplementalPack>;
  return (
    pack.format === 'ruletime-supplemental-v1' &&
    pack.disclaimer === SYNTHETIC_DISCLAIMER &&
    Array.isArray(pack.documents) &&
    pack.documents.every(
      (doc) =>
        doc &&
        typeof doc.id === 'string' &&
        typeof doc.code === 'string' &&
        Array.isArray(doc.schemeIds) &&
        Array.isArray(doc.amends) &&
        Array.isArray(doc.amendedBy) &&
        Array.isArray(doc.supersedes) &&
        Array.isArray(doc.references),
    ) &&
    Array.isArray(pack.clauses) &&
    pack.clauses.every(
      (clause) =>
        clause &&
        typeof clause.id === 'string' &&
        typeof clause.docId === 'string' &&
        Array.isArray(clause.references) &&
        Array.isArray(clause.exempts) &&
        Array.isArray(clause.dependsOn),
    ) &&
    Array.isArray(pack.cohort) &&
    pack.cohort.every(
      (student) =>
        student &&
        typeof student.id === 'string' &&
        typeof student.name === 'string' &&
        typeof student.batchId === 'string' &&
        typeof student.feePaid === 'boolean' &&
        Number.isFinite(student.attendance) &&
        Number.isFinite(student.creditsEarned) &&
        Number.isFinite(student.creditsRegistered) &&
        Number.isFinite(student.cgpa),
    )
  );
}

function ProfileTab() {
  const { user, updateProfile } = useAuth();
  const { actions, toast } = useApp();
  const fileRef = useRef<HTMLInputElement>(null);
  const [form, setForm] = useState({
    name: user?.name ?? '',
    institution: user?.institution ?? '',
    department: user?.department ?? '',
    schemeId: (user?.schemeId ?? 'SCHEME-2021') as SchemeId,
    batchId: user?.batchId ?? '',
    branch: (user?.branch ?? 'CSE') as Branch,
  });
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  if (!user) return null;
  const batches = BATCHES.filter((b) => b.schemeId === form.schemeId);
  const initials = user.name
    .split(' ')
    .filter((p) => !p.includes('.'))
    .slice(0, 2)
    .map((p) => p[0])
    .join('');

  const save = async () => {
    if (form.name.trim().length < 2) {
      setError('Enter your full name.');
      return;
    }
    setError('');
    setSaving(true);
    const updated = await updateProfile({
      name: form.name.trim(),
      institution: form.institution.trim(),
      department: form.department.trim(),
      schemeId: form.schemeId,
      batchId: form.batchId || undefined,
      branch: form.branch,
    });
    setSaving(false);
    if (updated) {
      actions.syncUser(updated);
      toast({ title: 'Profile updated', description: 'Your account details were saved.', variant: 'success' });
    }
  };

  const onAvatar = (file: File) => {
    if (!file.type.startsWith('image/') || file.size > 2 * 1024 * 1024) {
      toast({ title: 'Unsupported image', description: 'Choose an image under 2 MB.', variant: 'error' });
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      const img = new Image();
      img.onload = async () => {
        const size = 128;
        const canvas = document.createElement('canvas');
        canvas.width = size;
        canvas.height = size;
        const ctx = canvas.getContext('2d');
        if (!ctx) return;
        const min = Math.min(img.width, img.height);
        ctx.drawImage(img, (img.width - min) / 2, (img.height - min) / 2, min, min, 0, 0, size, size);
        const updated = await updateProfile({ avatar: canvas.toDataURL('image/jpeg', 0.85) });
        if (updated) {
          actions.syncUser(updated);
          toast({ title: 'Profile picture updated', variant: 'success' });
        }
      };
      img.src = reader.result as string;
    };
    reader.readAsDataURL(file);
  };

  return (
    <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_320px]">
      <Card>
        <CardHeader>
          <CardTitle>Profile information</CardTitle>
          <Badge tone="indigo">{ROLE_LABEL[user.role]}</Badge>
        </CardHeader>
        <CardBody className="space-y-4">
          <div className="flex flex-wrap items-center gap-4">
            {user.avatar ? (
              <img src={user.avatar} alt="" className="h-16 w-16 rounded-full object-cover" />
            ) : (
              <span className="flex h-16 w-16 items-center justify-center rounded-full bg-indigo-600 text-lg font-semibold text-white">{initials}</span>
            )}
            <div className="space-y-1">
              <div className="flex flex-wrap gap-2">
                <Button variant="secondary" size="sm" icon={Camera} onClick={() => fileRef.current?.click()}>
                  Change picture
                </Button>
                {user.avatar && (
                  <Button
                    variant="ghost"
                    size="sm"
                    icon={Trash2}
                    onClick={async () => {
                      const updated = await updateProfile({ avatar: undefined });
                      if (updated) actions.syncUser(updated);
                    }}
                  >
                    Remove
                  </Button>
                )}
              </div>
              <p className="text-[11px] text-slate-400">JPG or PNG under 2 MB. Stored in this browser only.</p>
              <input
                ref={fileRef}
                type="file"
                accept="image/*"
                className="hidden"
                onChange={(e) => {
                  const f = e.target.files?.[0];
                  if (f) onAvatar(f);
                  e.target.value = '';
                }}
              />
            </div>
          </div>

          {error && <p className="text-xs text-red-600 dark:text-red-400">{error}</p>}

          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label className="label" htmlFor="acc-name">
                Full name
              </label>
              <Input id="acc-name" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
            </div>
            <div>
              <label className="label" htmlFor="acc-email">
                Email address
              </label>
              <Input id="acc-email" value={user.email} readOnly aria-readonly className="bg-slate-50 dark:bg-slate-800/50" />
            </div>
            <div>
              <label className="label" htmlFor="acc-inst">
                University or institution
              </label>
              <Input id="acc-inst" value={form.institution} onChange={(e) => setForm({ ...form, institution: e.target.value })} />
            </div>
            <div>
              <label className="label" htmlFor="acc-dept">
                Department
              </label>
              <Input id="acc-dept" value={form.department} onChange={(e) => setForm({ ...form, department: e.target.value })} />
            </div>
          </div>

          <div className="border-t border-slate-100 pt-3 dark:border-slate-800">
            <h3 className="mb-2 text-xs font-semibold text-slate-700 dark:text-slate-200">Academic information</h3>
            <div className="grid gap-3 sm:grid-cols-3">
              <div>
                <label className="label" htmlFor="acc-scheme">
                  Academic scheme
                </label>
                <Select
                  id="acc-scheme"
                  value={form.schemeId}
                  onChange={(e) => {
                    const schemeId = e.target.value as SchemeId;
                    setForm({ ...form, schemeId, batchId: BATCHES.find((b) => b.schemeId === schemeId && b.branch === form.branch)?.id ?? '' });
                  }}
                >
                  {SCHEMES.map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.name}
                    </option>
                  ))}
                </Select>
              </div>
              <div>
                <label className="label" htmlFor="acc-batch">
                  Admission batch
                </label>
                <Select id="acc-batch" value={form.batchId} onChange={(e) => setForm({ ...form, batchId: e.target.value })}>
                  <option value="">Not set</option>
                  {batches.map((b) => (
                    <option key={b.id} value={b.id}>
                      {b.label}
                    </option>
                  ))}
                </Select>
              </div>
              <div>
                <label className="label" htmlFor="acc-branch">
                  Branch
                </label>
                <Select id="acc-branch" value={form.branch} onChange={(e) => setForm({ ...form, branch: e.target.value as Branch })}>
                  {BRANCHES.map((b) => (
                    <option key={b} value={b}>
                      {b}
                    </option>
                  ))}
                </Select>
              </div>
            </div>
            {form.batchId && <p className="mt-2 text-[11px] text-slate-400">Ask RuleTime and the Eligibility Checker will use {batchMap[form.batchId]?.label} for your questions.</p>}
          </div>

          <div className="flex justify-end">
            <Button variant="primary" size="md" loading={saving} onClick={save}>
              Save changes
            </Button>
          </div>
        </CardBody>
      </Card>

      <Card className="h-fit">
        <CardHeader>
          <CardTitle>Account</CardTitle>
        </CardHeader>
        <CardBody className="space-y-2 text-xs text-slate-600 dark:text-slate-300">
          <dl className="divide-y divide-slate-100 dark:divide-slate-800">
            {[
              ['Role', ROLE_LABEL[user.role]],
              ['Email verified', user.emailVerified ? 'Yes' : 'No'],
              ['Account type', user.demo ? 'Demo persona' : 'Registered'],
              ['Created', formatDateTime(user.createdAt)],
              ['Last updated', formatDateTime(user.updatedAt)],
            ].map(([k, v]) => (
              <div key={k} className="flex gap-3 py-1.5">
                <dt className="w-28 text-slate-400">{k}</dt>
                <dd>{v}</dd>
              </div>
            ))}
          </dl>
          <p className="pt-1 text-[11px] leading-relaxed text-slate-400">
            Your role is managed by administrators. Administrator accounts are provisioned by an existing administrator.
          </p>
        </CardBody>
      </Card>
    </div>
  );
}

function SecurityTab() {
  const { user, session, changePassword, sessions, revokeSession, revokeOtherSessions, logout } = useAuth();
  const { toast } = useApp();
  const navigate = useNavigate();
  const [current, setCurrent] = useState('');
  const [next, setNext] = useState('');
  const [confirm, setConfirm] = useState('');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [tick, setTick] = useState(0);
  const list = sessions();
  void tick;

  const submit = async () => {
    setError('');
    if (!passwordStrength(next).acceptable) {
      setError('Choose a stronger password.');
      return;
    }
    if (next !== confirm) {
      setError('Passwords do not match.');
      return;
    }
    setSaving(true);
    const res = await changePassword(current, next);
    setSaving(false);
    if (res.ok) {
      setCurrent('');
      setNext('');
      setConfirm('');
      toast({ title: 'Password changed', description: 'Use your new password the next time you sign in.', variant: 'success' });
    } else {
      setError(res.error);
    }
  };

  return (
    <div className="grid gap-4 lg:grid-cols-2">
      <Card>
        <CardHeader>
          <CardTitle>Change password</CardTitle>
        </CardHeader>
        <CardBody className="space-y-3">
          {error && <p className="rounded-md bg-red-50 px-3 py-2 text-xs text-red-700 dark:bg-red-500/10 dark:text-red-300">{error}</p>}
          <div>
            <label className="label" htmlFor="sec-current">
              Current password
            </label>
            <PasswordInput id="sec-current" value={current} onChange={setCurrent} autoComplete="current-password" />
          </div>
          <div>
            <label className="label" htmlFor="sec-new">
              New password
            </label>
            <PasswordInput id="sec-new" value={next} onChange={setNext} autoComplete="new-password" />
            <PasswordStrengthMeter password={next} />
          </div>
          <div>
            <label className="label" htmlFor="sec-confirm">
              Confirm new password
            </label>
            <PasswordInput id="sec-confirm" value={confirm} onChange={setConfirm} autoComplete="new-password" />
          </div>
          <Button variant="primary" size="md" loading={saving} onClick={submit} disabled={!current || !next}>
            Update password
          </Button>
          <p className="text-[11px] text-slate-400">Passwords are hashed with PBKDF2-SHA-256 before storage. Plaintext is never stored.</p>
        </CardBody>
      </Card>

      <div className="space-y-4">
        <Card>
          <CardHeader>
            <CardTitle>Active sessions</CardTitle>
            <Badge tone="neutral">{list.length}</Badge>
          </CardHeader>
          <CardBody className="space-y-2">
            {list.length === 0 && <p className="muted">No active sessions.</p>}
            {list.map((s) => (
              <div key={s.id} className="flex flex-wrap items-center gap-2 rounded-lg border border-slate-200 p-2.5 text-xs dark:border-slate-800">
                <div className="min-w-0 flex-1">
                  <p className="font-medium text-slate-800 dark:text-slate-100">
                    {s.device}
                    {s.id === session?.id && <Badge tone="success" className="ml-2">This device</Badge>}
                    {s.demo && <Badge tone="slate" className="ml-1.5">demo</Badge>}
                  </p>
                  <p className="text-[11px] text-slate-400">
                    Signed in {formatDateTime(s.createdAt)} · last active {formatDateTime(s.lastActiveAt)} · expires {formatDateTime(s.expiresAt)}
                  </p>
                </div>
                <Button
                  variant="ghost"
                  size="xs"
                  onClick={() => {
                    const isCurrent = s.id === session?.id;
                    revokeSession(s.id);
                    setTick((t) => t + 1);
                    if (isCurrent) navigate('/login', { replace: true });
                    else toast({ title: 'Session revoked', variant: 'default' });
                  }}
                >
                  {s.id === session?.id ? 'Sign out' : 'Revoke'}
                </Button>
              </div>
            ))}
            {list.length > 1 && (
              <Button
                variant="secondary"
                size="sm"
                onClick={() => {
                  revokeOtherSessions();
                  setTick((t) => t + 1);
                  toast({ title: 'Other sessions signed out', variant: 'success' });
                }}
              >
                Sign out other sessions
              </Button>
            )}
            <p className="text-[11px] text-slate-400">Sessions are simulated and stored in this browser. Each browser profile is its own device.</p>
          </CardBody>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Sign out</CardTitle>
          </CardHeader>
          <CardBody className="space-y-2">
            <p className="text-xs text-slate-600 dark:text-slate-300">Ends this session on this device. Your bookmarks and settings stay in this browser.</p>
            <Button
              variant="danger"
              size="sm"
              icon={LogOut}
              onClick={() => {
                logout();
                navigate('/login', { replace: true });
              }}
            >
              Sign out{user ? ` of ${user.email}` : ''}
            </Button>
          </CardBody>
        </Card>
      </div>
    </div>
  );
}

export default function Settings() {
  const { state, actions, metrics, conflicts, clauses } = useApp();
  const { user } = useAuth();
  const [params, setParams] = useSearchParams();
  const tab = params.get('tab') ?? 'profile';
  const [confirmReset, setConfirmReset] = useState(false);
  const [importError, setImportError] = useState('');

  const exportState = () => {
    downloadFile('ruletime-demo-state.json', JSON.stringify({ ...state, authUser: null }, null, 2), 'application/json');
  };

  const importState = (file: File) => {
    setImportError('');
    file.text().then((text) => {
      try {
        const parsed = JSON.parse(text);
        if (isSupplementalPack(parsed)) {
          const documentIds = new Set([...state.documents.map((doc) => doc.id), ...parsed.documents.map((doc) => doc.id)]);
          const clauseIds = new Set([...state.clauses.map((clause) => clause.id), ...parsed.clauses.map((clause) => clause.id)]);
          const documentReferences = parsed.documents.flatMap((doc) => [...doc.amends, ...doc.amendedBy, ...doc.supersedes, ...doc.references]);
          const clauseReferences = parsed.clauses.flatMap((clause) => [
            ...clause.references,
            ...clause.exempts,
            ...clause.dependsOn,
            ...(clause.amends ? [clause.amends] : []),
            ...(clause.supersedes ? [clause.supersedes] : []),
          ]);
          if (documentReferences.some((id) => !documentIds.has(id)) || parsed.documents.some((doc) => doc.schemeIds.some((id) => !SCHEMES.some((scheme) => scheme.id === id)))) {
            throw new Error('The supplemental documents contain unknown document or scheme references.');
          }
          if (parsed.clauses.some((clause) => !documentIds.has(clause.docId)) || clauseReferences.some((id) => !clauseIds.has(id))) {
            throw new Error('The supplemental clauses contain unknown document or clause references.');
          }
          if (parsed.cohort.some((student) =>
            !batchMap[student.batchId] ||
            !Number.isInteger(student.semester) ||
            student.semester < 1 ||
            student.semester > 8 ||
            student.attendance < 0 ||
            student.attendance > 100 ||
            student.creditsEarned < 0 ||
            student.creditsRegistered < 0 ||
            !Number.isInteger(student.backlogs) ||
            student.backlogs < 0 ||
            student.cgpa < 0 ||
            student.cgpa > 10 ||
            !Number.isFinite(student.daysBeforeCommencement),
          )) {
            throw new Error('The supplemental profiles contain batches not defined in this project.');
          }

          const mergeById = <T extends { id: string }>(current: T[], incoming: T[]) => {
            const ids = new Set(current.map((item) => item.id));
            const additions = incoming.filter((item) => {
              if (ids.has(item.id)) return false;
              ids.add(item.id);
              return true;
            });
            return [...current, ...additions];
          };
          const existingCohortText = localStorage.getItem(SUPPLEMENTAL_COHORT_KEY);
          const existingCohort: CohortStudent[] = existingCohortText ? JSON.parse(existingCohortText) : [];
          if (!Array.isArray(existingCohort)) throw new Error('Stored supplemental profiles are invalid. Reset local demo data before importing again.');
          const nextState = {
            ...state,
            authUser: null,
            documents: mergeById(state.documents, parsed.documents),
            clauses: mergeById(state.clauses, parsed.clauses),
          };
          const nextCohort = mergeById(existingCohort, parsed.cohort);
          const previousState = localStorage.getItem('ruletime-state-v1');
          const previousCohort = existingCohortText;
          try {
            localStorage.setItem('ruletime-state-v1', JSON.stringify(nextState));
            localStorage.setItem(SUPPLEMENTAL_COHORT_KEY, JSON.stringify(nextCohort));
          } catch (error) {
            if (previousState === null) localStorage.removeItem('ruletime-state-v1');
            else localStorage.setItem('ruletime-state-v1', previousState);
            if (previousCohort === null) localStorage.removeItem(SUPPLEMENTAL_COHORT_KEY);
            else localStorage.setItem(SUPPLEMENTAL_COHORT_KEY, previousCohort);
            throw error;
          }
          window.location.reload();
          return;
        }
        if (!parsed || !Array.isArray(parsed.clauses) || !Array.isArray(parsed.documents)) throw new Error('The file is not a RuleTime state export.');
        localStorage.setItem('ruletime-state-v1', JSON.stringify({ ...parsed, authUser: null }));
        window.location.reload();
      } catch (e) {
        setImportError((e as Error).message);
      }
    });
  };

  return (
    <div>
      <PageHeader title="Settings" icon={SettingsIcon} description="Account, security, appearance, notification preferences and local demo data." />
      <div className="mb-4">
        <Tabs
          tabs={[
            { id: 'profile', label: 'Account', icon: User },
            { id: 'security', label: 'Security', icon: Shield },
            { id: 'appearance', label: 'Appearance', icon: Palette },
            { id: 'notifications', label: 'Notifications', icon: Bell },
            { id: 'data', label: 'Data', icon: Database },
            { id: 'about', label: 'About', icon: Info },
          ]}
          value={tab}
          onChange={(v) => setParams({ tab: v }, { replace: true })}
        />
      </div>

      {/* Keyed by account so switching persona never shows a stale form. */}
      {tab === 'profile' && <ProfileTab key={user?.id ?? 'guest'} />}
      {tab === 'security' && <SecurityTab />}

      {tab === 'appearance' && (
        <Card className="max-w-2xl">
          <CardHeader>
            <CardTitle>Appearance</CardTitle>
          </CardHeader>
          <CardBody className="space-y-4">
            <div>
              <label className="label" htmlFor="set-theme">
                Theme
              </label>
              <Select id="set-theme" value={state.settings.theme} onChange={(e) => actions.updateSettings({ theme: e.target.value as typeof state.settings.theme })}>
                <option value="light">Light</option>
                <option value="dark">Dark</option>
                <option value="system">Match system</option>
              </Select>
            </div>
            <div>
              <label className="label" htmlFor="set-density">
                Density
              </label>
              <Select id="set-density" value={state.settings.density} onChange={(e) => actions.updateSettings({ density: e.target.value as typeof state.settings.density })}>
                <option value="comfortable">Comfortable</option>
                <option value="compact">Compact</option>
              </Select>
            </div>
            <div>
              <label className="label" htmlFor="set-motion">
                Motion
              </label>
              <Select
                id="set-motion"
                value={state.settings.motionPreference ?? 'system'}
                onChange={(e) => actions.updateSettings({ motionPreference: e.target.value as Settings['motionPreference'] })}
              >
                <option value="system">Use system setting</option>
                <option value="full">Full animations</option>
                <option value="reduced">Reduced animations</option>
                <option value="essential">Essential animations only</option>
              </Select>
              <p className="muted mt-1">System setting respects your device’s reduced-motion preference.</p>
            </div>
            <Switch checked={state.settings.showConfidence} onChange={(v) => actions.updateSettings({ showConfidence: v })} label="Show confidence in answers" description="Display the confidence score and its explanation in Ask RuleTime." id="set-conf" />
            <Switch checked={state.settings.showTrace} onChange={(v) => actions.updateSettings({ showTrace: v })} label="Show rule evaluation trace" description="Offer the expandable step-by-step trace under each answer." id="set-trace" />
          </CardBody>
        </Card>
      )}

      {tab === 'notifications' && (
        <Card className="max-w-2xl">
          <CardHeader>
            <CardTitle>Notifications</CardTitle>
          </CardHeader>
          <CardBody className="space-y-4">
            {(Object.keys(NOTIF_LABEL) as NotificationCategory[]).map((c) => (
              <Switch key={c} checked={state.settings.notifications[c]} onChange={(v) => actions.updateSettings({ notifications: { ...state.settings.notifications, [c]: v } })} label={NOTIF_LABEL[c].label} description={NOTIF_LABEL[c].desc} id={`n-${c}`} />
            ))}
            <Switch checked={state.settings.emailDigest} onChange={(v) => actions.updateSettings({ emailDigest: v })} label="Weekly email digest" description="Not connected in this prototype; the preference is stored only." id="n-digest" />
          </CardBody>
        </Card>
      )}

      {tab === 'data' && (
        <div className="grid gap-4 lg:grid-cols-2">
          <Card>
            <CardHeader>
              <CardTitle>Local demo data</CardTitle>
            </CardHeader>
            <CardBody className="space-y-3 text-xs text-slate-600 dark:text-slate-300">
              <p>
                RuleTime stores documents, clauses, decisions, bookmarks, chats and settings in this browser. Nothing is sent to a server. Account records and password hashes are stored separately and are not part of this export.
              </p>
              <p>
                {state.documents.length} documents · {clauses.length} clauses · {conflicts.filter((c) => c.isConflict).length} conflicts · {state.audit.length} audit entries.
              </p>
              <div className="flex flex-wrap gap-2">
                <Button variant="secondary" size="sm" icon={Upload} onClick={exportState}>
                  Export state
                </Button>
                <label className="btn btn-secondary h-8 cursor-pointer px-2.5 text-xs">
                  Import state
                  <input
                    type="file"
                    accept="application/json"
                    className="hidden"
                    onChange={(e) => {
                      const f = e.target.files?.[0];
                      if (f) importState(f);
                    }}
                  />
                </label>
              </div>
              {importError && <p className="text-red-600 dark:text-red-400">{importError}</p>}
            </CardBody>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Reset</CardTitle>
            </CardHeader>
            <CardBody className="space-y-3 text-xs text-slate-600 dark:text-slate-300">
              <p>Discard every local change and restore the seeded dataset, decisions, bookmarks and chats. Your account and session are not affected.</p>
              {!confirmReset ? (
                <Button variant="danger" size="sm" icon={Trash2} onClick={() => setConfirmReset(true)}>
                  Reset demo data
                </Button>
              ) : (
                <div className="flex items-center gap-2">
                  <Button
                    variant="danger"
                    size="sm"
                    onClick={() => {
                      actions.resetDemo();
                      setConfirmReset(false);
                    }}
                  >
                    Yes, reset everything
                  </Button>
                  <Button variant="ghost" size="sm" onClick={() => setConfirmReset(false)}>
                    Cancel
                  </Button>
                </div>
              )}
            </CardBody>
          </Card>
        </div>
      )}

      {tab === 'about' && (
        <div className="grid gap-4 lg:grid-cols-2">
          <Card className="lg:col-span-2">
            <CardHeader>
              <CardTitle>What this system is, and is not</CardTitle>
              <Badge tone="warning">read this first</Badge>
            </CardHeader>
            <CardBody className="space-y-2 text-sm leading-relaxed text-slate-600 dark:text-slate-300">
              <p>
                <strong className="font-semibold text-slate-900 dark:text-white">RuleTime is a B.Tech CSE main project prototype.</strong> It demonstrates temporal knowledge graphs, contradiction detection and rule-based reasoning over academic regulations.
              </p>
              <p>
                <strong className="font-semibold text-slate-900 dark:text-white">The dataset is synthetic.</strong> Every document code, clause number and threshold in this application is fictional. Nothing here is an official regulation of APJ Abdul Kalam Technological University or any other institution, and no answer should be used for a real academic decision.
              </p>
              <p>
                <strong className="font-semibold text-slate-900 dark:text-white">No language model generates regulation text.</strong> Answers are produced by a deterministic engine: filter clauses by scope and date, resolve precedence, detect contradictions and return the supporting evidence. When evidence is missing, the system says so.
              </p>
              <p>
                <strong className="font-semibold text-slate-900 dark:text-white">Authentication is simulated.</strong> Accounts are fictional and live in this browser. Passwords are hashed with PBKDF2-SHA-256 through the Web Crypto API and plaintext is never stored, but there is no server, no HttpOnly session cookie, no CSRF protection and no server-side authorization. Route and action guards are client-side only. Do not enter real passwords or personal data.
              </p>
            </CardBody>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Dataset</CardTitle>
            </CardHeader>
            <CardBody className="space-y-1.5 text-xs text-slate-600 dark:text-slate-300">
              <p>{state.documents.length} synthetic documents across regulations, amendments, circulars, examination notices and calendars.</p>
              <p>{clauses.length} structured clauses with source document, page, authority, scope, condition, operator, publication date, effective window, exceptions and amendment links.</p>
              <p>{metrics.conflictsTotal} detected conflicts, {metrics.supersessions} valid supersessions and {metrics.carveOuts} express exception.</p>
              <p>12 batches across three schemes.</p>
              <p>Verification coverage {metrics.verificationRate}%.</p>
            </CardBody>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Reasoning pipeline</CardTitle>
            </CardHeader>
            <CardBody className="space-y-1.5 text-xs text-slate-600 dark:text-slate-300">
              <p>1. Index clauses with scope (scheme, batch, branch, semester) and validity windows.</p>
              <p>2. Adjust windows where a valid amendment or supersession ends an earlier clause.</p>
              <p>3. Generate candidate pairs with overlapping scope and validity.</p>
              <p>4. Validate amendments against authority, delegation and prospective effect.</p>
              <p>5. Classify incompatibilities and compute affected batches by intersecting scopes with batch semesters.</p>
              <p>6. Preserve unresolved cases until an administrator records a decision.</p>
            </CardBody>
          </Card>

          <Card className="lg:col-span-2">
            <CardHeader>
              <CardTitle>Service manifest</CardTitle>
            </CardHeader>
            <CardBody className="grid gap-2 sm:grid-cols-2">
              {SERVICE_STATUS.map((s) => (
                <div key={s.key} className="rounded-lg border border-slate-200 p-3 dark:border-slate-800">
                  <div className="flex items-center gap-2">
                    <span className="text-xs font-semibold text-slate-800 dark:text-slate-100">{s.name}</span>
                    <Badge tone={s.mode === 'real' ? 'success' : s.mode === 'heuristic' ? 'warning' : 'slate'}>{s.mode}</Badge>
                  </div>
                  <p className="mt-1 text-[11px] text-slate-500 dark:text-slate-400">{s.detail}</p>
                </div>
              ))}
              <div className="rounded-lg border border-amber-200 bg-amber-50/50 p-3 dark:border-amber-500/30 dark:bg-amber-500/5">
                <div className="flex items-center gap-2">
                  <span className="text-xs font-semibold text-slate-800 dark:text-slate-100">Authentication</span>
                  <Badge tone="warning">simulated</Badge>
                </div>
                <p className="mt-1 text-[11px] text-slate-500 dark:text-slate-400">
                  In-browser accounts with PBKDF2-SHA-256 password hashes, opaque session ids, rate limiting and client-side role guards. Replace with FastAPI + PostgreSQL or an identity provider.
                </p>
              </div>
            </CardBody>
          </Card>
        </div>
      )}
    </div>
  );
}

export type { Role };
