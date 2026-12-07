import type {
  Authority,
  Clause,
  ClauseCondition,
  ConflictKind,
  ConflictStatus,
  DocStatus,
  DocType,
  Metric,
  Role,
  Severity,
  Topic,
  Verification,
} from '../types';

export const TOPIC_LABEL: Record<Topic, string> = {
  attendance: 'Attendance',
  condonation: 'Condonation',
  registration: 'Semester registration',
  promotion: 'Promotion',
  backlogs: 'Backlogs',
  revaluation: 'Revaluation',
  supplementary: 'Supplementary exam',
  internship: 'Internship',
  honours: 'Honours',
  'exam-schedule': 'Exam schedule',
  'amendment-power': 'Amendment power',
};

export const METRIC_LABEL: Record<Metric, string> = {
  attendance_pct: 'Attendance',
  condonation_pct: 'Condonable shortage',
  credits_earned: 'Credits earned',
  credits_registered: 'Credits registered',
  backlog_count: 'Outstanding backlogs',
  days_before_commencement: 'Days before commencement',
  days_window: 'Window (days)',
  fee_paid: 'Fee paid',
  cgpa: 'CGPA',
  internship_weeks: 'Internship weeks',
};

export const DOC_TYPE_LABEL: Record<DocType, string> = {
  regulation: 'Regulation',
  amendment: 'Amendment',
  circular: 'Circular',
  'exam-notice': 'Exam notice',
  calendar: 'Academic calendar',
};

export const AUTHORITY_LABEL: Record<Authority, string> = {
  'University Senate': 'University Senate',
  'Academic Council': 'Academic Council',
  'Controller of Examinations': 'Controller of Examinations',
  Registrar: 'Registrar',
  'Board of Studies': 'Board of Studies',
};

export const ROLE_LABEL: Record<Role, string> = {
  student: 'Student',
  faculty: 'Faculty',
  administrator: 'Administrator',
};

export const CONFLICT_KIND_LABEL: Record<ConflictKind, string> = {
  'direct-contradiction': 'Direct contradiction',
  'numeric-threshold': 'Incompatible thresholds',
  'eligibility-conflict': 'Conflicting eligibility',
  'overlapping-validity': 'Overlapping validity',
  'ambiguous-applicability': 'Ambiguous applicability',
  'missing-amendment-ref': 'Missing amendment reference',
};

export const SEVERITY_LABEL: Record<Severity, string> = {
  critical: 'Critical',
  high: 'High',
  medium: 'Medium',
  low: 'Low',
};

export const CONFLICT_STATUS_LABEL: Record<ConflictStatus, string> = {
  open: 'Open',
  acknowledged: 'Acknowledged',
  resolved: 'Resolved',
  rejected: 'Rejected (false positive)',
  ambiguous: 'Left ambiguous',
};

export const DOC_STATUS_LABEL: Record<DocStatus, string> = {
  active: 'Active',
  superseded: 'Superseded',
  'under-review': 'Under review',
  'pending-verification': 'Pending verification',
  rejected: 'Rejected',
};

export const VERIFICATION_LABEL: Record<Verification, string> = {
  verified: 'Verified',
  unverified: 'Unverified',
  flagged: 'Flagged',
};

export function formatCondition(c: ClauseCondition | null | undefined): string {
  if (!c) return 'No numeric threshold';
  const unit = c.unit === '%' ? '%' : c.unit === 'flag' ? '' : ` ${c.unit}`;
  const value = c.unit === 'flag' ? (c.value >= 1 ? 'yes' : 'no') : `${c.value}${unit}`;
  return `${METRIC_LABEL[c.metric]} ${c.operator} ${value}`;
}

/** Natural-language phrase for a structured condition. */
export function conditionPhrase(c: ClauseCondition | null | undefined): string {
  if (!c) return 'a qualitative rule';
  const v = c.value;
  switch (c.metric) {
    case 'attendance_pct':
      return c.operator === '>=' ? `attendance of at least ${v}%` : `attendance of at most ${v}%`;
    case 'condonation_pct':
      return `condonation of an attendance shortage of at most ${v}%`;
    case 'credits_earned':
      return `at least ${v} credits earned during the current year`;
    case 'credits_registered':
      return `at most ${v} credits registered`;
    case 'backlog_count':
      return `at most ${v} outstanding backlog${v === 1 ? '' : 's'}`;
    case 'days_before_commencement':
      return v >= 0
        ? `registration at least ${v} days before the semester commences`
        : `registration up to ${Math.abs(v)} days after the semester commences`;
    case 'days_window':
      return `an application window of at most ${v} days`;
    case 'fee_paid':
      return 'payment of the prescribed fee before registration';
    case 'cgpa':
      return `a CGPA of at least ${v}`;
    case 'internship_weeks':
      return `an internship of at least ${v} weeks`;
    default:
      return formatCondition(c);
  }
}

export function conditionSentence(clause: Clause): string {
  const stanceWord =
    clause.stance === 'permissive' ? 'permits' : clause.stance === 'prohibitive' ? 'prohibits' : 'requires';
  if (!clause.condition) {
    return `${clause.docId} ${clause.number} ${stanceWord}: ${clause.text}`;
  }
  return `${clause.number} ${stanceWord} ${conditionPhrase(clause.condition)}.`;
}

export const TOPIC_KEYWORDS: Record<Topic, RegExp> = {
  attendance: /\b(attendance|attend|absent|absenteeism|75\s?%|85\s?%|80\s?%|70\s?%|65\s?%)\b/gi,
  condonation: /\b(condon\w*|medical (grounds|certificate)|shortage)\b/gi,
  registration: /\b(register|registration|registrations|enrol\w*|late fee)\b/gi,
  backlogs: /\b(backlog\w*|arrear\w*|pending course|failed course)\b/gi,
  promotion: /\b(promot\w*|next academic year|next year)\b/gi,
  revaluation: /\b(revaluat\w*|re-?check\w*|answer script\w*)\b/gi,
  supplementary: /\b(supplementary|grade improvement|improvement exam\w*)\b/gi,
  internship: /\b(internship\w*|intern|industrial training)\b/gi,
  honours: /\b(honou?rs|minor degree)\b/gi,
  'exam-schedule': /\b(schedule|exam date\w*|commence\w*|calendar|registration opens|last date|when (does|do|is|will))\b/gi,
  'amendment-power': /\b(who can amend|power to amend|authority to amend|amend the regulation\w*)\b/gi,
};

export const STOPWORDS = new Set([
  'the', 'and', 'for', 'shall', 'with', 'that', 'this', 'from', 'have', 'has', 'been', 'will', 'may', 'are', 'was',
  'student', 'students', 'course', 'courses', 'semester', 'semesters', 'examination', 'examinations', 'university',
  'regulation', 'regulations', 'academic', 'year', 'end', 'each', 'than', 'after', 'before', 'only', 'under', 'into',
  'not', 'per', 'cent', 'also', 'any', 'all', 'such', 'other', 'which', 'their', 'there', 'these', 'those', 'shall be',
]);

export function significantTokens(text: string): string[] {
  return text
    .toLowerCase()
    .replace(/[^a-z0-9\s%]/g, ' ')
    .split(/\s+/)
    .filter((t) => t.length > 3 && !STOPWORDS.has(t));
}

export function clauseLabel(c: Clause): string {
  return `${c.number} — ${c.title}`;
}
