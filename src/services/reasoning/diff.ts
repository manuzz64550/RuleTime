import { conditionPhrase, formatCondition } from '../../lib/labels';
import { formatDate } from '../../lib/utils';
import type { Clause, RegulationDocument } from '../../types';

export interface DiffToken {
  type: 'same' | 'add' | 'del';
  text: string;
}

/** Word-level LCS diff. Deterministic and dependency-free. */
export function wordDiff(a: string, b: string): DiffToken[] {
  const at = a.split(/(\s+)/).filter((s) => s.length > 0);
  const bt = b.split(/(\s+)/).filter((s) => s.length > 0);
  const m = at.length;
  const n = bt.length;
  const dp: Uint16Array[] = Array.from({ length: m + 1 }, () => new Uint16Array(n + 1));
  for (let i = m - 1; i >= 0; i--) {
    for (let j = n - 1; j >= 0; j--) {
      dp[i][j] = at[i] === bt[j] ? dp[i + 1][j + 1] + 1 : Math.max(dp[i + 1][j], dp[i][j + 1]);
    }
  }
  const raw: DiffToken[] = [];
  let i = 0;
  let j = 0;
  while (i < m && j < n) {
    if (at[i] === bt[j]) {
      raw.push({ type: 'same', text: at[i] });
      i++;
      j++;
    } else if (dp[i + 1][j] >= dp[i][j + 1]) {
      raw.push({ type: 'del', text: at[i] });
      i++;
    } else {
      raw.push({ type: 'add', text: bt[j] });
      j++;
    }
  }
  while (i < m) raw.push({ type: 'del', text: at[i++] });
  while (j < n) raw.push({ type: 'add', text: bt[j++] });

  const merged: DiffToken[] = [];
  for (const t of raw) {
    const last = merged[merged.length - 1];
    if (last && last.type === t.type) last.text += t.text;
    else merged.push({ ...t });
  }
  return merged;
}

export interface FieldChange {
  field: string;
  before: string;
  after: string;
  changed: boolean;
}

export interface ClauseDiff {
  key: string;
  status: 'added' | 'removed' | 'modified' | 'unchanged';
  a?: Clause;
  b?: Clause;
  fields: FieldChange[];
  tokens: DiffToken[];
  changeSummary: string[];
}

function scopeText(c: Clause): string {
  const parts: string[] = [];
  parts.push(c.scope.schemes.length ? c.scope.schemes.map((s) => s.replace('SCHEME-', '')).join(', ') : 'not stated');
  if (c.scope.branches?.length) parts.push(c.scope.branches.join(', '));
  if (c.scope.semesters) parts.push(`S${c.scope.semesters[0]}–S${c.scope.semesters[1]}`);
  if (c.scope.batches?.length) parts.push(c.scope.batches.join(', '));
  return parts.join(' · ');
}

function validityText(c: Clause): string {
  return `${formatDate(c.effectiveStart)} → ${c.effectiveEnd ? formatDate(c.effectiveEnd) : 'open'}`;
}

export function compareClauses(a: Clause | undefined, b: Clause | undefined, docA?: RegulationDocument, docB?: RegulationDocument): ClauseDiff {
  const key = (a ?? b)!.id;
  if (a && !b) {
    return { key, status: 'removed', a, fields: [], tokens: wordDiff(a.text, ''), changeSummary: [`Clause ${a.number} is not present in the compared version.`] };
  }
  if (!a && b) {
    return { key, status: 'added', b, fields: [], tokens: wordDiff('', b.text), changeSummary: [`Clause ${b.number} was added.`] };
  }
  const ca = a!;
  const cb = b!;
  const fields: FieldChange[] = [
    { field: 'Threshold', before: formatCondition(ca.condition), after: formatCondition(cb.condition), changed: JSON.stringify(ca.condition) !== JSON.stringify(cb.condition) },
    { field: 'Requirement', before: ca.condition ? conditionPhrase(ca.condition) : ca.stance, after: cb.condition ? conditionPhrase(cb.condition) : cb.stance, changed: (ca.condition ? conditionPhrase(ca.condition) : ca.stance) !== (cb.condition ? conditionPhrase(cb.condition) : cb.stance) },
    { field: 'Stance', before: ca.stance, after: cb.stance, changed: ca.stance !== cb.stance },
    { field: 'Scope', before: scopeText(ca), after: scopeText(cb), changed: scopeText(ca) !== scopeText(cb) },
    { field: 'Validity', before: validityText(ca), after: validityText(cb), changed: validityText(ca) !== validityText(cb) },
    { field: 'Exceptions', before: ca.exceptions.map((e) => e.text).join('; ') || 'None', after: cb.exceptions.map((e) => e.text).join('; ') || 'None', changed: JSON.stringify(ca.exceptions) !== JSON.stringify(cb.exceptions) },
    { field: 'Authority', before: docA?.authority ?? '—', after: docB?.authority ?? '—', changed: docA?.authority !== docB?.authority },
  ];
  const tokens = wordDiff(ca.text, cb.text);
  const changed = fields.some((f) => f.changed) || tokens.some((t) => t.type !== 'same');
  const changeSummary: string[] = [];
  for (const f of fields) if (f.changed) changeSummary.push(`${f.field}: ${f.before} → ${f.after}`);
  if (!changeSummary.length && changed) changeSummary.push('Wording changed without a structured field change.');
  return { key, status: changed ? 'modified' : 'unchanged', a: ca, b: cb, fields, tokens, changeSummary };
}

export interface DocumentComparison {
  rows: ClauseDiff[];
  summary: { added: number; removed: number; modified: number; unchanged: number };
}

export function compareDocuments(docA: RegulationDocument, docB: RegulationDocument, clauses: Clause[]): DocumentComparison {
  const a = clauses.filter((c) => c.docId === docA.id);
  const b = clauses.filter((c) => c.docId === docB.id);
  const rows: ClauseDiff[] = [];
  const usedB = new Set<string>();

  for (const ca of a) {
    let match = b.find((cb) => cb.number === ca.number && !usedB.has(cb.id));
    if (!match) match = b.find((cb) => cb.topic === ca.topic && cb.aspect === ca.aspect && !usedB.has(cb.id));
    if (match) usedB.add(match.id);
    rows.push(compareClauses(ca, match, docA, docB));
  }
  for (const cb of b) {
    if (!usedB.has(cb.id)) rows.push(compareClauses(undefined, cb, docA, docB));
  }

  const order = { modified: 0, added: 1, removed: 2, unchanged: 3 };
  rows.sort((x, y) => order[x.status] - order[y.status] || x.key.localeCompare(y.key));
  return {
    rows,
    summary: {
      added: rows.filter((r) => r.status === 'added').length,
      removed: rows.filter((r) => r.status === 'removed').length,
      modified: rows.filter((r) => r.status === 'modified').length,
      unchanged: rows.filter((r) => r.status === 'unchanged').length,
    },
  };
}
