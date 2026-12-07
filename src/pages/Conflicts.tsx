import { useMemo, useState } from 'react';
import { AlertTriangle, CheckCircle2, Download, RefreshCw, Search, ShieldCheck } from 'lucide-react';
import { ConflictRow, DisclaimerBanner, PageHeader } from '../components/common/Common';
import { Badge, Button, Card, CardBody, CardHeader, CardTitle, EmptyState, Input, Select, Switch, Tabs } from '../components/ui/primitives';
import { BATCHES, batchMap } from '../data/schemes';
import { useConflictScan } from '../hooks/useConflictScan';
import { CONFLICT_KIND_LABEL, CONFLICT_STATUS_LABEL } from '../lib/labels';
import { downloadFile, toCsv } from '../lib/utils';
import { useApp } from '../store/store';
import type { ConflictKind, ConflictStatus, Severity } from '../types';

export default function Conflicts() {
  const { conflicts, state, metrics } = useApp();
  const scan = useConflictScan();
  const [tab, setTab] = useState<'conflicts' | 'resolved-by-rule'>('conflicts');
  const [query, setQuery] = useState('');
  const [severity, setSeverity] = useState<Severity | 'all'>('all');
  const [kind, setKind] = useState<ConflictKind | 'all'>('all');
  const [status, setStatus] = useState<ConflictStatus | 'all' | 'unresolved'>('unresolved');
  const [time, setTime] = useState<'all' | 'active' | 'historical' | 'upcoming'>('all');
  const [batchId, setBatchId] = useState('all');
  const [sort, setSort] = useState<'severity' | 'confidence' | 'recent'>('severity');
  const [showRejected, setShowRejected] = useState(false);

  const real = useMemo(() => conflicts.filter((c) => c.isConflict), [conflicts]);
  const ruleBased = useMemo(() => conflicts.filter((c) => !c.isConflict), [conflicts]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    const sevOrder: Severity[] = ['low', 'medium', 'high', 'critical'];
    return (tab === 'conflicts' ? real : ruleBased)
      .filter((c) => {
        if (state.schemeFilter !== 'all' && c.affectedSchemes.length && !c.affectedSchemes.includes(state.schemeFilter)) return false;
        if (tab === 'conflicts') {
          if (!showRejected && c.status === 'rejected') return false;
          if (status === 'unresolved' && !(c.status === 'open' || c.status === 'acknowledged' || c.status === 'ambiguous')) return false;
          if (status !== 'all' && status !== 'unresolved' && c.status !== status) return false;
        }
        if (severity !== 'all' && c.severity !== severity) return false;
        if (kind !== 'all' && c.kind !== kind && !c.secondaryKinds.includes(kind)) return false;
        if (time === 'active' && !c.activeNow) return false;
        if (time === 'historical' && (c.activeNow || c.flags.includes('upcoming'))) return false;
        if (time === 'upcoming' && !c.flags.includes('upcoming')) return false;
        if (batchId !== 'all' && !c.affectedBatchIds.includes(batchId)) return false;
        if (q && !`${c.docA.code} ${c.docB.code} ${c.clauseA.number} ${c.clauseB.number} ${c.reason} ${c.conclusionText}`.toLowerCase().includes(q)) return false;
        return true;
      })
      .sort((a, b) => {
        if (sort === 'confidence') return b.confidence - a.confidence;
        if (sort === 'recent') return b.overlapStart.localeCompare(a.overlapStart);
        const sd = sevOrder.indexOf(b.severity) - sevOrder.indexOf(a.severity);
        return sd !== 0 ? sd : b.confidence - a.confidence;
      });
  }, [tab, real, ruleBased, state.schemeFilter, showRejected, status, severity, kind, time, batchId, query, sort]);

  const exportCsv = () => {
    downloadFile(
      'ruletime-conflicts.csv',
      toCsv(
        ['ID', 'Severity', 'Kind', 'Status', 'Clause A', 'Clause B', 'Threshold A', 'Threshold B', 'Affected batches', 'Overlap start', 'Overlap end', 'Confidence', 'Conclusion', 'Reason'],
        filtered.map((c) => [
          c.id,
          c.severity,
          CONFLICT_KIND_LABEL[c.kind],
          c.status,
          `${c.docA.code} ${c.clauseA.number}`,
          `${c.docB.code} ${c.clauseB.number}`,
          c.clauseA.condition ? `${c.clauseA.condition.metric} ${c.clauseA.condition.operator} ${c.clauseA.condition.value}` : '',
          c.clauseB.condition ? `${c.clauseB.condition.metric} ${c.clauseB.condition.operator} ${c.clauseB.condition.value}` : '',
          c.affectedBatchIds.join(' '),
          c.overlapStart,
          c.overlapEnd ?? 'open',
          c.confidence,
          c.conclusion,
          c.reason,
        ]),
      ),
      'text/csv;charset=utf-8',
    );
  };

  const unresolvedCount = real.filter((c) => c.status === 'open' || c.status === 'acknowledged' || c.status === 'ambiguous').length;

  return (
    <div>
      <DisclaimerBanner />
      <PageHeader
        title="Conflict Detection"
        icon={AlertTriangle}
        description="Clauses that apply to the same students at the same time but demand different things. Valid supersession and express exceptions are shown separately from genuine contradiction."
        actions={
          <>
            <Button variant="secondary" size="sm" icon={Download} onClick={exportCsv}>
              Export CSV
            </Button>
            <Button variant="primary" size="sm" icon={RefreshCw} loading={scan.running} onClick={scan.run}>
              Run scan
            </Button>
          </>
        }
      />

      <div className="mb-4 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
        {[
          { label: 'Unresolved', value: unresolvedCount, tone: 'danger' as const, filter: () => { setTab('conflicts'); setStatus('unresolved'); setTime('all'); } },
          { label: 'In force today', value: real.filter((c) => c.activeNow && c.status !== 'resolved' && c.status !== 'rejected').length, tone: 'danger' as const, filter: () => { setTab('conflicts'); setStatus('unresolved'); setTime('active'); } },
          { label: 'Resolved', value: real.filter((c) => c.status === 'resolved').length, tone: 'success' as const, filter: () => { setTab('conflicts'); setStatus('resolved'); setTime('all'); } },
          { label: 'Left ambiguous', value: real.filter((c) => c.status === 'ambiguous').length, tone: 'warning' as const, filter: () => { setTab('conflicts'); setStatus('ambiguous'); setTime('all'); } },
          { label: 'Valid supersessions', value: metrics.supersessions, tone: 'indigo' as const, filter: () => { setTab('resolved-by-rule'); setStatus('all'); } },
          { label: 'Express exceptions', value: metrics.carveOuts, tone: 'indigo' as const, filter: () => { setTab('resolved-by-rule'); setStatus('all'); } },
        ].map((s) => (
          <button key={s.label} onClick={s.filter} className="card p-3 text-left transition-colors hover:border-indigo-300 dark:hover:border-indigo-500/40">
            <span className="text-[11px] text-slate-500 dark:text-slate-400">{s.label}</span>
            <span className="mt-1 flex items-center gap-2">
              <span className="text-xl font-semibold text-slate-900 dark:text-white">{s.value}</span>
              <Badge tone={s.tone}>{s.tone === 'danger' ? 'needs decision' : s.tone === 'success' ? 'decided' : s.tone === 'warning' ? 'open' : 'by rule'}</Badge>
            </span>
          </button>
        ))}
      </div>

      <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_300px]">
        <div>
          <div className="mb-3 flex flex-wrap items-center gap-3">
            <Tabs
              tabs={[
                { id: 'conflicts', label: 'Contradictions', count: real.length },
                { id: 'resolved-by-rule', label: 'Supersession & exceptions', count: ruleBased.length },
              ]}
              value={tab}
              onChange={(v) => setTab(v as typeof tab)}
            />
            <span className="text-xs text-slate-500 dark:text-slate-400">
              {filtered.length} shown · last scan {new Date(state.lastScanAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
            </span>
          </div>

          <Card className="mb-3">
            <CardBody className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
              <div className="sm:col-span-2">
                <label className="label" htmlFor="cf-q">
                  Search
                </label>
                <div className="relative">
                  <Search className="pointer-events-none absolute top-1/2 left-2.5 h-4 w-4 -translate-y-1/2 text-slate-400" aria-hidden />
                  <Input id="cf-q" value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Document, clause or reason…" className="pl-8" />
                </div>
              </div>
              <div>
                <label className="label" htmlFor="cf-sev">
                  Severity
                </label>
                <Select id="cf-sev" value={severity} onChange={(e) => setSeverity(e.target.value as Severity | 'all')}>
                  <option value="all">Any severity</option>
                  <option value="critical">Critical</option>
                  <option value="high">High</option>
                  <option value="medium">Medium</option>
                  <option value="low">Low</option>
                </Select>
              </div>
              <div>
                <label className="label" htmlFor="cf-kind">
                  Type
                </label>
                <Select id="cf-kind" value={kind} onChange={(e) => setKind(e.target.value as ConflictKind | 'all')}>
                  <option value="all">Any type</option>
                  {Object.entries(CONFLICT_KIND_LABEL).map(([k, v]) => (
                    <option key={k} value={k}>
                      {v}
                    </option>
                  ))}
                </Select>
              </div>
              {tab === 'conflicts' && (
                <div>
                  <label className="label" htmlFor="cf-status">
                    Decision status
                  </label>
                  <Select id="cf-status" value={status} onChange={(e) => setStatus(e.target.value as typeof status)}>
                    <option value="unresolved">Unresolved (open, acknowledged, ambiguous)</option>
                    <option value="all">All</option>
                    {Object.entries(CONFLICT_STATUS_LABEL).map(([k, v]) => (
                      <option key={k} value={k}>
                        {v}
                      </option>
                    ))}
                  </Select>
                </div>
              )}
              <div>
                <label className="label" htmlFor="cf-time">
                  Validity
                </label>
                <Select id="cf-time" value={time} onChange={(e) => setTime(e.target.value as typeof time)}>
                  <option value="all">Any period</option>
                  <option value="active">In force today</option>
                  <option value="historical">Historical</option>
                  <option value="upcoming">Upcoming</option>
                </Select>
              </div>
              <div>
                <label className="label" htmlFor="cf-batch">
                  Affected batch
                </label>
                <Select id="cf-batch" value={batchId} onChange={(e) => setBatchId(e.target.value)}>
                  <option value="all">Any batch</option>
                  {BATCHES.map((b) => (
                    <option key={b.id} value={b.id}>
                      {b.shortLabel}
                    </option>
                  ))}
                </Select>
              </div>
              <div>
                <label className="label" htmlFor="cf-sort">
                  Sort
                </label>
                <Select id="cf-sort" value={sort} onChange={(e) => setSort(e.target.value as typeof sort)}>
                  <option value="severity">Severity</option>
                  <option value="confidence">Confidence</option>
                  <option value="recent">Most recent overlap</option>
                </Select>
              </div>
              {tab === 'conflicts' && (
                <div className="flex items-end pb-1">
                  <Switch checked={showRejected} onChange={setShowRejected} label="Show rejected" id="cf-rejected" />
                </div>
              )}
            </CardBody>
          </Card>

          <div className="space-y-2">
            {filtered.length === 0 ? (
              <Card>
                <EmptyState
                  icon={tab === 'conflicts' ? CheckCircle2 : ShieldCheck}
                  title={tab === 'conflicts' ? 'No conflicts match these filters' : 'No supersession records match'}
                  description={tab === 'conflicts' ? 'Widen the filters, or switch to Supersession & exceptions to see changes that are valid by rule.' : undefined}
                />
              </Card>
            ) : (
              filtered.map((c) => <ConflictRow key={c.id} conflict={c} showStatus={tab === 'conflicts'} />)
            )}
          </div>
        </div>

        <aside className="space-y-3">
          <Card>
            <CardHeader>
              <CardTitle>How detection works</CardTitle>
            </CardHeader>
            <CardBody className="space-y-2.5 text-xs leading-relaxed text-slate-600 dark:text-slate-300">
              <p>
                <strong className="font-semibold text-slate-800 dark:text-slate-100">1. Candidate pairs.</strong> Clauses on the same topic in different documents whose scope (scheme, branch, batch, semester) and validity windows overlap.
              </p>
              <p>
                <strong className="font-semibold text-slate-800 dark:text-slate-100">2. Precedence.</strong> A clause that is validly amended, superseded or exempted by another clause in the pair is not a conflict. An amendment is valid only if the amending authority is equal or higher, or the amended text delegates the power to it, and the amendment is prospective.
              </p>
              <p>
                <strong className="font-semibold text-slate-800 dark:text-slate-100">3. Incompatibility.</strong> Opposing stances, different thresholds on the same metric, different dates for the same event, or an unstated scope.
              </p>
              <p>
                <strong className="font-semibold text-slate-800 dark:text-slate-100">4. No silent resolution.</strong> Authority, explicit amendments, scope, exceptions and dates are reported, but a newer document is never assumed to win. Unresolved cases stay unresolved until an administrator decides.
              </p>
            </CardBody>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Legend</CardTitle>
            </CardHeader>
            <CardBody className="space-y-2 text-xs">
              <div className="flex items-center gap-2">
                <span className="h-2.5 w-2.5 rounded-full bg-red-500" aria-hidden />
                <span>Red — contradiction in force</span>
              </div>
              <div className="flex items-center gap-2">
                <span className="h-2.5 w-2.5 rounded-full bg-amber-500" aria-hidden />
                <span>Amber — uncertainty or ambiguity</span>
              </div>
              <div className="flex items-center gap-2">
                <span className="h-2.5 w-2.5 rounded-full bg-emerald-500" aria-hidden />
                <span>Green — applicable or resolved</span>
              </div>
              <div className="flex items-center gap-2">
                <span className="h-2.5 w-2.5 rounded-full bg-slate-400" aria-hidden />
                <span>Grey — superseded, historical or rejected</span>
              </div>
              <p className="muted pt-1">Affected batches are computed by intersecting both clauses with every batch semester that overlaps the validity window.</p>
            </CardBody>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Affected batches</CardTitle>
            </CardHeader>
            <CardBody className="space-y-1.5 p-3">
              {BATCHES.filter((b) => b.status !== 'alumni').map((b) => {
                const n = real.filter((c) => c.activeNow && c.status !== 'resolved' && c.status !== 'rejected' && c.affectedBatchIds.includes(b.id)).length;
                return (
                  <button key={b.id} onClick={() => setBatchId(batchId === b.id ? 'all' : b.id)} className="flex w-full items-center gap-2 rounded-md px-2 py-1.5 text-left text-xs hover:bg-slate-50 dark:hover:bg-slate-800/60">
                    <span className={batchId === b.id ? 'font-semibold text-indigo-600 dark:text-indigo-400' : 'text-slate-700 dark:text-slate-200'}>{batchMap[b.id].label}</span>
                    <span className="ml-auto">
                      {n > 0 ? <Badge tone="danger">{n}</Badge> : <Badge tone="success">0</Badge>}
                    </span>
                  </button>
                );
              })}
            </CardBody>
          </Card>
        </aside>
      </div>
    </div>
  );
}
