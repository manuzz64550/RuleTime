import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { Download, FileBarChart2, Printer } from 'lucide-react';
import { PageHeader, PermissionGate } from '../components/common/Common';
import { ConflictStatusBadge, SeverityBadge } from '../components/ui/badges';
import { Badge, Button, Card, CardHeader, CardTitle, Tabs } from '../components/ui/primitives';
import { BATCHES, batchMap, TODAY } from '../data/schemes';
import { CONFLICT_KIND_LABEL } from '../lib/labels';
import { downloadFile, formatDate, formatDateTime, toCsv } from '../lib/utils';
import { useApp } from '../store/store';

const CSV_DATASET_NOTE = 'Synthetic demo dataset; not official regulations.';

function toReportCsv(headers: string[], rows: (string | number | null | undefined)[][]): string {
  return toCsv(
    ['Record type', 'Dataset note', ...headers],
    [
      ['metadata', CSV_DATASET_NOTE, ...headers.map(() => '')],
      ...rows.map((row) => ['data', CSV_DATASET_NOTE, ...row]),
    ],
  );
}

export default function Reports() {
  const { state, conflicts, clauses, metrics } = useApp();
  const [tab, setTab] = useState<'conflicts' | 'amendments' | 'batches' | 'audit'>('conflicts');

  const real = conflicts.filter((c) => c.isConflict);
  const supersessions = conflicts.filter((c) => !c.isConflict);

  const amendments = useMemo(
    () =>
      clauses
        .filter((c) => c.amends || c.supersedes)
        .sort((a, b) => a.publicationDate.localeCompare(b.publicationDate))
        .map((c) => ({
          clause: c,
          target: clauses.find((x) => x.id === (c.amends ?? c.supersedes)),
          relation: c.amends ? 'amends' : 'supersedes',
          record: supersessions.find((s) => s.clauseA.id === c.id),
        })),
    [clauses, supersessions],
  );

  const batchRows = useMemo(
    () =>
      BATCHES.map((b) => {
        const open = real.filter((c) => c.activeNow && c.status !== 'resolved' && c.status !== 'rejected' && c.affectedBatchIds.includes(b.id));
        return { batch: b, open, total: real.filter((c) => c.affectedBatchIds.includes(b.id)).length };
      }),
    [real],
  );

  const downloadConflicts = (fmt: 'csv' | 'json' | 'md') => {
    if (fmt === 'json') {
      downloadFile('ruletime-conflict-report.json', JSON.stringify({ generatedAt: new Date().toISOString(), asOf: TODAY, note: 'Synthetic demo dataset', conflicts: real }, null, 2), 'application/json');
      return;
    }
    if (fmt === 'csv') {
      downloadFile(
        'ruletime-conflict-report.csv',
        toReportCsv(
          ['ID', 'Severity', 'Type', 'Status', 'In force', 'Clause A', 'Clause B', 'Batches', 'Confidence', 'Conclusion', 'Reason'],
          real.map((c) => [c.id, c.severity, CONFLICT_KIND_LABEL[c.kind], c.status, c.activeNow ? 'yes' : 'no', `${c.docA.code} ${c.clauseA.number}`, `${c.docB.code} ${c.clauseB.number}`, c.affectedBatchIds.join(' '), c.confidence, c.conclusion, c.reason]),
        ),
        'text/csv;charset=utf-8',
      );
      return;
    }
    const md = [
      '# RuleTime conflict report',
      '',
      `Generated ${formatDateTime(new Date().toISOString())} · rules evaluated as of ${formatDate(TODAY)}`,
      '',
      '> Synthetic demo dataset. Not official regulations.',
      '',
      `Open conflicts: ${metrics.conflictsOpen} · in force today: ${metrics.conflictsActive} · resolved: ${real.filter((c) => c.status === 'resolved').length}`,
      '',
      ...real.map((c) => `## ${c.docA.code} ${c.clauseA.number} ↔ ${c.docB.code} ${c.clauseB.number}\n\n- Severity: ${c.severity}\n- Type: ${CONFLICT_KIND_LABEL[c.kind]}\n- Status: ${c.status}\n- Batches: ${c.affectedBatchIds.join(', ') || 'none'}\n- Reason: ${c.reason}\n- Conclusion: ${c.conclusionText}\n`),
    ].join('\n');
    downloadFile('ruletime-conflict-report.md', md, 'text/markdown;charset=utf-8');
  };

  const downloadAmendments = () => {
    downloadFile(
      'ruletime-amendment-history.csv',
      toReportCsv(
        ['Date', 'Document', 'Clause', 'Relation', 'Target', 'Before', 'After', 'Valid', 'Effective from'],
        amendments.map((a) => [
          a.clause.publicationDate,
          a.clause.docId,
          a.clause.number,
          a.relation,
          a.target ? `${a.target.docId} ${a.target.number}` : '',
          a.target?.condition ? `${a.target.condition.metric} ${a.target.condition.operator} ${a.target.condition.value}` : '',
          a.clause.condition ? `${a.clause.condition.metric} ${a.clause.condition.operator} ${a.clause.condition.value}` : '',
          a.record ? 'yes' : 'not validated',
          a.clause.effectiveStart,
        ]),
      ),
      'text/csv;charset=utf-8',
    );
  };

  const downloadBatches = () => {
    downloadFile(
      'ruletime-affected-batches.csv',
      toReportCsv(
        ['Batch', 'Scheme', 'Branch', 'Status', 'Semester', 'Open conflicts', 'All conflicts', 'Conflict IDs'],
        batchRows.map((r) => [r.batch.label, r.batch.schemeId, r.batch.branch, r.batch.status, r.batch.currentSemester, r.open.length, r.total, r.open.map((c) => c.id).join(' ')]),
      ),
      'text/csv;charset=utf-8',
    );
  };

  const downloadAudit = () => {
    downloadFile(
      'ruletime-audit-log.csv',
      toReportCsv(['Time', 'Actor', 'Role', 'Action', 'Target type', 'Target', 'Note'], state.audit.map((a) => [a.at, a.actor, a.role, a.action, a.targetType, a.targetLabel, a.note ?? ''])),
      'text/csv;charset=utf-8',
    );
  };

  return (
    <PermissionGate permission="reports" what="Report generation">
      <div>
        <PageHeader
          title="Reports"
          icon={FileBarChart2}
          description="Downloadable conflict reports, amendment histories and affected-batch summaries. Every export states that the dataset is synthetic."
          actions={
            <Button variant="secondary" size="sm" icon={Printer} onClick={() => window.print()}>
              Print
            </Button>
          }
        />

        <div className="mb-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {[
            { label: 'Conflicts in report', value: real.length, sub: `${metrics.conflictsActive} in force today` },
            { label: 'Amendment links', value: amendments.length, sub: `${metrics.supersessions} validated` },
            { label: 'Batches covered', value: BATCHES.length, sub: `${batchRows.filter((b) => b.open.length > 0).length} with open conflicts` },
            { label: 'Audit entries', value: state.audit.length, sub: 'All roles' },
          ].map((s) => (
            <Card key={s.label} className="p-4">
              <span className="text-xs text-slate-500 dark:text-slate-400">{s.label}</span>
              <p className="mt-1 text-2xl font-semibold text-slate-900 dark:text-white">{s.value}</p>
              <p className="mt-0.5 text-[11px] text-slate-400">{s.sub}</p>
            </Card>
          ))}
        </div>

        <div className="mb-3">
          <Tabs
            tabs={[
              { id: 'conflicts', label: 'Conflict report', count: real.length },
              { id: 'amendments', label: 'Amendment history', count: amendments.length },
              { id: 'batches', label: 'Affected batches', count: BATCHES.length },
              { id: 'audit', label: 'Audit log', count: state.audit.length },
            ]}
            value={tab}
            onChange={(v) => setTab(v as typeof tab)}
          />
        </div>

        {tab === 'conflicts' && (
          <Card>
            <CardHeader>
              <CardTitle>Conflict report</CardTitle>
              <div className="flex gap-2">
                <Button variant="secondary" size="sm" icon={Download} onClick={() => downloadConflicts('md')}>
                  Markdown
                </Button>
                <Button variant="secondary" size="sm" icon={Download} onClick={() => downloadConflicts('csv')}>
                  CSV
                </Button>
                <Button variant="secondary" size="sm" icon={Download} onClick={() => downloadConflicts('json')}>
                  JSON
                </Button>
              </div>
            </CardHeader>
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead>
                  <tr className="border-b border-slate-100 dark:border-slate-800">
                    <th className="th">Severity</th>
                    <th className="th">Type</th>
                    <th className="th">Clauses</th>
                    <th className="th">Batches</th>
                    <th className="th">Status</th>
                    <th className="th">Conclusion</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                  {real.map((c) => (
                    <tr key={c.id}>
                      <td className="td">
                        <SeverityBadge severity={c.severity} />
                      </td>
                      <td className="td text-xs">{CONFLICT_KIND_LABEL[c.kind]}</td>
                      <td className="td text-xs">
                        <Link to={`/conflicts/${encodeURIComponent(c.id)}`} className="link font-mono">
                          {c.docA.code} {c.clauseA.number} ↔ {c.docB.code} {c.clauseB.number}
                        </Link>
                      </td>
                      <td className="td text-xs">{c.affectedBatchIds.length}</td>
                      <td className="td">
                        <ConflictStatusBadge status={c.status} />
                      </td>
                      <td className="td max-w-sm text-xs">{c.conclusionText}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </Card>
        )}

        {tab === 'amendments' && (
          <Card>
            <CardHeader>
              <CardTitle>Amendment history</CardTitle>
              <Button variant="secondary" size="sm" icon={Download} onClick={downloadAmendments}>
                CSV
              </Button>
            </CardHeader>
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead>
                  <tr className="border-b border-slate-100 dark:border-slate-800">
                    <th className="th">Published</th>
                    <th className="th">Amending clause</th>
                    <th className="th">Relation</th>
                    <th className="th">Target</th>
                    <th className="th">Change</th>
                    <th className="th">Validation</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                  {amendments.map((a) => (
                    <tr key={a.clause.id}>
                      <td className="td text-xs whitespace-nowrap">{formatDate(a.clause.publicationDate)}</td>
                      <td className="td text-xs">
                        <Link to={`/library/${a.clause.docId}?clause=${encodeURIComponent(a.clause.id)}&page=${a.clause.page}`} className="link font-mono">
                          {a.clause.docId} {a.clause.number}
                        </Link>
                      </td>
                      <td className="td">
                        <Badge tone="indigo">{a.relation}</Badge>
                      </td>
                      <td className="td text-xs font-mono">{a.target ? `${a.target.docId} ${a.target.number}` : '—'}</td>
                      <td className="td text-xs">
                        {a.target?.condition && a.clause.condition ? `${a.target.condition.value} → ${a.clause.condition.value} ${a.clause.condition.unit}` : 'text'}
                      </td>
                      <td className="td">
                        {a.record ? <Badge tone="success">valid</Badge> : <Badge tone="warning">not validated</Badge>}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </Card>
        )}

        {tab === 'batches' && (
          <Card>
            <CardHeader>
              <CardTitle>Affected-batch summary</CardTitle>
              <Button variant="secondary" size="sm" icon={Download} onClick={downloadBatches}>
                CSV
              </Button>
            </CardHeader>
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead>
                  <tr className="border-b border-slate-100 dark:border-slate-800">
                    <th className="th">Batch</th>
                    <th className="th">Scheme</th>
                    <th className="th">Status</th>
                    <th className="th">Open conflicts today</th>
                    <th className="th">All time</th>
                    <th className="th">Conflict IDs</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                  {batchRows.map((r) => (
                    <tr key={r.batch.id}>
                      <td className="td text-xs">{batchMap[r.batch.id].label}</td>
                      <td className="td text-xs">{r.batch.schemeId.replace('SCHEME-', '')}</td>
                      <td className="td">
                        <Badge tone={r.batch.status === 'active' ? 'success' : 'slate'}>{r.batch.status}</Badge>
                      </td>
                      <td className="td">
                        {r.open.length ? <Badge tone="danger">{r.open.length}</Badge> : <Badge tone="success">0</Badge>}
                      </td>
                      <td className="td text-xs">{r.total}</td>
                      <td className="td max-w-xs text-[11px] text-slate-500 dark:text-slate-400">{r.open.map((c) => c.id.replace('CF-', '')).join(', ') || '—'}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </Card>
        )}

        {tab === 'audit' && (
          <Card>
            <CardHeader>
              <CardTitle>Audit log</CardTitle>
              <Button variant="secondary" size="sm" icon={Download} onClick={downloadAudit}>
                CSV
              </Button>
            </CardHeader>
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead>
                  <tr className="border-b border-slate-100 dark:border-slate-800">
                    <th className="th">Time</th>
                    <th className="th">Actor</th>
                    <th className="th">Action</th>
                    <th className="th">Target</th>
                    <th className="th">Note</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                  {state.audit.map((a) => (
                    <tr key={a.id}>
                      <td className="td text-xs whitespace-nowrap">{formatDateTime(a.at)}</td>
                      <td className="td text-xs">
                        {a.actor}
                        <span className="block text-[10px] text-slate-400">{a.role}</span>
                      </td>
                      <td className="td text-xs">{a.action}</td>
                      <td className="td text-xs">{a.targetLabel}</td>
                      <td className="td max-w-sm text-xs text-slate-500 dark:text-slate-400">{a.note}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </Card>
        )}
      </div>
    </PermissionGate>
  );
}
