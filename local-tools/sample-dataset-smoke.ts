import { CLAUSES } from '../src/data/clauses';
import { COHORT } from '../src/data/cohort';
import { DOCUMENTS } from '../src/data/documents';
import { BATCHES, TODAY } from '../src/data/schemes';
import { buildSeedAudit, buildSeedDecisions } from '../src/data/seed';
import { ask } from '../src/services/reasoning/queryEngine';
import { evaluateEligibility } from '../src/services/reasoning/eligibility';
import { detectConflicts } from '../src/services/reasoning/conflictEngine';
import { compareDocuments } from '../src/services/reasoning/diff';
import { simulate } from '../src/services/reasoning/impact';
import { applyAmendmentWindows, validateAmendment } from '../src/services/reasoning/precedence';
import type { CheckType, CohortStudent, Clause, RegulationDocument } from '../src/types';
import supplemental from '../sample-datasets/supplemental-bundle.json';
import questionCases from '../sample-datasets/question-answer-cases.json';
import eligibilityCases from '../sample-datasets/eligibility-scenarios.json';
import amendmentCases from '../sample-datasets/amendment-history.json';
import comparisonCases from '../sample-datasets/comparison-scenarios.json';

type QuestionCase = (typeof questionCases)[number];
type EligibilityCase = (typeof eligibilityCases)[number];
type AmendmentCase = (typeof amendmentCases)[number];
type ComparisonCase = (typeof comparisonCases)[number];

function assert(condition: boolean, message: string): asserts condition {
  if (!condition) throw new Error(message);
}

