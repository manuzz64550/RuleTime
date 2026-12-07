const fs = require('node:fs');
const path = require('node:path');
const ts = require('typescript');

const root = path.join(__dirname, '..');
const dataDir = path.join(root, 'sample-datasets');
require.extensions['.ts'] = (module, filename) => {
  const source = fs.readFileSync(filename, 'utf8');
  const output = ts.transpileModule(source, {
    compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2020 },
  }).outputText;
  module._compile(output, filename);
};

const documents = require(path.join(root, 'src', 'data', 'documents.ts')).DOCUMENTS;
const clauses = require(path.join(root, 'src', 'data', 'clauses.ts')).CLAUSES;
const schemes = require(path.join(root, 'src', 'data', 'schemes.ts'));
const cohort = require(path.join(root, 'src', 'data', 'cohort.ts')).COHORT;
const seed = require(path.join(root, 'src', 'data', 'seed.ts'));
const read = (file) => JSON.parse(fs.readFileSync(path.join(dataDir, file), 'utf8'));
const fail = (message) => {
  throw new Error(message);
};
const check = (condition, message) => {
  if (!condition) fail(message);
};
const supplementalDocs = read('documents.json');
const supplementalClauses = read('clauses.json');
const profiles = read('student-profiles.json');
const bundle = read('supplemental-bundle.json');
const scenarios = {
  conflicts: read('conflict-scenarios.json'),
  questions: read('question-answer-cases.json'),
  eligibility: read('eligibility-scenarios.json'),
  amendments: read('amendment-history.json'),
  resolutions: read('administrative-resolution-scenarios.json'),
  comparisons: read('comparison-scenarios.json'),
};
const allDocs = [...documents, ...supplementalDocs];
const allClauses = [...clauses, ...supplementalClauses];
const docIds = new Set(allDocs.map((doc) => doc.id));
const clauseIds = new Set(allClauses.map((clause) => clause.id));
const schemeIds = new Set(schemes.SCHEMES.map((scheme) => scheme.id));
const batchIds = new Set(schemes.BATCHES.map((batch) => batch.id));
const assertUnique = (items, label) => check(new Set(items.map((item) => item.id)).size === items.length, `${label} contains duplicate IDs.`);

assertUnique(allDocs, 'Combined documents');
assertUnique(allClauses, 'Combined clauses');
assertUnique(profiles, 'Supplemental profiles');
check(documents.length === 23 && clauses.length === 57, `Baseline count mismatch: ${documents.length} docs, ${clauses.length} clauses.`);
check(schemes.SCHEMES.length === 3 && schemes.BATCHES.length === 12, 'Baseline scheme or batch count mismatch.');
check(cohort.length === 320, `Baseline cohort count mismatch: ${cohort.length}.`);
check(seed.USERS.length === 6 && seed.SEED_BOOKMARKS.length === 3 && seed.SEED_NOTIFICATIONS.length === 5 && seed.SEED_CLARIFICATIONS.length === 1, 'Baseline seed records changed unexpectedly.');
check(supplementalDocs.length === 30 && supplementalClauses.length === 150 && profiles.length === 500, 'Supplemental main dataset counts are incorrect.');
check(bundle.format === 'ruletime-supplemental-v1' && bundle.documents.length === 30 && bundle.clauses.length === 150 && bundle.cohort.length === 500, 'Import bundle does not match the dataset files.');
check(scenarios.conflicts.length === 25 && scenarios.questions.length === 50 && scenarios.eligibility.length === 30, 'Conflict, question, or eligibility fixture count mismatch.');
check(scenarios.amendments.length === 15 && scenarios.resolutions.length === 10 && scenarios.comparisons.length === 10, 'Amendment, resolution, or comparison fixture count mismatch.');

