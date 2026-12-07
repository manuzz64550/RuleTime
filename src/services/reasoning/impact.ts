import { BATCHES, batchMap } from '../../data/schemes';
import { conditionPhrase, formatCondition, METRIC_LABEL } from '../../lib/labels';
import type {
  AuditEntry,
  Batch,
  Branch,
  CheckType,
  Clause,
  CohortStudent,
  Conflict,
  ConflictDecision,
  EligibilityStatus,
  Metric,
  RegulationDocument,
} from '../../types';
import { detectConflicts } from './conflictEngine';
import { evaluateEligibility } from './eligibility';
import { amendmentChain } from './precedence';
import { scopeMatch, semesterAt } from './temporal';

export interface ImpactContext {
  clauses: Clause[];
  docs: RegulationDocument[];
  conflicts: Conflict[];
  decisions: Record<string, ConflictDecision>;
  audit: AuditEntry[];
  asOf: string;
  cohort: CohortStudent[];
}

export interface ImpactReport {
  clause: Clause;
  doc: RegulationDocument;
  before: Clause | null;
  after: Clause;
  chain: { clause: Clause; relation: string; direction: 'in' | 'out' }[];
  dependentClauses: { clause: Clause; relation: string }[];
  batches: { batch: Batch; students: number; semester: number }[];
  departments: { branch: Branch; batchIds: string[]; students: number }[];
  conditions: { metric: Metric; label: string; before: string; after: string; clauseIds: string[] }[];
  conflicts: Conflict[];
  paths: string[][];
}

const STATUS_KEYS: EligibilityStatus[] = ['eligible', 'conditional', 'not-eligible', 'insufficient'];

