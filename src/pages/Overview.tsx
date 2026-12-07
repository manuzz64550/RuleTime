import { useMemo } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  Activity,
  AlertTriangle,
  Bookmark,
  ArrowRight,
  BookOpen,
  CalendarClock,
  CheckCircle2,
  FileUp,
  GitCompareArrows,
  MessageSquareText,
  Network,
  RefreshCw,
  ShieldCheck,
  UserCheck,
  Users,
} from 'lucide-react';
import { Background, ReactFlow } from '@xyflow/react';
import '@xyflow/react/dist/style.css';
import { Bar, BarChart, CartesianGrid, Cell, Pie, PieChart, ResponsiveContainer, Tooltip as ChartTooltip, XAxis, YAxis } from 'recharts';
import { nodeTypes } from '../components/graph/RtNode';
import { AnimatedIcon, type IconTone } from '../components/common/AnimatedIcon';
import { ConflictRow, DisclaimerBanner, PageHeader } from '../components/common/Common';
import { DocStatusBadge, EligibilityBadge } from '../components/ui/badges';
import { Badge, Button, Card, CardBody, CardHeader, CardTitle, EmptyState } from '../components/ui/primitives';
import { AnimatedCount, StaggeredGrid } from '../components/motion/MotionSystem';
import { BATCHES, batchMap } from '../data/schemes';
import { useConflictScan } from '../hooks/useConflictScan';
import { CONFLICT_KIND_LABEL, ROLE_LABEL } from '../lib/labels';
import { formatDate, formatDateTime } from '../lib/utils';
import { buildGraph, NODE_SIZE } from '../services/reasoning/graph';
import { evaluateEligibility } from '../services/reasoning/eligibility';
import { useApp } from '../store/store';
import type { Role, Severity } from '../types';

const SEVERITY_COLOR: Record<Severity, string> = { critical: '#dc2626', high: '#ef4444', medium: '#f59e0b', low: '#94a3b8' };

const METRIC_TONE: Record<string, IconTone> = { indigo: 'indigo', red: 'rose', amber: 'amber', emerald: 'emerald', slate: 'blue' };

const SHORT_KIND: Record<string, string> = {
  'direct-contradiction': 'Direct contradiction',
  'numeric-threshold': 'Thresholds',
  'eligibility-conflict': 'Eligibility',
  'overlapping-validity': 'Validity overlap',
  'ambiguous-applicability': 'Ambiguous scope',
  'missing-amendment-ref': 'Missing reference',
};

function MetricCard({
  label,
  value,
  sub,
  icon: Icon,
  tone = 'indigo',
  to,
}: {
  label: string;
  value: number | string;
  sub: string;
  icon: React.ComponentType<{ className?: string }>;
  tone?: 'indigo' | 'red' | 'amber' | 'emerald' | 'slate';
  to: string;
}) {
  const iconTone = METRIC_TONE[tone];
  return (
    <Link to={to} className="card group block p-4 transition-colors hover:border-indigo-300 dark:hover:border-indigo-500/40">
      <div className="flex items-start justify-between gap-2">
        <span className="text-xs font-medium text-slate-500 dark:text-slate-400">{label}</span>
        <AnimatedIcon icon={Icon} tone={iconTone} size="md" />
      </div>
      <p className="mt-2 text-2xl font-semibold tracking-tight text-slate-900 dark:text-white">
        <AnimatedCount value={value} />
      </p>
      <p className="mt-1 flex items-center gap-1 text-[11px] text-slate-500 dark:text-slate-400">
        {sub}
        <ArrowRight className="h-3 w-3 opacity-0 transition-opacity group-hover:opacity-100" aria-hidden />
      </p>
    </Link>
  );
}

