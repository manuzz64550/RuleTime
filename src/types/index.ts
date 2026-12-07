export type SchemeId = 'SCHEME-2019' | 'SCHEME-2021' | 'SCHEME-2024';
export type Branch = 'CSE' | 'ECE' | 'ME' | 'EEE' | 'CE';
export type DocType = 'regulation' | 'amendment' | 'circular' | 'exam-notice' | 'calendar';
export type Authority =
  | 'University Senate'
  | 'Academic Council'
  | 'Controller of Examinations'
  | 'Registrar'
  | 'Board of Studies';
export type DocStatus =
  | 'active'
  | 'superseded'
  | 'under-review'
  | 'pending-verification'
  | 'rejected';
export type ClauseStatus = 'active' | 'superseded' | 'pending';
export type Verification = 'verified' | 'unverified' | 'flagged';

export type Metric =
  | 'attendance_pct'
  | 'condonation_pct'
  | 'credits_earned'
  | 'credits_registered'
  | 'backlog_count'
  | 'days_before_commencement'
  | 'days_window'
  | 'fee_paid'
  | 'cgpa'
  | 'internship_weeks';

export type Operator = '>=' | '<=' | '>' | '<' | '==';
export type Stance = 'mandatory' | 'permissive' | 'prohibitive' | 'informational';
export type Topic =
  | 'attendance'
  | 'condonation'
  | 'registration'
  | 'promotion'
  | 'backlogs'
  | 'revaluation'
  | 'supplementary'
  | 'internship'
  | 'honours'
  | 'exam-schedule'
  | 'amendment-power';

export interface Scheme {
  id: SchemeId;
  code: string;
  name: string;
  effectiveFrom: string;
  effectiveTo: string | null;
  admissionYears: number[];
  description: string;
}

export interface Batch {
  id: string;
  label: string;
  shortLabel: string;
  admissionYear: number;
  schemeId: SchemeId;
  branch: Branch;
  status: 'active' | 'graduating' | 'alumni';
  currentSemester: number;
  size: number;
}

export interface Scope {
  schemes: SchemeId[];
  batches?: string[];
  branches?: Branch[];
  semesters?: [number, number];
}

export interface ClauseCondition {
  metric: Metric;
  operator: Operator;
  value: number;
  unit: string;
}

export interface ClauseException {
  clauseId?: string;
  text: string;
}

export interface Clause {
  id: string;
  docId: string;
  number: string;
  title: string;
  page: number;
  text: string;
  topic: Topic;
  aspect: string;
  stance: Stance;
  scope: Scope;
  scopeUnclear?: boolean;
  condition: ClauseCondition | null;
  keyDate?: string;
  publicationDate: string;
  effectiveStart: string;
  effectiveEnd: string | null;
  exceptions: ClauseException[];
  amends?: string;
  supersedes?: string;
  references: string[];
  exempts: string[];
  dependsOn: string[];
  delegatesTo?: Authority[];
  status: ClauseStatus;
  verification: Verification;
  verificationNote?: string;
  origin?: 'seed' | 'upload' | 'proposal';
  /** Derived by applyAmendmentWindows: the clause that ends this clause's window. */
  supersededByClause?: string;
}

export interface DocVersion {
  version: string;
  date: string;
  note: string;
  status: DocStatus;
}

export type ProcessingMode = 'real' | 'heuristic' | 'simulated' | 'unavailable';

export interface ProcessingStage {
  key: 'extraction' | 'clauses' | 'metadata' | 'relationships' | 'review';
  label: string;
  mode: ProcessingMode;
  status: 'pending' | 'running' | 'done' | 'skipped' | 'failed';
  detail: string;
  durationMs?: number;
}

