const fs = require('node:fs');
const path = require('node:path');

const ROOT = path.join(__dirname, '..');
const OUT = path.join(ROOT, 'sample-datasets');
const SEED = 0x52554c45;
const DISCLAIMER = 'SYNTHETIC DEMONSTRATION DATA — NOT AN OFFICIAL UNIVERSITY REGULATION.';
const BATCH_IDS = ['B19-CSE', 'B20-CSE', 'B20-ECE', 'B21-CSE', 'B22-CSE', 'B22-ECE', 'B23-CSE', 'B23-ECE', 'B24-CSE', 'B24-ECE', 'B25-CSE', 'B26-CSE'];
const BRANCHES = ['CSE', 'ECE', 'ME', 'EEE', 'CE'];
const TOPICS = [
  { topic: 'attendance', aspect: 'minimum-attendance', title: 'Minimum course attendance', metric: 'attendance_pct', unit: '%', base: 75, step: 5, operator: '>=' },
  { topic: 'condonation', aspect: 'shortfall-limit', title: 'Attendance condonation limit', metric: 'condonation_pct', unit: '%', base: 10, step: 5, operator: '<=' },
  { topic: 'registration', aspect: 'timing', title: 'Semester registration cut-off', metric: 'days_before_commencement', unit: 'days', base: 7, step: 3, operator: '>=' },
  { topic: 'promotion', aspect: 'credit-requirement', title: 'Credits required for promotion', metric: 'credits_earned', unit: 'credits', base: 22, step: 4, operator: '>=' },
  { topic: 'backlogs', aspect: 'registration-limit', title: 'Outstanding backlog limit', metric: 'backlog_count', unit: 'backlogs', base: 5, step: 1, operator: '<=' },
  { topic: 'supplementary', aspect: 'eligibility', title: 'Supplementary examination eligibility', metric: 'backlog_count', unit: 'backlogs', base: 4, step: 1, operator: '<=' },
  { topic: 'revaluation', aspect: 'application-window', title: 'Revaluation application window', metric: 'days_window', unit: 'days', base: 7, step: 3, operator: '<=' },
  { topic: 'exam-schedule', aspect: 'registration-window', title: 'Examination registration window', metric: 'days_window', unit: 'days', base: 14, step: 7, operator: '<=' },
  { topic: 'honours', aspect: 'cgpa-cutoff', title: 'Honours CGPA threshold', metric: 'cgpa', unit: 'CGPA', base: 7.5, step: 0.5, operator: '>=' },
  { topic: 'internship', aspect: 'duration', title: 'Internship duration', metric: 'internship_weeks', unit: 'weeks', base: 8, step: 4, operator: '>=' },
  { topic: 'amendment-power', aspect: 'delegation', title: 'Delegated amendment authority', metric: null, unit: '', base: 0, step: 0, operator: null },
];
const FIRST_NAMES = ['Aarav', 'Aditi', 'Anaya', 'Arjun', 'Diya', 'Ishaan', 'Kavya', 'Mira', 'Neel', 'Riya', 'Sana', 'Vihaan'];
const LAST_NAMES = ['Nair', 'Menon', 'Joseph', 'Pillai', 'Das', 'Kumar', 'Thomas', 'Rajan', 'Varma', 'Shah'];

