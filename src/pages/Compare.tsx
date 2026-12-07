import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowLeftRight, Download, GitCompareArrows, Printer } from 'lucide-react';
import { PageHeader } from '../components/common/Common';
import { Badge, Button, Card, CardBody, CardHeader, EmptyState, Select, Switch, Tabs } from '../components/ui/primitives';
import { formatCondition, TOPIC_LABEL } from '../lib/labels';
import { cn, downloadFile, formatDate, slug } from '../lib/utils';
import { compareDocuments, type ClauseDiff } from '../services/reasoning/diff';
import { useApp } from '../store/store';
import { AnimatedCount, StaggeredGrid } from '../components/motion/MotionSystem';

const PRESETS = [
  { a: 'REG-2021-v1', b: 'REG-2021-v2', label: 'Scheme 2021: original → consolidated v2' },
  { a: 'REG-2019-v1', b: 'REG-2019-v1-A1', label: 'Scheme 2019: base → Amendment 1' },
  { a: 'REG-2024-v1', b: 'REG-2024-v1-A1', label: 'Scheme 2024: base → Amendment 1' },
  { a: 'REG-2021-v2', b: 'REG-2024-v1', label: 'Cross-scheme: 2021 v2 → 2024' },
];

const STATUS_TONE = { added: 'success', removed: 'danger', modified: 'warning', unchanged: 'slate' } as const;

function TextDiff({ row, side }: { row: ClauseDiff; side: 'a' | 'b' | 'unified' }) {
  if (side === 'unified') {
    return (
      <p className="text-sm leading-relaxed">
        {row.tokens.map((t, i) => (
          <span
            key={i}
            className={cn(
              t.type === 'del' && 'rounded bg-red-100 px-0.5 text-red-800 line-through dark:bg-red-500/20 dark:text-red-200',
              t.type === 'add' && 'rounded bg-emerald-100 px-0.5 text-emerald-800 dark:bg-emerald-500/20 dark:text-emerald-200',
            )}
          >
            {t.text}
          </span>
        ))}
      </p>
    );
  }
  return (
    <p className="text-sm leading-relaxed text-slate-700 dark:text-slate-200">
      {row.tokens
        .filter((t) => t.type !== (side === 'a' ? 'add' : 'del'))
        .map((t, i) => (
          <span
            key={i}
            className={cn(
              t.type === 'del' && 'rounded bg-red-100 px-0.5 text-red-800 dark:bg-red-500/20 dark:text-red-200',
              t.type === 'add' && 'rounded bg-emerald-100 px-0.5 text-emerald-800 dark:bg-emerald-500/20 dark:text-emerald-200',
            )}
          >
            {t.text}
          </span>
        ))}
    </p>
  );
}

