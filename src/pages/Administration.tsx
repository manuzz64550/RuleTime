import { useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import {
  CheckCircle2,
  Download,
  Edit3,
  FileCheck2,
  FlaskConical,
  MessageSquare,
  Play,
  Plus,
  Search,
  Server,
  Shield,
  ShieldAlert,
  ShieldCheck,
  UserPlus,
  Users,
  XCircle,
} from 'lucide-react';
import { ConflictRow, PageHeader, PermissionGate } from '../components/common/Common';
import { PasswordInput, PasswordStrengthMeter } from '../components/auth/fields';
import { passwordStrength } from '../services/auth/password';
import { ClauseStatusBadge, DocStatusBadge, VerificationBadge } from '../components/ui/badges';
import { Badge, Button, Card, CardBody, CardHeader, CardTitle, EmptyState, Input, Modal, Select, Switch, Tabs, Textarea } from '../components/ui/primitives';
import { BATCHES, TODAY } from '../data/schemes';
import { formatCondition, TOPIC_LABEL } from '../lib/labels';
import { downloadFile, formatDate, formatDateTime, toCsv } from '../lib/utils';
import { SERVICE_STATUS } from '../services/interfaces';
import { runEngineTests } from '../services/reasoning/tests';
import { useApp } from '../store/store';
import type { Branch, Clause, ClauseStatus, DocStatus, Metric, Operator, Role, Stance, Topic, Verification } from '../types';

const METRICS: Metric[] = ['attendance_pct', 'condonation_pct', 'credits_earned', 'credits_registered', 'backlog_count', 'days_before_commencement', 'days_window', 'fee_paid', 'cgpa', 'internship_weeks'];
const TOPICS = Object.keys(TOPIC_LABEL) as Topic[];

function DocumentApproval() {
  const { state, actions, can } = useApp();
  const [note, setNote] = useState<Record<string, string>>({});
  const [filter, setFilter] = useState<'queue' | 'all'>('queue');
  const docs = state.documents
    .filter((d) => (filter === 'queue' ? d.status === 'pending-verification' || d.status === 'under-review' : true))
    .sort((a, b) => b.publicationDate.localeCompare(a.publicationDate));

  return (
    <Card>
      <CardHeader>
        <CardTitle>Document approval</CardTitle>
        <Tabs
          tabs={[
            { id: 'queue', label: 'Queue', count: state.documents.filter((d) => d.status === 'pending-verification' || d.status === 'under-review').length },
            { id: 'all', label: 'All documents', count: state.documents.length },
          ]}
          value={filter}
          onChange={(v) => setFilter(v as typeof filter)}
        />
      </CardHeader>
      {docs.length === 0 ? (
        <EmptyState icon={FileCheck2} title="The queue is empty" description="Upload a document or submit a proposal to see it here." />
      ) : (
        <div className="divide-y divide-slate-100 dark:divide-slate-800">
          {docs.map((d) => (
            <div key={d.id} className="space-y-2 px-4 py-3">
              <div className="flex flex-wrap items-center gap-2">
                <Link to={`/library/${d.id}`} className="link font-mono text-xs">
                  {d.code}
                </Link>
                <DocStatusBadge status={d.status} />
                {d.origin !== 'seed' && <Badge tone="indigo">{d.origin === 'proposal' ? 'Proposal' : 'Uploaded'}</Badge>}
                <span className="text-[11px] text-slate-400">
                  {d.authority} · published {formatDate(d.publicationDate)} · uploaded by {d.uploadedBy}
                </span>
              </div>
              <p className="text-sm font-medium text-slate-800 dark:text-slate-100">{d.title}</p>
              <p className="text-xs text-slate-500 dark:text-slate-400">{d.summary}</p>
              {d.reviewNote && <p className="text-[11px] text-amber-600 dark:text-amber-400">Last note: {d.reviewNote}</p>}
              {can('review') && (
                <div className="flex flex-wrap items-center gap-2">
                  <Input
                    value={note[d.id] ?? ''}
                    onChange={(e) => setNote({ ...note, [d.id]: e.target.value })}
                    placeholder="Note for the audit log (required to reject)"
                    className="h-8 max-w-sm text-xs"
                    aria-label={`Review note for ${d.code}`}
                  />
                  <Button variant="primary" size="sm" icon={ShieldCheck} onClick={() => actions.setDocStatus(d.id, 'active', note[d.id] || 'Approved')}>
                    Approve
                  </Button>
                  <Button variant="secondary" size="sm" onClick={() => actions.setDocStatus(d.id, 'under-review', note[d.id] || 'Changes requested')}>
                    Request changes
                  </Button>
                  <Button variant="danger" size="sm" icon={XCircle} disabled={!note[d.id]?.trim()} onClick={() => actions.setDocStatus(d.id, 'rejected', note[d.id])}>
                    Reject
                  </Button>
                </div>
              )}
            </div>
          ))}
        </div>
      )}
    </Card>
  );
}

function ClauseVerification() {
  const { clauses, actions, docMap, can } = useApp();
  const [query, setQuery] = useState('');
  const [only, setOnly] = useState<'unverified' | 'all'>('unverified');
  const [note, setNote] = useState<Record<string, string>>({});
  const list = clauses
    .filter((c) => (only === 'unverified' ? c.verification !== 'verified' : true))
    .filter((c) => `${c.number} ${c.title} ${c.text} ${c.docId}`.toLowerCase().includes(query.toLowerCase()));

  return (
    <Card>
      <CardHeader className="flex-wrap">
        <CardTitle>Clause verification</CardTitle>
        <div className="flex flex-wrap items-center gap-2">
          <Tabs
            tabs={[
              { id: 'unverified', label: 'Needs review', count: clauses.filter((c) => c.verification !== 'verified').length },
              { id: 'all', label: 'All', count: clauses.length },
            ]}
            value={only}
            onChange={(v) => setOnly(v as typeof only)}
          />
          <div className="relative">
            <Search className="pointer-events-none absolute top-1/2 left-2.5 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" aria-hidden />
            <Input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Search clauses" className="h-8 w-56 pl-8 text-xs" aria-label="Search clauses" />
          </div>
        </div>
      </CardHeader>
      {list.length === 0 ? (
        <EmptyState icon={ShieldCheck} title="Nothing to verify" />
      ) : (
        <div className="divide-y divide-slate-100 dark:divide-slate-800">
          {list.map((c) => (
            <div key={c.id} className="space-y-2 px-4 py-3">
              <div className="flex flex-wrap items-center gap-2">
                <Link to={`/library/${c.docId}?clause=${encodeURIComponent(c.id)}&page=${c.page}`} className="link font-mono text-xs">
                  {docMap.get(c.docId)?.code} {c.number}
                </Link>
                <VerificationBadge verification={c.verification} />
                <ClauseStatusBadge status={c.status} />
                <Badge tone="neutral">{TOPIC_LABEL[c.topic]}</Badge>
                {c.condition && <span className="text-[11px] font-medium text-indigo-700 dark:text-indigo-300">{formatCondition(c.condition)}</span>}
              </div>
              <p className="text-xs leading-relaxed text-slate-700 dark:text-slate-200">“{c.text}”</p>
              {c.verificationNote && <p className="text-[11px] text-slate-500 dark:text-slate-400">Extraction note: {c.verificationNote}</p>}
              {can('review') && (
                <div className="flex flex-wrap items-center gap-2">
                  <Input value={note[c.id] ?? ''} onChange={(e) => setNote({ ...note, [c.id]: e.target.value })} placeholder="Note (optional)" className="h-8 max-w-sm text-xs" aria-label={`Verification note for ${c.number}`} />
                  <Button variant="primary" size="sm" icon={ShieldCheck} onClick={() => actions.verifyClause(c.id, 'verified', note[c.id] || 'Verified against the source document')}>
                    Verify
                  </Button>
                  <Button variant="secondary" size="sm" icon={ShieldAlert} onClick={() => actions.verifyClause(c.id, 'flagged', note[c.id] || 'Flagged for correction')}>
                    Flag
                  </Button>
                </div>
              )}
            </div>
          ))}
        </div>
      )}
    </Card>
  );
}

interface ClauseForm {
  docId: string;
  number: string;
  title: string;
  text: string;
  topic: Topic;
  aspect: string;
  stance: Stance;
  status: ClauseStatus;
  hasCondition: boolean;
  metric: Metric;
  operator: Operator;
  value: number;
  unit: string;
  effectiveStart: string;
  effectiveEnd: string;
  semMin: string;
  semMax: string;
  branches: Branch[];
}

function RuleManagement() {
  const { clauses, state, docMap, actions } = useApp();
  const [query, setQuery] = useState('');
  const [topic, setTopic] = useState<Topic | 'all'>('all');
  const [editing, setEditing] = useState<Clause | null>(null);
  const [form, setForm] = useState<ClauseForm | null>(null);
  const [error, setError] = useState('');

  const list = clauses
    .filter((c) => topic === 'all' || c.topic === topic)
    .filter((c) => `${c.number} ${c.title} ${c.text} ${c.docId}`.toLowerCase().includes(query.toLowerCase()))
    .sort((a, b) => a.docId.localeCompare(b.docId) || a.number.localeCompare(b.number));

  const openEdit = (c: Clause) => {
    setEditing(c);
    setError('');
    setForm({
      docId: c.docId,
      number: c.number,
      title: c.title,
      text: c.text,
      topic: c.topic,
      aspect: c.aspect,
      stance: c.stance,
      status: c.status,
      hasCondition: Boolean(c.condition),
      metric: c.condition?.metric ?? 'attendance_pct',
      operator: c.condition?.operator ?? '>=',
      value: c.condition?.value ?? 75,
      unit: c.condition?.unit ?? '%',
      effectiveStart: c.effectiveStart,
      effectiveEnd: c.effectiveEnd ?? '',
      semMin: c.scope.semesters ? String(c.scope.semesters[0]) : '',
      semMax: c.scope.semesters ? String(c.scope.semesters[1]) : '',
      branches: c.scope.branches ?? [],
    });
  };

  const openAdd = () => {
    setEditing(null);
    setError('');
    const doc = state.documents.find((d) => d.status === 'active') ?? state.documents[0];
    setForm({
      docId: doc.id,
      number: 'R 1.1',
      title: '',
      text: '',
      topic: 'attendance',
      aspect: 'minimum-attendance',
      stance: 'mandatory',
      status: 'active',
      hasCondition: true,
      metric: 'attendance_pct',
      operator: '>=',
      value: 75,
      unit: '%',
      effectiveStart: doc.effectiveStart,
      effectiveEnd: doc.effectiveEnd ?? '',
      semMin: '',
      semMax: '',
      branches: doc.branches ?? [],
    });
  };

  const save = () => {
    if (!form) return;
    if (!form.title.trim() || !form.text.trim() || !form.number.trim()) {
      setError('Clause number, title and text are required.');
      return;
    }
    if (form.effectiveEnd && form.effectiveEnd < form.effectiveStart) {
      setError('The effective end date cannot precede the start date.');
      return;
    }
    const semesters: [number, number] | undefined = form.semMin && form.semMax ? [Number(form.semMin), Number(form.semMax)] : undefined;
    const doc = docMap.get(form.docId);
    const scope = { schemes: doc?.schemeIds ?? [], ...(semesters ? { semesters } : {}), ...(form.branches.length ? { branches: form.branches } : {}) };
    const condition = form.hasCondition ? { metric: form.metric, operator: form.operator, value: Number(form.value), unit: form.unit } : null;
    if (editing) {
      actions.updateClause(
        editing.id,
        {
          number: form.number.trim(),
          title: form.title.trim(),
          text: form.text.trim(),
          topic: form.topic,
          aspect: form.aspect,
          stance: form.stance,
          status: form.status,
          condition,
          scope,
          effectiveStart: form.effectiveStart,
          effectiveEnd: form.effectiveEnd || null,
        },
        `Edited in rule management${form.hasCondition ? ` (${form.metric} ${form.operator} ${form.value})` : ''}`,
      );
    } else {
      const clause: Clause = {
        id: `CL-${form.docId}-${form.number.replace(/\s+/g, '')}-${Date.now().toString(36).slice(-4)}`,
        docId: form.docId,
        number: form.number.trim(),
        title: form.title.trim(),
        page: 1,
        text: form.text.trim(),
        topic: form.topic,
        aspect: form.aspect,
        stance: form.stance,
        scope,
        condition,
        publicationDate: doc?.publicationDate ?? TODAY,
        effectiveStart: form.effectiveStart,
        effectiveEnd: form.effectiveEnd || null,
        exceptions: [],
        references: [],
        exempts: [],
        dependsOn: [],
        status: form.status,
        verification: 'verified',
        origin: 'seed',
      };
      actions.addClause(clause, 'Added in rule management');
    }
    setEditing(null);
    setForm(null);
  };

  return (
    <Card>
      <CardHeader className="flex-wrap">
        <CardTitle>Rule management</CardTitle>
        <div className="flex flex-wrap items-center gap-2">
          <Select value={topic} onChange={(e) => setTopic(e.target.value as Topic | 'all')} className="h-8 w-44 py-1 text-xs" aria-label="Filter by topic">
            <option value="all">All topics</option>
            {TOPICS.map((t) => (
              <option key={t} value={t}>
                {TOPIC_LABEL[t]}
              </option>
            ))}
          </Select>
          <div className="relative">
            <Search className="pointer-events-none absolute top-1/2 left-2.5 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" aria-hidden />
            <Input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Search rules" className="h-8 w-52 pl-8 text-xs" aria-label="Search rules" />
          </div>
          <Button variant="primary" size="sm" icon={Plus} onClick={openAdd}>
            Add clause
          </Button>
        </div>
      </CardHeader>
      <div className="overflow-x-auto">
        <table className="w-full">
          <thead>
            <tr className="border-b border-slate-100 dark:border-slate-800">
              <th className="th">Clause</th>
              <th className="th">Topic</th>
              <th className="th">Threshold</th>
              <th className="th">Stance</th>
              <th className="th">Validity</th>
              <th className="th">Status</th>
              <th className="th" />
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
            {list.map((c) => (
              <tr key={c.id} className="hover:bg-slate-50/70 dark:hover:bg-slate-800/40">
                <td className="td max-w-xs">
                  <span className="font-mono text-[11px] font-medium text-slate-700 dark:text-slate-200">
                    {docMap.get(c.docId)?.code} {c.number}
                  </span>
                  <span className="block truncate text-xs text-slate-500 dark:text-slate-400">{c.title}</span>
                </td>
                <td className="td text-xs">{TOPIC_LABEL[c.topic]}</td>
                <td className="td text-xs font-medium">{formatCondition(c.condition)}</td>
                <td className="td text-xs">{c.stance}</td>
                <td className="td text-xs whitespace-nowrap">
                  {formatDate(c.effectiveStart)} → {c.effectiveEnd ? formatDate(c.effectiveEnd) : 'open'}
                </td>
                <td className="td">
                  <ClauseStatusBadge status={c.status} />
                </td>
                <td className="td">
                  <Button variant="ghost" size="icon" onClick={() => openEdit(c)} aria-label={`Edit ${c.number}`}>
                    <Edit3 className="h-4 w-4" />
                  </Button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <p className="border-t border-slate-100 px-4 py-2 text-[11px] text-slate-400 dark:border-slate-800">
        Editing a rule recomputes conflicts, answers, eligibility and every metric immediately. All edits are written to the audit log.
      </p>

      <Modal
        open={Boolean(form)}
        onClose={() => {
          setForm(null);
          setEditing(null);
        }}
        title={editing ? `Edit ${editing.number}` : 'Add clause'}
        description="Structured fields drive reasoning. Free text alone is never used to infer a threshold."
        size="lg"
        footer={
          <>
            <Button variant="ghost" size="sm" onClick={() => setForm(null)}>
              Cancel
            </Button>
            <Button variant="primary" size="sm" onClick={save}>
              {editing ? 'Save changes' : 'Add clause'}
            </Button>
          </>
        }
      >
        {form && (
          <div className="space-y-3">
            {error && (
              <p className="rounded-md bg-red-50 px-3 py-2 text-xs text-red-700 dark:bg-red-500/10 dark:text-red-300" role="alert">
                {error}
              </p>
            )}
            <div className="grid gap-3 sm:grid-cols-3">
              <div>
                <label className="label" htmlFor="rf-doc">
                  Document
                </label>
                <Select id="rf-doc" value={form.docId} disabled={Boolean(editing)} onChange={(e) => setForm({ ...form, docId: e.target.value })}>
                  {state.documents.map((d) => (
                    <option key={d.id} value={d.id}>
                      {d.code}
                    </option>
                  ))}
                </Select>
              </div>
              <div>
                <label className="label" htmlFor="rf-num">
                  Clause number
                </label>
                <Input id="rf-num" value={form.number} onChange={(e) => setForm({ ...form, number: e.target.value })} />
              </div>
              <div>
                <label className="label" htmlFor="rf-status">
                  Status
                </label>
                <Select id="rf-status" value={form.status} onChange={(e) => setForm({ ...form, status: e.target.value as ClauseStatus })}>
                  <option value="active">active</option>
                  <option value="superseded">superseded</option>
                  <option value="pending">pending</option>
                </Select>
              </div>
            </div>
            <div>
              <label className="label" htmlFor="rf-title">
                Title
              </label>
              <Input id="rf-title" value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} data-autofocus />
            </div>
            <div>
              <label className="label" htmlFor="rf-text">
                Clause text
              </label>
              <Textarea id="rf-text" value={form.text} onChange={(e) => setForm({ ...form, text: e.target.value })} />
            </div>
            <div className="grid gap-3 sm:grid-cols-3">
              <div>
                <label className="label" htmlFor="rf-topic">
                  Topic
                </label>
                <Select id="rf-topic" value={form.topic} onChange={(e) => setForm({ ...form, topic: e.target.value as Topic })}>
                  {TOPICS.map((t) => (
                    <option key={t} value={t}>
                      {TOPIC_LABEL[t]}
                    </option>
                  ))}
                </Select>
              </div>
              <div>
                <label className="label" htmlFor="rf-aspect">
                  Aspect
                </label>
                <Input id="rf-aspect" value={form.aspect} onChange={(e) => setForm({ ...form, aspect: e.target.value })} />
              </div>
              <div>
                <label className="label" htmlFor="rf-stance">
                  Stance
                </label>
                <Select id="rf-stance" value={form.stance} onChange={(e) => setForm({ ...form, stance: e.target.value as Stance })}>
                  <option value="mandatory">mandatory</option>
                  <option value="permissive">permissive</option>
                  <option value="prohibitive">prohibitive</option>
                  <option value="informational">informational</option>
                </Select>
              </div>
            </div>
            <Switch checked={form.hasCondition} onChange={(v) => setForm({ ...form, hasCondition: v })} label="Structured threshold" id="rf-cond" />
            {form.hasCondition && (
              <div className="grid gap-3 sm:grid-cols-4">
                <div className="sm:col-span-2">
                  <label className="label" htmlFor="rf-metric">
                    Metric
                  </label>
                  <Select id="rf-metric" value={form.metric} onChange={(e) => setForm({ ...form, metric: e.target.value as Metric })}>
                    {METRICS.map((m) => (
                      <option key={m} value={m}>
                        {m}
                      </option>
                    ))}
                  </Select>
                </div>
                <div>
                  <label className="label" htmlFor="rf-op">
                    Operator
                  </label>
                  <Select id="rf-op" value={form.operator} onChange={(e) => setForm({ ...form, operator: e.target.value as Operator })}>
                    {(['>=', '<=', '>', '<', '=='] as Operator[]).map((o) => (
                      <option key={o} value={o}>
                        {o}
                      </option>
                    ))}
                  </Select>
                </div>
                <div>
                  <label className="label" htmlFor="rf-val">
                    Value
                  </label>
                  <Input id="rf-val" type="number" step="0.5" value={form.value} onChange={(e) => setForm({ ...form, value: Number(e.target.value) })} />
                </div>
              </div>
            )}
            <div className="grid gap-3 sm:grid-cols-4">
              <div>
                <label className="label" htmlFor="rf-start">
                  Effective from
                </label>
                <Input id="rf-start" type="date" value={form.effectiveStart} onChange={(e) => setForm({ ...form, effectiveStart: e.target.value })} />
              </div>
              <div>
                <label className="label" htmlFor="rf-end">
                  Effective to
                </label>
                <Input id="rf-end" type="date" value={form.effectiveEnd} onChange={(e) => setForm({ ...form, effectiveEnd: e.target.value })} />
              </div>
              <div>
                <label className="label" htmlFor="rf-smin">
                  Semester from
                </label>
                <Input id="rf-smin" type="number" min={1} max={8} value={form.semMin} onChange={(e) => setForm({ ...form, semMin: e.target.value })} />
              </div>
              <div>
                <label className="label" htmlFor="rf-smax">
                  Semester to
                </label>
                <Input id="rf-smax" type="number" min={1} max={8} value={form.semMax} onChange={(e) => setForm({ ...form, semMax: e.target.value })} />
              </div>
            </div>
            <div>
              <span className="label">Branches (empty = all)</span>
              <div className="flex flex-wrap gap-3">
                {(['CSE', 'ECE', 'ME', 'EEE', 'CE'] as Branch[]).map((b) => (
                  <label key={b} className="flex items-center gap-1.5 text-xs">
                    <input
                      type="checkbox"
                      checked={form.branches.includes(b)}
                      onChange={() => setForm({ ...form, branches: form.branches.includes(b) ? form.branches.filter((x) => x !== b) : [...form.branches, b] })}
                    />
                    {b}
                  </label>
                ))}
              </div>
            </div>
          </div>
        )}
      </Modal>
    </Card>
  );
}

function ConflictReview() {
  const { conflicts, can, actions } = useApp();
  const [status, setStatus] = useState<'unresolved' | 'all'>('unresolved');
  const list = conflicts
    .filter((c) => c.isConflict)
    .filter((c) => (status === 'unresolved' ? c.status === 'open' || c.status === 'acknowledged' || c.status === 'ambiguous' : true));
  return (
    <Card>
      <CardHeader>
        <CardTitle>Conflict review</CardTitle>
        <Tabs
          tabs={[
            { id: 'unresolved', label: 'Unresolved', count: conflicts.filter((c) => c.isConflict && (c.status === 'open' || c.status === 'acknowledged' || c.status === 'ambiguous')).length },
            { id: 'all', label: 'All', count: conflicts.filter((c) => c.isConflict).length },
          ]}
          value={status}
          onChange={(v) => setStatus(v as typeof status)}
        />
      </CardHeader>
      <CardBody className="space-y-2">
        {list.length === 0 && <EmptyState icon={CheckCircle2} title="No conflicts in this view" />}
        {list.map((c) => (
          <div key={c.id} className="space-y-1.5">
            <ConflictRow conflict={c} />
            {can('resolve') && c.status === 'open' && (
              <div className="flex gap-2 pl-1">
                <Button variant="secondary" size="xs" onClick={() => actions.decideConflict(c.id, { status: 'acknowledged', rationale: 'Acknowledged from the review queue; awaiting a ruling.' })}>
                  Acknowledge
                </Button>
                <Link to={`/conflicts/${encodeURIComponent(c.id)}`} className="btn btn-ghost h-7 px-2 text-xs">
                  Open evidence and decide
                </Link>
              </div>
            )}
          </div>
        ))}
      </CardBody>
    </Card>
  );
}

function UsersTab() {
  const { state, actions, can } = useApp();
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState({ name: '', email: '', role: 'faculty' as Role, department: '', password: '' });
  const [error, setError] = useState('');
  const manage = can('manage-users');

  const add = async () => {
    if (!form.name.trim() || !form.email.includes('@')) {
      setError('Name and a valid email are required.');
      return;
    }
    if (!passwordStrength(form.password).acceptable) {
      setError('Set a strong initial password (10+ characters, mixed case, a number and a symbol).');
      return;
    }
    const res = await actions.addUser({ name: form.name.trim(), email: form.email.trim(), role: form.role, department: form.department.trim() || '—', status: 'active' }, form.password, 'Provisioned by an administrator');
    if (!res.ok) {
      setError(res.error ?? 'Could not create the account.');
      return;
    }
    setForm({ name: '', email: '', role: 'faculty', department: '', password: '' });
    setOpen(false);
    setError('');
  };

  return (
    <Card>
      <CardHeader>
        <CardTitle>User management</CardTitle>
        {manage && (
          <Button variant="primary" size="sm" icon={UserPlus} onClick={() => setOpen(true)}>
            Add user
          </Button>
        )}
      </CardHeader>
      <div className="overflow-x-auto">
        <table className="w-full">
          <thead>
            <tr className="border-b border-slate-100 dark:border-slate-800">
              <th className="th">Name</th>
              <th className="th">Email</th>
              <th className="th">Department</th>
              <th className="th">Role</th>
              <th className="th">Status</th>
              <th className="th">Last active</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
            {state.users.map((u) => (
              <tr key={u.id}>
                <td className="td text-xs font-medium">{u.name}</td>
                <td className="td text-xs">{u.email}</td>
                <td className="td text-xs">{u.department}</td>
                <td className="td">
                  {manage ? (
                    <Select value={u.role} onChange={(e) => actions.updateUser(u.id, { role: e.target.value as Role }, `Role changed to ${e.target.value}`)} className="h-8 w-36 py-1 text-xs" aria-label={`Role for ${u.name}`}>
                      <option value="student">student</option>
                      <option value="faculty">faculty</option>
                      <option value="administrator">administrator</option>
                    </Select>
                  ) : (
                    <Badge tone="neutral">{u.role}</Badge>
                  )}
                </td>
                <td className="td">
                  {manage ? (
                    <Switch checked={u.status === 'active'} onChange={(v) => actions.updateUser(u.id, { status: v ? 'active' : 'suspended' }, v ? 'Reactivated' : 'Suspended')} id={`st-${u.id}`} />
                  ) : (
                    <Badge tone={u.status === 'active' ? 'success' : 'danger'}>{u.status}</Badge>
                  )}
                </td>
                <td className="td text-xs whitespace-nowrap">{formatDateTime(u.lastActive)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <p className="border-t border-slate-100 px-4 py-2 text-[11px] text-slate-400 dark:border-slate-800">
        Accounts are simulated and stored in this browser. Demo personas keep their role and cannot be suspended. Seeded directory entries without an account cannot sign in.
      </p>

      <Modal
        open={open}
        onClose={() => setOpen(false)}
        title="Add user"
        footer={
          <>
            <Button variant="ghost" size="sm" onClick={() => setOpen(false)}>
              Cancel
            </Button>
            <Button variant="primary" size="sm" onClick={add}>
              Add
            </Button>
          </>
        }
      >
        <div className="space-y-3">
          {error && <p className="text-xs text-red-600">{error}</p>}
          <div>
            <label className="label" htmlFor="u-name">
              Name
            </label>
            <Input id="u-name" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} data-autofocus />
          </div>
          <div>
            <label className="label" htmlFor="u-email">
              Email
            </label>
            <Input id="u-email" type="email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} />
          </div>
          <div>
            <label className="label" htmlFor="u-role">
              Role
            </label>
            <Select id="u-role" value={form.role} onChange={(e) => setForm({ ...form, role: e.target.value as Role })}>
              <option value="student">student</option>
              <option value="faculty">faculty</option>
              <option value="administrator">administrator</option>
            </Select>
          </div>
          <div>
            <label className="label" htmlFor="u-dept">
              Department
            </label>
            <Input id="u-dept" value={form.department} onChange={(e) => setForm({ ...form, department: e.target.value })} />
          </div>
          <div>
            <label className="label" htmlFor="u-pass">
              Initial password
            </label>
            <PasswordInput id="u-pass" value={form.password} onChange={(v) => setForm({ ...form, password: v })} autoComplete="new-password" />
            <PasswordStrengthMeter password={form.password} />
          </div>
          <p className="text-[11px] leading-relaxed text-slate-400">
            This provisions a sign-in account (simulated, stored in this browser) with the selected role. Administrator accounts can only be created here, never through public registration.
          </p>
        </div>
      </Modal>
    </Card>
  );
}

function AuditTab() {
  const { state } = useApp();
  const [query, setQuery] = useState('');
  const [type, setType] = useState('all');
  const list = state.audit
    .filter((a) => type === 'all' || a.targetType === type)
    .filter((a) => `${a.actor} ${a.action} ${a.targetLabel} ${a.note ?? ''}`.toLowerCase().includes(query.toLowerCase()));
  return (
    <Card>
      <CardHeader className="flex-wrap">
        <CardTitle>Audit log</CardTitle>
        <div className="flex flex-wrap items-center gap-2">
          <Select value={type} onChange={(e) => setType(e.target.value)} className="h-8 w-36 py-1 text-xs" aria-label="Filter by target type">
            <option value="all">All targets</option>
            {['document', 'clause', 'conflict', 'rule', 'user', 'proposal', 'system'].map((t) => (
              <option key={t} value={t}>
                {t}
              </option>
            ))}
          </Select>
          <Input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Search" className="h-8 w-48 text-xs" aria-label="Search audit log" />
          <Button
            variant="secondary"
            size="sm"
            icon={Download}
            onClick={() => downloadFile('ruletime-audit-log.csv', toCsv(['Time', 'Actor', 'Role', 'Action', 'Type', 'Target', 'Note'], list.map((a) => [a.at, a.actor, a.role, a.action, a.targetType, a.targetLabel, a.note ?? ''])), 'text/csv;charset=utf-8')}
          >
            CSV
          </Button>
        </div>
      </CardHeader>
      <div className="overflow-x-auto">
        <table className="w-full">
          <thead>
            <tr className="border-b border-slate-100 dark:border-slate-800">
              <th className="th">Time</th>
              <th className="th">Actor</th>
              <th className="th">Action</th>
              <th className="th">Target</th>
              <th className="th">Note</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
            {list.map((a) => (
              <tr key={a.id}>
                <td className="td text-xs whitespace-nowrap">{formatDateTime(a.at)}</td>
                <td className="td text-xs">
                  {a.actor}
                  <span className="block text-[10px] text-slate-400">{a.role}</span>
                </td>
                <td className="td text-xs">{a.action}</td>
                <td className="td text-xs">{a.targetLabel}</td>
                <td className="td max-w-sm text-xs text-slate-500 dark:text-slate-400">{a.note}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {list.length === 0 && <EmptyState icon={Search} title="No entries match" />}
    </Card>
  );
}

function ClarificationsTab() {
  const { state, actions, can, clauseMap, conflictMap } = useApp();
  const [filter, setFilter] = useState<'open' | 'all'>('open');
  const [answer, setAnswer] = useState<Record<string, string>>({});
  const canAnswer = can('resolve');
  const list = state.clarifications.filter((r) => filter === 'all' || r.status === 'open');
  const clause = clauseMap.get('CL-REG-2021-v1-A2-R4.2');

  return (
    <Card>
      <CardHeader>
        <CardTitle>Clarification requests</CardTitle>
        <Tabs
          tabs={[
            { id: 'open', label: 'Open', count: state.clarifications.filter((r) => r.status === 'open').length },
            { id: 'all', label: 'All', count: state.clarifications.length },
          ]}
          value={filter}
          onChange={(v) => setFilter(v as typeof filter)}
        />
      </CardHeader>
      {list.length === 0 ? (
        <EmptyState icon={MessageSquare} title="No clarification requests" description="Faculty can request a clarification from any clause or conflict." />
      ) : (
        <div className="divide-y divide-slate-100 dark:divide-slate-800">
          {list.map((r) => (
            <div key={r.id} className="space-y-2 px-4 py-3">
              <div className="flex flex-wrap items-center gap-2">
                <Badge tone={r.status === 'open' ? 'warning' : 'success'}>{r.status}</Badge>
                {r.conflictId && conflictMap.has(r.conflictId) ? (
                  <Link to={`/conflicts/${encodeURIComponent(r.conflictId)}`} className="link text-xs font-medium">
                    {r.subject}
                  </Link>
                ) : r.clauseId && clauseMap.has(r.clauseId) ? (
                  <Link to={`/library/${clauseMap.get(r.clauseId)!.docId}?clause=${encodeURIComponent(r.clauseId)}&page=${clauseMap.get(r.clauseId)!.page}`} className="link text-xs font-medium">
                    {r.subject}
                  </Link>
                ) : (
                  <span className="text-xs font-medium text-slate-700 dark:text-slate-200">{r.subject}</span>
                )}
                <span className="ml-auto text-[11px] text-slate-400">
                  {r.requestedBy} · {formatDateTime(r.requestedAt)}
                </span>
              </div>
              <p className="text-xs leading-relaxed text-slate-700 dark:text-slate-200">“{r.question}”</p>
              {r.status === 'answered' ? (
                <div className="rounded-lg border border-emerald-200 bg-emerald-50/50 p-2.5 text-xs dark:border-emerald-500/30 dark:bg-emerald-500/5">
                  <p className="text-slate-700 dark:text-slate-200">{r.answer}</p>
                  <p className="mt-1 text-[11px] text-slate-400">
                    {r.answeredBy} · {formatDateTime(r.answeredAt)}
                  </p>
                </div>
              ) : canAnswer ? (
                <div className="flex flex-wrap items-end gap-2">
                  <Textarea
                    value={answer[r.id] ?? ''}
                    onChange={(e) => setAnswer({ ...answer, [r.id]: e.target.value })}
                    placeholder="Write the clarification"
                    className="min-h-[56px] flex-1"
                    aria-label={`Answer for ${r.subject}`}
                  />
                  <Button
                    variant="primary"
                    size="sm"
                    disabled={!answer[r.id]?.trim()}
                    onClick={() => {
                      actions.answerClarification(r.id, answer[r.id]);
                      setAnswer({ ...answer, [r.id]: '' });
                    }}
                  >
                    Send answer
                  </Button>
                </div>
              ) : (
                <p className="text-[11px] text-slate-400">Awaiting an administrator response.</p>
              )}
            </div>
          ))}
        </div>
      )}
      <p className="border-t border-slate-100 px-4 py-2 text-[11px] text-slate-400 dark:border-slate-800">
        {clause ? 'Requests are raised from the document viewer and from conflict detail pages.' : 'Requests are raised from the document viewer and from conflict detail pages.'} Answers are recorded in the audit log.
      </p>
    </Card>
  );
}

function EngineTests() {
  const { clauses, state, conflicts } = useApp();
  const [runKey, setRunKey] = useState(0);
  const tests = useMemo(() => {
    void runKey; // re-run on demand
    return runEngineTests({ clauses, docs: state.documents, conflicts });
  }, [clauses, state.documents, conflicts, runKey]);
  const passed = tests.filter((t) => t.pass).length;
  return (
    <Card>
      <CardHeader>
        <CardTitle>Reasoning engine self-tests</CardTitle>
        <div className="flex items-center gap-2">
          <Badge tone={passed === tests.length ? 'success' : 'danger'}>
            {passed}/{tests.length} passing
          </Badge>
          <Button variant="secondary" size="sm" icon={Play} onClick={() => setRunKey((k) => k + 1)}>
            Re-run
          </Button>
        </div>
      </CardHeader>
      <CardBody className="space-y-2">
        <p className="text-xs text-slate-500 dark:text-slate-400">
          These scenarios run against the live dataset, so an edit that breaks a guarantee (for example, making an invalid amendment valid) turns a test red.
        </p>
        {tests.map((t) => (
          <div key={t.id} className="rounded-lg border border-slate-200 p-3 dark:border-slate-800">
            <div className="flex flex-wrap items-center gap-2">
              <Badge tone={t.pass ? 'success' : 'danger'}>{t.pass ? 'PASS' : 'FAIL'}</Badge>
              <span className="text-xs font-semibold text-slate-800 dark:text-slate-100">{t.name}</span>
              <Badge tone="neutral">{t.category}</Badge>
            </div>
            <p className="mt-1 text-[11px] text-slate-500 dark:text-slate-400">{t.description}</p>
            <div className="mt-2 grid gap-1 text-[11px] sm:grid-cols-2">
              <p className="rounded bg-slate-50 p-2 dark:bg-slate-800/50">
                <strong className="font-medium">Expected:</strong> {t.expected}
              </p>
              <p className="rounded bg-slate-50 p-2 dark:bg-slate-800/50">
                <strong className="font-medium">Actual:</strong> {t.actual}
              </p>
            </div>
          </div>
        ))}
      </CardBody>
    </Card>
  );
}

function SystemTab() {
  const tone = { real: 'success', heuristic: 'warning', simulated: 'danger', 'not-connected': 'slate' } as const;
  return (
    <div className="space-y-3">
      <Card>
        <CardHeader>
          <CardTitle>Service status</CardTitle>
          <Badge tone="slate">honesty manifest</Badge>
        </CardHeader>
        <CardBody className="space-y-2">
          {SERVICE_STATUS.map((s) => (
            <div key={s.key} className="rounded-lg border border-slate-200 p-3 dark:border-slate-800">
              <div className="flex flex-wrap items-center gap-2">
                <span className="text-xs font-semibold text-slate-800 dark:text-slate-100">{s.name}</span>
                <Badge tone={tone[s.mode]}>{s.mode}</Badge>
                <span className="ml-auto font-mono text-[10px] text-slate-400">{s.implementation}</span>
              </div>
              <p className="mt-1 text-[11px] leading-relaxed text-slate-500 dark:text-slate-400">{s.detail}</p>
              <p className="mt-1 text-[11px] text-slate-400">Replace with: {s.replaceWith}</p>
            </div>
          ))}
        </CardBody>
      </Card>
    </div>
  );
}

export default function Administration() {
  const { can, state } = useApp();
  const [params, setParams] = useSearchParams();
  const tab = params.get('tab') ?? 'approval';

  const tabs = [
    { id: 'approval', label: 'Document approval', icon: FileCheck2, count: state.documents.filter((d) => d.status === 'pending-verification' || d.status === 'under-review').length, show: true },
    { id: 'verification', label: 'Clause verification', icon: ShieldCheck, count: state.clauses.filter((c) => c.verification !== 'verified').length, show: true },
    { id: 'rules', label: 'Rule management', icon: Edit3, count: state.clauses.length, show: can('manage-rules') },
    { id: 'conflicts', label: 'Conflict review', icon: ShieldAlert, count: state.decisions ? Object.keys(state.decisions).length : 0, show: true },
    { id: 'clarifications', label: 'Clarifications', icon: MessageSquare, count: state.clarifications.filter((r) => r.status === 'open').length, show: true },
    { id: 'users', label: 'Users', icon: Users, count: state.users.length, show: true },
    { id: 'audit', label: 'Audit log', icon: Search, count: state.audit.length, show: true },
    { id: 'tests', label: 'Engine tests', icon: FlaskConical, show: true },
    { id: 'system', label: 'System', icon: Server, show: true },
  ].filter((t) => t.show);

  return (
    <PermissionGate permission="review" what="Administration">
      <div>
        <PageHeader
          title="Administration"
          icon={Shield}
          description="Approve documents, verify clauses, manage rules, adjudicate conflicts and inspect the audit trail. Faculty can review; only administrators can change rules, resolve conflicts and manage users."
        />
        <div className="mb-4">
          <Tabs tabs={tabs} value={tab} onChange={(v) => setParams({ tab: v }, { replace: true })} />
        </div>
        {tab === 'approval' && <DocumentApproval />}
        {tab === 'verification' && <ClauseVerification />}
        {tab === 'rules' && (can('manage-rules') ? <RuleManagement /> : <EmptyState icon={Shield} title="Administrators only" />)}
        {tab === 'conflicts' && <ConflictReview />}
        {tab === 'clarifications' && <ClarificationsTab />}
        {tab === 'users' && <UsersTab />}
        {tab === 'audit' && <AuditTab />}
        {tab === 'tests' && <EngineTests />}
        {tab === 'system' && <SystemTab />}
        <p className="mt-3 text-[11px] text-slate-400">
          {BATCHES.length} batches are configured. Changes made here persist in this browser until the demo data is reset.
        </p>
      </div>
    </PermissionGate>
  );
}

export type { DocStatus, Verification };
