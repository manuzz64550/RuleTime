import type { Clause, Conflict } from '../../types';
import { resolveClauseSet, type EngineCtx, type RemovedClause } from './precedence';

export function conflictPairKey(a: string, b: string): string {
  return a < b ? `${a}|${b}` : `${b}|${a}`;
}

export function buildConflictIndex(conflicts: Conflict[]): Map<string, Conflict> {
  const m = new Map<string, Conflict>();
  for (const c of conflicts) {
    if (!c.isConflict || c.status === 'rejected') continue;
    m.set(conflictPairKey(c.clauseA.id, c.clauseB.id), c);
  }
  return m;
}

export function findGroupConflict(group: Clause[], index: Map<string, Conflict>): Conflict | undefined {
  for (let i = 0; i < group.length; i++) {
    for (let j = i + 1; j < group.length; j++) {
      const c = index.get(conflictPairKey(group[i].id, group[j].id));
      if (c) return c;
    }
  }
  return undefined;
}

export interface ResolvedSet {
  effective: Clause[];
  removed: RemovedClause[];
  appliedDecisions: { conflict: Conflict; dropped: Clause; kept: Clause }[];
}

/**
 * Precedence resolution followed by administrator rulings: when a conflict has been
 * resolved with a prevailing clause, the other clause is dropped from the effective set.
 * Unresolved and ambiguous conflicts never drop anything.
 */
export function resolveWithDecisions(candidates: Clause[], ctx: EngineCtx, conflicts: Conflict[]): ResolvedSet {
  const base = resolveClauseSet(candidates, ctx);
  let effective = base.effective;
  const appliedDecisions: ResolvedSet['appliedDecisions'] = [];
  for (const c of conflicts) {
    if (c.status !== 'resolved' || !c.decision) continue;
    const p = c.decision.prevailing;
    if (p !== 'a' && p !== 'b') continue;
    const kept = p === 'a' ? c.clauseA : c.clauseB;
    const dropped = p === 'a' ? c.clauseB : c.clauseA;
    if (effective.some((x) => x.id === kept.id) && effective.some((x) => x.id === dropped.id)) {
      effective = effective.filter((x) => x.id !== dropped.id);
      appliedDecisions.push({ conflict: c, dropped, kept });
    }
  }
  return { effective, removed: base.removed, appliedDecisions };
}
