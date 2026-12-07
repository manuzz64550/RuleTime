import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import { Activity, AlertTriangle, ArrowRight, Download, Send } from 'lucide-react';
import { ConflictRow, PageHeader, PermissionGate } from '../components/common/Common';
import { ClauseStatusBadge, EligibilityBadge } from '../components/ui/badges';
import { Badge, Button, Card, CardBody, CardHeader, CardTitle, EmptyState, Input, Select } from '../components/ui/primitives';
import { TODAY } from '../data/schemes';
import { conditionPhrase, formatCondition, METRIC_LABEL, TOPIC_LABEL } from '../lib/labels';
import { downloadFile, formatDate } from '../lib/utils';
import { analyzeImpact, simulate, type WhatIfPatch } from '../services/reasoning/impact';
import { useApp } from '../store/store';
import type { Clause, Operator, RegulationDocument, Stance } from '../types';
import { AnimatedCount, MOTION, useMotionMode } from '../components/motion/MotionSystem';

export default function Impact() {
  const { state, clauses, conflicts, docMap, cohort, can, actions, currentUser } = useApp();
  const motionMode = useMotionMode();
  const [clauseId, setClauseId] = useState('CL-REG-2021-v2-A1-R6.1');
  // The form is an override on top of the selected clause, so switching clause resets it without an effect.
  const [override, setOverride] = useState<WhatIfPatch | null>(null);
  const [simState, setSimState] = useState<{ clauseId: string } | null>(null);

  const selected = clauses.find((c) => c.id === clauseId) ?? clauses[0];
  const doc = docMap.get(selected.docId);
  const simulated = simState?.clauseId === selected.id;

  const report = useMemo(
    () => analyzeImpact(selected.id, { clauses, docs: state.documents, conflicts, decisions: state.decisions, audit: state.audit, asOf: TODAY, cohort }),
    [selected.id, clauses, state.documents, conflicts, state.decisions, state.audit, cohort],
  );

  const patch: WhatIfPatch = useMemo(() => {
    if (override && override.clauseId === selected.id) return override;
    return {
      clauseId: selected.id,
      changes: { ...(selected.condition ? { condition: { ...selected.condition } } : {}), stance: selected.stance, effectiveStart: TODAY },
    };
  }, [override, selected]);

  const update = (changes: Partial<WhatIfPatch['changes']>) => setOverride({ clauseId: selected.id, changes: { ...patch.changes, ...changes } });
  const setCondition = (next: Partial<NonNullable<Clause['condition']>>) => {
    const base = patch.changes.condition ?? selected.condition;
    if (base) update({ condition: { ...base, ...next } });
  };

  const result = useMemo(() => {
    if (!simulated) return null;
    return simulate([patch], { clauses, docs: state.documents, conflicts, decisions: state.decisions, audit: state.audit, asOf: TODAY, cohort });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [simulated, patch, clauses, state.documents, conflicts, cohort]);

  const grouped = useMemo(() => {
    const m = new Map<string, Clause[]>();
    for (const c of clauses) {
      if (!m.has(c.docId)) m.set(c.docId, []);
      m.get(c.docId)!.push(c);
    }
    return Array.from(m.entries()).sort((a, b) => (docMap.get(a[0])?.publicationDate ?? '').localeCompare(docMap.get(b[0])?.publicationDate ?? ''));
  }, [clauses, docMap]);

  const submitProposal = () => {
    if (!doc || !result) return;
    const patched = result.patchedClauses.find((c) => c.id === selected.id)!;
    const docId = `PROP-${Date.now().toString(36).toUpperCase()}`;
    const proposal: RegulationDocument = {
      id: docId,
      code: `${doc.code}/P-${docId.slice(-4)}`,
      title: `Proposed amendment to ${doc.title} (${selected.number})`,
      type: 'amendment',
      authority: 'Academic Council',
      authorityRank: 4,
      schemeIds: doc.schemeIds,
      publicationDate: TODAY,
      effectiveStart: patched.effectiveStart,
      effectiveEnd: null,
      status: 'under-review',
      version: '0.1',
      pages: 1,
      fileSize: '—',
      summary: `What-if proposal: ${formatCondition(selected.condition)} → ${formatCondition(patched.condition)} from ${formatDate(patched.effectiveStart)}.`,
      uploadedBy: currentUser.name,
      supersedes: [],
      amends: [doc.id],
      amendedBy: [],
      references: [],
      versions: [{ version: '0.1', date: TODAY, note: 'Submitted from impact simulation', status: 'under-review' }],
      origin: 'proposal',
    };
    const newClause: Clause = {
      ...patched,
      id: `CL-${docId}-${selected.number.replace(/\s+/g, '')}`,
      docId,
      amends: selected.id,
      publicationDate: TODAY,
      status: 'pending',
      verification: 'unverified',
      origin: 'proposal',
      verificationNote: 'Created from a what-if simulation. Not in force until approved.',
    };
    actions.addDocument(proposal, [newClause], `What-if proposal for ${doc.code} ${selected.number}`);
  };

  const exportProposal = () => {
    downloadFile(
      `ruletime-whatif-${selected.id}.json`,
      JSON.stringify({ baseClause: selected, patch, result: result && { newConflicts: result.newConflicts.map((c) => c.id), removedConflicts: result.removedConflicts.map((c) => c.id), studentsChanged: result.studentsChanged, cohort: result.cohort } }, null, 2),
      'application/json',
    );
  };

  return (
    <div>
      <PageHeader
        title="Impact Analysis"
        icon={Activity}
        description="See how an amendment reaches batches, departments, eligibility conditions and dependent rules. Simulate a change without touching approved rules."
      />

      <Card className="mb-4">
        <CardBody className="grid gap-3 md:grid-cols-[minmax(0,1fr)_auto]">
          <div>
            <label className="label" htmlFor="imp-clause">
              Clause or amendment to analyse
            </label>
            <Select id="imp-clause" value={selected.id} onChange={(e) => setClauseId(e.target.value)}>
              {grouped.map(([docId, list]) => (
                <optgroup key={docId} label={`${docMap.get(docId)?.code} — ${docMap.get(docId)?.title}`}>
                  {list.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.number} — {c.title} {c.condition ? `(${formatCondition(c.condition)})` : ''}
                    </option>
                  ))}
                </optgroup>
              ))}
            </Select>
          </div>
          <div className="flex items-end">
            <Link to={`/library/${selected.docId}?clause=${encodeURIComponent(selected.id)}&page=${selected.page}`} className="btn btn-secondary h-9 px-3 text-sm">
              Open source
            </Link>
          </div>
        </CardBody>
      </Card>

      {report && (
        <div className="grid gap-4 lg:grid-cols-3">
          <div className="space-y-4 lg:col-span-2">
            <Card>
              <CardHeader>
                <CardTitle>Before and after</CardTitle>
                <div className="flex items-center gap-1.5">
                  <ClauseStatusBadge status={selected.status} />
                  <Badge tone="neutral">{TOPIC_LABEL[selected.topic]}</Badge>
                </div>
              </CardHeader>
              <CardBody className="space-y-3">
                <div className="grid gap-3 sm:grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)] sm:items-center">
                  <div className="rounded-lg border border-slate-200 p-3 dark:border-slate-800">
                    <p className="text-[11px] font-semibold tracking-wider text-slate-400 uppercase">Before</p>
                    {report.before ? (
                      <>
                        <p className="mt-1 text-sm font-medium text-slate-800 dark:text-slate-100">{formatCondition(report.before.condition)}</p>
                        <p className="mt-1 text-[11px] text-slate-500 dark:text-slate-400">
                          {docMap.get(report.before.docId)?.code} {report.before.number} · effective {formatDate(report.before.effectiveStart)}
                        </p>
                      </>
                    ) : (
                      <p className="mt-1 text-sm text-slate-400">No earlier clause is linked.</p>
                    )}
                  </div>
                  <ArrowRight className="mx-auto h-4 w-4 text-slate-400" aria-hidden />
                  <div className="rounded-lg border border-indigo-200 bg-indigo-50/40 p-3 dark:border-indigo-500/30 dark:bg-indigo-500/5">
                    <p className="text-[11px] font-semibold tracking-wider text-indigo-500 uppercase">After</p>
                    <p className="mt-1 text-sm font-medium text-slate-800 dark:text-slate-100">{formatCondition(selected.condition)}</p>
                    <p className="mt-1 text-[11px] text-slate-500 dark:text-slate-400">
                      {doc?.code} {selected.number} · effective {formatDate(selected.effectiveStart)}
                      {selected.effectiveEnd ? ` → ${formatDate(selected.effectiveEnd)}` : ''}
                    </p>
                  </div>
                </div>
                <p className="text-xs leading-relaxed text-slate-600 dark:text-slate-300">“{selected.text}”</p>
                {selected.condition && <p className="text-[11px] text-slate-500 dark:text-slate-400">In words: {conditionPhrase(selected.condition)}.</p>}
              </CardBody>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle>Affected batches and departments</CardTitle>
                <span className="muted">{report.batches.length} batches</span>
              </CardHeader>
              <CardBody className="space-y-3">
                {report.batches.length === 0 ? (
                  <p className="muted">No batch is currently inside the scope of this clause.</p>
                ) : (
                  <div className="overflow-x-auto">
                    <table className="w-full">
                      <thead>
                        <tr className="border-b border-slate-100 dark:border-slate-800">
                          <th className="th">Batch</th>
                          <th className="th">Branch</th>
                          <th className="th">Semester</th>
                          <th className="th">Status</th>
                          <th className="th">Students in cohort</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                        {report.batches.map((b) => (
                          <tr key={b.batch.id}>
                            <td className="td text-xs">
                              <Link to={`/eligibility?batch=${b.batch.id}`} className="link">
                                {b.batch.label}
                              </Link>
                            </td>
                            <td className="td text-xs">{b.batch.branch}</td>
                            <td className="td text-xs">S{b.semester}</td>
                            <td className="td">
                              <Badge tone={b.batch.status === 'active' ? 'success' : 'slate'}>{b.batch.status}</Badge>
                            </td>
                            <td className="td text-xs">{b.students}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
                <div className="flex flex-wrap gap-2">
                  {report.departments.map((d) => (
                    <Badge key={d.branch} tone="info">
                      {d.branch} · {d.batchIds.length} batches · {d.students} students
                    </Badge>
                  ))}
                </div>
              </CardBody>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle>Eligibility conditions touched</CardTitle>
              </CardHeader>
              <CardBody className="space-y-2">
                {report.conditions.length === 0 && <p className="muted">No structured threshold is affected.</p>}
                {report.conditions.map((c) => (
                  <div key={`${c.metric}-${c.after}`} className="flex flex-wrap items-center gap-2 rounded-lg border border-slate-200 p-2.5 text-xs dark:border-slate-800">
                    <span className="font-medium text-slate-700 dark:text-slate-200">{METRIC_LABEL[c.metric]}</span>
                    <span className="text-slate-500 dark:text-slate-400">{c.before}</span>
                    <ArrowRight className="h-3 w-3 text-slate-400" aria-hidden />
                    <span className="font-medium text-indigo-700 dark:text-indigo-300">{c.after}</span>
                  </div>
                ))}
              </CardBody>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle>Dependency paths</CardTitle>
                <span className="muted">Breadth-first, depth ≤ 3</span>
              </CardHeader>
              <CardBody className="space-y-1.5">
                {report.paths.length === 0 && <p className="muted">No dependency edges.</p>}
                {report.paths.map((p, i) => (
                  <div key={i} className="flex flex-wrap items-center gap-1 text-[11px] text-slate-600 dark:text-slate-300">
                    {p.map((seg, j) => (
                      <span key={j} className={cnEdge(seg)}>
                        {seg}
                      </span>
                    ))}
                  </div>
                ))}
              </CardBody>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle>Dependent rules</CardTitle>
                <span className="muted">{report.dependentClauses.length}</span>
              </CardHeader>
              <CardBody className="space-y-2">
                {report.dependentClauses.length === 0 && <p className="muted">No other clause references this one.</p>}
                {report.dependentClauses.map((d) => (
                  <div key={d.clause.id} className="flex flex-wrap items-center gap-2 rounded-lg border border-slate-200 p-2 text-xs dark:border-slate-800">
                    <Badge tone="indigo">{d.relation}</Badge>
                    <Link to={`/library/${d.clause.docId}?clause=${encodeURIComponent(d.clause.id)}&page=${d.clause.page}`} className="link font-mono">
                      {docMap.get(d.clause.docId)?.code} {d.clause.number}
                    </Link>
                    <span className="text-slate-500 dark:text-slate-400">{formatCondition(d.clause.condition)}</span>
                  </div>
                ))}
              </CardBody>
            </Card>

            {report.conflicts.length > 0 && (
              <Card>
                <CardHeader>
                  <CardTitle>Conflicts involving this clause or document</CardTitle>
                </CardHeader>
                <CardBody className="space-y-2">
                  {report.conflicts.map((c) => (
                    <ConflictRow key={c.id} conflict={c} />
                  ))}
                </CardBody>
              </Card>
            )}
          </div>

          <aside className="space-y-4">
            <PermissionGate permission="impact-simulate" what="What-if simulation">
              <Card>
                <CardHeader>
                  <CardTitle>What-if simulation</CardTitle>
                  <Badge tone="warning">sandbox</Badge>
                </CardHeader>
                <CardBody className="space-y-3">
                  <p className="text-xs leading-relaxed text-slate-500 dark:text-slate-400">
                    Change a threshold or condition and preview the downstream effects. The simulation assumes the clause is approved and in force from the chosen date. Approved rules are never modified.
                  </p>
                  {selected.condition && (
                    <>
                      <div>
                        <label className="label" htmlFor="wi-metric">
                          Metric
                        </label>
                        <Input id="wi-metric" value={METRIC_LABEL[selected.condition.metric]} readOnly />
                      </div>
                      <div className="grid grid-cols-2 gap-2">
                        <div>
                          <label className="label" htmlFor="wi-op">
                            Operator
                          </label>
                          <Select id="wi-op" value={patch.changes.condition?.operator ?? selected.condition.operator} onChange={(e) => setCondition({ operator: e.target.value as Operator })}>
                            {(['>=', '<=', '>', '<', '=='] as Operator[]).map((o) => (
                              <option key={o} value={o}>
                                {o}
                              </option>
                            ))}
                          </Select>
                        </div>
                        <div>
                          <label className="label" htmlFor="wi-val">
                            Value
                          </label>
                          <Input id="wi-val" type="number" step="0.5" value={patch.changes.condition?.value ?? selected.condition.value} onChange={(e) => setCondition({ value: Number(e.target.value) })} />
                        </div>
                      </div>
                    </>
                  )}
                  <div>
                    <label className="label" htmlFor="wi-stance">
                      Stance
                    </label>
                    <Select id="wi-stance" value={patch.changes.stance ?? selected.stance} onChange={(e) => update({ stance: e.target.value as Stance })}>
                      <option value="mandatory">mandatory</option>
                      <option value="permissive">permissive</option>
                      <option value="prohibitive">prohibitive</option>
                      <option value="informational">informational</option>
                    </Select>
                  </div>
                  <div>
                    <label className="label" htmlFor="wi-eff">
                      Effective from
                    </label>
                    <Input id="wi-eff" type="date" value={patch.changes.effectiveStart ?? TODAY} onChange={(e) => e.target.value && update({ effectiveStart: e.target.value })} />
                  </div>
                  <Button variant="primary" size="md" className="w-full" onClick={() => setSimState({ clauseId: selected.id })}>
                    Run simulation
                  </Button>
                  <p className="muted">
                    The cohort is {cohort.length} synthetic students across active batches.
                  </p>
                </CardBody>
              </Card>
            </PermissionGate>

            <AnimatePresence initial={false}>
            {result && (
              <motion.div
                key={selected.id}
                initial={motionMode === 'full' ? { opacity: 0, y: 8 } : { opacity: 0 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: motionMode === 'full' ? -4 : 0 }}
                transition={{ duration: motionMode === 'full' ? MOTION.panel : 0.12, ease: MOTION.ease }}
              >
              <Card>
                <CardHeader>
                  <CardTitle>Simulation result</CardTitle>
                  <Badge tone={result.studentsChanged > 0 ? 'warning' : 'success'}>{result.studentsChanged} students change</Badge>
                </CardHeader>
                <CardBody className="space-y-3 text-xs">
                  <div className="grid grid-cols-3 gap-2">
                    <div className="rounded-lg bg-red-50 p-2 dark:bg-red-500/10">
                      <span className="block text-[10px] text-red-600 dark:text-red-300">New conflicts</span>
                      <span className="text-lg font-semibold text-red-700 dark:text-red-200"><AnimatedCount value={result.newConflicts.length} /></span>
                    </div>
                    <div className="rounded-lg bg-emerald-50 p-2 dark:bg-emerald-500/10">
                      <span className="block text-[10px] text-emerald-600 dark:text-emerald-300">Removed</span>
                      <span className="text-lg font-semibold text-emerald-700 dark:text-emerald-200"><AnimatedCount value={result.removedConflicts.length} /></span>
                    </div>
                    <div className="rounded-lg bg-amber-50 p-2 dark:bg-amber-500/10">
                      <span className="block text-[10px] text-amber-600 dark:text-amber-300">Changed</span>
                      <span className="text-lg font-semibold text-amber-700 dark:text-amber-200"><AnimatedCount value={result.changedConflicts.length} /></span>
                    </div>
                  </div>

                  {result.newConflicts.length > 0 && (
                    <div>
                      <p className="mb-1 font-medium text-slate-700 dark:text-slate-200">New conflicts</p>
                      <div className="space-y-1.5">
                        {result.newConflicts.slice(0, 3).map((c) => (
                          <ConflictRow key={c.id} conflict={c} />
                        ))}
                      </div>
                    </div>
                  )}

                  <div>
                    <p className="mb-1 font-medium text-slate-700 dark:text-slate-200">Cohort outcomes by batch</p>
                    <div className="overflow-x-auto">
                      <table className="w-full">
                        <thead>
                          <tr className="border-b border-slate-100 dark:border-slate-800">
                            <th className="th">Batch</th>
                            <th className="th">Before</th>
                            <th className="th">After</th>
                            <th className="th">Changed</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                          {result.cohort.map((c) => (
                            <tr key={c.batchId}>
                              <td className="td text-[11px]">{c.label.replace('B.Tech ', '')}</td>
                              <td className="td text-[11px]">{c.before.eligible}/{c.before.conditional}/{c.before['not-eligible']}</td>
                              <td className="td text-[11px]">{c.after.eligible}/{c.after.conditional}/{c.after['not-eligible']}</td>
                              <td className="td text-[11px] font-semibold">{c.changed}</td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                    <p className="muted mt-1">Counts are eligible / conditional / not eligible across the three checks.</p>
                  </div>

                  {result.sampleChanges.length > 0 && (
                    <div>
                      <p className="mb-1 font-medium text-slate-700 dark:text-slate-200">Sample student changes</p>
                      <ul className="space-y-1">
                        {result.sampleChanges.slice(0, 8).map((s, i) => (
                          <li key={i} className="flex flex-wrap items-center gap-1.5 text-[11px]">
                            <span className="text-slate-600 dark:text-slate-300">{s.student}</span>
                            <span className="text-slate-400">({s.batch}, {s.check})</span>
                            <EligibilityBadge status={s.before} />
                            <ArrowRight className="h-3 w-3 text-slate-400" aria-hidden />
                            <EligibilityBadge status={s.after} />
                          </li>
                        ))}
                      </ul>
                    </div>
                  )}

                  {result.studentsChanged === 0 && result.newConflicts.length === 0 && (
                    <p className="flex items-center gap-1.5 text-slate-500">
                      <AlertTriangle className="h-3.5 w-3.5" aria-hidden />
                      No downstream effect for the current inputs.
                    </p>
                  )}

                  <div className="flex flex-wrap gap-2">
                    <Button variant="primary" size="sm" icon={Send} onClick={submitProposal}>
                      Submit as draft amendment
                    </Button>
                    <Button variant="secondary" size="sm" icon={Download} onClick={exportProposal}>
                      Export
                    </Button>
                  </div>
                  <p className="muted">A draft amendment stays out of force until an administrator approves it in Administration.</p>
                </CardBody>
              </Card>
              </motion.div>
            )}
            </AnimatePresence>

            {!can('impact-simulate') && (
              <Card>
                <CardBody className="text-xs text-slate-500 dark:text-slate-400">
                  What-if simulation is available to administrators. Switch role from the top bar to try it.
                </CardBody>
              </Card>
            )}
          </aside>
        </div>
      )}

      {!report && (
        <Card>
          <EmptyState icon={Activity} title="Select a clause" />
        </Card>
      )}
    </div>
  );
}

function cnEdge(seg: string): string {
  if (/^[A-Z_]+$/.test(seg)) return 'rounded bg-slate-100 px-1 py-0.5 font-mono text-[10px] text-slate-500 dark:bg-slate-800 dark:text-slate-400';
  return 'font-medium text-slate-700 dark:text-slate-200';
}
