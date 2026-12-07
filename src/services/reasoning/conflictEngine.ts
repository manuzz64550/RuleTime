import { BATCHES, TODAY } from '../../data/schemes';
import { conditionPhrase, formatCondition, significantTokens, TOPIC_LABEL } from '../../lib/labels';
import { clamp, daysBetween, formatDate } from '../../lib/utils';
import type {
  AuditEntry,
  Batch,
  Clause,
  Conclusion,
  Conflict,
  ConflictDecision,
  ConflictFactor,
  ConflictKind,
  RegulationDocument,
  Severity,
} from '../../types';
import { applyAmendmentWindows, linkKind, materiallyDiffers, validateAmendment, type EngineCtx } from './precedence';
import { batchesForScope, describeScope, scopeMatch, scopeOverlap, validityOverlap } from './temporal';

export interface ConflictEngineInput extends EngineCtx {
  decisions: Record<string, ConflictDecision>;
  audit: AuditEntry[];
  asOf?: string;
}

const KIND_SHORT: Record<ConflictKind, string> = {
  'direct-contradiction': 'DC',
  'numeric-threshold': 'NT',
  'eligibility-conflict': 'EC',
  'overlapping-validity': 'OV',
  'ambiguous-applicability': 'AA',
  'missing-amendment-ref': 'MR',
};

const IMPACT_SEVERITY: Record<ConflictKind, Severity> = {
  'direct-contradiction': 'critical',
  'eligibility-conflict': 'high',
  'numeric-threshold': 'high',
  'overlapping-validity': 'medium',
  'ambiguous-applicability': 'medium',
  'missing-amendment-ref': 'low',
};

const SEVERITY_ORDER: Severity[] = ['low', 'medium', 'high', 'critical'];
const ELIGIBILITY_TOPICS = new Set(['attendance', 'backlogs', 'promotion', 'registration']);
const AMENDMENT_CUE = /\b(in (partial )?modification|notwithstanding|revised|supersede\w*|amended|clarification)\b/i;

function maxSeverity(kinds: ConflictKind[]): Severity {
  let s: Severity = 'low';
  for (const k of kinds) {
    if (SEVERITY_ORDER.indexOf(IMPACT_SEVERITY[k]) > SEVERITY_ORDER.indexOf(s)) s = IMPACT_SEVERITY[k];
  }
  return s;
}

function downgrade(s: Severity): Severity {
  const i = SEVERITY_ORDER.indexOf(s);
  return SEVERITY_ORDER[Math.max(0, i - 1)];
}

function intervalsDisjoint(a: NonNullable<Clause['condition']>, b: NonNullable<Clause['condition']>): boolean {
  const range = (c: NonNullable<Clause['condition']>): [number, number] => {
    const inf = 1e9;
    switch (c.operator) {
      case '>=': return [c.value, inf];
      case '>': return [c.value + 0.0001, inf];
      case '<=': return [-inf, c.value];
      case '<': return [-inf, c.value - 0.0001];
      default: return [c.value, c.value];
    }
  };
  const [a1, a2] = range(a);
  const [b1, b2] = range(b);
  return a1 > b2 || b1 > a2;
}

/** First day of semester `s` for a batch (odd semesters start in July, even in January). */
export function semesterStart(batch: Batch, s: number): string {
  const year = batch.admissionYear + Math.floor((s - 1) / 2);
  return `${year}-${s % 2 === 1 ? '07-01' : '01-01'}`;
}

function semesterEnd(batch: Batch, s: number): string {
  const year = batch.admissionYear + Math.floor((s - 1) / 2);
  return s % 2 === 1 ? `${year}-12-31` : `${year + 1}-06-30`;
}

/** Batches that are inside the scope of both clauses during any part of the overlap window. */
function affectedBatches(a: Clause, b: Clause, vo: { start: string; end: string | null }): string[] {
  const end = vo.end ?? '9999-12-31';
  return BATCHES.filter((batch) => {
    for (let s = 1; s <= 8; s++) {
      if (semesterStart(batch, s) > end || semesterEnd(batch, s) < vo.start) continue;
      if (scopeMatch(a, batch, s) !== 'no-match' && scopeMatch(b, batch, s) !== 'no-match') return true;
    }
    return false;
  }).map((x) => x.id);
}