export interface RegulationDocument {
  id: string;
  code: string;
  title: string;
  type: DocType;
  authority: Authority;
  authorityRank: number;
  schemeIds: SchemeId[];
  batchIds?: string[];
  branches?: Branch[];
  publicationDate: string;
  effectiveStart: string;
  effectiveEnd: string | null;
  status: DocStatus;
  version: string;
  pages: number;
  fileSize: string;
  summary: string;
  uploadedBy: string;
  verifiedBy?: string;
  verifiedAt?: string;
  reviewNote?: string;
  supersedes: string[];
  amends: string[];
  amendedBy: string[];
  references: string[];
  versions: DocVersion[];
  origin: 'seed' | 'upload' | 'proposal';
  fileName?: string;
  extractedPages?: string[];
  processing?: ProcessingStage[];
  tags?: string[];
}

export type ConflictKind =
  | 'direct-contradiction'
  | 'numeric-threshold'
  | 'eligibility-conflict'
  | 'overlapping-validity'
  | 'ambiguous-applicability'
  | 'missing-amendment-ref';
export type Severity = 'critical' | 'high' | 'medium' | 'low';
export type ConflictStatus = 'open' | 'acknowledged' | 'resolved' | 'rejected' | 'ambiguous';
export type Conclusion =
  | 'unresolved'
  | 'advisory-a'
  | 'advisory-b'
  | 'supersession'
  | 'carve-out';

export interface ConflictFactor {
  key: 'authority' | 'amendment' | 'scope' | 'exceptions' | 'dates';
  label: string;
  verdict: 'a' | 'b' | 'neutral' | 'unclear';
  detail: string;
}

export interface ConflictDecision {
  status: ConflictStatus;
  rationale: string;
  prevailing?: 'a' | 'b' | 'neither' | 'date-split';
  ruling?: string;
  actor: string;
  at: string;
}

export interface AuditEntry {
  id: string;
  at: string;
  actor: string;
  role: Role;
  action: string;
  targetType: 'document' | 'clause' | 'conflict' | 'user' | 'system' | 'rule' | 'proposal';
  targetId: string;
  targetLabel: string;
  note?: string;
}

export interface Conflict {
  id: string;
  kind: ConflictKind;
  secondaryKinds: ConflictKind[];
  flags: string[];
  clauseA: Clause;
  clauseB: Clause;
  docA: RegulationDocument;
  docB: RegulationDocument;
  severity: Severity;
  confidence: number;
  confidenceReasons: string[];
  affectedBatchIds: string[];
  affectedSchemes: SchemeId[];
  affectedBranches: Branch[];
  affectedSemesters: [number, number] | null;
  overlapStart: string;
  overlapEnd: string | null;
  activeNow: boolean;
  reason: string;
  factors: ConflictFactor[];
  conclusion: Conclusion;
  conclusionText: string;
  isConflict: boolean;
  status: ConflictStatus;
  decision?: ConflictDecision;
  audit: AuditEntry[];
}

export type Role = 'student' | 'faculty' | 'administrator';

export interface User {
  id: string;
  name: string;
  email: string;
  role: Role;
  department: string;
  status: 'active' | 'suspended';
  lastActive: string;
  batchId?: string;
}

export type BookmarkType = 'document' | 'clause' | 'conflict' | 'answer' | 'comparison';
export interface Bookmark {
  id: string;
  type: BookmarkType;
  refId: string;
  label: string;
  sublabel?: string;
  note?: string;
  createdAt: string;
}

export type NotificationCategory = 'conflict' | 'amendment' | 'review' | 'batch' | 'system';
export interface AppNotification {
  id: string;
  title: string;
  body: string;
  category: NotificationCategory;
  at: string;
  read: boolean;
  link?: string;
}

export interface ClarificationRequest {
  id: string;
  clauseId?: string;
  conflictId?: string;
  docId?: string;
  subject: string;
  question: string;
  requestedBy: string;
  requestedAt: string;
  status: 'open' | 'answered';
  answer?: string;
  answeredBy?: string;
  answeredAt?: string;
}

export interface StudentProfile {
  batchId: string;
  semester: number;
  attendance: number;
  creditsEarned: number;
  creditsRegistered: number;
  backlogs: number;
  feePaid: boolean;
  daysBeforeCommencement: number;
  cgpa: number;
}

