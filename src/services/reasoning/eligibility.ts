import { batchMap } from '../../data/schemes';
import { conditionPhrase, formatCondition, METRIC_LABEL, TOPIC_LABEL } from '../../lib/labels';
import type {
  CheckType,
  Clause,
  ConditionEval,
  Conflict,
  EligibilityResult,
  EligibilityStatus,
  Operator,
  RegulationDocument,
  StudentProfile,
  Topic,
  TraceStep,
} from '../../types';
import { buildConflictIndex, findGroupConflict, resolveWithDecisions } from './resolution';
import { isEffectiveAt, scopeMatch } from './temporal';

export type StudentInput = StudentProfile;

export interface EvalContext {
  clauses: Clause[];
  docs: RegulationDocument[];
  conflicts: Conflict[];
  asOf: string;
}

export const CHECK_META: Record<CheckType, { title: string; topics: Topic[]; description: string }> = {
  exam: {
    title: 'End-semester examination eligibility',
    topics: ['attendance'],
    description: 'Minimum attendance and condonation of shortage.',
  },
  registration: {
    title: 'Semester registration',
    topics: ['registration', 'backlogs'],
    description: 'Registration window, fee payment and backlog limit.',
  },
  promotion: {
    title: 'Promotion to the next academic year',
    topics: ['promotion'],
    description: 'Credits earned during the current year.',
  },
};

const ASPECT_ORDER: Record<string, number> = {
  'minimum-attendance': 1,
  'shortfall-limit': 2,
  timing: 3,
  fee: 4,
  'registration-limit': 5,
  'credit-requirement': 6,
};

function compare(op: Operator, value: number, threshold: number): boolean {
  switch (op) {
    case '>=': return value >= threshold;
    case '<=': return value <= threshold;
    case '>': return value > threshold;
    case '<': return value < threshold;
    default: return value === threshold;
  }
}

export function valueFor(metric: string, input: StudentInput): number | null {
  switch (metric) {
    case 'attendance_pct': return input.attendance;
    case 'credits_earned': return input.creditsEarned;
    case 'credits_registered': return input.creditsRegistered;
    case 'backlog_count': return input.backlogs;
    case 'fee_paid': return input.feePaid ? 1 : 0;
    case 'days_before_commencement': return input.daysBeforeCommencement;
    case 'cgpa': return input.cgpa;
    default: return null;
  }
}

function valueText(metric: string, input: StudentInput): string {
  switch (metric) {
    case 'attendance_pct': return `${input.attendance}%`;
    case 'credits_earned': return `${input.creditsEarned} credits`;
    case 'credits_registered': return `${input.creditsRegistered} credits`;
    case 'backlog_count': return `${input.backlogs}`;
    case 'fee_paid': return input.feePaid ? 'Paid' : 'Not paid';
    case 'days_before_commencement':
      return input.daysBeforeCommencement >= 0
        ? `${input.daysBeforeCommencement} days before commencement`
        : `${Math.abs(input.daysBeforeCommencement)} days after commencement`;
    case 'cgpa': return `${input.cgpa}`;
    default: return 'Not collected';
  }
}

const NEXT_STEP: Record<string, string> = {
  attendance_pct: 'Attend remaining classes to reach the threshold, or apply for condonation if the shortage is within the condonable limit.',
  condonation_pct: 'Apply for condonation with a medical certificate through the Principal before the examination registration deadline.',
  backlog_count: 'Clear the excess backlogs in the next supplementary examination before registering.',
  fee_paid: 'Pay the prescribed fee before the registration cut-off.',
  days_before_commencement: 'Register before the cut-off. Late registration exists only under a circular that conflicts with the regulation.',
  credits_earned: 'Earn the shortfall credits through the supplementary examination or by registering for the pending courses.',
};

function nextStepsFor(metric: string, clause: Clause): string {
  const base = NEXT_STEP[metric] ?? 'Review the cited clause and contact the department office.';
  return `${base} (${clause.number}, ${clause.docId})`;
}