export function analyzeImpact(clauseId: string, ctx: ImpactContext): ImpactReport | null {
  const clause = ctx.clauses.find((c) => c.id === clauseId);
  if (!clause) return null;
  const docById: Record<string, RegulationDocument> = Object.fromEntries(ctx.docs.map((d) => [d.id, d]));
  const doc = docById[clause.docId];
  if (!doc) return null;

  const beforeId = clause.amends ?? clause.supersedes;
  const before = beforeId ? ctx.clauses.find((c) => c.id === beforeId) ?? null : null;

  const dependentClauses: ImpactReport['dependentClauses'] = [];
  for (const c of ctx.clauses) {
    if (c.id === clause.id) continue;
    let rel = '';
    if (c.amends === clause.id) rel = 'amends';
    else if (c.supersedes === clause.id) rel = 'supersedes';
    else if (c.exempts.includes(clause.id)) rel = 'exempts';
    else if (c.references.includes(clause.id)) rel = 'references';
    else if (c.dependsOn.includes(clause.id)) rel = 'depends on';
    else if (clause.amends === c.id) rel = 'is amended by';
    else if (clause.supersedes === c.id) rel = 'is superseded by';
    else if (clause.references.includes(c.id)) rel = 'is referenced by';
    else if (docById[c.docId]?.references.includes(doc.id)) rel = 'document references';
    if (rel) dependentClauses.push({ clause: c, relation: rel });
  }

  const at = clause.effectiveStart > ctx.asOf ? clause.effectiveStart : ctx.asOf;
  const batches = BATCHES.filter((b) => {
    const sem = semesterAt(b, at);
    if (sem < 1 || sem > 8) return false;
    return scopeMatch(clause, b, sem) !== 'no-match';
  }).map((batch) => ({
    batch,
    semester: semesterAt(batch, at),
    students: ctx.cohort.filter((s) => s.batchId === batch.id).length,
  }));

  const departmentsMap = new Map<Branch, { batchIds: string[]; students: number }>();
  for (const b of batches) {
    const cur = departmentsMap.get(b.batch.branch) ?? { batchIds: [], students: 0 };
    cur.batchIds.push(b.batch.id);
    cur.students += b.students;
    departmentsMap.set(b.batch.branch, cur);
  }
  const departments = Array.from(departmentsMap.entries()).map(([branch, v]) => ({ branch, ...v }));

  const conditions: ImpactReport['conditions'] = [];
  const seenMetric = new Set<string>();
  const pushCond = (c: Clause) => {
    if (!c.condition) return;
    const key = `${c.condition.metric}|${c.condition.operator}|${c.condition.value}`;
    if (seenMetric.has(key)) return;
    seenMetric.add(key);
    const prior = c.amends ?? c.supersedes ? ctx.clauses.find((x) => x.id === (c.amends ?? c.supersedes)) : null;
    const before = prior?.condition ? formatCondition(prior.condition) : '—';
    const after = formatCondition(c.condition);
    if (before === after) return;
    conditions.push({
      metric: c.condition.metric,
      label: METRIC_LABEL[c.condition.metric],
      before,
      after,
      clauseIds: prior ? [prior.id, c.id] : [c.id],
    });
  };
  pushCond(clause);
  dependentClauses.forEach((d) => pushCond(d.clause));

  const conflicts = ctx.conflicts.filter(
    (c) => c.isConflict && (c.clauseA.id === clause.id || c.clauseB.id === clause.id || c.docA.id === doc.id || c.docB.id === doc.id),
  );

  // Dependency paths (breadth-first over relation edges, depth ≤ 3)
  const adj = new Map<string, { to: string; label: string }[]>();
  const addEdge = (from: string, to: string, label: string) => {
    if (!adj.has(from)) adj.set(from, []);
    adj.get(from)!.push({ to, label });
  };
  for (const c of ctx.clauses) {
    if (c.amends) addEdge(c.id, c.amends, 'AMENDS');
    if (c.supersedes) addEdge(c.id, c.supersedes, 'SUPERSEDES');
    c.references.forEach((r) => addEdge(c.id, r, 'REFERENCES'));
    c.exempts.forEach((r) => addEdge(c.id, r, 'EXEMPTS'));
    c.dependsOn.forEach((r) => addEdge(c.id, r, 'DEPENDS_ON'));
    if (c.amends) addEdge(c.amends, c.id, 'AMENDED_BY');
    if (c.supersedes) addEdge(c.supersedes, c.id, 'SUPERSEDED_BY');
    c.references.forEach((r) => addEdge(r, c.id, 'REFERENCED_BY'));
  }
  for (const cf of conflicts) {
    addEdge(cf.clauseA.id, cf.clauseB.id, 'CONTRADICTS');
    addEdge(cf.clauseB.id, cf.clauseA.id, 'CONTRADICTS');
  }
  const label = (id: string) => {
    const c = ctx.clauses.find((x) => x.id === id);
    return c ? `${docById[c.docId]?.code ?? c.docId} ${c.number}` : id;
  };
  const paths: string[][] = [];
  const queue: { id: string; path: string[] }[] = [{ id: clause.id, path: [label(clause.id)] }];
  const visited = new Set<string>([clause.id]);
  while (queue.length && paths.length < 14) {
    const cur = queue.shift()!;
    if (cur.path.length > 4) continue;
    for (const e of adj.get(cur.id) ?? []) {
      if (visited.has(e.to)) continue;
      visited.add(e.to);
      const next = [...cur.path, e.label, label(e.to)];
      paths.push(next);
      queue.push({ id: e.to, path: next });
    }
  }

  return {
    clause,
    doc,
    before,
    after: clause,
    chain: amendmentChain(clause.id, ctx.clauses),
    dependentClauses,
    batches,
    departments,
    conditions,
    conflicts,
    paths,
  };
}

export interface WhatIfPatch {
  clauseId: string;
  changes: Partial<Pick<Clause, 'condition' | 'stance' | 'scope' | 'effectiveStart' | 'effectiveEnd' | 'text' | 'status'>>;
}

export interface CohortDelta {
  batchId: string;
  label: string;
  before: Record<EligibilityStatus, number>;
  after: Record<EligibilityStatus, number>;
  changed: number;
}

export interface WhatIfResult {
  patchedClauses: Clause[];
  newConflicts: Conflict[];
  removedConflicts: Conflict[];
  changedConflicts: { before: Conflict; after: Conflict }[];
  cohort: CohortDelta[];
  sampleChanges: { student: string; batch: string; check: CheckType; before: EligibilityStatus; after: EligibilityStatus }[];
  studentsChanged: number;
  studentsEvaluated: number;
}

const CHECKS: CheckType[] = ['exam', 'registration', 'promotion'];

