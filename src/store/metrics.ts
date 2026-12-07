import { BATCHES, TODAY } from '../data/schemes';
import { isEffectiveAt, scopeMatch } from '../services/reasoning/temporal';
import type {
  Batch,
  Clause,
  Conflict,
  ConflictKind,
  ConflictStatus,
  DocStatus,
  DocType,
  RegulationDocument,
  Severity,
} from '../types';

export interface Metrics {
  indexedRules: number;
  activeRules: number;
  verifiedRules: number;
  supersededRules: number;
  unverifiedRules: number;
  documents: number;
  documentsByType: { type: DocType; count: number }[];
  documentsByStatus: { status: DocStatus; count: number }[];
  conflictsOpen: number;
  conflictsActive: number;
  conflictsTotal: number;
  conflictsHistorical: number;
  bySeverity: { severity: Severity; count: number }[];
  byKind: { kind: ConflictKind; count: number }[];
  byStatus: { status: ConflictStatus; count: number }[];
  supersessions: number;
  carveOuts: number;
  amendments: number;
  pendingReviews: number;
  pendingDocs: number;
  activity: { month: string; documents: number; clauses: number }[];
  recentCirculars: RegulationDocument[];
  batchUpdates: { batch: Batch; semester: number; openConflicts: number; activeRules: number }[];
  resolutionRate: number;
  verificationRate: number;
}

export function computeMetrics(
  clauses: Clause[],
  docs: RegulationDocument[],
  conflicts: Conflict[],
  asOf: string = TODAY,
): Metrics {
  const docById = new Map(docs.map((d) => [d.id, d]));
  const real = conflicts.filter((c) => c.isConflict);
  const open = real.filter((c) => c.status === 'open' || c.status === 'acknowledged' || c.status === 'ambiguous');
  const activeNow = open.filter((c) => c.activeNow);
  const effective = clauses.filter((c) => isEffectiveAt(c, asOf) && docById.get(c.docId)?.status !== 'rejected');

  const typeCount = new Map<DocType, number>();
  const statusCount = new Map<DocStatus, number>();
  for (const d of docs) {
    typeCount.set(d.type, (typeCount.get(d.type) ?? 0) + 1);
    statusCount.set(d.status, (statusCount.get(d.status) ?? 0) + 1);
  }

  const sev: Severity[] = ['critical', 'high', 'medium', 'low'];
  const bySeverity = sev.map((severity) => ({ severity, count: open.filter((c) => c.severity === severity).length }));
  const kinds: ConflictKind[] = [
    'direct-contradiction',
    'eligibility-conflict',
    'numeric-threshold',
    'overlapping-validity',
    'ambiguous-applicability',
    'missing-amendment-ref',
  ];
  const byKind = kinds
    .map((kind) => ({ kind, count: open.filter((c) => c.kind === kind).length }))
    .filter((k) => k.count > 0);
  const statuses: ConflictStatus[] = ['open', 'acknowledged', 'ambiguous', 'resolved', 'rejected'];
  const byStatus = statuses.map((status) => ({ status, count: real.filter((c) => c.status === status).length }));

  const monthDocs = new Map<string, number>();
  const monthClauses = new Map<string, number>();
  for (const d of docs) {
    const m = d.publicationDate.slice(0, 7);
    monthDocs.set(m, (monthDocs.get(m) ?? 0) + 1);
  }
  for (const c of clauses) {
    const m = c.publicationDate.slice(0, 7);
    monthClauses.set(m, (monthClauses.get(m) ?? 0) + 1);
  }
  const months = Array.from(new Set([...monthDocs.keys(), ...monthClauses.keys()])).sort();
  const activity = months.map((month) => ({ month, documents: monthDocs.get(month) ?? 0, clauses: monthClauses.get(month) ?? 0 }));

  const batchUpdates = BATCHES.filter((b) => b.status !== 'alumni').map((batch) => {
    const sem = batch.currentSemester;
    const openConflicts = activeNow.filter((c) => c.affectedBatchIds.includes(batch.id)).length;
    const activeRules = effective.filter((c) => scopeMatch(c, batch, sem) === 'match').length;
    return { batch, semester: sem, openConflicts, activeRules };
  });

  const pendingDocs = docs.filter((d) => d.status === 'under-review' || d.status === 'pending-verification').length;
  const unverifiedClauses = clauses.filter((c) => c.verification !== 'verified').length;

  return {
    indexedRules: clauses.length,
    activeRules: effective.filter((c) => c.status === 'active').length,
    verifiedRules: clauses.filter((c) => c.verification === 'verified').length,
    supersededRules: clauses.filter((c) => c.status === 'superseded').length,
    unverifiedRules: unverifiedClauses,
    documents: docs.length,
    documentsByType: Array.from(typeCount.entries()).map(([type, count]) => ({ type, count })),
    documentsByStatus: Array.from(statusCount.entries()).map(([status, count]) => ({ status, count })),
    conflictsOpen: open.length,
    conflictsActive: activeNow.length,
    conflictsTotal: real.length,
    conflictsHistorical: open.filter((c) => !c.activeNow).length,
    bySeverity,
    byKind,
    byStatus,
    supersessions: conflicts.filter((c) => c.conclusion === 'supersession').length,
    carveOuts: conflicts.filter((c) => c.conclusion === 'carve-out').length,
    amendments: docs.filter((d) => d.type === 'amendment').length,
    pendingReviews: pendingDocs + unverifiedClauses + activeNow.length,
    pendingDocs,
    activity,
    recentCirculars: docs
      .filter((d) => d.type === 'circular' || d.type === 'exam-notice')
      .sort((a, b) => b.publicationDate.localeCompare(a.publicationDate))
      .slice(0, 6),
    batchUpdates,
    resolutionRate: real.length ? Math.round((real.filter((c) => c.status === 'resolved' || c.status === 'rejected').length / real.length) * 100) : 0,
    verificationRate: clauses.length ? Math.round((clauses.filter((c) => c.verification === 'verified').length / clauses.length) * 100) : 0,
  };
}
