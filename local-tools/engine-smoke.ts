import { CLAUSES } from '../src/data/clauses';
import { DOCUMENTS } from '../src/data/documents';
import { buildSeedAudit, buildSeedDecisions } from '../src/data/seed';
import { applyAmendmentWindows } from '../src/services/reasoning/precedence';
import { detectConflicts } from '../src/services/reasoning/conflictEngine';
import { runEngineTests } from '../src/services/reasoning/tests';
import { hashPassword, verifyPassword } from '../src/services/auth/password';

async function main() {
  const clauses = applyAmendmentWindows(CLAUSES, DOCUMENTS);
  const base = { clauses, docs: DOCUMENTS, decisions: {}, audit: [] };
  const initial = detectConflicts(base);
  const decisions = buildSeedDecisions(initial);
  const audit = buildSeedAudit(initial);
  const conflicts = detectConflicts({ ...base, decisions, audit });
  console.log(`Baseline runtime: ${DOCUMENTS.length} documents, ${CLAUSES.length} clauses, ${conflicts.filter(c => c.isConflict).length} detected conflicts, ${Object.keys(decisions).length} seed decisions, ${audit.length} audit entries.`);
  const tests = runEngineTests({ clauses, docs: DOCUMENTS, conflicts });
  for (const t of tests) {
    console.log(`${t.pass ? 'PASS' : 'FAIL'} ${t.name}`);
    if (!t.pass) console.log(`  Expected: ${t.expected}\n  Actual: ${t.actual}`);
  }
  const password = 'Demo@RuleTime2026';
  const { hash, salt, iterations } = await hashPassword(password);
  const authPass = await verifyPassword(password, salt, hash, iterations) && !(await verifyPassword('incorrect', salt, hash, iterations));
  console.log(`${authPass ? 'PASS' : 'FAIL'} Password hashing and verification`);
  const passed = tests.filter(t => t.pass).length + Number(authPass);
  console.log(`${passed}/${tests.length + 1} checks passed.`);
  if (passed !== tests.length + 1) throw new Error('Smoke test failure');
}
void main();
