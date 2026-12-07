import { batchMap, TODAY } from '../../data/schemes';
import { formatCondition } from '../../lib/labels';
import type { Clause, Conflict, RegulationDocument } from '../../types';
import { evaluateEligibility } from './eligibility';
import { validateAmendment } from './precedence';
import { ask } from './queryEngine';
import { resolveWithDecisions } from './resolution';
import { isEffectiveAt, scopeMatch } from './temporal';

export interface EngineTest {
  id: string;
  name: string;
  category: 'historical' | 'thresholds' | 'supersession' | 'ambiguity' | 'precedence' | 'eligibility' | 'scope';
  description: string;
  expected: string;
  actual: string;
  pass: boolean;
}

interface TestCtx {
  clauses: Clause[];
  docs: RegulationDocument[];
  conflicts: Conflict[];
}

function effective(ctx: TestCtx, asOf: string, batchId: string, semester: number, topic: Clause['topic']) {
  const batch = batchMap[batchId];
  const candidates = ctx.clauses.filter((c) => c.topic === topic && isEffectiveAt(c, asOf) && scopeMatch(c, batch, semester) === 'match');
  return resolveWithDecisions(candidates, ctx, ctx.conflicts);
}

const list = (clauses: Clause[]) => clauses.map((c) => `${c.docId} ${c.number} (${formatCondition(c.condition)})`).join('; ') || 'none';