for (const doc of allDocs) {
  check(doc.schemeIds.every((id) => schemeIds.has(id)), `Document ${doc.id} has an unknown scheme.`);
  check((doc.batchIds ?? []).every((id) => batchIds.has(id)), `Document ${doc.id} has an unknown batch.`);
  for (const id of [...doc.amends, ...doc.amendedBy, ...doc.supersedes, ...doc.references]) check(docIds.has(id), `Document ${doc.id} has a broken document reference to ${id}.`);
}
for (const clause of allClauses) {
  check(docIds.has(clause.docId), `Clause ${clause.id} refers to missing document ${clause.docId}.`);
  check(clause.scope.schemes.every((id) => schemeIds.has(id)), `Clause ${clause.id} has an unknown scheme.`);
  check((clause.scope.batches ?? []).every((id) => batchIds.has(id)), `Clause ${clause.id} has an unknown batch.`);
  for (const id of [...clause.references, ...clause.exempts, ...clause.dependsOn, clause.amends, clause.supersedes].filter(Boolean)) {
    check(clauseIds.has(id), `Clause ${clause.id} has a broken clause reference to ${id}.`);
  }
}
for (const profile of profiles) check(batchIds.has(profile.batchId), `Profile ${profile.id} has unknown batch ${profile.batchId}.`);
for (const scenario of [...scenarios.conflicts, ...scenarios.questions, ...scenarios.eligibility]) {
  for (const id of scenario.sourceClauseIds ?? scenario.expectedEvidenceClauseIds ?? []) check(clauseIds.has(id), `${scenario.id} refers to missing clause ${id}.`);
}
for (const item of scenarios.amendments) {
  check(docIds.has(item.baseDocumentId) && docIds.has(item.amendmentDocumentId), `${item.id} refers to a missing document.`);
  check(item.sourceClauseIds.every((id) => clauseIds.has(id)), `${item.id} refers to a missing clause.`);
}
for (const item of scenarios.resolutions) check(scenarios.conflicts.some((scenario) => scenario.id === item.conflictScenarioId), `${item.id} refers to a missing conflict scenario.`);
for (const item of scenarios.comparisons) check(docIds.has(item.leftDocumentId) && docIds.has(item.rightDocumentId), `${item.id} refers to a missing comparison document.`);

const assetDir = path.join(dataDir, 'documents');
const assets = fs.readdirSync(assetDir);
const pdfs = assets.filter((name) => name.endsWith('.pdf'));
const texts = assets.filter((name) => name.endsWith('.txt'));
const markdown = assets.filter((name) => name.endsWith('.md'));
check(texts.length === 30 && markdown.length === 30 && pdfs.length >= 10, 'Expected 30 TXT, 30 Markdown, and at least 10 PDF assets.');
for (const name of [...texts, ...markdown]) {
  const content = fs.readFileSync(path.join(assetDir, name), 'utf8');
  check(content.includes('SYNTHETIC DEMONSTRATION DATA — NOT AN OFFICIAL UNIVERSITY REGULATION.'), `${name} is missing the synthetic-data disclaimer.`);
}
for (const name of pdfs) {
  const bytes = fs.readFileSync(path.join(assetDir, name));
  check(bytes.subarray(0, 8).toString('ascii').startsWith('%PDF-1.'), `${name} is not a PDF.`);
  check(bytes.includes(Buffer.from('SYNTHETIC DEMONSTRATION DATA ', 'ascii')) && bytes.includes(0x97), `${name} is missing its WinAnsi synthetic-data disclaimer.`);
}
check(fs.existsSync(path.join(root, 'public', 'samples', 'SYN-CIR-2027-01.pdf')), 'Original public sample PDF is missing.');
for (const name of ['empty.txt', 'corrupt.pdf', 'no-extractable-text.pdf', 'unsupported.docx']) {
  check(fs.existsSync(path.join(dataDir, 'test-inputs', name)), `Missing ingestion test fixture ${name}.`);
}

console.log(`PASS baseline preserved: ${documents.length} documents, ${clauses.length} clauses, ${schemes.SCHEMES.length} schemes, ${schemes.BATCHES.length} batches, ${cohort.length} cohort profiles`);
console.log(`PASS seed records preserved: ${seed.USERS.length} users, ${seed.SEED_BOOKMARKS.length} bookmarks, ${seed.SEED_NOTIFICATIONS.length} notifications, ${seed.SEED_CLARIFICATIONS.length} clarifications`);
console.log(`PASS supplemental references: ${supplementalDocs.length} docs, ${supplementalClauses.length} clauses, ${profiles.length} profiles; all IDs and links unique/valid`);
console.log(`PASS scenario fixtures: ${scenarios.conflicts.length} conflicts, ${scenarios.questions.length} questions, ${scenarios.eligibility.length} eligibility, ${scenarios.amendments.length} amendments, ${scenarios.resolutions.length} resolutions, ${scenarios.comparisons.length} comparisons`);
console.log(`PASS document assets: ${pdfs.length} PDF, ${texts.length} TXT, ${markdown.length} Markdown`);