function main() {
  const extraDocs = supplemental.documents as RegulationDocument[];
  const extraClauses = supplemental.clauses as Clause[];
  const extraCohort = supplemental.cohort as CohortStudent[];
  const docs = [...DOCUMENTS, ...extraDocs];
  const clauses = applyAmendmentWindows([...CLAUSES, ...extraClauses], docs);
  const initialConflicts = detectConflicts({ clauses, docs, decisions: {}, audit: [] });
  const decisions = buildSeedDecisions(initialConflicts);
  const audit = buildSeedAudit(initialConflicts);
  const conflicts = detectConflicts({ clauses, docs, decisions, audit, asOf: TODAY });
  const context = { clauses, docs, conflicts };

  const equalThresholdA = clauses.find((clause) => clause.id === 'CL-SYN-X-REG-03-02');
  const equalThresholdB = clauses.find((clause) => clause.id === 'CL-SYN-X-REG-15-04');
  assert(
    equalThresholdA?.topic === 'registration' &&
      equalThresholdB?.topic === 'registration' &&
      equalThresholdA.condition?.value === equalThresholdB.condition?.value &&
      !conflicts.some(
        (conflict) =>
          conflict.isConflict &&
          [conflict.clauseA.id, conflict.clauseB.id].includes(equalThresholdA.id) &&
          [conflict.clauseA.id, conflict.clauseB.id].includes(equalThresholdB.id),
      ),
    'Equal registration thresholds were incorrectly classified as a conflict.',
  );
  console.log('PASS equal thresholds remain non-conflicting in the actual detection engine');

  const questionResults = (questionCases as QuestionCase[]).map((test) =>
    ask({ question: test.question, batchId: test.batchId, asOf: test.asOf }, context),
  );
  assert(questionResults.length === 50, 'Expected 50 question cases to execute.');
  assert(questionResults.every((answer) => answer.trace.length > 0 && answer.confidence.score >= 0 && answer.confidence.score <= 100), 'A question result is missing a trace or has invalid confidence.');
  const knownClauseIds = new Set(clauses.map((clause) => clause.id));
  assert(questionResults.every((answer) => answer.evidence.every((item) => knownClauseIds.has(item.clauseId))), 'Question evidence contains a citation to an unknown clause.');
  console.log(`PASS executed ${questionResults.length} question cases with real engine results and valid evidence references`);

  const profileById = new Map(extraCohort.map((student) => [student.id, student]));
  const eligibilityResults = (eligibilityCases as EligibilityCase[]).map((test) => {
    const profile = profileById.get(test.profileId);
    assert(profile !== undefined, `Missing profile ${test.profileId} for ${test.id}.`);
    return evaluateEligibility(profile, { clauses, docs, conflicts, asOf: TODAY }, test.checks as CheckType[]);
  });
  assert(eligibilityResults.length === 30 && eligibilityResults.every((results) => results.length === 3), 'Eligibility scenarios did not run all three check types.');
  console.log(`PASS executed ${eligibilityResults.length} eligibility profiles across exam, registration, and promotion checks`);

  const docById = new Map(docs.map((doc) => [doc.id, doc]));
  const amendmentResults = (amendmentCases as AmendmentCase[]).map((test) => {
    const parentId = docById.get(test.amendmentDocumentId)?.amends[0];
    const source = clauses.find((clause) => clause.docId === test.amendmentDocumentId && clause.amends);
    const target = source?.amends ? clauses.find((clause) => clause.id === source.amends) : undefined;
    assert(parentId === test.baseDocumentId && source !== undefined && target !== undefined, `${test.id} has no resolvable amendment clause.`);
    return validateAmendment(source, target, { clauses, docs });
  });
  assert(amendmentResults.length === 15 && amendmentResults.some((result) => result.valid) && amendmentResults.some((result) => !result.valid), 'Amendment tests did not exercise both valid and invalid outcomes.');
  console.log(`PASS evaluated ${amendmentResults.length} amendment scenarios through the existing authority/date validator`);

  const comparisonResults = (comparisonCases as ComparisonCase[]).map((test) => {
    const left = docById.get(test.leftDocumentId);
    const right = docById.get(test.rightDocumentId);
    assert(left !== undefined && right !== undefined, `${test.id} is missing one comparison document.`);
    return compareDocuments(left, right, clauses);
  });
  assert(comparisonResults.length === 10 && comparisonResults.every((result) => result.rows.length > 0), 'Comparison scenarios produced empty comparison results.');
  console.log(`PASS ran ${comparisonResults.length} document comparisons through the existing diff algorithm`);

  const sampleCohort = [...COHORT.slice(0, 20), ...extraCohort.slice(0, 20)];
  const before = CLAUSES.find((clause) => clause.id === 'CL-REG-2021-v2-R4.2');
  assert(before !== undefined && before.condition?.metric === 'attendance_pct', 'Expected baseline attendance clause was not found.');
  const impact = simulate(
    [{ clauseId: before.id, changes: { condition: { ...before.condition, value: 85 } } }],
    { ...context, decisions, audit, asOf: TODAY, cohort: sampleCohort },
  );
  assert(impact.studentsEvaluated === sampleCohort.length && impact.patchedClauses.find((clause) => clause.id === before.id)?.condition?.value === 85, 'Impact simulation did not evaluate the combined sample cohort.');
  assert(CLAUSES.find((clause) => clause.id === before.id)?.condition?.value === 75, 'Impact simulation modified the approved source clause.');
  console.log(`PASS impact simulation evaluated ${impact.studentsEvaluated} baseline/supplemental profiles without mutating approved clauses`);

  const allStatuses = new Set(docs.map((doc) => doc.status));
  assert(allStatuses.has('active') && allStatuses.has('superseded') && allStatuses.has('under-review') && allStatuses.has('pending-verification') && allStatuses.has('rejected'), 'The merged dataset does not cover every document review state.');
  assert(extraCohort.length === 500 && BATCHES.length === 12, 'Supplemental cohort or baseline batch count mismatch.');
  console.log(`PASS detected ${conflicts.filter((conflict) => conflict.isConflict).length} engine-generated conflicts; no precomputed conflict result was imported`);
}

main();