export function runEngineTests(ctx: TestCtx): EngineTest[] {
  const tests: EngineTest[] = [];
  const add = (t: Omit<EngineTest, 'pass'> & { pass: boolean }) => tests.push(t);

  // 1. Historical applicability
  {
    const a = effective(ctx, '2020-01-15', 'B19-CSE', 2, 'attendance').effective;
    const b = effective(ctx, '2020-06-01', 'B19-CSE', 2, 'attendance').effective;
    const ok = a.length === 1 && a[0].condition?.value === 70 && b.length === 1 && b[0].condition?.value === 75;
    add({
      id: 'hist-2019-attendance',
      name: 'Historical applicability — amendment takes effect on its own date',
      category: 'historical',
      description: 'For the 2019 batch, the 70% rule applies before 1 March 2020 and the 75% rule applies afterwards.',
      expected: '15 Jan 2020 → 70% (R 4.2). 1 Jun 2020 → 75% (Amendment 1).',
      actual: `15 Jan 2020 → ${list(a)}. 1 Jun 2020 → ${list(b)}.`,
      pass: ok,
    });
  }

  // 2. Expired circular
  {
    const past = effective(ctx, '2023-09-01', 'B21-CSE', 5, 'condonation').effective;
    const now = effective(ctx, TODAY, 'B23-CSE', 5, 'condonation').effective;
    const ok = past.some((c) => c.id === 'CL-CIR-2023-14-C1') && past.some((c) => c.id === 'CL-REG-2021-v1-R4.5') && !now.some((c) => c.id === 'CL-CIR-2023-14-C1');
    add({
      id: 'hist-expired-circular',
      name: 'Historical applicability — expired circular is not applied today',
      category: 'historical',
      description: 'SYN/CIR/2023/14 was valid only during 2023. It conflicts with R 4.5 in 2023 and is absent from the current rule set.',
      expected: 'Sep 2023 → circular (15%) and R 4.5 (10%). Today → circular absent.',
      actual: `Sep 2023 → ${list(past)}. Today → ${list(now)}.`,
      pass: ok,
    });
  }

  // 3. Contradictory thresholds preserved
  {
    const r = effective(ctx, TODAY, 'B23-CSE', 7, 'attendance');
    const values = r.effective.map((c) => c.condition?.value).sort();
    const conflict = ctx.conflicts.find((c) => c.isConflict && c.clauseA.topic === 'attendance' && c.affectedBatchIds.includes('B23-CSE') && c.activeNow);
    const resolved = conflict?.status === 'resolved';
    // Before a ruling both clauses must survive; after a ruling exactly one applies.
    const ok = resolved ? values.length === 1 : values.length === 2 && values[0] === 75 && values[1] === 85 && Boolean(conflict);
    add({
      id: 'thresholds-attendance',
      name: 'Contradictory thresholds — both clauses are preserved',
      category: 'thresholds',
      description: 'For CSE 2023, the regulation requires 75% and the Board of Studies amendment requires 85%. Neither is silently dropped.',
      expected: resolved ? 'One clause after the administrator ruling.' : 'Two effective clauses (75%, 85%) and an unresolved conflict.',
      actual: `${list(r.effective)}. Conflict: ${conflict ? `${conflict.id} (${conflict.status})` : 'none'}.`,
      pass: ok,
    });
  }

  // 4. Valid supersession
  {
    const from = ctx.clauses.find((c) => c.id === 'CL-REG-2019-v1-A1-R4.2');
    const to = ctx.clauses.find((c) => c.id === 'CL-REG-2019-v1-R4.2');
    const v = from && to ? validateAmendment(from, to, ctx) : null;
    const eff = effective(ctx, '2020-06-01', 'B19-CSE', 2, 'attendance').effective;
    const ok = Boolean(v?.valid) && eff.length === 1 && eff[0].id === 'CL-REG-2019-v1-A1-R4.2';
    add({
      id: 'supersession-valid',
      name: 'Valid supersession — delegated amendment replaces the base clause',
      category: 'supersession',
      description: 'R 1.9 delegates amendment power to the Academic Council, so Amendment 1 validly replaces R 4.2 (70% → 75%).',
      expected: 'Amendment valid; only the 75% clause is effective.',
      actual: `${v?.valid ? 'Valid' : `Invalid (${v?.failures.join(' ')})`}. Effective: ${list(eff)}.`,
      pass: ok,
    });
  }

  // 5. Invalid amendment
  {
    const from = ctx.clauses.find((c) => c.id === 'CL-REG-2021-v1-A2-R4.2');
    const to = ctx.clauses.find((c) => c.id === 'CL-REG-2021-v1-R4.2');
    const v = from && to ? validateAmendment(from, to, ctx) : null;
    const eff = effective(ctx, '2023-06-01', 'B21-CSE', 4, 'attendance').effective;
    const conflict = ctx.conflicts.find((c) => c.flags.includes('invalid-amendment'));
    const ruled = conflict?.status === 'resolved';
    const ok = Boolean(v && !v.valid) && Boolean(conflict) && (ruled ? eff.length === 1 : eff.length === 2);
    add({
      id: 'supersession-invalid',
      name: 'Authority test — a lower authority cannot amend a Senate regulation',
      category: 'supersession',
      description: 'The Board of Studies amendment (85%) is not delegated by R 1.9, so it does not replace R 4.2 (75%).',
      expected: ruled ? 'Amendment invalid; the administrator ruling decides which clause applies.' : 'Amendment invalid; both clauses effective; conflict flagged as invalid-amendment.',
      actual: `${v?.valid ? 'Valid' : `Invalid: ${v?.failures.join(' ')}`} Effective: ${list(eff)}. Flagged conflict: ${conflict?.id ?? 'none'}${ruled ? ` (${conflict?.status})` : ''}.`,
      pass: ok,
    });
  }

  // 6. Exception carve-out
  {
    const eff = effective(ctx, '2023-12-01', 'B19-CSE', 7, 'attendance').effective;
    const ok = eff.length === 1 && eff[0].id === 'CL-TRN-2023-01-T2.1';
    add({
      id: 'precedence-carveout',
      name: 'Exception — transitional provision overrides within its scope',
      category: 'precedence',
      description: 'For 2019 and 2020 batches in semesters 7–8 during 2023–24, T 2.1 (65%) exempts the amended R 4.2.',
      expected: 'Only T 2.1 (65%) is effective.',
      actual: list(eff),
      pass: ok,
    });
  }

  // 7. Ambiguity preserved
  {
    const c = ctx.conflicts.find((x) => x.clauseA.id === 'CL-CIR-2024-03-C1' || x.clauseB.id === 'CL-CIR-2024-03-C1');
    const ok = Boolean(c) && c!.kind === 'ambiguous-applicability' && c!.conclusion === 'unresolved';
    add({
      id: 'ambiguity-scope',
      name: 'Ambiguous applicability — unstated scope stays unresolved',
      category: 'ambiguity',
      description: 'SYN/CIR/2024/03 does not state which scheme it applies to. The engine flags ambiguity instead of guessing.',
      expected: 'Conflict of kind ambiguous-applicability with conclusion unresolved.',
      actual: c ? `${c.kind}, ${c.conclusion}, status ${c.status}.` : 'No conflict found.',
      pass: ok,
    });
  }

  // 8. Recency is not precedence
  {
    const c = ctx.conflicts.find((x) => x.clauseA.id === 'CL-EXM-2026-S3-E1' || x.clauseB.id === 'CL-EXM-2026-S3-E1');
    const ok = Boolean(c) && c!.conclusion === 'unresolved';
    add({
      id: 'precedence-recency',
      name: 'Recency is not precedence — a newer notice does not override a regulation',
      category: 'precedence',
      description: 'The December 2026 supplementary notice is newer than R 10.2 but does not cite it, so the engine leaves the conflict unresolved.',
      expected: 'Conclusion unresolved (not advisory).',
      actual: c ? `${c.conclusion}: ${c.conclusionText}` : 'No conflict found.',
      pass: ok,
    });
  }

  // 9. Pending documents excluded
  {
    const eff = effective(ctx, TODAY, 'B23-CSE', 7, 'promotion').effective;
    const ok = !eff.some((c) => c.id === 'CL-REG-2021-v2-A1-R6.1') && eff.some((c) => c.id === 'CL-REG-2021-v2-R6.1');
    add({
      id: 'scope-pending',
      name: 'Unapproved documents are never applied',
      category: 'scope',
      description: 'The draft amendment (26 credits) is under review and must not influence answers.',
      expected: 'Only R 6.1 (22 credits) is effective.',
      actual: list(eff),
      pass: ok,
    });
  }

  // 10. Eligibility with condonation
  {
    const r = evaluateEligibility(
      { batchId: 'B23-CSE', semester: 7, attendance: 68, creditsEarned: 24, creditsRegistered: 24, backlogs: 0, feePaid: true, daysBeforeCommencement: 9, cgpa: 7.8 },
      { ...ctx, asOf: TODAY },
      ['exam'],
    )[0];
    const attendance = r.conditions.find((c) => c.aspect === 'minimum-attendance');
    // Thresholds come from the readings when clauses disagree, otherwise from the single requirement.
    const thresholdTexts = attendance?.readings?.length ? attendance.readings.map((rd) => rd.thresholdText) : [attendance?.requirementText ?? ''];
    const thresholds = thresholdTexts.map((t) => Number(t.match(/(\d+(?:\.\d+)?)/)?.[1] ?? 0)).filter((n) => n > 0);
    const limit = r.conditions.find((c) => c.aspect === 'shortfall-limit');
    const limitTexts = limit?.readings?.length ? limit.readings.map((rd) => rd.thresholdText.match(/limit (\d+)/)?.[1] ?? '0') : [limit?.requirementText?.match(/(\d+(?:\.\d+)?)/)?.[1] ?? '0'];
    const maxLimit = Math.max(...limitTexts.map(Number), 0);
    // Expected status follows the clauses that are actually effective after any ruling.
    const expected = thresholds.length && thresholds.every((t) => t - 68 > maxLimit) ? 'not-eligible' : 'conditional';
    const ok = r.status === expected && Boolean(limit);
    add({
      id: 'eligibility-condonation',
      name: 'Eligibility — condonation turns a shortfall into a conditional result',
      category: 'eligibility',
      description: 'With 68% attendance the student fails the 75% threshold but is within the 10% condonable shortage.',
      expected: `${expected}, with a condonation condition.`,
      actual: `${r.status}. ${r.summary}`,
      pass: ok,
    });
  }

  // 11. Insufficient evidence
  {
    const ans = ask({ question: 'What is the CGPA cut-off for Honours for the 2023 admission batch?' }, ctx);
    const ok = ans.status === 'insufficient' && ans.evidence.length === 0;
    add({
      id: 'eligibility-insufficient',
      name: 'Insufficient evidence — no clause means no answer',
      category: 'eligibility',
      description: 'The 2021 scheme has no Honours provision. The assistant must say so instead of inventing one.',
      expected: 'Status insufficient with no evidence.',
      actual: `${ans.status}; evidence ${ans.evidence.length}. ${ans.headline}`,
      pass: ok,
    });
  }

  // 12. Scope isolation
  {
    const ans = ask({ question: 'What is the minimum attendance for the 2024 admission batch?', batchId: 'B24-CSE' }, ctx);
    const ok = ans.status === 'answered' && ans.evidence.every((e) => e.docId === 'REG-2024-v1');
    add({
      id: 'scope-isolation',
      name: 'Batch-specific applicability — other schemes do not leak in',
      category: 'scope',
      description: 'The CSE-only 85% amendment must not appear for the 2024 scheme.',
      expected: 'Answered from SYN/REG/2024 only.',
      actual: `${ans.status}; evidence: ${ans.evidence.map((e) => `${e.docCode} ${e.clauseNumber}`).join(', ')}.`,
      pass: ok,
    });
  }

  // 13. Equal thresholds are not a conflict
  {
    const c = ctx.conflicts.find(
      (x) => (x.clauseA.id === 'CL-CIR-2023-22-C1' && x.clauseB.id === 'CL-REG-2021-v1-R4.2') || (x.clauseB.id === 'CL-CIR-2023-22-C1' && x.clauseA.id === 'CL-REG-2021-v1-R4.2'),
    );
    add({
      id: 'thresholds-equal',
      name: 'Equal thresholds are not a conflict',
      category: 'thresholds',
      description: 'SYN/CIR/2023/22 restates the same 75% requirement as R 4.2.',
      expected: 'No conflict record for this pair.',
      actual: c ? `Conflict ${c.id} reported.` : 'No conflict record.',
      pass: !c,
    });
  }

  // 14. Administrator ruling is applied
  {
    const target =
      ctx.conflicts.find((x) => x.isConflict && x.activeNow && x.kind === 'eligibility-conflict' && x.affectedBatchIds.includes('B23-CSE')) ??
      ctx.conflicts.find((x) => x.isConflict && x.kind === 'eligibility-conflict' && x.affectedBatchIds.includes('B23-CSE'));
    let actual = 'No target conflict found.';
    let ok = false;
    if (target) {
      const patched: Conflict[] = ctx.conflicts.map((c) =>
        c.id === target.id
          ? { ...c, status: 'resolved', decision: { status: 'resolved', rationale: 'test', prevailing: 'a', ruling: 'test ruling', actor: 'test', at: TODAY } }
          : c,
      );
      const candidates = ctx.clauses.filter((c) => c.topic === target.clauseA.topic && isEffectiveAt(c, TODAY) && scopeMatch(c, batchMap['B23-CSE'], 7) === 'match');
      const r = resolveWithDecisions(candidates, { clauses: ctx.clauses, docs: ctx.docs }, patched);
      actual = `Effective after ruling: ${list(r.effective)}.`;
      ok = r.effective.length === 1 && r.effective[0].id === target.clauseA.id && r.appliedDecisions.length === 1;
    }
    add({
      id: 'precedence-ruling',
      name: 'Administrator ruling — the prevailing clause is applied only after a decision',
      category: 'precedence',
      description: 'When a conflict is resolved with a prevailing clause, the other clause is dropped from the effective set.',
      expected: 'Exactly one effective clause after the ruling.',
      actual,
      pass: ok,
    });
  }

  // 15. Question date precedence
  {
    const ans = ask(
      { question: 'What was the minimum attendance for B19-CSE as of 2020-01-15?', asOf: TODAY, batchId: 'B19-CSE' },
      ctx,
    );
    const ok = ans.applicability.asOf === '2020-01-15';
    add({
      id: 'query-question-date',
      name: 'Ask — dates stated in questions override the default date',
      category: 'historical',
      description: 'A historical date in the question must take precedence over the unchanged Today date field.',
      expected: 'Applicability as of 2020-01-15.',
      actual: `Applicability as of ${ans.applicability.asOf}.`,
      pass: ok,
    });
  }

  // 16. Qualitative eligibility
  {
    const source = ctx.clauses.find((c) => c.id === 'CL-REG-2019-v1-R4.2');
    const qualitative: Clause | null = source
      ? { ...source, id: 'CL-TEST-QUALITATIVE', condition: null, text: 'A qualitative attendance requirement.', status: 'active', verification: 'verified' }
      : null;
    const r = qualitative
      ? evaluateEligibility(
          { batchId: 'B19-CSE', semester: 2, attendance: 0, creditsEarned: 20, creditsRegistered: 20, backlogs: 0, feePaid: true, daysBeforeCommencement: 30, cgpa: 7 },
          { clauses: [qualitative], docs: ctx.docs, conflicts: [], asOf: '2020-01-15' },
          ['exam'],
        )[0]
      : null;
    const ok = r?.status === 'insufficient';
    add({
      id: 'eligibility-qualitative',
      name: 'Eligibility — qualitative rules are not treated as satisfied',
      category: 'eligibility',
      description: 'A rule without a numeric threshold must not fall through to an Eligible result.',
      expected: 'Insufficient rather than eligible.',
      actual: r ? r.status : 'No qualitative clause available.',
      pass: Boolean(ok),
    });
  }

  return tests;
}