const ROLE_COPY: Record<Role, { title: string; body: string; links: { to: string; label: string }[] }> = {
  administrator: {
    title: 'Administrator workspace',
    body: 'You can verify clauses, approve documents, resolve conflicts and run what-if simulations. Every decision is written to the audit log.',
    links: [
      { to: '/administration', label: 'Review queue' },
      { to: '/conflicts', label: 'Adjudicate conflicts' },
      { to: '/impact', label: 'Simulate an amendment' },
      { to: '/administration?tab=clarifications', label: 'Clarification requests' },
    ],
  },
  faculty: {
    title: 'Faculty workspace',
    body: 'You can upload circulars, verify extracted clauses and flag conflicts. Conflict decisions and user management are reserved for administrators.',
    links: [
      { to: '/library', label: 'Upload a document' },
      { to: '/administration?tab=verification', label: 'Verify clauses' },
      { to: '/administration?tab=clarifications', label: 'Clarification requests' },
      { to: '/reports', label: 'Download reports' },
    ],
  },
  student: {
    title: 'Student workspace',
    body: 'Ask what applies to your batch, check eligibility with evidence, and see where the rules disagree. Administrative actions are hidden.',
    links: [
      { to: '/ask', label: 'Ask a question' },
      { to: '/eligibility', label: 'Check eligibility' },
      { to: '/timeline', label: 'See how rules changed' },
    ],
  },
};