interface Incompatibility {
  kinds: ConflictKind[];
  flags: string[];
  reason: string;
}

function incompatibility(
  a: Clause,
  b: Clause,
  docA: RegulationDocument,
  docB: RegulationDocument,
  unclear: boolean,
  invalidAmendment: string[] | null,
  clauseById: Map<string, Clause>,
  docById: Record<string, RegulationDocument>,
): Incompatibility | null {
  const kinds: ConflictKind[] = [];
  const flags: string[] = [];
  let reason = '';

  if (unclear) {
    // An unstated scope can only be ambiguous against a regulation or amendment it might modify.
    if (docA.type !== 'regulation' && docA.type !== 'amendment' && docB.type !== 'regulation' && docB.type !== 'amendment') return null;
    kinds.push('ambiguous-applicability');
    const u = a.scopeUnclear ? a : b;
    const other = u === a ? b : a;
    const ud = u === a ? docA : docB;
    reason = `${ud.code} ${u.number} does not state the scheme, batch or semester it applies to, so it cannot be determined whether it modifies ${other.number} (${u === a ? docB.code : docA.code}) on ${TOPIC_LABEL[other.topic].toLowerCase()}.`;
  } else if (a.aspect !== b.aspect) {
    return null;
  } else if (a.keyDate && b.keyDate && a.keyDate !== b.keyDate) {
    kinds.push('overlapping-validity');
    reason = `Both documents are in force at the same time and give different dates for the same event: ${formatDate(a.keyDate)} (${docA.code} ${a.number}) versus ${formatDate(b.keyDate)} (${docB.code} ${b.number}).`;
  } else {
    const permissive = (c: Clause) => c.stance === 'permissive';
    if (permissive(a) !== permissive(b)) {
      kinds.push('direct-contradiction');
      const p = permissive(a) ? a : b;
      const r = permissive(a) ? b : a;
      const pd = permissive(a) ? docA : docB;
      const rd = permissive(a) ? docB : docA;
      reason = `${pd.code} ${p.number} permits what ${rd.code} ${r.number} does not allow: "${p.text}" versus "${r.text}".`;
    } else if (a.condition && b.condition && a.condition.metric === b.condition.metric) {
      const same = a.condition.operator === b.condition.operator && a.condition.value === b.condition.value;
      if (same) return null;
      const disjoint = intervalsDisjoint(a.condition, b.condition);
      if (disjoint) kinds.push('direct-contradiction');
      else kinds.push(ELIGIBILITY_TOPICS.has(a.topic) ? 'eligibility-conflict' : 'numeric-threshold');
      reason = `${docA.code} ${a.number} requires ${conditionPhrase(a.condition)}, while ${docB.code} ${b.number} requires ${conditionPhrase(b.condition)} for an overlapping scope. No single value satisfies both readings for every student${disjoint ? '' : ' in the range between the two thresholds'}.`;
    } else {
      return null;
    }
  }

  if (invalidAmendment) flags.push('invalid-amendment', 'authority-mismatch');

  // Reference analysis between the later and the earlier clause
  const later = a.publicationDate >= b.publicationDate ? a : b;
  const earlier = later === a ? b : a;
  const laterDoc = later === a ? docA : docB;
  const earlierDoc = later === a ? docB : docA;
  const hasRef =
    later.amends === earlier.id ||
    later.supersedes === earlier.id ||
    later.references.includes(earlier.id) ||
    later.text.includes(earlier.number) ||
    laterDoc.references.includes(earlierDoc.id) ||
    laterDoc.amends.includes(earlierDoc.id) ||
    laterDoc.supersedes.includes(earlierDoc.id);

  const targetId = earlier.amends ?? earlier.supersedes;
  const targetClause = targetId ? clauseById.get(targetId) : undefined;
  const targetDoc = targetClause ? docById[targetClause.docId] : undefined;
  const orphaned = Boolean(targetDoc && laterDoc.supersedes.includes(targetDoc.id) && !hasRef);

  if (orphaned) {
    flags.push('orphaned-amendment');
    reason = `${earlierDoc.code} ${earlier.number} amends ${targetDoc!.code} ${targetClause!.number}, but ${laterDoc.code} has since superseded ${targetDoc!.code} without incorporating the amendment. ${reason}`;
  } else if (!hasRef && (earlierDoc.type === 'regulation' || earlierDoc.type === 'amendment') && !kinds.includes('ambiguous-applicability')) {
    if (AMENDMENT_CUE.test(later.text)) {
      kinds.unshift('missing-amendment-ref');
      reason = `${laterDoc.code} ${later.number} reads like an amendment ("${later.text.match(AMENDMENT_CUE)?.[0]}") but does not cite the clause it modifies. ${reason}`;
    } else {
      kinds.push('missing-amendment-ref');
    }
    flags.push('missing-reference');
  }

  const sessionSpecific = (d: RegulationDocument) => (d.type === 'exam-notice' || d.type === 'calendar') && Boolean(d.effectiveEnd);
  if (!unclear && sessionSpecific(docA) !== sessionSpecific(docB) && kinds.includes('direct-contradiction')) {
    flags.push('specific-vs-general');
  }

  return { kinds, flags, reason };
}