function evalGroup(
  group: Clause[],
  input: StudentInput,
  ctx: EvalContext,
  index: Map<string, Conflict>,
  docById: Record<string, RegulationDocument>,
): ConditionEval {
  const first = group[0];
  const aspect = first.aspect;
  const ids = group.map((c) => c.id);

  if (!first.condition) {
    return {
      id: aspect,
      label: first.title,
      metric: 'none',
      aspect,
      status: 'not-applicable',
      valueText: '—',
      requirementText: 'Qualitative rule',
      explanation: `${first.text} This rule has no numeric threshold, so it is not evaluated automatically.`,
      clauseIds: ids,
    };
  }

  const metric = first.condition.metric;
  const value = valueFor(metric, input);
  const label = METRIC_LABEL[metric];

  if (value === null) {
    return {
      id: aspect,
      label,
      metric,
      aspect,
      status: 'unknown',
      valueText: 'Not collected',
      requirementText: formatCondition(first.condition),
      explanation: `This rule depends on ${label.toLowerCase()}, which the checker does not collect. Evidence is insufficient to decide.`,
      nextStep: 'Verify this requirement with the department office.',
      clauseIds: ids,
    };
  }

  const readings = group
    .filter((c) => c.condition)
    .map((c) => ({
      clauseId: c.id,
      clauseNumber: c.number,
      docCode: docById[c.docId]?.code ?? c.docId,
      thresholdText: formatCondition(c.condition),
      outcome: (compare(c.condition!.operator, value, c.condition!.value) ? 'pass' : 'fail') as 'pass' | 'fail',
      clause: c,
    }));

  const distinct = new Set(readings.map((r) => r.thresholdText));
  const vText = valueText(metric, input);

  if (distinct.size <= 1) {
    const r = readings[0];
    const c = r.clause;
    return {
      id: aspect,
      label,
      metric,
      aspect,
      status: r.outcome,
      valueText: vText,
      requirementText: r.thresholdText,
      explanation:
        r.outcome === 'pass'
          ? `${vText} satisfies ${c.number}, which requires ${conditionPhrase(c.condition)}.`
          : `${vText} does not satisfy ${c.number}, which requires ${conditionPhrase(c.condition)}.`,
      nextStep: r.outcome === 'fail' ? nextStepsFor(metric, c) : undefined,
      clauseIds: ids,
    };
  }

  const conflict = findGroupConflict(group, index);
  const allFail = readings.every((r) => r.outcome === 'fail');
  const allPass = readings.every((r) => r.outcome === 'pass');

  return {
    id: aspect,
    label,
    metric,
    aspect,
    status: allFail ? 'fail' : allPass ? 'pass' : 'conflict',
    valueText: vText,
    requirementText: readings.map((r) => r.thresholdText).join('  |  '),
    explanation: `${readings.map((r) => `${r.docCode} ${r.clauseNumber}: ${r.thresholdText} (${r.outcome})`).join('; ')}. ${
      allPass ? 'Every reading agrees for these inputs.' : allFail ? 'Every reading fails for these inputs.' : 'The readings disagree, so the outcome depends on which clause prevails.'
    }`,
    note: conflict
      ? `Thresholds differ between ${readings.map((r) => `${r.docCode} ${r.clauseNumber}`).join(' and ')}. ${
          conflict.status === 'resolved' && conflict.decision?.ruling ? `Ruling: ${conflict.decision.ruling}` : conflict.conclusionText
        }`
      : 'Several clauses apply with different thresholds.',
    nextStep: allFail ? nextStepsFor(metric, readings[0].clause) : allPass ? undefined : 'This depends on which clause prevails. The conflict has not been adjudicated.',
    clauseIds: ids,
    readings: readings.map((r) => ({ clauseId: r.clauseId, clauseNumber: r.clauseNumber, docCode: r.docCode, thresholdText: r.thresholdText, outcome: r.outcome })),
    conflictId: conflict?.id,
  };
}

