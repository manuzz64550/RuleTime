import { BATCHES, batchMap, SCHEMES, TODAY } from '../../data/schemes';
import { conditionPhrase, formatCondition, TOPIC_KEYWORDS, TOPIC_LABEL } from '../../lib/labels';
import { clamp, formatDate, uid } from '../../lib/utils';
import type {
  Answer,
  AttachmentHit,
  CheckType,
  Clause,
  Conflict,
  EvidenceItem,
  RegulationDocument,
  SchemeId,
  StudentProfile,
  Topic,
  TraceStep,
} from '../../types';
import { lexicalSearch } from '../retrieval/lexical';
import { evaluateEligibility, STATUS_PHRASE } from './eligibility';
import { amendmentChain } from './precedence';
import { buildConflictIndex, conflictPairKey, resolveWithDecisions } from './resolution';
import { isEffectiveAt, scopeMatch, semesterAt } from './temporal';

export interface AskInput {
  question: string;
  asOf?: string;
  schemeId?: SchemeId | 'all';
  batchId?: string;
  profile?: StudentProfile | null;
  attachments?: { label: string; pages: string[] }[];
}

export interface AskContext {
  clauses: Clause[];
  docs: RegulationDocument[];
  conflicts: Conflict[];
}

const TOPIC_PRIORITY: Topic[] = [
  'attendance',
  'backlogs',
  'registration',
  'promotion',
  'condonation',
  'revaluation',
  'supplementary',
  'internship',
  'honours',
  'exam-schedule',
  'amendment-power',
];

const FIRST_PERSON_RE = /\b(am i|can i|could i|will i|would i|do i|is my|are my|my eligibility|eligible for|eligibility for|qualify for)\b/i;
const ELIGIBILITY_TOPICS = new Set<Topic>(['attendance', 'registration', 'backlogs', 'promotion']);

const MONTH_INDEX: Record<string, string> = {
  january: '01', february: '02', march: '03', april: '04', may: '05', june: '06',
  july: '07', august: '08', september: '09', october: '10', november: '11', december: '12',
};

export function detectTopics(q: string): { topic: Topic; score: number }[] {
  const found: { topic: Topic; score: number }[] = [];
  for (const topic of TOPIC_PRIORITY) {
    const re = new RegExp(TOPIC_KEYWORDS[topic].source, 'gi');
    const m = q.match(re);
    if (m) found.push({ topic, score: m.length });
  }
  const hasImprovement = /grade improvement|improvement exam/i.test(q);
  const filtered = found.filter((f) => {
    if (f.topic === 'supplementary' && !hasImprovement && found.some((x) => x.topic === 'backlogs')) return false;
    return true;
  });
  return filtered.sort((a, b) => b.score - a.score || TOPIC_PRIORITY.indexOf(a.topic) - TOPIC_PRIORITY.indexOf(b.topic));
}

function parseBatch(q: string): string | undefined {
  const code = q.match(/\bB(19|20|21|22|23|24|25|26)-(CSE|ECE)\b/i);
  if (code) return `B${code[1]}-${code[2].toUpperCase()}`;
  const year = q.match(/\b(20\d\d)\s*(?:admission|batch)\b/i) ?? q.match(/\b(?:batch|admission)\s*(?:of\s*)?(20\d\d)\b/i);
  const branch = /\bece\b/i.test(q) ? 'ECE' : /\bcse\b/i.test(q) ? 'CSE' : undefined;
  if (year) {
    const b = BATCHES.find((x) => x.admissionYear === Number(year[1]) && (!branch || x.branch === branch)) ?? BATCHES.find((x) => x.admissionYear === Number(year[1]));
    return b?.id;
  }
  const short = q.match(/\b(CSE|ECE)\s*(20\d\d)\b/i);
  if (short) return `B${short[2].slice(2)}-${short[1].toUpperCase()}`;
  return undefined;
}

function parseScheme(q: string): SchemeId | undefined {
  const m = q.match(/scheme\s*[- ]?\s*(2019|2021|2024)/i) ?? q.match(/\b(2019|2021|2024)\s+scheme\b/i);
  return m ? (`SCHEME-${m[1]}` as SchemeId) : undefined;
}

function parseSemester(q: string): number | undefined {
  const m = q.match(/semester\s*(\d)/i) ?? q.match(/\bs([1-8])\b/i);
  return m ? Number(m[1]) : undefined;
}