function scoreConfidence(a: Clause, b: Clause, unclear: boolean, flags: string[], overlapDays: number): { score: number; reasons: string[] } {
  let s = 52;
  const reasons: string[] = ['Both clauses are machine-readable (structured condition or stance).'];
  if (a.verification === 'verified' && b.verification === 'verified') {
    s += 12;
    reasons.push('Both clauses are verified by an administrator.');
  } else {
    s -= 10;
    reasons.push('At least one clause is not verified.');
  }
  if (a.condition && b.condition && a.condition.metric === b.condition.metric) {
    s += 10;
    reasons.push('Both clauses state a structured threshold on the same metric.');
  }
  if (!unclear) {
    s += 8;
    reasons.push('Scope overlap is computable (scheme, branch, semester).');
  } else {
    s -= 15;
    reasons.push('The scope of at least one clause is not stated.');
  }
  if (flags.includes('invalid-amendment') || flags.includes('orphaned-amendment')) {
    s -= 4;
    reasons.push('The amendment chain is broken, so the issue is validity, not only values.');
  }
  if (overlapDays > 30) {
    s += 5;
    reasons.push('Validity periods overlap for more than 30 days.');
  }
  const shared = significantTokens(a.text).filter((t) => significantTokens(b.text).includes(t));
  const uniq = Array.from(new Set(shared)).slice(0, 3);
  if (uniq.length >= 2) {
    s += 5;
    reasons.push(`Clause texts share domain terms (${uniq.join(', ')}).`);
  }
  return { score: clamp(s, 35, 96), reasons };
}

function buildFactors(
  a: Clause,
  b: Clause,
  docA: RegulationDocument,
  docB: RegulationDocument,
  overlap: { start: string; end: string | null },
  scopeText: string,
  unclear: boolean,
  link: { kind: string; validation: ReturnType<typeof validateAmendment> | null },
  missingRef: boolean,
): ConflictFactor[] {
  const authority: ConflictFactor = {
    key: 'authority',
    label: 'Authority',
    verdict: docA.authorityRank === docB.authorityRank ? 'neutral' : docA.authorityRank > docB.authorityRank ? 'a' : 'b',
    detail:
      docA.authorityRank === docB.authorityRank
        ? `Both documents are issued by the ${docA.authority} (rank ${docA.authorityRank}).`
        : `${docA.code}: ${docA.authority} (rank ${docA.authorityRank}). ${docB.code}: ${docB.authority} (rank ${docB.authorityRank}).`,
  };

  let amendment: ConflictFactor;
  if (link.validation) {
    amendment = {
      key: 'amendment',
      label: 'Explicit amendment',
      verdict: link.validation.valid ? 'b' : 'unclear',
      detail: link.validation.valid
        ? `A valid ${link.kind} link exists. ${link.validation.notes.join(' ')}`
        : `A ${link.kind} link is asserted but fails validation: ${link.validation.failures.join(' ')}`,
    };
  } else {
    amendment = {
      key: 'amendment',
      label: 'Explicit amendment',
      verdict: missingRef ? 'unclear' : 'neutral',
      detail: missingRef
        ? 'Neither clause expressly amends, supersedes or cites the other.'
        : 'One clause cites the other but does not amend or supersede it.',
    };
  }

  const scope: ConflictFactor = {
    key: 'scope',
    label: 'Scope',
    verdict: unclear ? 'unclear' : 'neutral',
    detail: unclear ? `Scope is not fully stated. Overlap cannot be computed (${scopeText}).` : `Both clauses apply to ${scopeText}.`,
  };

  const exceptions: ConflictFactor = {
    key: 'exceptions',
    label: 'Exceptions',
    verdict: 'neutral',
    detail:
      a.exceptions.length || b.exceptions.length
        ? `Exceptions recorded: ${[...a.exceptions, ...b.exceptions].map((e) => e.text).join(' ')}`
        : 'No exception or exemption clause in the dataset applies to either clause.',
  };

  const later = a.publicationDate >= b.publicationDate ? docA : docB;
  const dates: ConflictFactor = {
    key: 'dates',
    label: 'Effective dates',
    verdict: 'neutral',
    detail: `A: ${formatDate(a.effectiveStart)} → ${a.effectiveEnd ? formatDate(a.effectiveEnd) : 'open'}. B: ${formatDate(b.effectiveStart)} → ${
      b.effectiveEnd ? formatDate(b.effectiveEnd) : 'open'
    }. Overlap ${formatDate(overlap.start)} → ${overlap.end ? formatDate(overlap.end) : 'open'}. ${later.code} is the later document; recency alone is not treated as precedence.`,
  };

  return [authority, amendment, scope, exceptions, dates];
}

