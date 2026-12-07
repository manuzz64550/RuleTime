import { useEffect, useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { ArrowLeft, ArrowRight, Check, Download, ShieldAlert, UserCheck } from 'lucide-react';
import { ConfidenceMeter, PageHeader, TracePanel } from '../components/common/Common';
import { ConditionStatusBadge, EligibilityBadge } from '../components/ui/badges';
import { Badge, Button, Card, CardBody, CardHeader, CardTitle, Input, Select, Switch } from '../components/ui/primitives';
import { BATCHES, batchMap, SCHEMES, TODAY } from '../data/schemes';
import { downloadFile, formatDate } from '../lib/utils';
import { evaluateEligibility, STATUS_PHRASE } from '../services/reasoning/eligibility';
import { useApp } from '../store/store';
import type { CheckType, SchemeId } from '../types';
import { StaggeredGrid } from '../components/motion/MotionSystem';

const STEPS = ['Scheme', 'Batch and semester', 'Academic record', 'Checks'];

export default function Eligibility() {
  const { state, clauses, conflicts, docMap, actions } = useApp();
  const [params] = useSearchParams();
  const profile = state.profile;
  const batch = batchMap[profile.batchId];
  // A batch link (for example from the timeline or a conflict) opens the results step directly.
  const paramBatch = params.get('batch');
  const linkedBatch = paramBatch && batchMap[paramBatch] ? batchMap[paramBatch] : undefined;
  const [step, setStep] = useState(linkedBatch ? 3 : 0);
  const [scheme, setScheme] = useState<SchemeId>(linkedBatch?.schemeId ?? batch?.schemeId ?? 'SCHEME-2021');
  const [checks, setChecks] = useState<CheckType[]>(['exam', 'registration', 'promotion']);
  const [showTrace, setShowTrace] = useState<Record<string, boolean>>({});
  const [submitted, setSubmitted] = useState(Boolean(linkedBatch));

  useEffect(() => {
    if (linkedBatch) actions.updateProfile({ batchId: linkedBatch.id, semester: linkedBatch.currentSemester });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [linkedBatch?.id]);

  const batches = BATCHES.filter((b) => b.schemeId === scheme);
  const update = (patch: Partial<typeof profile>) => actions.updateProfile(patch);

  const results = useMemo(() => {
    if (!submitted) return [];
    return evaluateEligibility(profile, { clauses, docs: state.documents, conflicts, asOf: TODAY }, checks);
  }, [submitted, profile, clauses, state.documents, conflicts, checks]);

  const exportResult = () => {
    downloadFile(
      `ruletime-eligibility-${profile.batchId}-S${profile.semester}.json`,
      JSON.stringify(
        {
          student: profile,
          evaluatedAsOf: TODAY,
          note: 'Synthetic demo rules. Not official KTU requirements.',
          results: results.map((r) => ({ check: r.title, status: r.status, summary: r.summary, conditions: r.conditions, conflicts: r.conflicts.map((c) => c.id) })),
        },
        null,
        2,
      ),
      'application/json',
    );
  };

  const canContinue = step === 0 ? Boolean(scheme) : step === 1 ? Boolean(profile.batchId) && profile.semester >= 1 && profile.semester <= 8 : step === 2 ? true : checks.length > 0;

  return (
    <div>
      <PageHeader
        title="Eligibility Checker"
        icon={UserCheck}
        description="Evaluate examination eligibility, semester registration and promotion against the indexed clauses for a batch. Every condition shows its source clause."
        actions={
          submitted ? (
            <>
              <Button variant="secondary" size="sm" icon={ArrowLeft} onClick={() => setSubmitted(false)}>
                Edit inputs
              </Button>
              <Button variant="secondary" size="sm" icon={Download} onClick={exportResult}>
                Export
              </Button>
            </>
          ) : undefined
        }
      />

      <div className="mb-4 flex items-start gap-2 rounded-lg border border-amber-200 bg-amber-50/70 px-3 py-2 text-xs text-amber-900 dark:border-amber-500/30 dark:bg-amber-500/5 dark:text-amber-200">
        <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0" aria-hidden />
        <span>
          The thresholds below come from the synthetic demo dataset. They are not official KTU requirements and must not be used for real decisions.
        </span>
      </div>

      {!submitted ? (
        <Card className="mx-auto max-w-3xl">
          <CardHeader>
            <CardTitle>
              Step {step + 1} of {STEPS.length}: {STEPS[step]}
            </CardTitle>
            <div className="flex gap-1" aria-hidden>
              {STEPS.map((s, i) => (
                <span key={s} className={`h-1.5 w-8 rounded-full ${i <= step ? 'bg-indigo-600' : 'bg-slate-200 dark:bg-slate-700'}`} />
              ))}
            </div>
          </CardHeader>
          <CardBody className="space-y-4">
            {step === 0 && (
              <div className="grid gap-3 sm:grid-cols-3">
                {SCHEMES.map((s) => (
                  <button
                    key={s.id}
                    onClick={() => {
                      setScheme(s.id);
                      const first = BATCHES.find((b) => b.schemeId === s.id && b.status === 'active') ?? BATCHES.find((b) => b.schemeId === s.id);
                      if (first) update({ batchId: first.id, semester: first.currentSemester });
                    }}
                    aria-pressed={scheme === s.id}
                    className={`rounded-lg border p-3 text-left transition-colors ${scheme === s.id ? 'border-indigo-500 bg-indigo-50/50 dark:bg-indigo-500/10' : 'border-slate-200 hover:border-slate-300 dark:border-slate-800'}`}
                  >
                    <p className="text-sm font-semibold text-slate-900 dark:text-white">{s.name}</p>
                    <p className="mt-1 text-[11px] text-slate-500 dark:text-slate-400">{s.description}</p>
                    <p className="mt-2 text-[11px] text-slate-400">
                      {formatDate(s.effectiveFrom)} → {s.effectiveTo ? formatDate(s.effectiveTo) : 'open'}
                    </p>
                  </button>
                ))}
              </div>
            )}

            {step === 1 && (
              <div className="grid gap-3 sm:grid-cols-2">
                <div className="sm:col-span-2">
                  <label className="label" htmlFor="el-batch">
                    Admission batch
                  </label>
                  <Select
                    id="el-batch"
                    value={profile.batchId}
                    onChange={(e) => {
                      const b = batchMap[e.target.value];
                      update({ batchId: e.target.value, semester: b?.currentSemester ?? profile.semester });
                    }}
                  >
                    {batches.map((b) => (
                      <option key={b.id} value={b.id}>
                        {b.label} ({b.status})
                      </option>
                    ))}
                  </Select>
                </div>
                <div>
                  <label className="label" htmlFor="el-branch">
                    Branch
                  </label>
                  <Input id="el-branch" value={batch?.branch ?? ''} readOnly aria-readonly />
                </div>
                <div>
                  <label className="label" htmlFor="el-sem">
                    Semester (1–8)
                  </label>
                  <Input id="el-sem" type="number" min={1} max={8} value={profile.semester} onChange={(e) => update({ semester: Math.max(1, Math.min(8, Number(e.target.value) || 1)) })} />
                </div>
                <p className="muted sm:col-span-2">The branch follows the batch. Changing the batch resets the semester to its current value.</p>
              </div>
            )}

            {step === 2 && (
              <div className="grid gap-3 sm:grid-cols-2">
                <div>
                  <label className="label" htmlFor="el-att">
                    Attendance (%)
                  </label>
                  <Input id="el-att" type="number" min={0} max={100} value={profile.attendance} onChange={(e) => update({ attendance: Math.max(0, Math.min(100, Number(e.target.value) || 0)) })} />
                </div>
                <div>
                  <label className="label" htmlFor="el-credits">
                    Credits earned this year
                  </label>
                  <Input id="el-credits" type="number" min={0} max={60} value={profile.creditsEarned} onChange={(e) => update({ creditsEarned: Math.max(0, Number(e.target.value) || 0) })} />
                </div>
                <div>
                  <label className="label" htmlFor="el-reg">
                    Credits registered
                  </label>
                  <Input id="el-reg" type="number" min={0} max={60} value={profile.creditsRegistered} onChange={(e) => update({ creditsRegistered: Math.max(0, Number(e.target.value) || 0) })} />
                </div>
                <div>
                  <label className="label" htmlFor="el-back">
                    Outstanding backlogs
                  </label>
                  <Input id="el-back" type="number" min={0} max={40} value={profile.backlogs} onChange={(e) => update({ backlogs: Math.max(0, Number(e.target.value) || 0) })} />
                </div>
                <div>
                  <label className="label" htmlFor="el-days">
                    Days before semester commencement (negative = after)
                  </label>
                  <Input id="el-days" type="number" min={-30} max={60} value={profile.daysBeforeCommencement} onChange={(e) => update({ daysBeforeCommencement: Number(e.target.value) || 0 })} />
                </div>
                <div>
                  <label className="label" htmlFor="el-cgpa">
                    CGPA
                  </label>
                  <Input id="el-cgpa" type="number" step="0.1" min={0} max={10} value={profile.cgpa} onChange={(e) => update({ cgpa: Math.max(0, Math.min(10, Number(e.target.value) || 0)) })} />
                </div>
                <div className="sm:col-span-2">
                  <Switch checked={profile.feePaid} onChange={(v) => update({ feePaid: v })} label="Prescribed fee paid" id="el-fee" />
                </div>
              </div>
            )}

            {step === 3 && (
              <div className="space-y-3">
                <p className="text-xs text-slate-600 dark:text-slate-300">Choose which checks to run. Each check retrieves the clauses that apply to this batch and semester on {formatDate(TODAY)}.</p>
                {(
                  [
                    { id: 'exam', title: 'End-semester examination eligibility', desc: 'Minimum attendance and condonation of shortage.' },
                    { id: 'registration', title: 'Semester registration', desc: 'Registration window, fee payment and backlog limit.' },
                    { id: 'promotion', title: 'Promotion to the next academic year', desc: 'Credits earned during the current year.' },
                  ] as const
                ).map((c) => (
                  <label key={c.id} className="flex cursor-pointer items-start gap-3 rounded-lg border border-slate-200 p-3 dark:border-slate-800">
                    <input
                      type="checkbox"
                      checked={checks.includes(c.id)}
                      onChange={() => setChecks((p) => (p.includes(c.id) ? p.filter((x) => x !== c.id) : [...p, c.id]))}
                      className="mt-0.5 rounded border-slate-300 text-indigo-600"
                    />
                    <span>
                      <span className="block text-sm font-medium text-slate-800 dark:text-slate-100">{c.title}</span>
                      <span className="block text-[11px] text-slate-500 dark:text-slate-400">{c.desc}</span>
                    </span>
                  </label>
                ))}
                <div className="rounded-lg bg-slate-50 p-3 text-[11px] text-slate-500 dark:bg-slate-800/50 dark:text-slate-400">
                  Inputs: {batch?.label}, semester {profile.semester}, attendance {profile.attendance}%, credits {profile.creditsEarned}, backlogs {profile.backlogs}, fee {profile.feePaid ? 'paid' : 'unpaid'}, registration {profile.daysBeforeCommencement} days before commencement.
                </div>
              </div>
            )}

            <div className="flex items-center justify-between border-t border-slate-100 pt-3 dark:border-slate-800">
              <Button variant="ghost" size="md" disabled={step === 0} onClick={() => setStep((s) => s - 1)}>
                Back
              </Button>
              {step < 3 ? (
                <Button variant="primary" size="md" icon={ArrowRight} disabled={!canContinue} onClick={() => setStep((s) => s + 1)}>
                  Continue
                </Button>
              ) : (
                <Button variant="primary" size="md" icon={Check} disabled={!canContinue} onClick={() => setSubmitted(true)}>
                  Evaluate
                </Button>
              )}
            </div>
          </CardBody>
        </Card>
      ) : (
        <div className="space-y-4">
          <Card>
            <CardBody className="flex flex-wrap items-center gap-3 py-3">
              <Badge tone="indigo">{batch?.label}</Badge>
              <Badge tone="neutral">Semester {profile.semester}</Badge>
              <Badge tone="neutral">Attendance {profile.attendance}%</Badge>
              <Badge tone="neutral">Credits {profile.creditsEarned}</Badge>
              <Badge tone="neutral">Backlogs {profile.backlogs}</Badge>
              <Badge tone="neutral">Fee {profile.feePaid ? 'paid' : 'unpaid'}</Badge>
              <span className="ml-auto text-[11px] text-slate-400">Evaluated as of {formatDate(TODAY)}</span>
            </CardBody>
          </Card>

          <StaggeredGrid className="space-y-4">
          {results.map((r) => (
            <Card key={r.type}>
              <CardHeader className="flex-wrap">
                <div className="flex flex-wrap items-center gap-2">
                  <CardTitle>{r.title}</CardTitle>
                  <EligibilityBadge status={r.status} />
                </div>
                <Button variant="ghost" size="sm" onClick={() => setShowTrace((p) => ({ ...p, [r.type]: !p[r.type] }))}>
                  {showTrace[r.type] ? 'Hide' : 'Show'} evaluation trace
                </Button>
              </CardHeader>
              <CardBody className="space-y-3">
                <p className="text-sm text-slate-700 dark:text-slate-200">{r.summary}</p>

                {r.warnings.length > 0 && (
                  <div className="rounded-lg border border-amber-200 bg-amber-50/60 p-3 text-xs text-amber-900 dark:border-amber-500/30 dark:bg-amber-500/5 dark:text-amber-200">
                    <p className="font-semibold">Conflicting clauses</p>
                    <ul className="mt-1 space-y-1">
                      {r.warnings.map((w, i) => (
                        <li key={i}>{w}</li>
                      ))}
                    </ul>
                  </div>
                )}

                <div className="overflow-x-auto">
                  <table className="w-full">
                    <thead>
                      <tr className="border-b border-slate-100 dark:border-slate-800">
                        <th className="th">Condition</th>
                        <th className="th">Requirement</th>
                        <th className="th">Your value</th>
                        <th className="th">Result</th>
                        <th className="th">Source clause</th>
                        <th className="th">Explanation</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                      {r.conditions.map((c) => (
                        <tr key={c.id}>
                          <td className="td text-xs font-medium">{c.label}</td>
                          <td className="td text-xs">{c.requirementText}</td>
                          <td className="td text-xs">{c.valueText}</td>
                          <td className="td">
                            <ConditionStatusBadge status={c.status} />
                          </td>
                          <td className="td">
                            <div className="flex flex-wrap gap-1">
                              {c.clauseIds.map((id) => {
                                const clause = clauses.find((x) => x.id === id);
                                if (!clause) return null;
                                return (
                                  <Link key={id} to={`/library/${clause.docId}?clause=${encodeURIComponent(id)}&page=${clause.page}`} className="rounded bg-slate-100 px-1.5 py-0.5 font-mono text-[10px] text-slate-700 hover:bg-indigo-50 hover:text-indigo-700 dark:bg-slate-800 dark:text-slate-300">
                                    {docMap.get(clause.docId)?.code.split('/').slice(-1)[0]} {clause.number}
                                  </Link>
                                );
                              })}
                            </div>
                          </td>
                          <td className="td max-w-sm text-xs">
                            {c.explanation}
                            {c.readings && c.readings.length > 1 && (
                              <ul className="mt-1 space-y-0.5">
                                {c.readings.map((rd) => (
                                  <li key={rd.clauseId} className="text-[11px] text-slate-500 dark:text-slate-400">
                                    {rd.docCode} {rd.clauseNumber}: {rd.thresholdText} → {rd.outcome}
                                  </li>
                                ))}
                              </ul>
                            )}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>

                {r.conditions.some((c) => c.nextStep) && (
                  <div>
                    <p className="mb-1 text-xs font-semibold text-slate-700 dark:text-slate-200">Next steps</p>
                    <ul className="space-y-1">
                      {r.conditions
                        .filter((c) => c.nextStep)
                        .map((c) => (
                          <li key={c.id} className="flex gap-1.5 text-xs text-slate-600 dark:text-slate-300">
                            <span aria-hidden>•</span>
                            {c.nextStep}
                          </li>
                        ))}
                    </ul>
                  </div>
                )}

                {r.conflicts.length > 0 && (
                  <div className="flex flex-wrap items-center gap-2 text-xs">
                    <span className="text-slate-500 dark:text-slate-400">Related conflicts:</span>
                    {r.conflicts.map((c) => (
                      <Link key={c.id} to={`/conflicts/${encodeURIComponent(c.id)}`} className="link">
                        {c.docA.code} {c.clauseA.number} ↔ {c.docB.code} {c.clauseB.number} ({c.status})
                      </Link>
                    ))}
                  </div>
                )}

                {showTrace[r.type] && (
                  <div className="rounded-lg bg-slate-50 p-3 dark:bg-slate-800/50">
                    <TracePanel steps={r.trace} />
                  </div>
                )}

                <div className="border-t border-slate-100 pt-3 dark:border-slate-800">
                  <ConfidenceMeter
                    compact
                    score={r.conflicts.length ? 62 : r.status === 'insufficient' ? 35 : 88}
                    label={r.conflicts.length ? 'Moderate' : r.status === 'insufficient' ? 'Low' : 'High'}
                    reasons={[]}
                  />
                  <p className="mt-1.5 text-[11px] text-slate-400">
                    {STATUS_PHRASE[r.status]} · {r.evidence.length} clause{r.evidence.length === 1 ? '' : 's'} evaluated · every threshold is shown with its source.
                  </p>
                </div>
              </CardBody>
            </Card>
          ))}
          </StaggeredGrid>
        </div>
      )}
    </div>
  );
}
