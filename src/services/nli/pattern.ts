import type { Metric, Operator, Stance, Topic } from '../../types';

/**
 * Rule-based (pattern) natural-language analysis.
 * This is NOT a neural NLI model. It is a transparent set of lexical cues that can be
 * replaced by a deployed NLI service through the same interface.
 */

export interface StanceResult {
  stance: Stance;
  cues: string[];
}

const PERMISSIVE = /\b(may|permitted|is allowed|are allowed|can be|eligible to|is open to)\b/i;
const PROHIBITIVE = /\b(shall not|shall not be|not be permitted|not be accepted|prohibited|excludes|is not open|shall not be allowed)\b/i;
const INFORMATIONAL = /\b(commence\w*|opens on|shall be held on|last date|is scheduled)\b/i;

export function detectStance(text: string): StanceResult {
  const cues: string[] = [];
  const p = text.match(PERMISSIVE);
  const pr = text.match(PROHIBITIVE);
  const inf = text.match(INFORMATIONAL);
  if (pr) {
    cues.push(`prohibitive: "${pr[0]}"`);
    return { stance: 'prohibitive', cues };
  }
  if (p) {
    cues.push(`permissive: "${p[0]}"`);
    return { stance: 'permissive', cues };
  }
  if (inf) {
    cues.push(`informational: "${inf[0]}"`);
    return { stance: 'informational', cues };
  }
  cues.push('mandatory: default for "shall" obligations');
  return { stance: 'mandatory', cues };
}

export interface ThresholdResult {
  metric: Metric;
  operator: Operator;
  value: number;
  unit: string;
  cue: string;
}

const UPPER = /\b(up to|at most|within|not more than|limited to|shall not exceed|maximum of)\b/i;
const LOWER = /\b(at least|minimum|not less than|or above|or more)\b/i;

function op(text: string, fallback: Operator): { operator: Operator; cue: string } {
  const u = text.match(UPPER);
  if (u) return { operator: '<=', cue: u[0] };
  const l = text.match(LOWER);
  if (l) return { operator: '>=', cue: l[0] };
  return { operator: fallback, cue: 'inferred from sentence structure' };
}

export function extractThreshold(text: string): ThresholdResult | null {
  const pct = (re: RegExp) => {
    const m = text.match(re);
    return m ? Number(m[1] ?? m[2]) : null;
  };

  const cond = pct(/condon\w*[^.]{0,80}?(\d+(?:\.\d+)?)\s*%/i) ?? pct(/shortage[^.]{0,60}?(?:up to|of)\s*(\d+(?:\.\d+)?)\s*%/i);
  if (cond !== null) return { metric: 'condonation_pct', operator: '<=', value: cond, unit: '%', cue: 'condonation … %' };

  const att = pct(/(\d+(?:\.\d+)?)\s*%\s*attendance/i) ?? pct(/attendance[^.]{0,60}?(\d+(?:\.\d+)?)\s*%/i);
  if (att !== null) {
    const o = op(text, '>=');
    return { metric: 'attendance_pct', operator: o.operator, value: att, unit: '%', cue: o.cue };
  }

  const backlogs = text.match(/more than\s*(\d+)[^.]{0,60}backlog/i) ?? text.match(/backlog\w*[^.]{0,60}?more than\s*(\d+)/i);
  if (backlogs) return { metric: 'backlog_count', operator: '<=', value: Number(backlogs[1]), unit: 'backlogs', cue: 'more than N backlogs → limit N' };
  const atMostBacklogs = text.match(/(?:at most|up to|not more than)\s*(\d+)[^.]{0,40}backlog/i);
  if (atMostBacklogs) return { metric: 'backlog_count', operator: '<=', value: Number(atMostBacklogs[1]), unit: 'backlogs', cue: 'at most N backlogs' };

  const before = text.match(/(\d+)\s*days?\s*before[^.]{0,40}commence/i) ?? text.match(/at least\s*(\d+)\s*days?\s*before/i);
  if (before) return { metric: 'days_before_commencement', operator: '>=', value: Number(before[1]), unit: 'days', cue: 'N days before commencement' };
  const after = text.match(/(\d+)\s*days?\s*after[^.]{0,40}commence/i);
  if (after) return { metric: 'days_before_commencement', operator: '>=', value: -Number(after[1]), unit: 'days', cue: 'N days after commencement' };

  const window = text.match(/within\s*(\d+)\s*days/i);
  if (window) return { metric: 'days_window', operator: '<=', value: Number(window[1]), unit: 'days', cue: 'within N days' };

  const credits = text.match(/(?:at least|minimum of|earned)\s*(\d+)\s*credits/i) ?? text.match(/(\d+)\s*credits?\s*(?:earned|required)/i);
  if (credits) return { metric: 'credits_earned', operator: '>=', value: Number(credits[1]), unit: 'credits', cue: 'N credits' };

  const cgpa = text.match(/cgpa[^.]{0,40}?(\d+(?:\.\d+)?)/i);
  if (cgpa) return { metric: 'cgpa', operator: '>=', value: Number(cgpa[1]), unit: 'CGPA', cue: 'CGPA of N' };

  const weeks = text.match(/(\d+)\s*weeks/i);
  if (weeks) return { metric: 'internship_weeks', operator: '>=', value: Number(weeks[1]), unit: 'weeks', cue: 'N weeks' };

  if (/\b(payment of the prescribed fee|fee[^.]{0,30}paid)\b/i.test(text)) return { metric: 'fee_paid', operator: '>=', value: 1, unit: 'flag', cue: 'fee payment' };

  return null;
}