/**
 * Deterministic contradiction detection over the structured clause index.
 * Returns both genuine conflicts and records of valid supersession / carve-outs
 * (isConflict === false) so the UI can distinguish them.
 */
export function detectConflicts(input: ConflictEngineInput): Conflict[] {
  const { docs, decisions, audit } = input;
  const asOf = input.asOf ?? TODAY;
  const docById: Record<string, RegulationDocument> = Object.fromEntries(docs.map((d) => [d.id, d]));
  const clauses = applyAmendmentWindows(input.clauses, docs);
  const clauseById = new Map(clauses.map((c) => [c.id, c]));
  const usable = clauses.filter((c) => c.status !== 'pending' && docById[c.docId] && docById[c.docId].status !== 'rejected');
  const out: Conflict[] = [];

  const push = (rec: Omit<Conflict, 'status' | 'decision' | 'audit'>) => {
    const decision = decisions[rec.id];
    const history = audit.filter((e) => e.targetId === rec.id);
    out.push({
      ...rec,
      status: decision?.status ?? 'open',
      decision,
      audit: [
        {
          id: `det-${rec.id}`,
          at: `${rec.overlapStart}T00:00:00.000Z`,
          actor: 'Conflict engine',
          role: 'administrator',
          action: rec.isConflict ? 'Detected' : 'Classified',
          targetType: 'conflict',
          targetId: rec.id,
          targetLabel: `${rec.docA.code} ${rec.clauseA.number} ↔ ${rec.docB.code} ${rec.clauseB.number}`,
          note: rec.conclusionText,
        },
        ...history,
      ],
    });
  };

  for (let i = 0; i < usable.length; i++) {
    for (let j = i + 1; j < usable.length; j++) {
      const a = usable[i];
      const b = usable[j];
      if (a.topic !== b.topic) continue;
      if (a.docId === b.docId) continue;
      const docA = docById[a.docId];
      const docB = docById[b.docId];
      const so = scopeOverlap(a, b);
      if (!so.overlaps) continue;
      const scopeText = describeScope(so);

      // 1. Supersession (does not need a validity overlap: it explains the change).
      const ab = linkKind(a, b, docById);
      const ba = linkKind(b, a, docById);
      const supersession =
        ab === 'amends' || ab === 'supersedes' ? { from: a, to: b, kind: ab } : ba === 'amends' || ba === 'supersedes' ? { from: b, to: a, kind: ba } : null;

      if (supersession) {
        const validation = validateAmendment(supersession.from, supersession.to, { clauses, docs });
        if (validation.valid) {
          if (!materiallyDiffers(supersession.from, supersession.to)) continue;
          const from = supersession.from;
          const to = supersession.to;
          const fromDoc = docById[from.docId];
          const toDoc = docById[to.docId];
          const kind: ConflictKind =
            from.condition && to.condition && from.condition.metric === to.condition.metric
              ? ELIGIBILITY_TOPICS.has(from.topic)
                ? 'eligibility-conflict'
                : 'numeric-threshold'
              : 'direct-contradiction';
          const diff = from.condition && to.condition ? `${formatCondition(to.condition)} → ${formatCondition(from.condition)}` : 'text changed';
          push({
            id: `SS-${KIND_SHORT[kind]}-${from.id}~${to.id}`,
            kind,
            secondaryKinds: [],
            flags: ['valid-supersession'],
            clauseA: from,
            clauseB: to,
            docA: fromDoc,
            docB: toDoc,
            severity: 'low',
            confidence: 93,
            confidenceReasons: ['Explicit link, authority test passed, prospective effective date.'],
            affectedBatchIds: batchesForScope(so, from.effectiveStart),
            affectedSchemes: so.schemes,
            affectedBranches: so.branches ?? [],
            affectedSemesters: so.semesters,
            overlapStart: from.effectiveStart,
            overlapEnd: null,
            activeNow: from.effectiveStart <= asOf && (!from.effectiveEnd || from.effectiveEnd >= asOf),
            reason: `${fromDoc.code} ${from.number} ${supersession.kind} ${toDoc.code} ${to.number}. ${diff}.`,
            factors: buildFactors(from, to, fromDoc, toDoc, { start: from.effectiveStart, end: from.effectiveEnd }, scopeText, false, { kind: supersession.kind, validation }, false),
            conclusion: 'supersession',
            conclusionText: `Valid supersession: ${fromDoc.code} ${from.number} replaces ${toDoc.code} ${to.number} from ${formatDate(from.effectiveStart)}.`,
            isConflict: false,
          });
          continue;
        }
        const vo0 = validityOverlap(a, b);
        if (!vo0) continue;
        const inc = incompatibility(a, b, docA, docB, so.unclear, validation.failures, clauseById, docById);
        if (!inc) continue;
        buildConflict(a, b, docA, docB, so, vo0, scopeText, inc, { kind: supersession.kind, validation }, asOf, push);
        continue;
      }

      const vo = validityOverlap(a, b);
      if (!vo) continue;

      // 2. Express exemption / carve-out
      const exemption = ab === 'exempts' ? { from: a, to: b } : ba === 'exempts' ? { from: b, to: a } : null;
      if (exemption) {
        const from = exemption.from;
        const to = exemption.to;
        const fromDoc = docById[from.docId];
        const toDoc = docById[to.docId];
        push({
          id: `EX-AA-${from.id}~${to.id}`,
          kind: 'ambiguous-applicability',
          secondaryKinds: [],
          flags: ['carve-out'],
          clauseA: from,
          clauseB: to,
          docA: fromDoc,
          docB: toDoc,
          severity: 'low',
          confidence: 90,
          confidenceReasons: ['Express exemption clause with a narrower scope.'],
          affectedBatchIds: batchesForScope(
            { ...so, schemes: from.scope.schemes, batches: from.scope.batches ?? null, semesters: from.scope.semesters ?? null, branches: from.scope.branches ?? null },
            vo.start,
          ),
          affectedSchemes: so.schemes,
          affectedBranches: so.branches ?? [],
          affectedSemesters: so.semesters,
          overlapStart: vo.start,
          overlapEnd: vo.end,
          activeNow: vo.start <= asOf && (!vo.end || vo.end >= asOf),
          reason: `${fromDoc.code} ${from.number} expressly exempts ${toDoc.code} ${to.number} for a narrower group of students.`,
          factors: buildFactors(from, to, fromDoc, toDoc, vo, scopeText, false, { kind: 'exempts', validation: null }, false),
          conclusion: 'carve-out',
          conclusionText: `Exception applies: ${fromDoc.code} ${from.number} overrides ${toDoc.code} ${to.number} within its stated scope.`,
          isConflict: false,
        });
        continue;
      }

      // 3. Genuine incompatibility
      const inc = incompatibility(a, b, docA, docB, so.unclear, null, clauseById, docById);
      if (!inc) continue;
      buildConflict(a, b, docA, docB, so, vo, scopeText, inc, { kind: 'none', validation: null }, asOf, push);
    }
  }

  return out.sort((x, y) => {
    if (x.isConflict !== y.isConflict) return x.isConflict ? -1 : 1;
    if (x.activeNow !== y.activeNow) return x.activeNow ? -1 : 1;
    const sd = SEVERITY_ORDER.indexOf(y.severity) - SEVERITY_ORDER.indexOf(x.severity);
    if (sd !== 0) return sd;
    return y.confidence - x.confidence;
  });
}

