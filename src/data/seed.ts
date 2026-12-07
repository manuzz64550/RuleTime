import type {
  AppNotification,
  ClarificationRequest,
  AuditEntry,
  Bookmark,
  Conflict,
  ConflictDecision,
  Settings,
  StudentProfile,
  User,
} from '../types';

export const USERS: User[] = [
  {
    id: 'U-ADMIN-1',
    name: 'Dr. Ananya Menon',
    email: 'ananya.menon@ruletime.demo',
    role: 'administrator',
    department: 'Office of the Registrar',
    status: 'active',
    lastActive: '2026-12-02T09:12:00.000Z',
  },
  {
    id: 'U-FAC-1',
    name: 'Prof. Vivek Krishnan',
    email: 'vivek.krishnan@ruletime.demo',
    role: 'faculty',
    department: 'Department of Computer Science and Engineering',
    status: 'active',
    lastActive: '2026-12-01T16:40:00.000Z',
  },
  {
    id: 'U-STU-1',
    name: 'Ardra S. Nair',
    email: 'ardra.nair@ruletime.demo',
    role: 'student',
    department: 'B.Tech CSE · 2023 admission',
    status: 'active',
    lastActive: '2026-12-02T07:55:00.000Z',
    batchId: 'B23-CSE',
  },
  {
    id: 'U-FAC-2',
    name: 'Prof. Meera Joseph',
    email: 'meera.joseph@ruletime.demo',
    role: 'faculty',
    department: 'Department of Electronics and Communication',
    status: 'active',
    lastActive: '2026-11-28T11:20:00.000Z',
  },
  {
    id: 'U-ADMIN-2',
    name: 'Dr. R. Suresh',
    email: 'r.suresh@ruletime.demo',
    role: 'administrator',
    department: 'Controller of Examinations',
    status: 'active',
    lastActive: '2026-11-30T14:05:00.000Z',
  },
  {
    id: 'U-STU-2',
    name: 'Karthik V. Menon',
    email: 'karthik.menon@ruletime.demo',
    role: 'student',
    department: 'B.Tech CSE · 2024 admission',
    status: 'suspended',
    lastActive: '2026-10-14T09:00:00.000Z',
    batchId: 'B24-CSE',
  },
];

export const DEFAULT_PROFILE: StudentProfile = {
  batchId: 'B23-CSE',
  semester: 7,
  attendance: 78,
  creditsEarned: 21,
  creditsRegistered: 24,
  backlogs: 2,
  feePaid: true,
  daysBeforeCommencement: 9,
  cgpa: 7.8,
};

export const DEFAULT_SETTINGS: Settings = {
  theme: 'light',
  density: 'comfortable',
  motionPreference: 'system',
  defaultScheme: 'all',
  notifications: { conflict: true, amendment: true, review: true, batch: true, system: false },
  emailDigest: false,
  showConfidence: true,
  showTrace: true,
};

export const SEED_NOTIFICATIONS: AppNotification[] = [
  {
    id: 'N-1',
    title: 'Circular awaiting verification',
    body: 'SYN/CIR/2026/09 was uploaded by Prof. Vivek Krishnan. Its clause is unverified and is not used for reasoning.',
    category: 'review',
    at: '2026-11-18T10:15:00.000Z',
    read: false,
    link: '/administration',
  },
  {
    id: 'N-2',
    title: 'Unresolved conflict: attendance 75% vs 85%',
    body: 'SYN/REG/2021/V2 R 4.2 and SYN/REG/2021/A2 R 4.2 apply to CSE 2022 and 2023 batches at the same time.',
    category: 'conflict',
    at: '2026-11-20T08:30:00.000Z',
    read: false,
    link: '/conflicts',
  },
  {
    id: 'N-3',
    title: 'Draft amendment awaiting approval',
    body: 'SYN/REG/2021/V2/A1 proposes 26 promotion credits from 1 January 2027.',
    category: 'amendment',
    at: '2026-10-12T12:00:00.000Z',
    read: false,
    link: '/impact',
  },
  {
    id: 'N-4',
    title: 'Supplementary examination notice published',
    body: 'SYN/EXM/2026/SUPP excludes grade-improvement registrations, which conflicts with R 10.2.',
    category: 'batch',
    at: '2026-10-28T09:00:00.000Z',
    read: true,
    link: '/conflicts',
  },
  {
    id: 'N-5',
    title: 'Calendar conflict resolved',
    body: 'The Registrar confirmed that SYN/CAL/2026-27 governs from 1 July 2026.',
    category: 'conflict',
    at: '2026-07-02T15:20:00.000Z',
    read: true,
    link: '/conflicts',
  },
];

export const SEED_BOOKMARKS: Bookmark[] = [
  {
    id: 'BM-1',
    type: 'clause',
    refId: 'CL-REG-2021-v2-R4.2',
    label: 'R 4.2 — Minimum attendance for end-semester examination',
    sublabel: 'SYN/REG/2021/V2 · p.10',
    note: 'Base rule for the 2021 scheme. Check against the Board of Studies amendment.',
    createdAt: '2026-11-21T09:00:00.000Z',
  },
  {
    id: 'BM-2',
    type: 'document',
    refId: 'REG-2021-v2',
    label: 'SYN/REG/2021/V2 — B.Tech Scheme 2021 Regulations (Consolidated v2)',
    sublabel: 'Regulation · effective 1 Jul 2024',
    createdAt: '2026-11-22T14:30:00.000Z',
  },
  {
    id: 'BM-3',
    type: 'document',
    refId: 'CIR-2026-01',
    label: 'SYN/CIR/2026/01 — Semester Registration Window and Late Fee',
    sublabel: 'Circular · effective 15 Jan 2026',
    note: 'Conflicts with R 3.1 of both the 2021 and 2024 regulations.',
    createdAt: '2026-11-25T11:10:00.000Z',
  },
];