function evaluateCheck(type: CheckType, input: StudentInput, ctx: EvalContext): EligibilityResult {
  const batch = batchMap[input.batchId];
  const meta = CHECK_META[type];
  const docById: Record<string, RegulationDocument> = Object.fromEntries(ctx.docs.map((d) => [d.id, d]));
  const index = buildConflictIndex(ctx.conflicts);
  const trace: TraceStep[] = [];

  const onTopic = ctx.clauses.filter((c) => meta.topics.includes(c.topic));
  trace.push({
    step: 1,
    title: 'Retrieve candidate clauses',
    detail: `${onTopic.length} clause${onTopic.length === 1 ? '' : 's'} on ${meta.topics.map((t) => TOPIC_LABEL[t].toLowerCase()).join(', ')}.`,
    outcome: 'info',
  });

  const scoped = onTopic.filter((c) => isEffectiveAt(c, ctx.asOf) && scopeMatch(c, batch, input.semester) === 'match');
  trace.push({
    step: 2,
    title: 'Filter by scope and date',
    detail: `${scoped.length} clause${scoped.length === 1 ? '' : 's'} apply to ${batch.label}, semester ${input.semester}, as of ${ctx.asOf}.`,
    outcome: scoped.length ? 'ok' : 'stop',
  });

  const resolved = resolveWithDecisions(scoped, ctx, ctx.conflicts);
  trace.push({
    step: 3,
    title: 'Resolve precedence',
    detail: resolved.removed.length
      ? `${resolved.removed.length} clause${resolved.removed.length === 1 ? '' : 's'} removed: ${resolved.removed.map((r) => `${r.clause.number} (${r.relation} by ${r.by.number})`).join('; ')}.`
      : 'No clause was superseded, amended or exempted by another clause in the set.',
    outcome: 'ok',
  });
  if (resolved.appliedDecisions.length) {
    trace.push({
      step: 4,
      title: 'Apply administrator rulings',
      detail: resolved.appliedDecisions.map((a) => `${a.dropped.number} dropped in favour of ${a.kept.number}: ${a.conflict.decision?.ruling ?? a.conflict.decision?.rationale}`).join(' '),
      outcome: 'ok',
    });
  }

  const groups = new Map<string, Clause[]>();
  for (const c of resolved.effective) {
    const key = c.aspect;
    if (!groups.has(key)) groups.set(key, []);
    groups.get(key)!.push(c);
  }
  const ordered = Array.from(groups.entries()).sort((a, b) => (ASPECT_ORDER[a[0]] ?? 50) - (ASPECT_ORDER[b[0]] ?? 50));
  const conditions: ConditionEval[] = ordered.map(([, group]) => evalGroup(group, input, ctx, index, docById));

  // Condonation mitigation for the examination check
  let condonationApplied = false;
  if (type === 'exam') {
    const attendance = conditions.find((c) => c.aspect === 'minimum-attendance');
    const condCandidates = ctx.clauses.filter(
      (c) => c.topic === 'condonation' && c.aspect === 'shortfall-limit' && isEffectiveAt(c, ctx.asOf) && scopeMatch(c, batch, input.semester) === 'match',
    );
    const condResolved = resolveWithDecisions(condCandidates, ctx, ctx.conflicts);
    const limits = condResolved.effective.filter((c) => c.condition).map((c) => ({ clause: c, limit: c.condition!.value }));
    if (attendance && limits.length) {
      const thresholds = resolved.effective
        .filter((c) => c.aspect === 'minimum-attendance' && c.condition)
        .map((c) => ({ clause: c, thr: c.condition!.value }));
      const readings = thresholds.map((t) => {
        const shortfall = t.thr - input.attendance;
        const within = limits.some((l) => shortfall <= l.limit);
        return {
          clauseId: t.clause.id,
          clauseNumber: t.clause.number,
          docCode: docById[t.clause.docId]?.code ?? t.clause.docId,
          thresholdText: shortfall <= 0 ? `no shortage against ${t.thr}%` : `shortage ${shortfall}% vs limit ${limits.map((l) => `${l.limit}%`).join(' / ')}`,
          outcome: (shortfall <= 0 || within ? 'pass' : 'fail') as 'pass' | 'fail',
        };
      });
      const needs = readings.some((r) => r.thresholdText.startsWith('shortage'));
      const limitConflict = findGroupConflict(condResolved.effective, index);
      const anyPass = readings.some((r) => r.outcome === 'pass');
      const allFail = readings.every((r) => r.outcome === 'fail');
      const status: ConditionEval['status'] = !needs
        ? 'not-applicable'
        : limitConflict && limitConflict.status !== 'resolved' && !allFail
          ? 'conflict'
          : anyPass
            ? 'pass'
            : 'fail';
      if (needs && anyPass) condonationApplied = true;
      conditions.push({
        id: 'shortfall-limit',
        label: 'Condonation of attendance shortage',
        metric: 'condonation_pct',
        aspect: 'shortfall-limit',
        status,
        valueText: needs ? `Shortage of ${Math.max(0, (thresholds[0]?.thr ?? 0) - input.attendance)}%` : 'No shortage',
        requirementText: limits.map((l) => `≤ ${l.limit}% (${l.clause.number})`).join('  |  '),
        explanation: !needs
          ? 'Attendance meets every applicable threshold, so condonation is not required.'
          : `${readings.map((r) => `${r.docCode} ${r.clauseNumber}: ${r.thresholdText} (${r.outcome})`).join('; ')}. Condonation requires the approval of the Principal on medical grounds.`,
        note: limitConflict ? limitConflict.conclusionText : undefined,
        nextStep: needs ? 'Apply for condonation with a medical certificate before the examination registration deadline.' : undefined,
        clauseIds: limits.map((l) => l.clause.id),
        readings,
        conflictId: limitConflict?.id,
      });
    }
  }

  const conflicts = ctx.conflicts.filter(
    (c) => c.isConflict && c.status !== 'rejected' && conditions.some((cond) => cond.clauseIds.includes(c.clauseA.id) && cond.clauseIds.includes(c.clauseB.id)),
  );

  const warnings = conditions.filter((c) => c.note && c.conflictId).map((c) => `${c.label}: ${c.note}`);
  const condonationRow = conditions.find((c) => c.aspect === 'shortfall-limit');
  const condonationPartial = Boolean(condonationRow?.readings?.some((r) => r.outcome === 'fail'));
  // A failed attendance threshold is recoverable when condonation covers at least one reading.
  const hasFail = conditions.some((c) => c.status === 'fail' && !(condonationApplied && c.aspect === 'minimum-attendance'));
  const hasConflict = conditions.some((c) => c.status === 'conflict');
  const hasUnknown = conditions.some((c) => c.status === 'unknown');
  const hasUnevaluated = conditions.some((c) => c.status === 'not-applicable');

  let status: EligibilityStatus;
  if (hasFail) status = 'not-eligible';
  else if (hasConflict) status = 'conditional';
  else if (condonationApplied) status = 'conditional';
  else if (hasUnknown || hasUnevaluated) status = 'insufficient';
  else if (scoped.length === 0) status = 'insufficient';
  else status = 'eligible';

  const failCount = conditions.filter((c) => c.status === 'fail').length;
  const summary =
    status === 'eligible'
      ? `All ${conditions.filter((c) => c.status === 'pass').length} evaluated conditions are satisfied.${
          warnings.length ? ' Some conditions rest on clauses that are in conflict, but every reading agrees for these inputs.' : ''
        }`
      : status === 'not-eligible'
        ? `${failCount} condition${failCount === 1 ? '' : 's'} not satisfied.`
        : status === 'conditional'
          ? condonationApplied && !hasConflict
            ? `Eligible only if condonation of the attendance shortage is approved.${condonationPartial ? ' The stricter attendance clause is not covered by condonation.' : ''}`
            : 'The outcome depends on an unresolved conflict between applicable clauses.'
          : 'The indexed dataset does not contain enough evidence to decide.';

  trace.push({
    step: trace.length + 1,
    title: 'Evaluate conditions',
    detail: conditions.map((c) => `${c.label}: ${c.status}`).join(' · ') || 'No condition could be evaluated.',
    outcome: hasFail || hasConflict ? 'warn' : 'ok',
  });
  trace.push({
    step: trace.length + 1,
    title: 'Conclusion',
    detail: `${status.replace('-', ' ')}. ${summary}`,
    outcome: status === 'eligible' ? 'ok' : status === 'not-eligible' ? 'stop' : 'warn',
  });

  return {
    type,
    title: meta.title,
    status,
    summary,
    conditions,
    conflicts,
    evidence: resolved.effective,
    trace,
    warnings,
    asOf: ctx.asOf,
    batchId: input.batchId,
    semester: input.semester,
  };
}

export function evaluateEligibility(input: StudentInput, ctx: EvalContext, checks: CheckType[] = ['exam', 'registration', 'promotion']): EligibilityResult[] {
  return checks.map((type) => evaluateCheck(type, input, ctx));
}

export const STATUS_PHRASE: Record<EligibilityStatus, string> = {
  eligible: 'Eligible',
  'not-eligible': 'Not eligible',
  conditional: 'Conditionally eligible',
  insufficient: 'Insufficient evidence',
};
