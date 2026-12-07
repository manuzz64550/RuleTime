import { BATCHES, TODAY } from '../../data/schemes';
import type { Batch, Branch, Clause, RegulationDocument, SchemeId } from '../../types';

/** A clause is in force on `asOf` if it is approved and its validity window covers the date. */
export function isEffectiveAt(c: Clause, asOf: string): boolean {
  if (c.status === 'pending') return false;
  if (c.effectiveStart > asOf) return false;
  if (c.effectiveEnd && c.effectiveEnd < asOf) return false;
  return true;
}

export function docEffectiveAt(d: RegulationDocument, asOf: string): boolean {
  if (d.status === 'under-review' || d.status === 'rejected') return false;
  if (d.effectiveStart > asOf) return false;
  if (d.effectiveEnd && d.effectiveEnd < asOf) return false;
  return true;
}

/** Semester a batch is in on a given date (odd semesters run July–December). */
export function semesterAt(batch: Batch, date: string): number {
  const y = Number(date.slice(0, 4));
  const m = Number(date.slice(5, 7));
  const years = y - batch.admissionYear;
  const computed = m >= 7 ? years * 2 + 1 : years * 2;
  if (date >= TODAY && batch.status !== 'alumni') return Math.min(computed, batch.currentSemester);
  return computed;
}

export function scopeMatch(clause: Clause, batch: Batch, semester: number): 'match' | 'no-match' | 'unclear' {
  if (clause.scopeUnclear) return 'unclear';
  const s = clause.scope;
  if (s.schemes.length > 0 && !s.schemes.includes(batch.schemeId)) return 'no-match';
  if (s.batches && s.batches.length > 0 && !s.batches.includes(batch.id)) return 'no-match';
  if (s.branches && s.branches.length > 0 && !s.branches.includes(batch.branch)) return 'no-match';
  if (s.semesters && (semester < s.semesters[0] || semester > s.semesters[1])) return 'no-match';
  return 'match';
}

export interface ScopeOverlap {
  overlaps: boolean;
  unclear: boolean;
  schemes: SchemeId[];
  branches: Branch[] | null;
  semesters: [number, number] | null;
  batches: string[] | null;
}

export function scopeOverlap(a: Clause, b: Clause): ScopeOverlap {
  const unclear = Boolean(a.scopeUnclear || b.scopeUnclear);
  const schemes = a.scope.schemes.filter((s) => b.scope.schemes.includes(s));
  const result: ScopeOverlap = { overlaps: true, unclear, schemes, branches: null, semesters: null, batches: null };

  if (!unclear && schemes.length === 0) {
    result.overlaps = false;
    return result;
  }

  if (a.scope.branches && b.scope.branches) {
    const br = a.scope.branches.filter((x) => b.scope.branches!.includes(x));
    if (br.length === 0) {
      result.overlaps = false;
      return result;
    }
    result.branches = br;
  } else {
    result.branches = a.scope.branches ?? b.scope.branches ?? null;
  }

  if (a.scope.semesters && b.scope.semesters) {
    const lo = Math.max(a.scope.semesters[0], b.scope.semesters[0]);
    const hi = Math.min(a.scope.semesters[1], b.scope.semesters[1]);
    if (lo > hi) {
      result.overlaps = false;
      return result;
    }
    result.semesters = [lo, hi];
  } else {
    result.semesters = a.scope.semesters ?? b.scope.semesters ?? null;
  }

  if (a.scope.batches && b.scope.batches) {
    const bt = a.scope.batches.filter((x) => b.scope.batches!.includes(x));
    if (bt.length === 0) {
      result.overlaps = false;
      return result;
    }
    result.batches = bt;
  } else {
    result.batches = a.scope.batches ?? b.scope.batches ?? null;
  }

  return result;
}

export interface ValidityOverlap {
  start: string;
  end: string | null;
}

export function validityOverlap(a: Clause, b: Clause): ValidityOverlap | null {
  const start = a.effectiveStart > b.effectiveStart ? a.effectiveStart : b.effectiveStart;
  const endA = a.effectiveEnd ?? '9999-12-31';
  const endB = b.effectiveEnd ?? '9999-12-31';
  const end = endA < endB ? endA : endB;
  if (start > end) return null;
  return { start, end: end === '9999-12-31' ? null : end };
}

export function describeScope(o: ScopeOverlap): string {
  const parts: string[] = [];
  if (o.schemes.length) parts.push(o.schemes.map((s) => `Scheme ${s.replace('SCHEME-', '')}`).join(', '));
  else parts.push('scheme not stated');
  if (o.branches) parts.push(o.branches.join(', '));
  else parts.push('all branches');
  if (o.semesters) parts.push(o.semesters[0] === o.semesters[1] ? `semester ${o.semesters[0]}` : `semesters ${o.semesters[0]}–${o.semesters[1]}`);
  else parts.push('all semesters');
  if (o.batches) parts.push(`${o.batches.length} named batch${o.batches.length === 1 ? '' : 'es'}`);
  return parts.join(' · ');
}

export function batchesForScope(o: ScopeOverlap, at: string): string[] {
  return BATCHES.filter((batch) => {
    if (o.schemes.length && !o.schemes.includes(batch.schemeId)) return false;
    if (o.branches && !o.branches.includes(batch.branch)) return false;
    if (o.batches && !o.batches.includes(batch.id)) return false;
    const sem = semesterAt(batch, at);
    if (sem < 1 || sem > 8) return false;
    if (o.semesters && (sem < o.semesters[0] || sem > o.semesters[1])) return false;
    return true;
  }).map((b) => b.id);
}