export default function Overview() {
  const { state, clauses, conflicts, metrics, currentUser } = useApp();
  const navigate = useNavigate();
  const scan = useConflictScan();

  const scheme = state.schemeFilter;
  const scopedDocs = useMemo(() => state.documents.filter((d) => scheme === 'all' || !d.schemeIds.length || d.schemeIds.includes(scheme)), [state.documents, scheme]);
  const scopedConflicts = useMemo(
    () => conflicts.filter((c) => c.isConflict && (scheme === 'all' || !c.affectedSchemes.length || c.affectedSchemes.includes(scheme))),
    [conflicts, scheme],
  );
  const scopedClauses = useMemo(() => {
    const docIds = new Set(scopedDocs.map((d) => d.id));
    return clauses.filter((c) => docIds.has(c.docId));
  }, [clauses, scopedDocs]);

  const openConflicts = scopedConflicts.filter((c) => c.status === 'open' || c.status === 'acknowledged' || c.status === 'ambiguous');
  const severityData = (['critical', 'high', 'medium', 'low'] as Severity[])
    .map((severity) => ({ name: severity, value: openConflicts.filter((c) => c.severity === severity).length }))
    .filter((d) => d.value > 0);

  const kindData = useMemo(() => {
    const m = new Map<string, number>();
    for (const c of openConflicts) m.set(c.kind, (m.get(c.kind) ?? 0) + 1);
    return Array.from(m.entries()).map(([kind, count]) => ({ kind: SHORT_KIND[kind as keyof typeof CONFLICT_KIND_LABEL] ?? kind, count }));
  }, [openConflicts]);

  const activityData = useMemo(() => {
    const m = new Map<string, number>();
    for (const d of scopedDocs) m.set(d.publicationDate.slice(0, 7), (m.get(d.publicationDate.slice(0, 7)) ?? 0) + 1);
    return Array.from(m.entries())
      .sort()
      .map(([month, count]) => ({ month, label: formatDate(`${month}-01`).slice(0, 3) + ' ' + month.slice(2, 4), count }));
  }, [scopedDocs]);

  const miniGraph = useMemo(() => {
    const g = buildGraph(
      { clauses, docs: state.documents, conflicts },
      { nodeTypes: ['regulation', 'amendment', 'circular', 'conflict'], edgeTypes: ['AMENDS', 'SUPERSEDES', 'CONTRADICTS', 'REFERENCES'], scheme, asOf: null, search: '' },
    );
    return {
      nodes: g.nodes.map((n) => ({ ...n, style: { width: NODE_SIZE[n.data.nodeType].w, height: NODE_SIZE[n.data.nodeType].h } })),
      edges: g.edges,
    };
  }, [clauses, state.documents, conflicts, scheme]);

  const eligibility = useMemo(
    () => (state.role === 'student' ? evaluateEligibility(state.profile, { clauses, docs: state.documents, conflicts, asOf: '2026-12-02' }) : []),
    [state.role, state.profile, clauses, state.documents, conflicts],
  );

  const roleCopy = ROLE_COPY[state.role];
  const dark = state.settings.theme === 'dark' || (state.settings.theme === 'system' && typeof window !== 'undefined' && Boolean(window.matchMedia?.('(prefers-color-scheme: dark)').matches));
  const axisTick = { fontSize: 10, fill: dark ? '#94a3b8' : '#64748b' };
  const gridColor = dark ? '#1e293b' : '#e2e8f0';
  const tooltipStyle = { fontSize: 12, borderRadius: 8, backgroundColor: dark ? '#0f172a' : '#ffffff', borderColor: dark ? '#334155' : '#e2e8f0', color: dark ? '#e2e8f0' : '#0f172a' };
  const batchUpdates = metrics.batchUpdates.filter((b) => scheme === 'all' || b.batch.schemeId === scheme);

  return (
    <div>
      <DisclaimerBanner />
      <PageHeader
        title={`Good ${new Date().getHours() < 12 ? 'morning' : new Date().getHours() < 17 ? 'afternoon' : 'evening'}, ${currentUser.name.split(' ')[0] === 'Dr.' ? currentUser.name.split(' ').slice(0, 2).join(' ') : currentUser.name.split(' ')[0]}`}
        description="Every regulation. Every amendment. One clear answer."
        badge={<Badge tone="indigo">{ROLE_LABEL[state.role]}</Badge>}
        actions={
          <>
            {state.role !== 'student' && (
              <Button variant="secondary" size="sm" icon={RefreshCw} loading={scan.running} onClick={scan.run}>
                Run conflict scan
              </Button>
            )}
            <Button variant="primary" size="sm" icon={MessageSquareText} onClick={() => navigate('/ask')}>
              Ask RuleTime
            </Button>
          </>
        }
      />

      {scan.stages.length > 0 && (
        <Card className="mb-4">
          <CardBody className="py-3">
            <div className="flex flex-wrap items-center gap-x-6 gap-y-2">
              <span className="text-xs font-semibold text-slate-700 dark:text-slate-200">Conflict scan</span>
              {scan.stages.map((s) => (
                <span key={s.label} className="flex items-center gap-1.5 text-[11px] text-slate-500 dark:text-slate-400">
                  <CheckCircle2 className={`h-3.5 w-3.5 ${s.done ? 'text-emerald-500' : 'text-slate-300 dark:text-slate-600'}`} aria-hidden />
                  <span>
                    <strong className="font-medium text-slate-700 dark:text-slate-300">{s.label}</strong>
                    {s.done && ` — ${s.detail}`}
                  </span>
                </span>
              ))}
              <span className="ml-auto text-[10px] text-slate-400">Local deterministic engine · last scan {formatDateTime(state.lastScanAt)}</span>
            </div>
          </CardBody>
        </Card>
      )}

      <Card className="mb-4 border-indigo-200/70 bg-gradient-to-r from-indigo-50/70 via-white to-white dark:border-indigo-500/20 dark:from-indigo-500/10 dark:via-slate-900 dark:to-slate-900">
        <CardBody className="flex flex-col gap-3 sm:flex-row sm:items-center">
          <div className="min-w-0 flex-1">
            <h2 className="text-sm font-semibold text-slate-900 dark:text-white">{roleCopy.title}</h2>
            <p className="mt-1 text-xs leading-relaxed text-slate-600 dark:text-slate-300">{roleCopy.body}</p>
          </div>
          <div className="flex flex-wrap gap-2">
            {roleCopy.links.map((l) => (
              <Link key={l.to} to={l.to} className="btn btn-secondary h-8 px-2.5 text-xs">
                {l.label}
                <ArrowRight className="h-3 w-3" aria-hidden />
              </Link>
            ))}
          </div>
        </CardBody>
      </Card>

      {state.role === 'student' && eligibility.length > 0 && (
        <Card className="mb-4">
          <CardHeader>
            <CardTitle>Your eligibility snapshot</CardTitle>
            <Link to="/eligibility" className="link text-xs">
              Open checker
            </Link>
          </CardHeader>
          <CardBody className="grid gap-3 sm:grid-cols-3">
            {eligibility.map((r) => (
              <div key={r.type} className="rounded-lg border border-slate-200 p-3 dark:border-slate-800">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-medium text-slate-700 dark:text-slate-200">{r.title}</span>
                  <EligibilityBadge status={r.status} />
                </div>
                <p className="mt-2 text-[11px] leading-relaxed text-slate-500 dark:text-slate-400">{r.summary}</p>
              </div>
            ))}
          </CardBody>
        </Card>
      )}

      <StaggeredGrid className="mb-4 grid grid-cols-2 gap-3 lg:grid-cols-5">
        <MetricCard label="Indexed rules" value={scopedClauses.length} sub={`${metrics.verifiedRules} verified overall`} icon={BookOpen} to="/library" />
        <MetricCard label="Active rules today" value={scopedClauses.filter((c) => c.status === 'active' && c.effectiveStart <= '2026-12-02' && (!c.effectiveEnd || c.effectiveEnd >= '2026-12-02')).length} sub="In force on 2 Dec 2026" icon={ShieldCheck} tone="emerald" to="/timeline" />
        {state.role === 'student' ? (
          <MetricCard label="Bookmarks" value={state.bookmarks.length} sub="Saved clauses and documents" icon={Bookmark} tone="indigo" to="/bookmarks" />
        ) : (
          <MetricCard label="Open conflicts" value={openConflicts.length} sub={`${openConflicts.filter((c) => c.activeNow).length} in force today`} icon={AlertTriangle} tone="red" to="/conflicts" />
        )}
        <MetricCard label="Amendments" value={scopedDocs.filter((d) => d.type === 'amendment').length} sub={`${metrics.supersessions} valid supersessions`} icon={GitCompareArrows} tone="amber" to="/compare" />
        {state.role === 'student' ? (
          <MetricCard label="Recent circulars" value={metrics.recentCirculars.length} sub="Circulars and exam notices" icon={BookOpen} tone="slate" to="/library" />
        ) : (
          <MetricCard label="Pending reviews" value={metrics.pendingReviews} sub={`${metrics.pendingDocs} documents · ${metrics.unverifiedRules} clauses`} icon={Activity} tone="slate" to="/administration" />
        )}
      </StaggeredGrid>

      <div className="mb-4 grid grid-cols-1 gap-4 lg:grid-cols-3">
        <Card>
          <CardHeader>
            <CardTitle>Open conflicts by severity</CardTitle>
            {state.role !== 'student' && (
              <Link to="/conflicts" className="link text-xs">
                View all
              </Link>
            )}
          </CardHeader>
          <CardBody>
            {severityData.length === 0 ? (
              <EmptyState icon={CheckCircle2} title="No open conflicts" description="Every detected conflict has been resolved or rejected." />
            ) : (
              <div className="flex items-center gap-4">
                <div className="h-36 w-36 shrink-0">
                  <ResponsiveContainer width="100%" height="100%">
                    <PieChart>
                      <Pie data={severityData} dataKey="value" nameKey="name" innerRadius={34} outerRadius={58} paddingAngle={2} isAnimationActive={false}>
                        {severityData.map((d) => (
                          <Cell key={d.name} fill={SEVERITY_COLOR[d.name as Severity]} />
                        ))}
                      </Pie>
                      <ChartTooltip formatter={(v) => [`${v} conflict${v === 1 ? '' : 's'}`, '']} contentStyle={tooltipStyle} />
                    </PieChart>
                  </ResponsiveContainer>
                </div>
                <ul className="min-w-0 flex-1 space-y-2">
                  {severityData.map((d) => (
                    <li key={d.name} className="flex items-center gap-2 text-xs">
                      <span className="h-2.5 w-2.5 rounded-sm" style={{ background: SEVERITY_COLOR[d.name as Severity] }} aria-hidden />
                      <span className="capitalize text-slate-600 dark:text-slate-300">{d.name}</span>
                      <span className="ml-auto font-semibold text-slate-900 dark:text-white">{d.value}</span>
                    </li>
                  ))}
                  <li className="border-t border-slate-100 pt-2 text-[11px] text-slate-500 dark:border-slate-800">
                    Resolution rate {metrics.resolutionRate}% · {metrics.conflictsHistorical} historical
                  </li>
                </ul>
              </div>
            )}
          </CardBody>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Conflicts by type</CardTitle>
          </CardHeader>
          <CardBody>
            {kindData.length === 0 ? (
              <EmptyState icon={CheckCircle2} title="Nothing to classify" />
            ) : (
              <div className="h-36">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={kindData} layout="vertical" margin={{ left: 0, right: 12, top: 0, bottom: 0 }}>
                    <CartesianGrid horizontal={false} stroke={gridColor} strokeDasharray="3 3" />
                    <XAxis type="number" allowDecimals={false} tick={axisTick} />
                    <YAxis type="category" dataKey="kind" width={112} tick={axisTick} />
                    <ChartTooltip formatter={(v) => [`${v}`, 'Open']} contentStyle={tooltipStyle} />
                    <Bar dataKey="count" fill="#6366f1" radius={[0, 4, 4, 0]} isAnimationActive={false} barSize={14} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            )}
          </CardBody>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Documents published</CardTitle>
            <span className="muted">{scopedDocs.length} in scope</span>
          </CardHeader>
          <CardBody>
            <div className="h-36">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={activityData} margin={{ left: -20, right: 4, top: 4, bottom: 0 }}>
                  <CartesianGrid vertical={false} stroke={gridColor} strokeDasharray="3 3" />
                  <XAxis dataKey="label" tick={{ fontSize: 9, fill: axisTick.fill }} interval="preserveStartEnd" />
                  <YAxis allowDecimals={false} tick={axisTick} />
                  <ChartTooltip formatter={(v) => [`${v} document${v === 1 ? '' : 's'}`, 'Published']} contentStyle={tooltipStyle} />
                  <Bar dataKey="count" fill="#0ea5e9" radius={[3, 3, 0, 0]} isAnimationActive={false} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </CardBody>
        </Card>
      </div>

      <div className="mb-4 grid grid-cols-1 gap-4 lg:grid-cols-3">
        <Card className="lg:col-span-2">
          <CardHeader>
            <CardTitle>{state.role === 'student' ? 'Your batch' : 'Conflicts needing attention'}</CardTitle>
            <Link to={state.role === 'student' ? '/eligibility' : '/conflicts'} className="link text-xs">
              {state.role === 'student' ? 'Open eligibility checker' : 'Open conflict detection'}
            </Link>
          </CardHeader>
          <CardBody className="space-y-2">
            {state.role === 'student' ? (
              <div className="grid gap-3 sm:grid-cols-3">
                <div className="rounded-lg border border-slate-200 p-3 dark:border-slate-800">
                  <span className="text-[11px] text-slate-500 dark:text-slate-400">Batch</span>
                  <p className="mt-1 text-sm font-medium text-slate-800 dark:text-slate-100">{batchMap[state.profile.batchId]?.label ?? state.profile.batchId}</p>
                  <p className="mt-0.5 text-[11px] text-slate-400">Semester {state.profile.semester}</p>
                </div>
                <div className="rounded-lg border border-slate-200 p-3 dark:border-slate-800">
                  <span className="text-[11px] text-slate-500 dark:text-slate-400">Rules in force</span>
                  <p className="mt-1 text-2xl font-semibold text-slate-900 dark:text-white">{metrics.batchUpdates.find((b) => b.batch.id === state.profile.batchId)?.activeRules ?? 0}</p>
                  <p className="mt-0.5 text-[11px] text-slate-400">applicable to your batch today</p>
                </div>
                <div className="rounded-lg border border-slate-200 p-3 dark:border-slate-800">
                  <span className="text-[11px] text-slate-500 dark:text-slate-400">Open conflicts affecting you</span>
                  <p className="mt-1 text-2xl font-semibold text-amber-600 dark:text-amber-400">
                    {openConflicts.filter((c) => c.activeNow && c.affectedBatchIds.includes(state.profile.batchId)).length}
                  </p>
                  <p className="mt-0.5 text-[11px] text-slate-400">shown inside answers and eligibility results</p>
                </div>
              </div>
            ) : openConflicts.filter((c) => c.activeNow).length === 0 ? (
              <EmptyState icon={CheckCircle2} title="No conflicts in force today" description="Historical and upcoming conflicts remain available in Conflict Detection." />
            ) : (
              openConflicts
                .filter((c) => c.activeNow)
                .slice(0, 4)
                .map((c) => <ConflictRow key={c.id} conflict={c} />)
            )}
          </CardBody>
        </Card>

        <Card className="min-w-0">
          <CardHeader>
            <CardTitle>Recent circulars and notices</CardTitle>
            <Link to="/library" className="link text-xs">
              Library
            </Link>
          </CardHeader>
          <CardBody className="divide-y divide-slate-100 p-0 dark:divide-slate-800">
            {metrics.recentCirculars
              .filter((d) => scheme === 'all' || !d.schemeIds.length || d.schemeIds.includes(scheme))
              .slice(0, 5)
              .map((d) => (
                <Link key={d.id} to={`/library/${d.id}`} className="block min-w-0 px-4 py-3 hover:bg-slate-50 dark:hover:bg-slate-800/50">
                  <div className="flex flex-wrap items-center justify-between gap-x-2 gap-y-1">
                    <span className="min-w-0 truncate font-mono text-[11px] font-medium text-slate-700 dark:text-slate-200">{d.code}</span>
                    <DocStatusBadge status={d.status} />
                  </div>
                  <p className="mt-1 line-clamp-1 text-xs text-slate-600 dark:text-slate-300">{d.title}</p>
                  <p className="mt-0.5 text-[11px] text-slate-400">
                    Published {formatDate(d.publicationDate)} · effective {formatDate(d.effectiveStart)}
                  </p>
                </Link>
              ))}
          </CardBody>
        </Card>
      </div>

      <div className="mb-4 grid grid-cols-1 gap-4 lg:grid-cols-3">
        <Card className="min-w-0 lg:col-span-2">
          <CardHeader>
            <CardTitle>Batch updates</CardTitle>
            <span className="muted">Applicability computed for 2 Dec 2026</span>
          </CardHeader>
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead>
                <tr className="border-b border-slate-100 dark:border-slate-800">
                  <th className="th">Batch</th>
                  <th className="th">Scheme</th>
                  <th className="th">Semester</th>
                  <th className="th">Rules in force</th>
                  <th className="th">Open conflicts</th>
                  <th className="th">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {batchUpdates.map((b) => (
                  <tr key={b.batch.id} className="hover:bg-slate-50/70 dark:hover:bg-slate-800/40">
                    <td className="td">
                      <Link to={`/eligibility?batch=${b.batch.id}`} className="link font-medium">
                        {b.batch.shortLabel}
                      </Link>
                    </td>
                    <td className="td text-xs">{b.batch.schemeId.replace('SCHEME-', 'Scheme ')}</td>
                    <td className="td text-xs">S{b.semester}</td>
                    <td className="td text-xs">{b.activeRules}</td>
                    <td className="td">
                      {b.openConflicts > 0 ? <Badge tone="danger">{b.openConflicts}</Badge> : <Badge tone="success">0</Badge>}
                    </td>
                    <td className="td">
                      <Badge tone={b.batch.status === 'active' ? 'success' : 'slate'}>{b.batch.status}</Badge>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Quick actions</CardTitle>
          </CardHeader>
          <CardBody className="grid grid-cols-2 gap-2">
            {[
              { to: '/ask', label: 'Ask a question', icon: MessageSquareText },
              { to: '/library?upload=1', label: 'Upload document', icon: FileUp },
              { to: '/eligibility', label: 'Check eligibility', icon: UserCheck },
              { to: '/compare', label: 'Compare versions', icon: GitCompareArrows },
              { to: '/timeline', label: 'Explore timeline', icon: CalendarClock },
              { to: '/graph', label: 'Open graph', icon: Network },
            ].map((a) => (
              <Link key={a.to} to={a.to} className="flex items-center gap-2 rounded-lg border border-slate-200 p-2.5 text-xs font-medium text-slate-700 transition-colors hover:border-indigo-300 hover:bg-indigo-50/40 dark:border-slate-700 dark:text-slate-200 dark:hover:border-indigo-500/40 dark:hover:bg-indigo-500/5">
                <a.icon className="h-4 w-4 text-indigo-600 dark:text-indigo-400" aria-hidden />
                {a.label}
              </Link>
            ))}
          </CardBody>
        </Card>
      </div>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
        <Card className="lg:col-span-2">
          <CardHeader>
            <CardTitle>Knowledge graph preview</CardTitle>
            <Link to="/graph" className="link text-xs">
              Open full graph
            </Link>
          </CardHeader>
          <div className="h-64 w-full">
            <ReactFlow
              nodes={miniGraph.nodes}
              edges={miniGraph.edges}
              nodeTypes={nodeTypes}
              fitView
              fitViewOptions={{ padding: 0.15 }}
              nodesDraggable={false}
              nodesConnectable={false}
              elementsSelectable={false}
              zoomOnScroll={false}
              zoomOnPinch={false}
              panOnScroll={false}
              className="rounded-b-xl"
              aria-label="Preview of the regulation knowledge graph"
            >
              <Background color="#cbd5e1" gap={18} size={1} />
            </ReactFlow>
          </div>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Recent activity</CardTitle>
            <Link to="/administration?tab=audit" className="link text-xs">
              Audit log
            </Link>
          </CardHeader>
          <CardBody className="space-y-3">
            {state.audit.slice(0, 6).map((a) => (
              <div key={a.id} className="flex gap-2.5">
                <span className="mt-1 h-1.5 w-1.5 shrink-0 rounded-full bg-indigo-500" aria-hidden />
                <div className="min-w-0">
                  <p className="text-xs text-slate-700 dark:text-slate-200">
                    <strong className="font-medium">{a.actor}</strong> · {a.action}
                  </p>
                  <p className="truncate text-[11px] text-slate-500 dark:text-slate-400">{a.targetLabel}</p>
                  <p className="text-[10px] text-slate-400">{formatDateTime(a.at)}</p>
                </div>
              </div>
            ))}
            {state.audit.length === 0 && <p className="text-xs text-slate-500">No activity yet.</p>}
          </CardBody>
        </Card>
      </div>

      <div className="mt-4 flex flex-wrap items-center gap-2 text-[11px] text-slate-400">
        <Users className="h-3.5 w-3.5" aria-hidden />
        <span>
          {BATCHES.length} batches · {metrics.documents} documents · {metrics.indexedRules} clauses · verification coverage {metrics.verificationRate}%
        </span>
      </div>
    </div>
  );
}
