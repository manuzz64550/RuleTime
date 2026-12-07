import type { Authority, Clause, RegulationDocument } from '../../types';
import { isEffectiveAt } from './temporal';

export interface EngineCtx {
  clauses: Clause[];
  docs: RegulationDocument[];
}

export type LinkKind = 'amends' | 'supersedes' | 'exempts' | 'references' | 'depends-on' | 'none';

/** Directed relation from `from` to `to`. */
export function linkKind(from: Clause, to: Clause, docs: Record<string, RegulationDocument>): LinkKind {
  if (from.amends === to.id) return 'amends';
  if (from.supersedes === to.id) return 'supersedes';
  if (from.exempts.includes(to.id)) return 'exempts';
  if (from.dependsOn.includes(to.id)) return 'depends-on';
  if (from.references.includes(to.id)) return 'references';
  const fd = docs[from.docId];
  const td = docs[to.docId];
  if (fd && td && from.number === to.number) {
    if (fd.supersedes.includes(td.id)) return 'supersedes';
    if (fd.amends.includes(td.id)) return 'amends';
  }
  if (fd && td && from.text.includes(to.number) && to.number.length > 2) return 'references';
  return 'none';
}

export function findDelegation(
  doc: RegulationDocument,
  authority: Authority,
  clauses: Clause[],
  asOf: string,
): Clause | null {
  return (
    clauses.find(
      (c) => c.docId === doc.id && c.topic === 'amendment-power' && c.delegatesTo?.includes(authority) && isEffectiveAt(c, asOf),
    ) ?? null
  );
}

/** True when two clauses differ in a way that matters for reasoning. */
export function materiallyDiffers(a: Clause, b: Clause): boolean {
  if (a.stance !== b.stance) return true;
  if (a.condition && b.condition) {
    return a.condition.metric !== b.condition.metric || a.condition.operator !== b.condition.operator || a.condition.value !== b.condition.value;
  }
  return a.text.trim() !== b.text.trim();
}