function parseAsOf(q: string): string | undefined {
  const iso = q.match(/(?:as of|on)\s+(\d{4}-\d{2}-\d{2})/i);
  if (iso) return iso[1];
  const dmy = q.match(/(?:as of|on)\s+(\d{1,2})\s+([A-Za-z]+)\s+(\d{4})/i);
  if (dmy && MONTH_INDEX[dmy[2].toLowerCase()]) return `${dmy[3]}-${MONTH_INDEX[dmy[2].toLowerCase()]}-${dmy[1].padStart(2, '0')}`;
  const month = q.match(/as of\s+([A-Za-z]+)\s+(\d{4})/i);
  if (month && MONTH_INDEX[month[1].toLowerCase()]) return `${month[2]}-${MONTH_INDEX[month[1].toLowerCase()]}-15`;
  const year = q.match(/\bin\s+(20\d\d)\b/i);
  if (year) return `${year[1]}-12-31`;
  return undefined;
}

function addDays(date: string, days: number): string {
  const d = new Date(`${date}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() + days);
  return d.toISOString().slice(0, 10);
}

function scopeSummary(c: Clause): string {
  const parts: string[] = [];
  if (c.scope.schemes.length) parts.push(c.scope.schemes.map((s) => `Scheme ${s.replace('SCHEME-', '')}`).join(', '));
  else parts.push('scheme not stated');
  if (c.scope.branches?.length) parts.push(c.scope.branches.join(', '));
  if (c.scope.semesters) parts.push(c.scope.semesters[0] === c.scope.semesters[1] ? `semester ${c.scope.semesters[0]}` : `semesters ${c.scope.semesters[0]}–${c.scope.semesters[1]}`);
  if (c.scope.batches?.length) parts.push(c.scope.batches.join(', '));
  return parts.join(' · ');
}

export function ask(input: AskInput, ctx: AskContext): Answer {
  const q = input.question.trim();
  const docById: Record<string, RegulationDocument> = Object.fromEntries(ctx.docs.map((d) => [d.id, d]));
  const parsedDate = parseAsOf(q);
  const asOf = parsedDate || input.asOf || TODAY;
  const trace: TraceStep[] = [];

  const topics = detectTopics(q);
  const batchId = input.batchId || parseBatch(q);
  const batch = batchId ? batchMap[batchId] : undefined;
  const scheme: SchemeId | undefined = batch?.schemeId ?? (input.schemeId && input.schemeId !== 'all' ? input.schemeId : undefined) ?? parseScheme(q);
  const semester = parseSemester(q) ?? (batch ? semesterAt(batch, asOf) : input.profile?.semester);

  const isEligibility = FIRST_PERSON_RE.test(q) && topics.length > 0 && topics.every((t) => ELIGIBILITY_TOPICS.has(t.topic));
  trace.push({
    step: 1,
    title: 'Classify intent',
    detail: topics.length
      ? `Topics: ${topics.map((t) => `${TOPIC_LABEL[t.topic]} (${t.score})`).join(', ')}.${isEligibility ? ' Personal eligibility question detected.' : ''}`
      : 'No regulation topic recognised in the question.',
    outcome: topics.length ? 'ok' : 'stop',
  });

  trace.push({
    step: 2,
    title: 'Resolve scope',
    detail: `${batch ? `${batch.label}, semester ${semester}` : scheme ? `Scheme ${scheme.replace('SCHEME-', '')} (no batch)` : 'All schemes'}${
      parsedDate ? ` · date parsed from the question: ${formatDate(asOf)}` : ` · as of ${formatDate(asOf)}`
    }.`,
    outcome: batch || scheme ? 'ok' : 'warn',
  });

  const attachmentHits: AttachmentHit[] = [];
  for (const att of input.attachments ?? []) {
    for (const h of lexicalSearch(q, att.pages, 2)) {
      attachmentHits.push({ label: att.label, page: h.page, snippet: h.snippet, score: h.score });
    }
  }
  attachmentHits.sort((a, b) => b.score - a.score);

  const base: Omit<Answer, 'status' | 'headline' | 'body' | 'evidence' | 'confidence' | 'trace' | 'nextSteps'> = {
    id: uid('ans'),
    question: q,
    createdAt: new Date().toISOString(),
    applicability: {
      schemes: scheme ? [scheme] : SCHEMES.map((s) => s.id),
      batches: batch ? [batch.id] : [],
      semester,
      asOf,
    },
    amendments: [],
    conflicts: [],
    attachmentHits: attachmentHits.length ? attachmentHits.slice(0, 4) : undefined,
    attachmentNote: attachmentHits.length
      ? 'Attachment passages were found with keyword retrieval. Attachments are not part of the verified regulation index.'
      : undefined,
  };

  if (!topics.length) {
    return {
      ...base,
      status: 'insufficient',
      headline: 'Insufficient evidence',
      body: [
        'The question does not map to any topic in the indexed dataset, so no clause can be cited.',
        'This assistant answers only from the structured clause index. It does not generate or guess regulation text.',
      ],
      evidence: [],
      confidence: { score: 20, label: 'Low', reasons: ['No topic was recognised, so no clause was retrieved.'] },
      trace,
      nextSteps: [
        'Ask about attendance, condonation, registration, backlogs, promotion, revaluation, supplementary exams, internship or honours.',
        'Select a batch or scheme so that applicability can be computed.',
      ],
    };
  }

  const primary = topics[0].topic;
  const topicSet = topics.map((t) => t.topic);
  const onTopic = ctx.clauses.filter((c) => topicSet.includes(c.topic));
  trace.push({ step: 3, title: 'Retrieve candidates', detail: `${onTopic.length} clause${onTopic.length === 1 ? '' : 's'} on the matched topics.`, outcome: 'info' });

  const inScope = onTopic.filter((c) => {
    if (batch && semester) return scopeMatch(c, batch, semester) !== 'no-match';
    if (scheme) return c.scope.schemes.includes(scheme) || c.scope.schemes.length === 0;
    return true;
  });
  const dated = inScope.filter((c) => isEffectiveAt(c, asOf));
  trace.push({
    step: 4,
    title: 'Filter by scope and effective date',
    detail: `${inScope.length} clause${inScope.length === 1 ? '' : 's'} match the scope; ${dated.length} are in force on ${formatDate(asOf)}.`,
    outcome: dated.length ? 'ok' : 'stop',
  });

  const resolved = resolveWithDecisions(dated, ctx, ctx.conflicts);
  const effective = resolved.effective;
  trace.push({
    step: 5,
    title: 'Resolve precedence',
    detail: resolved.removed.length
      ? `Removed: ${resolved.removed.map((r) => `${docById[r.clause.docId]?.code} ${r.clause.number} (${r.relation} by ${r.by.number})`).join('; ')}.`
      : 'Nothing was superseded, amended or exempted within the candidate set.',
    outcome: 'ok',
  });
  if (resolved.appliedDecisions.length) {
    trace.push({
      step: 6,
      title: 'Apply administrator rulings',
      detail: resolved.appliedDecisions.map((a) => `${a.dropped.number} set aside in favour of ${a.kept.number}. ${a.conflict.decision?.ruling ?? ''}`).join(' '),
      outcome: 'ok',
    });
  }

  const index = buildConflictIndex(ctx.conflicts);
  const activeConflicts: Conflict[] = [];
  for (let i = 0; i < effective.length; i++) {
    for (let j = i + 1; j < effective.length; j++) {
      const c = index.get(conflictPairKey(effective[i].id, effective[j].id));
      if (c && !activeConflicts.includes(c)) activeConflicts.push(c);
    }
  }
  const unresolved = activeConflicts.filter((c) => c.status !== 'resolved');
  trace.push({
    step: trace.length + 1,
    title: 'Check contradictions',
    detail: unresolved.length
      ? `${unresolved.length} unresolved conflict${unresolved.length === 1 ? '' : 's'} between the effective clauses.`
      : activeConflicts.length
        ? 'A conflict exists but has been resolved by an administrator ruling.'
        : 'No contradiction between the effective clauses.',
    outcome: unresolved.length ? 'warn' : 'ok',
  });

  // ── Eligibility intent ────────────────────────────────────────────────
  if (isEligibility) {
    const checks: CheckType[] = [];
    if (/\b(end-semester|examination|exam|appear|write)\b/i.test(q)) checks.push('exam');
    if (/regist|enrol/i.test(q)) checks.push('registration');
    if (/promot|next year|next academic year/i.test(q)) checks.push('promotion');
    if (!checks.length) checks.push('exam', 'registration', 'promotion');

    const profile = input.profile;
    const targetBatch = batch ?? (profile ? batchMap[profile.batchId] : undefined);

    if (!profile || !targetBatch) {
      return {
        ...base,
        status: 'insufficient',
        headline: 'Insufficient evidence to decide eligibility',
        body: [
          'Eligibility depends on your attendance, credits, backlogs, fee status and registration timing. None of these were provided.',
          effective.length
            ? `The rules that would apply: ${effective.map((c) => `${docById[c.docId]?.code} ${c.number} (${formatCondition(c.condition)})`).join('; ')}.`
            : 'No clause in the dataset matches this batch and date for the requested check.',
        ],
        evidence: effective.map((c) => toEvidence(c, docById, 'primary')),
        confidence: { score: 30, label: 'Low', reasons: ['Student details are missing, so no condition could be evaluated.'] },
        trace: [...trace, { step: trace.length + 1, title: 'Conclusion', detail: 'Stopped: student details missing.', outcome: 'stop' }],
        nextSteps: ['Fill in the Student context panel (batch, semester, attendance, credits, backlogs) and ask again.'],
      };
    }

    const evalInput: StudentProfile = { ...profile, batchId: targetBatch.id, semester: semester ?? profile.semester };
    const results = evaluateEligibility(evalInput, { ...ctx, asOf }, checks);
    const worst = results.find((r) => r.status === 'not-eligible') ?? results.find((r) => r.status === 'conditional') ?? results.find((r) => r.status === 'insufficient') ?? results[0];
    const evidenceIds = new Set<string>();
    const evidence: EvidenceItem[] = [];
    for (const r of results) {
      for (const c of r.evidence) {
        if (!evidenceIds.has(c.id)) {
          evidenceIds.add(c.id);
          evidence.push(toEvidence(c, docById, activeConflicts.some((cf) => cf.clauseA.id === c.id || cf.clauseB.id === c.id) ? 'conflicting' : 'primary'));
        }
      }
      for (const cond of r.conditions) {
        for (const id of cond.clauseIds) {
          const c = ctx.clauses.find((x) => x.id === id);
          if (c && !evidenceIds.has(c.id)) {
            evidenceIds.add(c.id);
            evidence.push(toEvidence(c, docById, cond.status === 'conflict' ? 'conflicting' : 'primary'));
          }
        }
      }
    }
    const conflicts = Array.from(new Set(results.flatMap((r) => r.conflicts)));
    const body: string[] = [];
    for (const r of results) {
      body.push(`${r.title}: ${STATUS_PHRASE[r.status]}. ${r.summary}`);
      for (const c of r.conditions) {
        if (c.status === 'not-applicable') continue;
        const mark = c.status === 'pass' ? 'met' : c.status === 'fail' ? 'not met' : c.status === 'conflict' ? 'conflicting' : 'unknown';
        body.push(`• ${c.label} — ${mark}. ${c.explanation}`);
      }
    }
    const conf = eligibilityConfidence(results, conflicts.filter((c) => c.status !== 'resolved'), !!batch);
    const steps: string[] = [];
    for (const r of results) {
      for (const c of r.conditions) if (c.nextStep) steps.push(c.nextStep);
    }
    if (!steps.length) steps.push('Keep the cited clauses for reference; open the source documents to read the full text.');

    return {
      ...base,
      status: 'eligibility',
      headline: results.length === 1 ? `${STATUS_PHRASE[worst.status]} — ${worst.title.toLowerCase()}` : `${results.map((r) => STATUS_PHRASE[r.status]).join(' · ')}`,
      body,
      effectiveDate: worst.evidence[0]?.effectiveStart,
      evidence,
      amendments: collectAmendments(effective, ctx, docById),
      conflicts,
      confidence: conf,
      trace: [...trace, ...worst.trace.map((t, i) => ({ ...t, step: trace.length + i + 1 }))],
      nextSteps: Array.from(new Set(steps)).slice(0, 5),
      eligibility: results,
      applicability: { ...base.applicability, batches: [targetBatch.id], schemes: [targetBatch.schemeId], semester: evalInput.semester },
    };
  }

  // ── Rule-listing answer ───────────────────────────────────────────────
  if (!effective.length) {
    const elsewhere = onTopic.filter((c) => isEffectiveAt(c, asOf) && !inScope.includes(c));
    const expired = inScope.filter((c) => !isEffectiveAt(c, asOf));
    const body = [
      `No clause on ${topicSet.map((t) => TOPIC_LABEL[t].toLowerCase()).join(' / ')} is in force for ${
        batch ? `${batch.label}${semester ? `, semester ${semester}` : ''}` : scheme ? `Scheme ${scheme.replace('SCHEME-', '')}` : 'the selected scope'
      } on ${formatDate(asOf)}.`,
    ];
    if (expired.length) {
      body.push(`${expired.length} clause${expired.length === 1 ? ' was' : 's were'} found for this scope but outside the effective period: ${expired
        .slice(0, 4)
        .map((c) => `${docById[c.docId]?.code} ${c.number} (${formatDate(c.effectiveStart)} → ${c.effectiveEnd ? formatDate(c.effectiveEnd) : 'open'})`)
        .join('; ')}.`);
    }
    if (elsewhere.length) {
      body.push(`The dataset has ${elsewhere.length} clause${elsewhere.length === 1 ? '' : 's'} on this topic for other schemes or batches: ${Array.from(
        new Set(elsewhere.map((c) => docById[c.docId]?.code)),
      ).join(', ')}.`);
    }
    body.push('No regulation text is generated or inferred when the index has no evidence.');
    return {
      ...base,
      status: 'insufficient',
      headline: `Insufficient evidence for ${TOPIC_LABEL[primary].toLowerCase()}`,
      body,
      evidence: [],
      confidence: { score: 25, label: 'Low', reasons: ['No clause in the index is in force for this scope and date.'] },
      trace: [...trace, { step: trace.length + 1, title: 'Conclusion', detail: 'Stopped: no effective clause.', outcome: 'stop' }],
      nextSteps: [
        'Check the Regulation Timeline for the date the rule changed.',
        'Ask about another topic, or switch the scheme/batch filter.',
      ],
    };
  }

  const body: string[] = [];
  for (const c of effective) {
    const doc = docById[c.docId];
    const verb = c.stance === 'permissive' ? 'permits' : c.stance === 'prohibitive' ? 'prohibits' : c.stance === 'informational' ? 'states' : 'requires';
    body.push(
      c.condition
        ? `${doc?.code ?? c.docId} ${c.number} (${doc?.title ?? ''}) ${verb} ${conditionPhrase(c.condition)}. Applies to ${scopeSummary(c)}.`
        : `${doc?.code ?? c.docId} ${c.number} (${doc?.title ?? ''}): "${c.text}" Applies to ${scopeSummary(c)}.`,
    );
  }
  for (const r of resolved.removed) {
    body.push(`${docById[r.clause.docId]?.code} ${r.clause.number} is not applied: ${r.reason}`);
  }
  for (const cf of activeConflicts) {
    const pair = `${cf.docA.code} ${cf.clauseA.number} (${formatCondition(cf.clauseA.condition)}) versus ${cf.docB.code} ${cf.clauseB.number} (${formatCondition(cf.clauseB.condition)})`;
    if (cf.status === 'resolved' && cf.decision) {
      body.push(`Resolved conflict: ${pair}. Ruling by ${cf.decision.actor}: ${cf.decision.ruling ?? cf.decision.rationale}`);
    } else {
      body.push(`Conflict: ${pair}. ${cf.conclusionText}`);
    }
  }
  // Clauses that are not yet in force but will conflict with an effective clause
  const horizon = addDays(asOf, 120);
  const upcomingConflicts: Conflict[] = [];
  for (const u of inScope) {
    if (u.status === 'pending' || u.effectiveStart <= asOf || u.effectiveStart > horizon) continue;
    const cf = ctx.conflicts.find(
      (c) => c.isConflict && c.status !== 'rejected' && (c.clauseA.id === u.id || c.clauseB.id === u.id) && effective.some((e) => e.id === c.clauseA.id || e.id === c.clauseB.id),
    );
    if (cf && !upcomingConflicts.includes(cf)) {
      upcomingConflicts.push(cf);
      const other = cf.clauseA.id === u.id ? cf.clauseB : cf.clauseA;
      body.push(
        `Upcoming: ${docById[u.docId]?.code ?? u.docId} ${u.number} takes effect on ${formatDate(u.effectiveStart)} and conflicts with ${docById[other.docId]?.code ?? other.docId} ${other.number}. ${cf.conclusionText}`,
      );
    }
  }
  if (attachmentHits.length) {
    body.push(`The attached file contains related passages (keyword match only): ${attachmentHits.map((h) => `${h.label} p.${h.page}`).join(', ')}.`);
  }

  const evidence: EvidenceItem[] = [];
  const seen = new Set<string>();
  for (const cf of upcomingConflicts) {
    const u = cf.clauseA.effectiveStart > asOf ? cf.clauseA : cf.clauseB;
    if (!seen.has(u.id)) {
      seen.add(u.id);
      evidence.push(toEvidence(u, docById, 'conflicting'));
    }
  }
  const addEv = (c: Clause, relation: EvidenceItem['relation']) => {
    if (seen.has(c.id)) return;
    seen.add(c.id);
    evidence.push(toEvidence(c, docById, relation));
  };
  effective.forEach((c) => addEv(c, unresolved.some((cf) => cf.clauseA.id === c.id || cf.clauseB.id === c.id) ? 'conflicting' : 'primary'));
  resolved.removed.forEach((r) => addEv(r.clause, 'superseded'));
  const amendments = collectAmendments(effective, ctx, docById);
  for (const a of amendments) {
    const c = ctx.clauses.find((x) => x.id === a.clauseId);
    if (c) addEv(c, 'amending');
  }
  if (attachmentHits.length) {
    for (const h of attachmentHits) {
      evidence.push({
        clauseId: `att-${h.label}-${h.page}`,
        docId: '',
        docCode: h.label,
        docTitle: 'Attached file (not indexed)',
        docType: 'circular',
        authority: 'Controller of Examinations',
        clauseNumber: `p.${h.page}`,
        page: h.page,
        excerpt: h.snippet,
        effectiveStart: asOf,
        effectiveEnd: null,
        verification: 'unverified',
        relation: 'attachment',
      });
    }
  }

  const hasUnclear = effective.some((c) => c.scopeUnclear);
  const allVerified = effective.every((c) => c.verification === 'verified');
  const structured = effective.every((c) => c.condition || c.keyDate);
  let score = 45;
  const reasons: string[] = [];
  if (allVerified) {
    score += 15;
    reasons.push('All cited clauses are verified.');
  } else {
    score -= 10;
    reasons.push('At least one cited clause is unverified.');
  }
  if (effective.length === 1) {
    score += 10;
    reasons.push('Exactly one clause governs the question after precedence resolution.');
  } else {
    score += 4;
    reasons.push(`${effective.length} clauses apply; each is listed with its scope.`);
  }
  if (structured) {
    score += 10;
    reasons.push('The answer is derived from structured thresholds, not from free-text generation.');
  }
  if (batch) {
    score += 8;
    reasons.push('Batch-specific applicability was computed (scheme, branch, semester).');
  } else {
    score -= 4;
    reasons.push('No batch was specified, so the answer covers every scheme in scope.');
  }
  if (unresolved.length) {
    score -= 18;
    reasons.push('An unresolved conflict affects this answer.');
  }
  if (hasUnclear) {
    score -= 12;
    reasons.push('One clause does not state its scope.');
  }
  if (amendments.length) {
    score += 4;
    reasons.push('The amendment chain of the cited clause was traced.');
  }
  if (asOf !== TODAY) {
    reasons.push(`Historical query: rules were evaluated as of ${formatDate(asOf)}.`);
  }
  score = clamp(score, 15, 95);

  const first = effective[0];
  const headline = unresolved.length
    ? `${TOPIC_LABEL[primary]}: conflicting requirements (${effective.map((c) => formatCondition(c.condition)).filter((v, i, arr) => arr.indexOf(v) === i).join(' vs ')})`
    : first.condition
      ? `${TOPIC_LABEL[primary]}: ${formatCondition(first.condition)}${effective.length > 1 ? ` (+${effective.length - 1} more)` : ''}`
      : `${TOPIC_LABEL[primary]}: ${first.title}`;

  const nextSteps: string[] = ['Open an evidence card to read the clause in the document viewer.'];
  if (unresolved.length) nextSteps.push('Open Conflict Detection to compare the clauses side by side and record a decision.');
  if (asOf === TODAY) nextSteps.push('Use the Regulation Timeline to see how the rule changed over time.');
  if (!batch) nextSteps.push('Select a batch to get an answer for a specific group of students.');

  return {
    ...base,
    status: unresolved.length ? 'conflict' : 'answered',
    headline,
    body,
    effectiveDate: first.effectiveStart,
    evidence,
    amendments,
    conflicts: [...activeConflicts, ...upcomingConflicts.filter((c) => !activeConflicts.includes(c))],
    confidence: { score, label: score >= 80 ? 'High' : score >= 60 ? 'Moderate' : 'Low', reasons },
    trace: [...trace, { step: trace.length + 1, title: 'Conclusion', detail: `${headline}. ${unresolved.length ? 'Unresolved conflict preserved.' : 'No unresolved contradiction.'}`, outcome: unresolved.length ? 'warn' : 'ok' }],
    nextSteps,
  };
}

function eligibilityConfidence(results: ReturnType<typeof evaluateEligibility>, conflicts: Conflict[], batchKnown: boolean): Answer['confidence'] {
  let score = 55;
  const reasons: string[] = [];
  const conditions = results.flatMap((r) => r.conditions);
  if (conditions.every((c) => c.status !== 'unknown')) {
    score += 12;
    reasons.push('Every condition needed for the check was collected and evaluated.');
  } else {
    score -= 12;
    reasons.push('At least one condition could not be evaluated from the inputs.');
  }
  if (results.every((r) => r.evidence.every((c) => c.verification === 'verified'))) {
    score += 10;
    reasons.push('All evaluated clauses are verified.');
  }
  if (batchKnown) {
    score += 8;
    reasons.push('Applicability was computed for the student batch.');
  }
  if (conflicts.length) {
    score -= 15;
    reasons.push('An unresolved conflict changes the outcome for at least one condition.');
  } else {
    score += 6;
    reasons.push('No contradiction between the evaluated clauses.');
  }
  score = clamp(score, 20, 95);
  return { score, label: score >= 80 ? 'High' : score >= 60 ? 'Moderate' : 'Low', reasons };
}

function toEvidence(c: Clause, docById: Record<string, RegulationDocument>, relation: EvidenceItem['relation']): EvidenceItem {
  const doc = docById[c.docId];
  return {
    clauseId: c.id,
    docId: c.docId,
    docCode: doc?.code ?? c.docId,
    docTitle: doc?.title ?? 'Unknown document',
    docType: doc?.type ?? 'circular',
    authority: doc?.authority ?? 'Registrar',
    clauseNumber: c.number,
    page: c.page,
    excerpt: c.text,
    effectiveStart: c.effectiveStart,
    effectiveEnd: c.effectiveEnd,
    verification: c.verification,
    relation,
    conditionText: c.condition ? formatCondition(c.condition) : undefined,
  };
}

function collectAmendments(effective: Clause[], ctx: AskContext, docById: Record<string, RegulationDocument>): Answer['amendments'] {
  const out: Answer['amendments'] = [];
  const seen = new Set<string>();
  for (const c of effective) {
    for (const link of amendmentChain(c.id, ctx.clauses)) {
      if (seen.has(link.clause.id)) continue;
      seen.add(link.clause.id);
      const doc = docById[link.clause.docId];
      const relationText =
        link.relation === 'amends'
          ? link.direction === 'in' ? 'amends this clause' : 'amended by this clause'
          : link.relation === 'supersedes'
            ? link.direction === 'in' ? 'supersedes this clause' : 'superseded by this clause'
            : 'exempts this clause';
      out.push({
        clauseId: link.clause.id,
        docId: link.clause.docId,
        docCode: doc?.code ?? link.clause.docId,
        clauseNumber: link.clause.number,
        relation: relationText,
        summary: `${formatCondition(link.clause.condition)} · effective ${formatDate(link.clause.effectiveStart)}${link.clause.effectiveEnd ? ` to ${formatDate(link.clause.effectiveEnd)}` : ''}`,
      });
    }
  }
  return out.slice(0, 8);
}

export const SUGGESTED_QUESTIONS: { q: string; hint: string }[] = [
  { q: 'Am I eligible for semester registration?', hint: 'Runs the registration check on your student context' },
  { q: 'What is the minimum attendance for the 2023 admission batch?', hint: 'Batch-specific rule with a live conflict' },
  { q: 'Can I register with 4 backlogs in semester 7?', hint: 'Backlog limit: regulation vs circular' },
  { q: 'How many credits are needed for promotion?', hint: 'Scheme comparison' },
  { q: 'What was the attendance rule for the 2019 batch as of 1 January 2020?', hint: 'Historical applicability' },
  { q: 'Is grade improvement allowed in the December 2026 supplementary exam?', hint: 'Session notice vs regulation' },
  { q: 'What is the condonation limit for semester 5 in 2023?', hint: 'Expired circular' },
  { q: 'Who can amend the regulations?', hint: 'Delegation clause' },
];