function random(seed) {
  let state = seed >>> 0;
  return () => {
    state += 0x6d2b79f5;
    let t = state;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function date(year, month, day) {
  return `${year}-${String(month).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
}

function makeDocument(index, isAmendment, parent) {
  const batchId = parent?.batchIds?.[0] ?? BATCH_IDS[index % BATCH_IDS.length];
  const admissionYear = Number(`20${batchId.slice(1, 3)}`);
  const schemeId = parent?.schemeIds[0] ?? (admissionYear <= 2020 ? 'SCHEME-2019' : admissionYear <= 2023 ? 'SCHEME-2021' : 'SCHEME-2024');
  const year = parent ? Number(parent.effectiveStart.slice(0, 4)) + 1 : 2020 + (index % 7);
  const statusCycle = ['active', 'active', 'active', 'superseded', 'under-review', 'pending-verification', 'rejected'];
  const status = statusCycle[index % statusCycle.length];
  const authority = isAmendment ? (index % 2 ? 'Board of Studies' : 'Academic Council') : 'University Senate';
  const pubDate = date(year, 1 + (index % 12), 1 + ((index * 3) % 25));
  const effectiveStart = date(year, 7, 1);
  const effectiveEnd = status === 'superseded' ? date(year + 2, 6, 30) : null;
  const kind = isAmendment ? 'amendment' : 'regulation';
  const id = `SYN-X-${isAmendment ? 'AM' : 'REG'}-${String(index + 1).padStart(2, '0')}`;
  const code = `SYN/X/${isAmendment ? 'AM' : 'REG'}/${String(index + 1).padStart(2, '0')}`;
  const title = `${isAmendment ? 'Amendment' : 'Demonstration Regulation'} ${String(index + 1).padStart(2, '0')} — ${schemeId.replace('SCHEME-', 'Scheme ')}`;
  const doc = {
    id, code, title, type: kind, authority,
    authorityRank: authority === 'University Senate' ? 5 : authority === 'Academic Council' ? 4 : 2,
    schemeIds: [schemeId], batchIds: [batchId],
    publicationDate: pubDate, effectiveStart, effectiveEnd, status, version: isAmendment ? '1.1' : '1.0',
    pages: 1, fileSize: '4 KB', summary: `${DISCLAIMER} ${title} contains fictional academic thresholds for software demonstrations only.`,
    uploadedBy: 'Synthetic dataset generator',
    ...(status === 'active' ? { verifiedBy: 'Synthetic dataset verifier', verifiedAt: pubDate } : {}),
    supersedes: [], amends: parent ? [parent.id] : [], amendedBy: [], references: parent ? [parent.id] : [],
    versions: [{ version: isAmendment ? '1.1' : '1.0', date: pubDate, note: 'Generated synthetic demonstration version', status }],
    origin: 'seed', fileName: `${id}.pdf`,
    tags: ['synthetic', 'supplemental', schemeId],
  };
  return doc;
}

function makeClause(doc, position, baseClause, index) {
  const template = position === 4 ? TOPICS.find((item) => item.topic === 'amendment-power') : TOPICS[(index * 5 + position * 3) % TOPICS.length];
  const amendsBase = Boolean(baseClause && template.topic !== 'amendment-power');
  const batchBranch = doc.batchIds?.[0]?.split('-').pop();
  const branch = BRANCHES.includes(batchBranch) ? batchBranch : BRANCHES[index % BRANCHES.length];
  const delta = (index % 3) * template.step;
  const value = Number((template.base + delta + (baseClause ? template.step : 0)).toFixed(2));
  const hasCondition = Boolean(template.metric);
  const topicLabel = template.title;
  const qualifier = doc.batchIds?.[0] ?? doc.schemeIds[0];
  const statement = hasCondition
    ? `${topicLabel} for ${qualifier} must satisfy ${template.metric === 'cgpa' ? value.toFixed(1) : value} ${template.unit}. ${DISCLAIMER}`
    : `The ${doc.authority} may adopt prospective changes after documented review for ${qualifier}. ${DISCLAIMER}`;
  const id = `CL-${doc.id}-${String(position + 1).padStart(2, '0')}`;
  const number = `${doc.type === 'amendment' ? 'A' : 'R'} ${position + 1}.${(index % 9) + 1}`;
  const delegated = template.topic === 'amendment-power';
  const clause = {
    id, docId: doc.id, number, title: topicLabel, page: 1, text: statement,
    topic: template.topic, aspect: template.aspect, stance: template.topic === 'condonation' || delegated ? 'permissive' : 'mandatory',
    scope: { schemes: doc.schemeIds, batches: doc.batchIds, branches: [branch] },
    condition: hasCondition ? { metric: template.metric, operator: template.operator, value, unit: template.unit } : null,
    publicationDate: doc.publicationDate, effectiveStart: doc.effectiveStart, effectiveEnd: doc.effectiveEnd,
    exceptions: [], references: amendsBase ? [baseClause.id] : [], exempts: [], dependsOn: [],
    ...(amendsBase ? { amends: baseClause.id } : {}),
    ...(delegated ? { delegatesTo: ['Academic Council'] } : {}),
    status: doc.status === 'pending-verification' || doc.status === 'under-review' || doc.status === 'rejected' ? 'pending' : 'active',
    verification: doc.status === 'active' ? 'verified' : 'unverified',
    verificationNote: 'Generated synthetic demonstration rule; not an official regulation.',
    origin: 'seed',
  };
  return clause;
}

function generateRegulations() {
  const docs = [];
  const clauses = [];
  const textAssets = [];
  for (let pair = 0; pair < 15; pair++) {
    const baseIndex = pair;
    const baseDoc = makeDocument(baseIndex, false, null);
    const baseClauses = Array.from({ length: 5 }, (_, position) => makeClause(baseDoc, position, null, baseIndex));
    docs.push(baseDoc);
    clauses.push(...baseClauses);

    const amendmentIndex = pair + 15;
    const amendmentDoc = makeDocument(amendmentIndex, true, baseDoc);
    const amendmentClauses = Array.from({ length: 5 }, (_, position) => makeClause(amendmentDoc, position, baseClauses[position], amendmentIndex));
    baseDoc.amendedBy.push(amendmentDoc.id);
    docs.push(amendmentDoc);
    clauses.push(...amendmentClauses);
  }
  for (let i = 0; i < docs.length; i++) {
    const doc = docs[i];
    const docClauses = clauses.filter((c) => c.docId === doc.id);
    const body = [
      DISCLAIMER,
      doc.code,
      doc.title,
      `Publication date: ${doc.publicationDate}`,
      `Effective from: ${doc.effectiveStart}${doc.effectiveEnd ? ` through ${doc.effectiveEnd}` : ''}`,
      `Authority: ${doc.authority}`,
      '',
      ...docClauses.flatMap((c) => [`${c.number} — ${c.title}`, c.text, '']),
    ].join('\n');
    textAssets.push({ doc, clauses: docClauses, body });
  }
  return { docs, clauses, textAssets };
}

function generateProfiles() {
  const rand = random(SEED);
  const profiles = [];
  const attendanceBoundaries = [68, 74, 75, 78, 84, 85, 90];
  for (let i = 0; i < 500; i++) {
    const batchId = BATCH_IDS[i % BATCH_IDS.length];
    profiles.push({
      id: `EXT-STU-${String(i + 1).padStart(4, '0')}`,
      name: `${FIRST_NAMES[Math.floor(rand() * FIRST_NAMES.length)]} ${LAST_NAMES[Math.floor(rand() * LAST_NAMES.length)]}`,
      batchId, semester: 1 + Math.floor(rand() * 8),
      attendance: attendanceBoundaries[i % attendanceBoundaries.length],
      creditsEarned: 12 + Math.floor(rand() * 17),
      creditsRegistered: 15 + Math.floor(rand() * 16),
      backlogs: Math.floor(rand() * 7),
      feePaid: rand() >= 0.12,
      daysBeforeCommencement: -3 + Math.floor(rand() * 19),
      cgpa: Number((5 + rand() * 5).toFixed(2)),
    });
  }
  return profiles;
}

function makeScenarios(regulations) {
  const clauses = regulations.clauses;
  const byTopic = (topic) => clauses.filter((c) => c.topic === topic);
  const conflicts = [];
  const conflictPairs = [
    ['attendance', '75% vs 85% attendance thresholds'],
    ['promotion', '22 vs 26 earned-credit promotion threshold'],
    ['registration', '7-day vs 10-day registration deadline'],
    ['revaluation', '7-day vs 10-day revaluation window'],
    ['supplementary', 'Different supplementary eligibility limits'],
    ['attendance', 'Overlapping effective windows'],
    ['registration', 'University Senate versus Board of Studies authority'],
    ['promotion', 'Batch applicability omitted from a draft'],
    ['attendance', 'Amendment supersedes a base threshold'],
    ['condonation', 'Transitional exception within defined semesters'],
    ['attendance', 'Equal thresholds should not be classified as conflict'],
    ['backlogs', 'Backlog limit diverges by scheme'],
    ['exam-schedule', 'Overlapping examination registration notices'],
    ['honours', 'CGPA threshold differs for scheme scope'],
    ['internship', 'Internship length differs between clauses'],
    ['registration', 'Future-effective circular overlaps active rule'],
    ['revaluation', 'Expired circular is outside its validity window'],
    ['attendance', 'Unverified threshold must not affect reasoning'],
    ['promotion', 'Draft amendment is excluded until approval'],
    ['supplementary', 'Conflicting examination eligibility provisions'],
    ['attendance', 'Ambiguous branch applicability'],
    ['condonation', 'Permissive exception versus mandatory threshold'],
    ['backlogs', 'Invalid lower-authority amendment'],
    ['exam-schedule', 'Different authority levels for same dates'],
    ['promotion', 'Transition rule ends at batch-specific date'],
  ];
  conflictPairs.forEach(([topic, label], i) => {
    const items = byTopic(topic);
    const a = items[(i * 2) % items.length];
    const b = items[(i * 2 + 1) % items.length];
    conflicts.push({
      id: `SCEN-CONFLICT-${String(i + 1).padStart(2, '0')}`, title: label, topic,
      sourceClauseIds: [a.id, b.id], batchId: BATCH_IDS[i % BATCH_IDS.length],
      asOf: date(2024 + (i % 3), 7, 1),
      expectedReview: 'Run the actual conflict engine against the loaded clauses; this scenario is not a pre-populated conflict result.',
    });
  });

  const questions = [];
  const prompts = [
    ['attendance', 'What is the minimum attendance requirement for {batch}?'],
    ['attendance', 'Which attendance rule applies to {batch} as of 2025-06-01?'],
    ['condonation', 'Can attendance shortage be condoned for {batch}?'],
    ['registration', 'How many days before commencement must {batch} register?'],
    ['promotion', 'What credit threshold applies for promotion in {batch}?'],
    ['backlogs', 'How many outstanding backlogs are allowed for {batch}?'],
    ['supplementary', 'Who may apply for supplementary examinations in {batch}?'],
    ['revaluation', 'What is the revaluation application window for {batch}?'],
    ['exam-schedule', 'How long is the exam registration window for {batch}?'],
    ['honours', 'What CGPA is required for honours in {batch}?'],
    ['internship', 'What internship duration is required for {batch}?'],
    ['amendment-power', 'Which authority can amend the rules for {batch}?'],
    ['attendance', 'What attendance rule applied to {batch} on 2020-01-15?'],
    ['promotion', 'Does an unapproved amendment alter the promotion rule for {batch}?'],
    ['registration', 'Which document establishes the registration deadline for {batch}?'],
    ['attendance', 'Why might two attendance thresholds apply to {batch}?'],
    ['revaluation', 'Does an expired notice change revaluation eligibility for {batch}?'],
    ['backlogs', 'What backlog limit applies to {batch} under the active scheme?'],
    ['supplementary', 'Is the supplementary rule batch-specific for {batch}?'],
    ['honours', 'Is there evidence for an honours CGPA requirement for {batch}?'],
  ];
  for (let i = 0; i < 50; i++) {
    const [topic, template] = prompts[i % prompts.length];
    const batchId = BATCH_IDS[(i * 7) % BATCH_IDS.length];
    const candidates = byTopic(topic);
    questions.push({
      id: `QA-${String(i + 1).padStart(2, '0')}`,
      question: template.replaceAll('{batch}', batchId),
      topic, batchId, asOf: i % 4 === 0 ? '2020-01-15' : i % 4 === 1 ? '2020-06-01' : '2026-12-02',
      expectedEvidenceClauseIds: [candidates[i % candidates.length].id],
      expectedEvidence: 'Verify against the answer evidence returned by the existing rule-based engine; never treat this fixture as a precomputed legal answer.',
    });
  }

  const attendance = byTopic('attendance');
  const eligibility = Array.from({ length: 30 }, (_, i) => ({
    id: `ELIG-${String(i + 1).padStart(2, '0')}`,
    profileId: `EXT-STU-${String(i + 1).padStart(4, '0')}`,
    batchId: BATCH_IDS[i % BATCH_IDS.length],
    attendance: [68, 74, 75, 78, 84, 85, 90][i % 7],
    creditsEarned: 16 + (i % 13), creditsRegistered: 18 + (i % 12),
    backlogs: i % 7, feePaid: i % 5 !== 0, daysBeforeCommencement: i % 12,
    cgpa: Number((5 + (i % 51) / 10).toFixed(1)), checks: ['exam', 'registration', 'promotion'],
    expectedEvidenceClauseIds: [attendance[i % attendance.length].id],
    expectedStatus: 'compute-from-active-clauses',
  }));
  const amendments = Array.from({ length: 15 }, (_, i) => {
    const base = regulations.docs[i * 2];
    const amendment = regulations.docs[i * 2 + 1];
    return {
      id: `AMEND-HIST-${String(i + 1).padStart(2, '0')}`, baseDocumentId: base.id,
      amendmentDocumentId: amendment.id, validFrom: amendment.effectiveStart,
      validTo: amendment.effectiveEnd, relationship: 'amends',
      authorityReview: i % 2 === 0 ? 'delegated-authority-scenario' : 'lower-authority-review-required',
      sourceClauseIds: regulations.clauses.filter((c) => c.docId === amendment.id).map((c) => c.id),
    };
  });
  const resolutions = Array.from({ length: 10 }, (_, i) => ({
    id: `ADMIN-RES-${String(i + 1).padStart(2, '0')}`,
    conflictScenarioId: conflicts[i].id,
    action: ['acknowledged', 'resolved', 'rejected', 'ambiguous', 'date-split'][i % 5],
    roleRequired: 'administrator',
    rationale: `Synthetic review exercise ${i + 1}; apply only through the authorized application workflow.`,
  }));
  const comparisons = Array.from({ length: 10 }, (_, i) => ({
    id: `COMPARE-${String(i + 1).padStart(2, '0')}`,
    leftDocumentId: regulations.docs[i * 2].id,
    rightDocumentId: regulations.docs[i * 2 + 1].id,
    expectedRelation: 'amendment',
    expectedChangedClauses: 5,
  }));
  return { conflicts, questions, eligibility, amendments, resolutions, comparisons };
}

function csvEscape(value) {
  const text = value == null ? '' : typeof value === 'object' ? JSON.stringify(value) : String(value);
  return `"${text.replaceAll('"', '""')}"`;
}

function pdfEscape(value) {
  return value.replaceAll('\\', '\\\\').replaceAll('(', '\\(').replaceAll(')', '\\)');
}

function makePdf(text) {
  const toWinAnsi = (value) => value.replaceAll('—', '\x97').replaceAll('–', '\x96').replaceAll('·', '\xb7');
  const lines = text.split(/\r?\n/).flatMap((line) => {
    const parts = [];
    for (let i = 0; i < line.length; i += 90) parts.push(line.slice(i, i + 90));
    return parts.length ? parts : [' '];
  }).slice(0, 52);
  const commands = ['BT', '/F1 9 Tf', '50 760 Td', '13 TL', ...lines.flatMap((line, i) => [i ? 'T*' : '', `(${pdfEscape(toWinAnsi(line))}) Tj`]).filter(Boolean), 'ET'].join('\n');
  const objects = [
    '<< /Type /Catalog /Pages 2 0 R >>',
    '<< /Type /Pages /Kids [3 0 R] /Count 1 >>',
    '<< /Type /Page /Parent 2 0 R /MediaBox [0 0 612 792] /Resources << /Font << /F1 5 0 R >> >> /Contents 4 0 R >>',
    `<< /Length ${Buffer.byteLength(commands, 'latin1')} >>\nstream\n${commands}\nendstream`,
    '<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>',
  ];
  let pdf = '%PDF-1.4\n';
  const offsets = [0];
  for (let i = 0; i < objects.length; i++) {
    offsets.push(Buffer.byteLength(pdf, 'latin1'));
    pdf += `${i + 1} 0 obj\n${objects[i]}\nendobj\n`;
  }
  const xrefOffset = Buffer.byteLength(pdf, 'latin1');
  pdf += `xref\n0 ${objects.length + 1}\n0000000000 65535 f \n`;
  for (const offset of offsets.slice(1)) pdf += `${String(offset).padStart(10, '0')} 00000 n \n`;
  pdf += `trailer\n<< /Size ${objects.length + 1} /Root 1 0 R >>\nstartxref\n${xrefOffset}\n%%EOF\n`;
  return Buffer.from(pdf, 'latin1');
}

function writeJson(file, data) {
  fs.writeFileSync(path.join(OUT, file), `${JSON.stringify(data, null, 2)}\n`, 'utf8');
}

function main() {
  fs.mkdirSync(path.join(OUT, 'documents'), { recursive: true });
  const regulations = generateRegulations();
  const profiles = generateProfiles();
  const scenarios = makeScenarios(regulations);
  const bundle = {
    format: 'ruletime-supplemental-v1',
    seed: SEED,
    disclaimer: DISCLAIMER,
    documents: regulations.docs,
    clauses: regulations.clauses,
    cohort: profiles,
  };
  writeJson('documents.json', regulations.docs);
  writeJson('clauses.json', regulations.clauses);
  writeJson('student-profiles.json', profiles);
  writeJson('conflict-scenarios.json', scenarios.conflicts);
  writeJson('question-answer-cases.json', scenarios.questions);
  writeJson('eligibility-scenarios.json', scenarios.eligibility);
  writeJson('amendment-history.json', scenarios.amendments);
  writeJson('administrative-resolution-scenarios.json', scenarios.resolutions);
  writeJson('comparison-scenarios.json', scenarios.comparisons);
  writeJson('supplemental-bundle.json', bundle);
  fs.writeFileSync(path.join(OUT, 'student-profiles.csv'), `${['id', 'name', 'batchId', 'semester', 'attendance', 'creditsEarned', 'creditsRegistered', 'backlogs', 'feePaid', 'daysBeforeCommencement', 'cgpa'].join(',')}\n${profiles.map((p) => [p.id, p.name, p.batchId, p.semester, p.attendance, p.creditsEarned, p.creditsRegistered, p.backlogs, p.feePaid, p.daysBeforeCommencement, p.cgpa].map(csvEscape).join(',')).join('\n')}\n`, 'utf8');

  regulations.textAssets.forEach(({ doc, body }, i) => {
    const number = String(i + 1).padStart(2, '0');
    const base = path.join(OUT, 'documents', `SYN-X-${number}`);
    fs.writeFileSync(`${base}.txt`, body, 'utf8');
    fs.writeFileSync(`${base}.md`, `# ${doc.title}\n\n> ${DISCLAIMER}\n\n${body.split('\n').slice(1).join('\n')}`, 'utf8');
    if (i < 10) fs.writeFileSync(`${base}.pdf`, makePdf(body));
  });
  const testInputDir = path.join(OUT, 'test-inputs');
  fs.mkdirSync(testInputDir, { recursive: true });
  fs.writeFileSync(path.join(testInputDir, 'empty.txt'), '', 'utf8');
  fs.writeFileSync(path.join(testInputDir, 'corrupt.pdf'), 'This is intentionally not a PDF file.', 'utf8');
  fs.writeFileSync(path.join(testInputDir, 'no-extractable-text.pdf'), makePdf(''));
  fs.writeFileSync(path.join(testInputDir, 'unsupported.docx'), 'Intentionally unsupported upload format test fixture.', 'utf8');
  const inventory = [
    DISCLAIMER,
    `Deterministic seed: ${SEED}`,
    'Generated counts:',
    `Documents: ${regulations.docs.length}`,
    `Clauses: ${regulations.clauses.length}`,
    `Synthetic profiles: ${profiles.length}`,
    `Conflict scenarios: ${scenarios.conflicts.length}`,
    `Question-answer fixtures: ${scenarios.questions.length}`,
    `Eligibility fixtures: ${scenarios.eligibility.length}`,
    `Amendment-history fixtures: ${scenarios.amendments.length}`,
    `Administrative-resolution fixtures: ${scenarios.resolutions.length}`,
    `Comparison fixtures: ${scenarios.comparisons.length}`,
    'The scenario files are test inputs, not precomputed engine results.',
    'test-inputs contains intentionally empty, malformed, textless-PDF and unsupported-format upload fixtures.',
    'Import supplemental-bundle.json using Settings > Data > Import state to merge safely into local demo state.',
  ].join('\n');
  fs.writeFileSync(path.join(OUT, 'README.txt'), `${inventory}\n`, 'utf8');
  console.log(inventory);
}

main();
