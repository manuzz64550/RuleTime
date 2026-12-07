import { useMemo, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { AlertTriangle, ArrowLeft, CheckCircle2, GitCompareArrows, MessageSquarePlus, ShieldAlert, ShieldCheck } from 'lucide-react';
import { BookmarkButton, PageHeader } from '../components/common/Common';
import { ConflictStatusBadge, DocStatusBadge, KindBadge, SeverityBadge, VerificationBadge } from '../components/ui/badges';
import { Badge, Button, Card, CardBody, CardHeader, CardTitle, EmptyState, Modal, Select, Textarea } from '../components/ui/primitives';
import { batchMap } from '../data/schemes';
import { CONFLICT_STATUS_LABEL, formatCondition, TOPIC_LABEL } from '../lib/labels';
import { cn, formatDate, formatDateTime } from '../lib/utils';
import { wordDiff, type DiffToken } from '../services/reasoning/diff';
import { useApp } from '../store/store';
import type { Clause, ConflictDecision, ConflictStatus, RegulationDocument } from '../types';

function EvidenceColumn({ side, clause: c, doc: d, tokens }: { side: 'a' | 'b'; clause: Clause; doc: RegulationDocument; tokens: DiffToken[] }) {
  return (
    <div className="rounded-lg border border-slate-200 p-3 dark:border-slate-800">
      <div className="flex flex-wrap items-center gap-1.5">
      <span className="rounded bg-slate-900 px-1.5 py-0.5 text-[10px] font-semibold text-white dark:bg-slate-700">Clause {side.toUpperCase()}</span>
      <Link to={`/library/${d.id}?clause=${encodeURIComponent(c.id)}&page=${c.page}`} className="link font-mono text-xs">
        {d.code} {c.number}
      </Link>
      <DocStatusBadge status={d.status} />
      <VerificationBadge verification={c.verification} />
      </div>
      <p className="mt-1 text-xs font-medium text-slate-700 dark:text-slate-200">{d.title}</p>
      <p className="mt-0.5 text-[11px] text-slate-500 dark:text-slate-400">
      {d.authority} (rank {d.authorityRank}) · published {formatDate(d.publicationDate)} · p.{c.page}
      </p>
      <p className="mt-2.5 rounded-md bg-slate-50 p-2.5 text-sm leading-relaxed text-slate-700 dark:bg-slate-800/60 dark:text-slate-200">
      {tokens
        .filter((t) => t.type !== (side === 'a' ? 'add' : 'del'))
        .map((t, i) => (
        <span key={i} className={cn(t.type === 'del' && 'rounded bg-red-100 px-0.5 text-red-800 dark:bg-red-500/20 dark:text-red-200', t.type === 'add' && 'rounded bg-emerald-100 px-0.5 text-emerald-800 dark:bg-emerald-500/20 dark:text-emerald-200')}>
          {t.text}
        </span>
        ))}
      </p>
      <dl className="mt-2.5 space-y-1 text-[11px]">
      <div className="flex gap-2">
        <dt className="w-20 shrink-0 text-slate-400">Requirement</dt>
        <dd className="font-medium text-slate-700 dark:text-slate-200">{formatCondition(c.condition)}</dd>
      </div>
      <div className="flex gap-2">
        <dt className="w-20 shrink-0 text-slate-400">Scope</dt>
        <dd className="text-slate-600 dark:text-slate-300">{scopeText(c)}</dd>
      </div>
      <div className="flex gap-2">
        <dt className="w-20 shrink-0 text-slate-400">Validity</dt>
        <dd className="text-slate-600 dark:text-slate-300">{validityText(c)}</dd>
      </div>
      </dl>
    </div>
  );
}

function scopeText(c: Clause): string {
  const parts: string[] = [];
  parts.push(c.scope.schemes.length ? c.scope.schemes.map((s) => `Scheme ${s.replace('SCHEME-', '')}`).join(', ') : 'scheme not stated');
  parts.push(c.scope.branches?.length ? c.scope.branches.join(', ') : 'all branches');
  if (c.scope.semesters) parts.push(c.scope.semesters[0] === c.scope.semesters[1] ? `semester ${c.scope.semesters[0]}` : `semesters ${c.scope.semesters[0]}–${c.scope.semesters[1]}`);
  else parts.push('all semesters');
  if (c.scope.batches?.length) parts.push(c.scope.batches.join(', '));
  return parts.join(' · ');
}

function validityText(c: Clause): string {
  return `${formatDate(c.effectiveStart)} → ${c.effectiveEnd ? formatDate(c.effectiveEnd) : 'open'}`;
}

export default function ConflictDetail() {
  const { conflictId = '' } = useParams();
  const { conflictMap, can, actions } = useApp();
  const conflict = conflictMap.get(decodeURIComponent(conflictId));
  const canResolve = can('resolve');

  const [status, setStatus] = useState<ConflictStatus>('resolved');
  const [prevailing, setPrevailing] = useState<ConflictDecision['prevailing']>('a');
  const [ruling, setRuling] = useState('');
  const [rationale, setRationale] = useState('');
  const [error, setError] = useState('');
  const [clarifyOpen, setClarifyOpen] = useState(false);
  const [question, setQuestion] = useState('');
  const canReview = can('review');

  const tokens = useMemo(() => (conflict ? wordDiff(conflict.clauseA.text, conflict.clauseB.text) : []), [conflict]);

  if (!conflict) {
    return (
      <Card>
        <EmptyState
          icon={AlertTriangle}
          title="Conflict not found"
          description="It may have disappeared after a rule was edited or the demo data was reset."
          action={
            <Link to="/conflicts" className="btn btn-secondary h-8 px-3 text-xs">
              Back to conflicts
            </Link>
          }
        />
      </Card>
    );
  }

  const { clauseA: a, clauseB: b, docA, docB } = conflict;
  const fieldRows = [
    { label: 'Threshold', a: formatCondition(a.condition), b: formatCondition(b.condition) },
    { label: 'Stance', a: a.stance, b: b.stance },
    { label: 'Topic', a: TOPIC_LABEL[a.topic], b: TOPIC_LABEL[b.topic] },
    { label: 'Scope', a: scopeText(a), b: scopeText(b) },
    { label: 'Validity', a: validityText(a), b: validityText(b) },
    { label: 'Authority', a: `${docA.authority} (rank ${docA.authorityRank})`, b: `${docB.authority} (rank ${docB.authorityRank})` },
    { label: 'Published', a: formatDate(docA.publicationDate), b: formatDate(docB.publicationDate) },
    { label: 'Page', a: `p.${a.page}`, b: `p.${b.page}` },
    { label: 'Exceptions', a: a.exceptions.map((e) => e.text).join('; ') || 'None', b: b.exceptions.map((e) => e.text).join('; ') || 'None' },
  ];

  const submit = () => {
    if (!rationale.trim()) {
      setError('A reason is required. Decisions are written to the audit log.');
      return;
    }
    if (status === 'resolved' && !ruling.trim()) {
      setError('A ruling is required when resolving a conflict.');
      return;
    }
    setError('');
    actions.decideConflict(conflict.id, { status, rationale: rationale.trim(), prevailing: status === 'resolved' ? prevailing : undefined, ruling: status === 'resolved' ? ruling.trim() : undefined });
    setRationale('');
    setRuling('');
  };

  return (
    <div>
      <div className="mb-3">
        <Link to="/conflicts" className="link inline-flex items-center gap-1 text-xs">
          <ArrowLeft className="h-3.5 w-3.5" aria-hidden />
          Conflict Detection
        </Link>
      </div>
      <PageHeader
        title={`${docA.code} ${a.number} ↔ ${docB.code} ${b.number}`}
        description={conflict.isConflict ? conflict.reason : `${conflict.conclusion === 'supersession' ? 'Valid supersession' : 'Express exception'}: ${conflict.reason}`}
        icon={GitCompareArrows}
        badge={
          <span className="flex flex-wrap items-center gap-1.5">
            <SeverityBadge severity={conflict.severity} />
            <KindBadge kind={conflict.kind} />
            {conflict.secondaryKinds.map((k) => (
              <KindBadge key={k} kind={k} />
            ))}
            {conflict.isConflict ? <ConflictStatusBadge status={conflict.status} /> : <Badge tone="success">{conflict.conclusion === 'supersession' ? 'Valid supersession' : 'Exception applies'}</Badge>}
            {!conflict.activeNow && <Badge tone="slate">{conflict.flags.includes('upcoming') ? 'Upcoming' : 'Historical'}</Badge>}
          </span>
        }
        actions={
          <>
            {canReview && conflict.isConflict && (
              <Button
                variant="secondary"
                size="sm"
                icon={MessageSquarePlus}
                onClick={() => {
                  setQuestion('');
                  setClarifyOpen(true);
                }}
              >
                Request clarification
              </Button>
            )}
            <BookmarkButton type="conflict" refId={conflict.id} label={`${docA.code} ${a.number} ↔ ${docB.code} ${b.number}`} sublabel={`${conflict.severity} · ${conflict.status}`} size="sm" />
          </>
        }
      />

      <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_340px]">
        <div className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle>Side-by-side evidence</CardTitle>
              <span className="muted">Differences are highlighted: red in A, green in B</span>
            </CardHeader>
            <CardBody className="grid gap-3 md:grid-cols-2">
              <EvidenceColumn side="a" clause={a} doc={docA} tokens={tokens} />
              <EvidenceColumn side="b" clause={b} doc={docB} tokens={tokens} />
            </CardBody>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Structured comparison</CardTitle>
              <span className="muted">Amber rows differ</span>
            </CardHeader>
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead>
                  <tr className="border-b border-slate-100 dark:border-slate-800">
                    <th className="th">Field</th>
                    <th className="th">Clause A</th>
                    <th className="th">Clause B</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                  {fieldRows.map((r) => {
                    const changed = r.a !== r.b;
                    return (
                      <tr key={r.label} className={cn(changed && 'bg-amber-50/60 dark:bg-amber-500/5')}>
                        <td className="td text-xs font-medium whitespace-nowrap">
                          {r.label}
                          {changed && <span className="ml-1.5 inline-block h-1.5 w-1.5 rounded-full bg-amber-500" aria-hidden />}
                        </td>
                        <td className="td text-xs">{r.a}</td>
                        <td className="td text-xs">{r.b}</td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Precedence evaluation</CardTitle>
              <span className="muted">Confidence {conflict.confidence}%</span>
            </CardHeader>
            <CardBody className="space-y-3">
              {conflict.factors.map((f) => (
                <div key={f.key} className="flex gap-3">
                  <span
                    className={cn(
                      'mt-0.5 h-fit shrink-0 rounded px-1.5 py-0.5 text-[10px] font-semibold uppercase',
                      f.verdict === 'a' && 'bg-indigo-50 text-indigo-700 dark:bg-indigo-500/10 dark:text-indigo-300',
                      f.verdict === 'b' && 'bg-sky-50 text-sky-700 dark:bg-sky-500/10 dark:text-sky-300',
                      f.verdict === 'neutral' && 'bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300',
                      f.verdict === 'unclear' && 'bg-amber-50 text-amber-700 dark:bg-amber-500/10 dark:text-amber-300',
                    )}
                  >
                    {f.verdict === 'a' ? 'favours A' : f.verdict === 'b' ? 'favours B' : f.verdict}
                  </span>
                  <div className="min-w-0">
                    <p className="text-xs font-medium text-slate-800 dark:text-slate-100">{f.label}</p>
                    <p className="text-[11px] leading-relaxed text-slate-500 dark:text-slate-400">{f.detail}</p>
                  </div>
                </div>
              ))}

              <div
                className={cn(
                  'rounded-lg border p-3 text-xs leading-relaxed',
                  conflict.conclusion === 'unresolved' ? 'border-amber-200 bg-amber-50/60 text-amber-900 dark:border-amber-500/30 dark:bg-amber-500/5 dark:text-amber-200' : 'border-slate-200 bg-slate-50 text-slate-700 dark:border-slate-700 dark:bg-slate-800/50 dark:text-slate-200',
                )}
              >
                <p className="flex items-center gap-1.5 font-semibold">
                  <ShieldAlert className="h-3.5 w-3.5" aria-hidden />
                  Engine conclusion: {conflict.conclusion.replace('-', ' ')}
                </p>
                <p className="mt-1">{conflict.conclusionText}</p>
              </div>

              <div>
                <p className="mb-1 text-xs font-medium text-slate-700 dark:text-slate-200">Confidence explanation</p>
                <ul className="space-y-1">
                  {conflict.confidenceReasons.map((r, i) => (
                    <li key={i} className="flex gap-1.5 text-[11px] text-slate-500 dark:text-slate-400">
                      <span aria-hidden>•</span>
                      {r}
                    </li>
                  ))}
                </ul>
              </div>
            </CardBody>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Affected batches</CardTitle>
              <span className="muted">
                Overlap {formatDate(conflict.overlapStart)} → {conflict.overlapEnd ? formatDate(conflict.overlapEnd) : 'open'}
              </span>
            </CardHeader>
            <CardBody className="flex flex-wrap gap-2">
              {conflict.affectedBatchIds.length === 0 && <p className="muted">No batch is inside both scopes during the overlap.</p>}
              {conflict.affectedBatchIds.map((id) => (
                <Link key={id} to={`/eligibility?batch=${id}`} className="chip border-slate-200 bg-slate-50 text-slate-700 hover:border-indigo-300 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200">
                  {batchMap[id]?.label ?? id}
                </Link>
              ))}
            </CardBody>
          </Card>
        </div>

        <aside className="space-y-4">
          {conflict.isConflict ? (
            <Card>
              <CardHeader>
                <CardTitle>Resolution</CardTitle>
                <ConflictStatusBadge status={conflict.status} />
              </CardHeader>
              <CardBody className="space-y-3">
                {conflict.decision && (
                  <div className="rounded-lg border border-emerald-200 bg-emerald-50/50 p-3 text-xs dark:border-emerald-500/30 dark:bg-emerald-500/5">
                    <p className="font-semibold text-emerald-800 dark:text-emerald-200">{CONFLICT_STATUS_LABEL[conflict.status]}</p>
                    {conflict.decision.ruling && <p className="mt-1 text-slate-700 dark:text-slate-200">Ruling: {conflict.decision.ruling}</p>}
                    <p className="mt-1 text-slate-600 dark:text-slate-300">Reason: {conflict.decision.rationale}</p>
                    <p className="mt-1 text-[11px] text-slate-400">
                      {conflict.decision.actor} · {formatDateTime(conflict.decision.at)}
                    </p>
                  </div>
                )}

                {canResolve ? (
                  <>
                    <div>
                      <label className="label" htmlFor="dec-status">
                        Decision
                      </label>
                      <Select id="dec-status" value={status} onChange={(e) => setStatus(e.target.value as ConflictStatus)}>
                        <option value="resolved">Resolve — state which clause prevails</option>
                        <option value="acknowledged">Acknowledge — real conflict, no ruling yet</option>
                        <option value="ambiguous">Leave ambiguous</option>
                        <option value="rejected">Reject — false positive</option>
                      </Select>
                    </div>
                    {status === 'resolved' && (
                      <>
                        <div>
                          <label className="label" htmlFor="dec-prev">
                            Prevailing clause
                          </label>
                          <Select id="dec-prev" value={prevailing} onChange={(e) => setPrevailing(e.target.value as ConflictDecision['prevailing'])}>
                            <option value="a">A — {docA.code} {a.number}</option>
                            <option value="b">B — {docB.code} {b.number}</option>
                            <option value="date-split">Date split — each applies in its own period</option>
                            <option value="neither">Neither — both stand</option>
                          </Select>
                        </div>
                        <div>
                          <label className="label" htmlFor="dec-ruling">
                            Ruling (required)
                          </label>
                          <Textarea id="dec-ruling" value={ruling} onChange={(e) => setRuling(e.target.value)} placeholder="State the rule that applies and from when." />
                        </div>
                      </>
                    )}
                    <div>
                      <label className="label" htmlFor="dec-rationale">
                        Reason (required)
                      </label>
                      <Textarea id="dec-rationale" value={rationale} onChange={(e) => setRationale(e.target.value)} placeholder="Why this decision? Cite authority, scope or exceptions." />
                    </div>
                    {error && (
                      <p className="text-xs text-red-600 dark:text-red-400" role="alert">
                        {error}
                      </p>
                    )}
                    <Button variant="primary" size="md" className="w-full" icon={CheckCircle2} onClick={submit}>
                      Record decision
                    </Button>
                    <p className="muted">Answers, eligibility results and metrics update immediately. The decision is written to the audit log.</p>
                  </>
                ) : (
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    Only administrators can record a decision. Switch to the Administrator role from the top bar to try it.
                  </p>
                )}
              </CardBody>
            </Card>
          ) : (
            <Card>
              <CardHeader>
                <CardTitle>Resolved by rule</CardTitle>
                <ShieldCheck className="h-4 w-4 text-emerald-500" aria-hidden />
              </CardHeader>
              <CardBody className="text-xs leading-relaxed text-slate-600 dark:text-slate-300">
                <p>{conflict.conclusionText}</p>
                <p className="mt-2">This is not a contradiction. The engine verified an explicit amendment, supersession or exemption link, so no human decision is required.</p>
              </CardBody>
            </Card>
          )}

          <Modal
            open={clarifyOpen}
            onClose={() => setClarifyOpen(false)}
            title="Request a clarification"
            description={`${docA.code} ${a.number} ↔ ${docB.code} ${b.number}`}
            footer={
              <>
                <Button variant="ghost" size="sm" onClick={() => setClarifyOpen(false)}>
                  Cancel
                </Button>
                <Button
                  variant="primary"
                  size="sm"
                  disabled={question.trim().length < 10}
                  onClick={() => {
                    actions.requestClarification({ conflictId: conflict.id, clauseId: a.id, docId: docA.id, subject: `Conflict: ${docA.code} ${a.number} ↔ ${docB.code} ${b.number}`, question });
                    setClarifyOpen(false);
                  }}
                >
                  Submit request
                </Button>
              </>
            }
          >
            <label className="label" htmlFor="cf-clarify">
              What needs clarification?
            </label>
            <Textarea id="cf-clarify" value={question} onChange={(e) => setQuestion(e.target.value)} placeholder="Describe what is unclear about scope, authority or precedence." data-autofocus />
            <p className="muted mt-1">Administrators answer in Administration → Clarifications. The request is recorded in the audit log.</p>
          </Modal>

          <Card>
            <CardHeader>
              <CardTitle>Audit history</CardTitle>
            </CardHeader>
            <CardBody className="space-y-3">
              {conflict.audit.map((e) => (
                <div key={e.id} className="flex gap-2.5">
                  <span className="mt-1 h-1.5 w-1.5 shrink-0 rounded-full bg-indigo-500" aria-hidden />
                  <div className="min-w-0">
                    <p className="text-xs text-slate-700 dark:text-slate-200">
                      <strong className="font-medium">{e.actor}</strong> · {e.action}
                    </p>
                    {e.note && <p className="mt-0.5 text-[11px] leading-relaxed text-slate-500 dark:text-slate-400">{e.note}</p>}
                    <p className="text-[10px] text-slate-400">{formatDateTime(e.at)}</p>
                  </div>
                </div>
              ))}
            </CardBody>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Flags</CardTitle>
            </CardHeader>
            <CardBody className="flex flex-wrap gap-1.5">
              {conflict.flags.length === 0 && <span className="muted">No flags.</span>}
              {conflict.flags.map((f) => (
                <Badge key={f} tone={f === 'valid-supersession' || f === 'carve-out' ? 'success' : f === 'historical' ? 'slate' : 'warning'}>
                  {f.replace(/-/g, ' ')}
                </Badge>
              ))}
              <Link to={`/graph?focus=conflict:${conflict.id}`} className="link block w-full text-xs">
                View conflict path in the knowledge graph
              </Link>
            </CardBody>
          </Card>
        </aside>
      </div>
    </div>
  );
}