export default function Compare() {
  const { state, clauses, docMap } = useApp();
  const [aId, setAId] = useState('REG-2021-v1');
  const [bId, setBId] = useState('REG-2021-v2');
  const [view, setView] = useState<'side' | 'unified' | 'fields'>('side');
  const [showUnchanged, setShowUnchanged] = useState(false);

  const docA = docMap.get(aId);
  const docB = docMap.get(bId);

  const comparison = useMemo(() => (docA && docB ? compareDocuments(docA, docB, clauses) : null), [docA, docB, clauses]);

  const rows = useMemo(() => (comparison ? comparison.rows.filter((r) => showUnchanged || r.status !== 'unchanged') : []), [comparison, showUnchanged]);

  const exportMarkdown = () => {
    if (!comparison || !docA || !docB) return;
    const lines = [
      `# Rule comparison: ${docA.code} → ${docB.code}`,
      '',
      `- A: ${docA.title} (${docA.authority}, effective ${docA.effectiveStart})`,
      `- B: ${docB.title} (${docB.authority}, effective ${docB.effectiveStart})`,
      `- Added ${comparison.summary.added}, removed ${comparison.summary.removed}, modified ${comparison.summary.modified}, unchanged ${comparison.summary.unchanged}`,
      '',
      'Synthetic demo dataset — not official regulations.',
      '',
    ];
    for (const r of comparison.rows) {
      if (r.status === 'unchanged') continue;
      lines.push(`## ${r.b?.number ?? r.a?.number} — ${r.b?.title ?? r.a?.title} (${r.status})`);
      if (r.a) lines.push(`- A: ${r.a.text}`);
      if (r.b) lines.push(`- B: ${r.b.text}`);
      for (const s of r.changeSummary) lines.push(`- ${s}`);
      lines.push('');
    }
    downloadFile(`ruletime-compare-${slug(docA.code)}-vs-${slug(docB.code)}.md`, lines.join('\n'), 'text/markdown;charset=utf-8');
  };

  const exportJson = () => {
    if (!comparison || !docA || !docB) return;
    downloadFile(
      `ruletime-compare-${slug(docA.code)}-vs-${slug(docB.code)}.json`,
      JSON.stringify({ a: docA, b: docB, summary: comparison.summary, rows: comparison.rows.map((r) => ({ status: r.status, a: r.a, b: r.b, changes: r.changeSummary, fields: r.fields })) }, null, 2),
      'application/json',
    );
  };

  const docs = state.documents.filter((d) => d.origin !== 'proposal');

  return (
    <div>
      <PageHeader
        title="Rule Comparison"
        icon={GitCompareArrows}
        description="Compare two regulation versions clause by clause. Additions are green, deletions red and modified conditions amber."
        actions={
          <>
            <Button variant="secondary" size="sm" icon={Download} onClick={exportMarkdown}>
              Markdown
            </Button>
            <Button variant="secondary" size="sm" icon={Download} onClick={exportJson}>
              JSON
            </Button>
            <Button variant="secondary" size="sm" icon={Printer} onClick={() => window.print()}>
              Print
            </Button>
          </>
        }
      />

      <Card className="mb-4">
        <CardBody className="space-y-3">
          <div className="grid gap-3 md:grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)]">
            <div>
              <label className="label" htmlFor="cmp-a">
                Version A
              </label>
              <Select id="cmp-a" value={aId} onChange={(e) => setAId(e.target.value)}>
                {docs.map((d) => (
                  <option key={d.id} value={d.id}>
                    {d.code} — {d.title}
                  </option>
                ))}
              </Select>
            </div>
            <div className="flex items-end">
              <Button
                variant="secondary"
                size="md"
                icon={ArrowLeftRight}
                onClick={() => {
                  setAId(bId);
                  setBId(aId);
                }}
                aria-label="Swap versions"
              >
                Swap
              </Button>
            </div>
            <div>
              <label className="label" htmlFor="cmp-b">
                Version B
              </label>
              <Select id="cmp-b" value={bId} onChange={(e) => setBId(e.target.value)}>
                {docs.map((d) => (
                  <option key={d.id} value={d.id}>
                    {d.code} — {d.title}
                  </option>
                ))}
              </Select>
            </div>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-xs font-medium text-slate-500 dark:text-slate-400">Presets</span>
            {PRESETS.map((p) => (
              <Button key={p.label} variant={aId === p.a && bId === p.b ? 'primary' : 'secondary'} size="xs" onClick={() => { setAId(p.a); setBId(p.b); }}>
                {p.label}
              </Button>
            ))}
          </div>
        </CardBody>
      </Card>

      {docA && docB && comparison && (
        <>
          <div className="mb-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            {[
              { label: 'Added', value: comparison.summary.added, tone: 'success' as const },
              { label: 'Removed', value: comparison.summary.removed, tone: 'danger' as const },
              { label: 'Modified', value: comparison.summary.modified, tone: 'warning' as const },
              { label: 'Unchanged', value: comparison.summary.unchanged, tone: 'slate' as const },
            ].map((s) => (
              <Card key={s.label} className="p-3">
                <span className="text-[11px] text-slate-500 dark:text-slate-400">{s.label}</span>
                <span className="mt-1 flex items-center gap-2">
                  <span className="text-xl font-semibold text-slate-900 dark:text-white"><AnimatedCount value={s.value} /></span>
                  <Badge tone={s.tone}>clauses</Badge>
                </span>
              </Card>
            ))}
          </div>

          <div className="mb-3 flex flex-wrap items-center gap-3">
            <Tabs
              tabs={[
                { id: 'side', label: 'Side by side' },
                { id: 'unified', label: 'Unified diff' },
                { id: 'fields', label: 'Structured fields' },
              ]}
              value={view}
              onChange={(v) => setView(v as typeof view)}
            />
            <Switch checked={showUnchanged} onChange={setShowUnchanged} label="Show unchanged" id="cmp-unchanged" />
          </div>

          {rows.length === 0 ? (
            <Card>
              <EmptyState icon={GitCompareArrows} title="No differences to show" description="These versions have no differing clauses under the current filter." />
            </Card>
          ) : (
            <StaggeredGrid className="space-y-3">
              {rows.map((r) => (
                <Card key={r.key}>
                  <CardHeader className="flex-wrap">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-mono text-xs font-semibold text-slate-800 dark:text-slate-100">{r.b?.number ?? r.a?.number}</span>
                      <span className="text-xs text-slate-600 dark:text-slate-300">{r.b?.title ?? r.a?.title}</span>
                      <Badge tone={STATUS_TONE[r.status]}>{r.status}</Badge>
                      {(r.b ?? r.a) && <Badge tone="neutral">{TOPIC_LABEL[(r.b ?? r.a)!.topic]}</Badge>}
                    </div>
                    <div className="flex items-center gap-2 text-[11px]">
                      {r.a && (
                        <Link to={`/library/${r.a.docId}?clause=${encodeURIComponent(r.a.id)}&page=${r.a.page}`} className="link">
                          A: p.{r.a.page}
                        </Link>
                      )}
                      {r.b && (
                        <Link to={`/library/${r.b.docId}?clause=${encodeURIComponent(r.b.id)}&page=${r.b.page}`} className="link">
                          B: p.{r.b.page}
                        </Link>
                      )}
                    </div>
                  </CardHeader>
                  <CardBody className="space-y-3">
                    {view === 'side' && (
                      <div className="grid gap-3 md:grid-cols-2">
                        <div className="rounded-lg border border-slate-200 p-3 dark:border-slate-800">
                          <p className="mb-1.5 text-[11px] font-semibold tracking-wider text-slate-400 uppercase">
                            A · {docA.code} · effective {formatDate(r.a?.effectiveStart)}
                          </p>
                          {r.a ? <TextDiff row={r} side="a" /> : <p className="text-sm text-slate-400">Not present in version A.</p>}
                        </div>
                        <div className="rounded-lg border border-slate-200 p-3 dark:border-slate-800">
                          <p className="mb-1.5 text-[11px] font-semibold tracking-wider text-slate-400 uppercase">
                            B · {docB.code} · effective {formatDate(r.b?.effectiveStart)}
                          </p>
                          {r.b ? <TextDiff row={r} side="b" /> : <p className="text-sm text-slate-400">Not present in version B.</p>}
                        </div>
                      </div>
                    )}
                    {view === 'unified' && (
                      <div className="rounded-lg border border-slate-200 p-3 dark:border-slate-800">
                        <TextDiff row={r} side="unified" />
                      </div>
                    )}
                    {view === 'fields' && (
                      <div className="overflow-x-auto">
                        <table className="w-full">
                          <thead>
                            <tr className="border-b border-slate-100 dark:border-slate-800">
                              <th className="th">Field</th>
                              <th className="th">A</th>
                              <th className="th">B</th>
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                            {r.fields.map((f) => (
                              <tr key={f.field} className={cn(f.changed && 'bg-amber-50/60 dark:bg-amber-500/5')}>
                                <td className="td text-xs font-medium whitespace-nowrap">{f.field}</td>
                                <td className="td text-xs">{f.before}</td>
                                <td className="td text-xs">{f.after}</td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    )}

                    <div className="flex flex-wrap items-center gap-2 text-[11px] text-slate-500 dark:text-slate-400">
                      <span>Threshold A: {formatCondition(r.a?.condition)}</span>
                      <span>→</span>
                      <span>Threshold B: {formatCondition(r.b?.condition)}</span>
                    </div>

                    {r.changeSummary.length > 0 && (
                      <ul className="space-y-1 rounded-lg bg-slate-50 p-2.5 text-[11px] text-slate-600 dark:bg-slate-800/50 dark:text-slate-300">
                        {r.changeSummary.map((s, i) => (
                          <li key={i} className="flex gap-1.5">
                            <span className="text-amber-500" aria-hidden>
                              •
                            </span>
                            {s}
                          </li>
                        ))}
                      </ul>
                    )}
                  </CardBody>
                </Card>
              ))}
            </StaggeredGrid>
          )}
        </>
      )}
    </div>
  );
}