function buildConflict(
  a: Clause,
  b: Clause,
  docA: RegulationDocument,
  docB: RegulationDocument,
  so: ReturnType<typeof scopeOverlap>,
  vo: { start: string; end: string | null },
  scopeText: string,
  inc: Incompatibility,
  link: { kind: string; validation: ReturnType<typeof validateAmendment> | null },
  asOf: string,
  push: (rec: Omit<Conflict, 'status' | 'decision' | 'audit'>) => void,
) {
  const primary = inc.kinds[0];
  const secondary = inc.kinds.slice(1);
  const activeNow = vo.start <= asOf && (!vo.end || vo.end >= asOf);
  const overlapDays = daysBetween(vo.start, vo.end ?? asOf);
  const affected = affectedBatches(a, b, vo);

  let severity = maxSeverity(inc.kinds);
  if (!activeNow) severity = downgrade(severity);

  const { score, reasons } = scoreConfidence(a, b, so.unclear, inc.flags, overlapDays);
  const factors = buildFactors(a, b, docA, docB, vo, scopeText, so.unclear, link, inc.flags.includes('missing-reference'));

  let conclusion: Conclusion = 'unresolved';
  let conclusionText = '';
  const higher = docA.authorityRank === docB.authorityRank ? null : docA.authorityRank > docB.authorityRank ? 'a' : 'b';
  if (inc.kinds.includes('ambiguous-applicability')) {
    conclusionText = 'Unresolved: applicability cannot be computed from the indexed text. A human must state the scope of the circular.';
  } else if (inc.flags.includes('invalid-amendment')) {
    conclusionText = 'Unresolved: the purported amendment does not pass the authority test. The amendment needs ratification or withdrawal.';
  } else if (inc.flags.includes('orphaned-amendment')) {
    conclusionText = 'Unresolved: the amendment chain is broken. The consolidated regulation superseded the amended text without incorporating the amendment, so the amendment needs ratification or withdrawal.';
  } else if (inc.flags.includes('specific-vs-general')) {
    conclusionText = 'Unresolved: a session-specific notice conflicts with a general regulation. The dataset contains no rule for specific-over-general, and the newer document is not assumed to prevail.';
  } else if (primary === 'overlapping-validity') {
    conclusionText = 'Unresolved: two documents of equal authority are simultaneously in force with different dates for the same event.';
  } else if (primary === 'missing-amendment-ref') {
    conclusionText = 'Unresolved: the circular reads like an amendment but does not cite the clause it modifies.';
  } else if (higher) {
    const hd = higher === 'a' ? docA : docB;
    const ld = higher === 'a' ? docB : docA;
    conclusion = higher === 'a' ? 'advisory-a' : 'advisory-b';
    conclusionText = `Advisory only: ${hd.code} (${hd.authority}) outranks ${ld.code} (${ld.authority}), so ${hd.code} would prevail if the lower document is not ratified. This is not applied automatically.`;
  } else {
    conclusionText = 'Unresolved: both documents have equal authority and neither cites the other.';
  }

  const [x, y] = [a.id, b.id].sort();
  push({
    id: `CF-${KIND_SHORT[primary]}-${x}~${y}`,
    kind: primary,
    secondaryKinds: secondary,
    flags: [...inc.flags, ...(activeNow ? (vo.start > asOf ? ['upcoming'] : []) : vo.start > asOf ? ['upcoming'] : ['historical'])],
    clauseA: a,
    clauseB: b,
    docA,
    docB,
    severity,
    confidence: score,
    confidenceReasons: reasons,
    affectedBatchIds: affected,
    affectedSchemes: so.schemes,
    affectedBranches: so.branches ?? [],
    affectedSemesters: so.semesters,
    overlapStart: vo.start,
    overlapEnd: vo.end,
    activeNow,
    reason: inc.reason,
    factors,
    conclusion,
    conclusionText,
    isConflict: true,
  });
}