function dayBefore(date: string): string {
  const d = new Date(`${date}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() - 1);
  return d.toISOString().slice(0, 10);
}

/**
 * Temporal refinement: when clause Y validly amends or supersedes clause X and changes it,
 * X stops applying on the day before Y takes effect. Returns clauses with adjusted
 * effective windows and a `supersededByClause` pointer for explanation.
 * Applying this twice is idempotent.
 */
export function applyAmendmentWindows(clauses: Clause[], docs: RegulationDocument[]): Clause[] {
  const docById: Record<string, RegulationDocument> = Object.fromEntries(docs.map((d) => [d.id, d]));
  const overrides = new Map<string, { end: string; by: string }>();
  for (const y of clauses) {
    if (y.status === 'pending') continue;
    for (const x of clauses) {
      if (x.id === y.id) continue;
      const kind = linkKind(y, x, docById);
      if (kind !== 'amends' && kind !== 'supersedes') continue;
      if (!materiallyDiffers(y, x)) continue;
      if (!validateAmendment(y, x, { clauses, docs }).valid) continue;
      const candidate = dayBefore(y.effectiveStart);
      if (candidate < x.effectiveStart) continue;
      const cur = overrides.get(x.id);
      if (!cur || candidate < cur.end) overrides.set(x.id, { end: candidate, by: y.id });
    }
  }
  if (overrides.size === 0) return clauses;
  return clauses.map((c) => {
    const o = overrides.get(c.id);
    if (!o) return c;
    const end = c.effectiveEnd && c.effectiveEnd < o.end ? c.effectiveEnd : o.end;
    if (end === c.effectiveEnd && c.supersededByClause === o.by) return c;
    return { ...c, effectiveEnd: end, supersededByClause: o.by };
  });
}

export interface AmendmentValidation {
  valid: boolean;
  failures: string[];
  notes: string[];
}

/**
 * An amendment is valid only when the amending authority is equal or higher than the
 * authority of the amended text, or the amended text expressly delegates amendment
 * power to it, and the amendment is prospective.
 */
export function validateAmendment(from: Clause, to: Clause, ctx: EngineCtx): AmendmentValidation {
  const docs = Object.fromEntries(ctx.docs.map((d) => [d.id, d]));
  const fd = docs[from.docId];
  const td = docs[to.docId];
  const failures: string[] = [];
  const notes: string[] = [];
  if (!fd || !td) return { valid: false, failures: ['Document metadata missing.'], notes };

  if (from.status === 'pending') failures.push('The amending clause is not approved yet.');

  if (fd.authorityRank < td.authorityRank) {
    const delegation = findDelegation(td, fd.authority, ctx.clauses, from.effectiveStart);
    if (delegation) {
      notes.push(`${td.code} ${delegation.number} delegates amendment power to the ${fd.authority}.`);
    } else {
      failures.push(
        `The ${fd.authority} (rank ${fd.authorityRank}) is below the ${td.authority} (rank ${td.authorityRank}), and ${td.code} does not delegate amendment power to it.`,
      );
    }
  } else {
    notes.push(`The ${fd.authority} is of equal or higher rank than the ${td.authority}.`);
  }

  if (from.effectiveStart < to.effectiveStart) {
    failures.push(`The amendment takes effect (${from.effectiveStart}) before the clause it amends (${to.effectiveStart}).`);
  }
  if (to.status === 'superseded' && to.effectiveEnd && from.effectiveStart > to.effectiveEnd) {
    failures.push('The amended clause had already ceased to be in force.');
  }
  return { valid: failures.length === 0, failures, notes };
}

export interface RemovedClause {
  clause: Clause;
  by: Clause;
  relation: 'amends' | 'supersedes' | 'exempts';
  reason: string;
}

export interface ResolutionResult {
  effective: Clause[];
  removed: RemovedClause[];
}

/**
 * Given clauses that already passed scope and date filtering, drop those that are
 * validly superseded, amended or exempted by another clause in the same set.
 * Invalid amendments never remove anything: they remain as conflicts.
 */
export function resolveClauseSet(candidates: Clause[], ctx: EngineCtx): ResolutionResult {
  const docs = Object.fromEntries(ctx.docs.map((d) => [d.id, d]));
  const removed: RemovedClause[] = [];
  const effective: Clause[] = [];

  for (const x of candidates) {
    let removal: RemovedClause | null = null;
    for (const y of candidates) {
      if (y.id === x.id) continue;
      const kind = linkKind(y, x, docs);
      if (kind === 'amends' || kind === 'supersedes') {
        const v = validateAmendment(y, x, ctx);
        if (v.valid) {
          removal = {
            clause: x,
            by: y,
            relation: kind,
            reason: `${y.number} (${docs[y.docId]?.code ?? y.docId}) ${kind} ${x.number}. ${v.notes.join(' ')}`.trim(),
          };
          break;
        }
      } else if (kind === 'exempts') {
        removal = {
          clause: x,
          by: y,
          relation: 'exempts',
          reason: `${y.number} (${docs[y.docId]?.code ?? y.docId}) expressly exempts ${x.number}.`,
        };
        break;
      }
    }
    if (removal) removed.push(removal);
    else effective.push(x);
  }
  return { effective, removed };
}

/** Follow amendment / supersession links in both directions, newest first. */
export function amendmentChain(clauseId: string, clauses: Clause[]): { clause: Clause; relation: string; direction: 'in' | 'out' }[] {
  const byId = new Map(clauses.map((c) => [c.id, c]));
  const seen = new Set<string>([clauseId]);
  const out: { clause: Clause; relation: string; direction: 'in' | 'out' }[] = [];
  const queue: { id: string; depth: number }[] = [{ id: clauseId, depth: 0 }];

  while (queue.length) {
    const { id, depth } = queue.shift()!;
    if (depth > 4) continue;
    for (const c of clauses) {
      if (c.id === id) continue;
      let rel: string | null = null;
      let direction: 'in' | 'out' = 'out';
      if (c.amends === id || c.supersedes === id) {
        rel = c.amends === id ? 'amends' : 'supersedes';
        direction = 'in';
      } else if (c.exempts.includes(id)) {
        rel = 'exempts';
        direction = 'in';
      } else if (byId.get(id)?.amends === c.id || byId.get(id)?.supersedes === c.id) {
        rel = byId.get(id)?.amends === c.id ? 'amends' : 'supersedes';
        direction = 'out';
      }
      if (rel && !seen.has(c.id)) {
        seen.add(c.id);
        out.push({ clause: c, relation: rel, direction });
        queue.push({ id: c.id, depth: depth + 1 });
      }
    }
  }
  return out.sort((a, b) => b.clause.publicationDate.localeCompare(a.clause.publicationDate));
}