export interface Settings {
  theme: 'light' | 'dark' | 'system';
  density: 'comfortable' | 'compact';
  motionPreference: 'system' | 'full' | 'reduced' | 'essential';
  defaultScheme: SchemeId | 'all';
  notifications: Record<NotificationCategory, boolean>;
  emailDigest: boolean;
  showConfidence: boolean;
  showTrace: boolean;
}

export interface EvidenceItem {
  clauseId: string;
  docId: string;
  docCode: string;
  docTitle: string;
  docType: DocType;
  authority: Authority;
  clauseNumber: string;
  page: number;
  excerpt: string;
  effectiveStart: string;
  effectiveEnd: string | null;
  verification: Verification;
  relation: 'primary' | 'conflicting' | 'amending' | 'superseded' | 'exempting' | 'attachment';
  conditionText?: string;
}

export interface TraceStep {
  step: number;
  title: string;
  detail: string;
  outcome: 'ok' | 'warn' | 'stop' | 'info';
}

export interface AttachmentHit {
  label: string;
  page: number;
  snippet: string;
  score: number;
}

export interface Answer {
  id: string;
  question: string;
  createdAt: string;
  status: 'answered' | 'conflict' | 'insufficient' | 'eligibility';
  headline: string;
  body: string[];
  applicability: {
    schemes: SchemeId[];
    batches: string[];
    semester?: number;
    asOf: string;
  };
  effectiveDate?: string;
  evidence: EvidenceItem[];
  amendments: { clauseId: string; docId: string; docCode: string; clauseNumber: string; relation: string; summary: string }[];
  conflicts: Conflict[];
  confidence: { score: number; label: 'High' | 'Moderate' | 'Low'; reasons: string[] };
  trace: TraceStep[];
  nextSteps: string[];
  eligibility?: EligibilityResult[];
  attachmentHits?: AttachmentHit[];
  attachmentNote?: string;
}

export interface ChatMessage {
  id: string;
  role: 'user' | 'assistant';
  text: string;
  at: string;
  answer?: Answer;
  attachments?: { label: string; kind: 'library' | 'file' }[];
}

export interface ChatSession {
  id: string;
  title: string;
  createdAt: string;
  updatedAt: string;
  messages: ChatMessage[];
}

export type CheckType = 'exam' | 'registration' | 'promotion';
export type EligibilityStatus = 'eligible' | 'not-eligible' | 'conditional' | 'insufficient';

export interface Reading {
  clauseId: string;
  clauseNumber: string;
  docCode: string;
  thresholdText: string;
  outcome: 'pass' | 'fail';
}

export interface ConditionEval {
  id: string;
  label: string;
  metric: Metric | 'none';
  aspect: string;
  status: 'pass' | 'fail' | 'conflict' | 'unknown' | 'not-applicable';
  valueText: string;
  requirementText: string;
  explanation: string;
  nextStep?: string;
  clauseIds: string[];
  readings?: Reading[];
  conflictId?: string;
  note?: string;
}

export interface EligibilityResult {
  type: CheckType;
  title: string;
  status: EligibilityStatus;
  summary: string;
  conditions: ConditionEval[];
  conflicts: Conflict[];
  evidence: Clause[];
  trace: TraceStep[];
  warnings: string[];
  asOf: string;
  batchId: string;
  semester: number;
}

export interface CohortStudent {
  id: string;
  name: string;
  batchId: string;
  semester: number;
  attendance: number;
  creditsEarned: number;
  creditsRegistered: number;
  backlogs: number;
  feePaid: boolean;
  daysBeforeCommencement: number;
  cgpa: number;
}

export type EdgeType =
  | 'AMENDS'
  | 'SUPERSEDES'
  | 'CONTRADICTS'
  | 'APPLIES_TO'
  | 'REFERENCES'
  | 'EXEMPTS'
  | 'DEPENDS_ON';

export type NodeType =
  | 'regulation'
  | 'clause'
  | 'circular'
  | 'amendment'
  | 'scheme'
  | 'batch'
  | 'condition'
  | 'conflict';

export interface ServiceCall {
  id: string;
  at: string;
  method: string;
  endpoint: string;
  mode: 'local-engine' | 'browser' | 'http';
  durationMs: number;
  note?: string;
}