export const SEED_CLARIFICATIONS: ClarificationRequest[] = [
  {
    id: 'CLR-1',
    clauseId: 'CL-REG-2021-v1-A2-R4.2',
    docId: 'REG-2021-v1-A2',
    subject: 'SYN/REG/2021/A2 R 4.2 — Minimum attendance for CSE programmes',
    question: 'Does the 85% attendance requirement apply to the 2023 admission batch, given that the consolidated v2 does not incorporate this amendment?',
    requestedBy: 'Prof. Vivek Krishnan',
    requestedAt: '2026-11-24T10:20:00.000Z',
    status: 'open',
  },
];

export function buildSeedDecisions(conflicts: Conflict[]): Record<string, ConflictDecision> {
  const out: Record<string, ConflictDecision> = {};
  const find = (docA: string, docB: string) =>
    conflicts.find((c) => c.isConflict && ((c.docA.id === docA && c.docB.id === docB) || (c.docA.id === docB && c.docB.id === docA)));

  const calendar = find('CAL-2025-26', 'CAL-2026-27');
  if (calendar) {
    out[calendar.id] = {
      status: 'resolved',
      rationale: 'The Registrar confirmed that the 2025–26 calendar was extended only until the new calendar was issued.',
      prevailing: 'date-split',
      ruling: 'SYN/CAL/2026-27 governs from 1 July 2026; SYN/CAL/2025-26 governs up to 30 June 2026. Odd semester 2026 registration opens on 5 July 2026.',
      actor: 'Dr. Ananya Menon',
      at: '2026-07-02T15:20:00.000Z',
    };
  }

  const condonation = find('CIR-2024-03', 'REG-2024-v1');
  if (condonation) {
    out[condonation.id] = {
      status: 'rejected',
      rationale: 'The circular prescribes a fee and an application window. It does not alter the 15% shortfall limit in R 4.5, so there is no contradiction. The scope omission is tracked separately.',
      actor: 'Dr. R. Suresh',
      at: '2026-02-11T10:05:00.000Z',
    };
  }

  const revaluation = find('CIR-2026-04', 'REG-2024-v1');
  if (revaluation) {
    out[revaluation.id] = {
      status: 'acknowledged',
      rationale: 'Genuine conflict. Referred to the Academic Council. Until a ruling is issued, the 7-day window in R 9.1 is followed.',
      actor: 'Dr. Ananya Menon',
      at: '2026-06-20T09:45:00.000Z',
    };
  }

  const backlogs = find('CIR-2024-19', 'REG-2021-v2');
  if (backlogs) {
    out[backlogs.id] = {
      status: 'ambiguous',
      rationale: 'Left ambiguous: the circular does not state whether it applies to the 2023 admission batch, which entered semester 7 in 2026. No ruling issued.',
      actor: 'Dr. R. Suresh',
      at: '2026-09-02T13:15:00.000Z',
    };
  }

  return out;
}

export function buildSeedAudit(conflicts: Conflict[]): AuditEntry[] {
  const entries: AuditEntry[] = [
    {
      id: 'A-1',
      at: '2024-03-01T10:00:00.000Z',
      actor: 'Dr. Ananya Menon',
      role: 'administrator',
      action: 'Verified document',
      targetType: 'document',
      targetId: 'REG-2021-v2',
      targetLabel: 'SYN/REG/2021/V2',
      note: 'Consolidated text checked against Amendment 1. Amendment 2 (Board of Studies) not incorporated.',
    },
    {
      id: 'A-2',
      at: '2026-10-12T12:00:00.000Z',
      actor: 'Academic Council',
      role: 'administrator',
      action: 'Submitted draft amendment',
      targetType: 'document',
      targetId: 'REG-2021-v2-A1',
      targetLabel: 'SYN/REG/2021/V2/A1',
      note: 'Awaiting approval; clauses are excluded from reasoning.',
    },
    {
      id: 'A-3',
      at: '2026-11-18T10:15:00.000Z',
      actor: 'Prof. Vivek Krishnan',
      role: 'faculty',
      action: 'Uploaded document',
      targetType: 'document',
      targetId: 'CIR-2026-09',
      targetLabel: 'SYN/CIR/2026/09',
      note: 'Clauses extracted by heuristic parser; pending verification.',
    },
  ];
  for (const [id, d] of Object.entries(buildSeedDecisions(conflicts))) {
    const c = conflicts.find((x) => x.id === id);
    entries.push({
      id: `A-${id}`,
      at: d.at,
      actor: d.actor,
      role: 'administrator',
      action: `Conflict ${d.status}`,
      targetType: 'conflict',
      targetId: id,
      targetLabel: c ? `${c.docA.code} ${c.clauseA.number} ↔ ${c.docB.code} ${c.clauseB.number}` : id,
      note: d.ruling ?? d.rationale,
    });
  }
  return entries.sort((a, b) => b.at.localeCompare(a.at));
}