function cohortCounts(students: CohortStudent[], ctx: Omit<ImpactContext, 'cohort'> & { clauses: Clause[] }): Map<string, Record<EligibilityStatus, number>> {
  const map = new Map<string, Record<EligibilityStatus, number>>();
  for (const s of students) {
    const results = evaluateEligibility(s, { clauses: ctx.clauses, docs: ctx.docs, conflicts: ctx.conflicts, asOf: ctx.asOf }, CHECKS);
    const cur = map.get(s.batchId) ?? { eligible: 0, conditional: 0, 'not-eligible': 0, insufficient: 0 };
    for (const r of results) cur[r.status] += 1;
    map.set(s.batchId, cur);
  }
  return map;
}

/**
 * Sandbox simulation: apply hypothetical edits to a copy of the clause set, re-run
 * conflict detection and re-evaluate the synthetic cohort. Approved rules are never
 * modified by this function.
 */
export function simulate(patches: WhatIfPatch[], ctx: ImpactContext): WhatIfResult {
  // The sandbox assumes the patched clause would be approved and in force.
  const patchedClauses = ctx.clauses.map((c) => {
    const p = patches.find((x) => x.clauseId === c.id);
    return p ? { ...c, ...p.changes, status: p.changes.status ?? 'active' } : c;
  });
  // Administrator rulings carry over, so only the simulated change differs from the baseline.
  const newAll = detectConflicts({ clauses: patchedClauses, docs: ctx.docs, decisions: ctx.decisions, audit: ctx.audit, asOf: ctx.asOf });
  const baseIds = new Map(ctx.conflicts.map((c) => [c.id, c]));
  const newIds = new Map(newAll.map((c) => [c.id, c]));
  const newConflicts = newAll.filter((c) => c.isConflict && !baseIds.has(c.id));
  const removedConflicts = ctx.conflicts.filter((c) => c.isConflict && !newIds.has(c.id));
  const changedConflicts: WhatIfResult['changedConflicts'] = [];
  for (const [id, before] of baseIds) {
    const after = newIds.get(id);
    if (!after || !before.isConflict) continue;
    if (before.severity !== after.severity || before.reason !== after.reason || before.affectedBatchIds.length !== after.affectedBatchIds.length) {
      changedConflicts.push({ before, after });
    }
  }

  const beforeCounts = cohortCounts(ctx.cohort, ctx);
  const afterCounts = cohortCounts(ctx.cohort, { ...ctx, clauses: patchedClauses, conflicts: newAll });

  const cohort: CohortDelta[] = [];
  for (const [batchId, before] of beforeCounts) {
    const after = afterCounts.get(batchId) ?? { eligible: 0, conditional: 0, 'not-eligible': 0, insufficient: 0 };
    cohort.push({ batchId, label: batchMap[batchId]?.label ?? batchId, before, after, changed: 0 });
  }

  const sampleChanges: WhatIfResult['sampleChanges'] = [];
  let studentsChanged = 0;
  const changedPerBatch = new Map<string, number>();
  for (const s of ctx.cohort) {
    const b = evaluateEligibility(s, { clauses: ctx.clauses, docs: ctx.docs, conflicts: ctx.conflicts, asOf: ctx.asOf }, CHECKS);
    const a = evaluateEligibility(s, { clauses: patchedClauses, docs: ctx.docs, conflicts: newAll, asOf: ctx.asOf }, CHECKS);
    let changed = false;
    b.forEach((r, i) => {
      if (r.status !== a[i].status) {
        changed = true;
        if (sampleChanges.length < 14) {
          sampleChanges.push({ student: s.name, batch: batchMap[s.batchId]?.shortLabel ?? s.batchId, check: r.type, before: r.status, after: a[i].status });
        }
      }
    });
    if (changed) {
      studentsChanged += 1;
      changedPerBatch.set(s.batchId, (changedPerBatch.get(s.batchId) ?? 0) + 1);
    }
  }
  for (const c of cohort) c.changed = changedPerBatch.get(c.batchId) ?? 0;

  return {
    patchedClauses,
    newConflicts,
    removedConflicts,
    changedConflicts,
    cohort: cohort.sort((x, y) => y.changed - x.changed),
    sampleChanges,
    studentsChanged,
    studentsEvaluated: ctx.cohort.length,
  };
}

export function describeConditionChange(before: Clause | null, after: Clause): string {
  if (!before?.condition || !after.condition) return after.text;
  return `${conditionPhrase(before.condition)} → ${conditionPhrase(after.condition)}`;
}

export { STATUS_KEYS };