export interface TopicResult {
  topic: Topic;
  aspect: string;
  cues: string[];
}

const TOPIC_RULES: { topic: Topic; re: RegExp; aspect: (t: string) => string }[] = [
  { topic: 'condonation', re: /\bcondon\w*/i, aspect: (t) => (/\b(fee|window|within \d+ days)\b/i.test(t) ? 'fee-window' : 'shortfall-limit') },
  { topic: 'attendance', re: /\battendance\b/i, aspect: () => 'minimum-attendance' },
  { topic: 'backlogs', re: /\bbacklog\w*|\barrear\w*/i, aspect: () => 'registration-limit' },
  { topic: 'registration', re: /\bregistr\w*|\benrol\w*/i, aspect: (t) => (/\b(fee|payment)\b/i.test(t) && !/commence/i.test(t) ? 'fee' : 'timing') },
  { topic: 'promotion', re: /\bpromot\w*/i, aspect: () => 'credit-requirement' },
  { topic: 'revaluation', re: /\brevaluat\w*/i, aspect: () => 'application-window' },
  { topic: 'supplementary', re: /\bsupplementary\b|\bgrade improvement\b/i, aspect: () => 'grade-improvement' },
  { topic: 'internship', re: /\binternship\b/i, aspect: () => 'duration' },
  { topic: 'honours', re: /\bhonou?rs\b/i, aspect: () => 'cgpa-cutoff' },
  { topic: 'exam-schedule', re: /\b(commence\w*|opens on|last date|schedule)\b/i, aspect: () => 'key-date' },
  { topic: 'amendment-power', re: /\b(power to amend|may, by resolution, amend)\b/i, aspect: () => 'delegation' },
];

export function detectTopic(text: string): TopicResult | null {
  for (const rule of TOPIC_RULES) {
    const m = text.match(rule.re);
    if (m) return { topic: rule.topic, aspect: rule.aspect(text), cues: [`topic cue: "${m[0]}"`] };
  }
  return null;
}

export interface DateResult {
  iso: string;
  raw: string;
}

const MONTHS: Record<string, string> = {
  january: '01', february: '02', march: '03', april: '04', may: '05', june: '06',
  july: '07', august: '08', september: '09', october: '10', november: '11', december: '12',
};

export function extractDates(text: string): DateResult[] {
  const out: DateResult[] = [];
  const re = /\b(\d{1,2})\s+(January|February|March|April|May|June|July|August|September|October|November|December)\s+(\d{4})\b/gi;
  let m: RegExpExecArray | null;
  while ((m = re.exec(text))) {
    out.push({ iso: `${m[3]}-${MONTHS[m[2].toLowerCase()]}-${m[1].padStart(2, '0')}`, raw: m[0] });
  }
  return out;
}
