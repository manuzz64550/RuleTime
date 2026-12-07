import { useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import { CalendarClock, ChevronLeft, ChevronRight, Info, ZoomIn, ZoomOut } from 'lucide-react';
import { PageHeader } from '../components/common/Common';
import { DocStatusBadge, DocTypeBadge } from '../components/ui/badges';
import { Badge, Button, Card, CardBody, CardHeader, CardTitle, Input, Select, Switch } from '../components/ui/primitives';
import { BATCHES, batchMap, TODAY } from '../data/schemes';
import { formatCondition, TOPIC_LABEL } from '../lib/labels';
import { cn, daysBetween, formatDate } from '../lib/utils';
import { isEffectiveAt, scopeMatch, semesterAt } from '../services/reasoning/temporal';
import { useApp } from '../store/store';
import { MOTION, StaggeredGrid, useMotionMode } from '../components/motion/MotionSystem';
import type { DocType, RegulationDocument, SchemeId, Topic } from '../types';

const MIN = '2019-01-01';
const MAX = '2027-12-31';
const ROW_H = 38;

const TYPE_COLOR: Record<DocType, string> = {
  regulation: 'bg-indigo-500',
  amendment: 'bg-violet-500',
  circular: 'bg-sky-500',
  'exam-notice': 'bg-teal-500',
  calendar: 'bg-slate-400',
};

export default function Timeline() {
  const { state, clauses, docMap } = useApp();
  const motionMode = useMotionMode();
  const [params] = useSearchParams();
  const schemeParam = params.get('scheme');
  const schemeFilter = schemeParam && schemeParam !== 'all' ? (schemeParam as SchemeId) : state.schemeFilter;
  const [asOf, setAsOf] = useState(TODAY);
  const [zoom, setZoom] = useState<'years' | 'months'>('years');
  const [selected, setSelected] = useState<string | null>(null);
  const [showPublication, setShowPublication] = useState(true);
  const [types, setTypes] = useState<DocType[]>(['regulation', 'amendment', 'circular', 'exam-notice', 'calendar']);
  const [topicFilter, setTopicFilter] = useState<Topic | 'all'>('all');

  const docs = useMemo(() => {
    return state.documents
      .filter((d) => types.includes(d.type))
      .filter((d) => schemeFilter === 'all' || !d.schemeIds.length || d.schemeIds.includes(schemeFilter))
      .sort((a, b) => a.publicationDate.localeCompare(b.publicationDate));
  }, [state.documents, schemeFilter, types]);

  const totalDays = daysBetween(MIN, MAX);
  const width = zoom === 'years' ? 1080 : Math.round((totalDays / 30.4) * 46);
  const x = (date: string) => Math.max(0, Math.min(width, (daysBetween(MIN, date) / totalDays) * width));
  const todayX = x(TODAY);
  const asOfX = x(asOf);

  const ticks = useMemo(() => {
    const out: { date: string; label: string; major: boolean }[] = [];
    for (let y = 2019; y <= 2027; y++) {
      out.push({ date: `${y}-01-01`, label: String(y), major: true });
      if (zoom === 'months') {
        for (let m = 2; m <= 12; m++) out.push({ date: `${y}-${String(m).padStart(2, '0')}-01`, label: formatDate(`${y}-${String(m).padStart(2, '0')}-01`).slice(0, 3), major: false });
      } else {
        out.push({ date: `${y}-07-01`, label: '', major: false });
      }
    }
    return out;
  }, [zoom]);

  const inForce = useMemo(() => {
    return clauses
      .filter((c) => (topicFilter === 'all' || c.topic === topicFilter) && isEffectiveAt(c, asOf))
      .filter((c) => {
        if (state.schemeFilter === 'all') return true;
        const d = docMap.get(c.docId);
        return !d?.schemeIds.length || d.schemeIds.includes(state.schemeFilter);
      })
      .sort((a, b) => a.topic.localeCompare(b.topic) || a.docId.localeCompare(b.docId));
  }, [clauses, asOf, topicFilter, state.schemeFilter, docMap]);

  const notYet = clauses.filter((c) => c.status !== 'pending' && c.effectiveStart > asOf && (topicFilter === 'all' || c.topic === topicFilter)).length;
  const expired = clauses.filter((c) => c.status !== 'pending' && c.effectiveEnd && c.effectiveEnd < asOf && (topicFilter === 'all' || c.topic === topicFilter)).length;

  const grouped = useMemo(() => {
    const m = new Map<Topic, typeof inForce>();
    for (const c of inForce) {
      if (!m.has(c.topic)) m.set(c.topic, []);
      m.get(c.topic)!.push(c);
    }
    return Array.from(m.entries());
  }, [inForce]);

  const selectedDoc: RegulationDocument | undefined = selected ? docMap.get(selected) : undefined;
  const selectedClauses = useMemo(() => (selected ? clauses.filter((c) => c.docId === selected) : []), [clauses, selected]);

  const batchRows = useMemo(
    () =>
      BATCHES.filter((b) => state.schemeFilter === 'all' || b.schemeId === state.schemeFilter).map((b) => {
        const sem = semesterAt(b, asOf);
        const rules = sem >= 1 && sem <= 8 ? inForce.filter((c) => scopeMatch(c, b, sem) === 'match').length : 0;
        return { batch: b, semester: sem, rules };
      }),
    [state.schemeFilter, asOf, inForce],
  );

  const toggleType = (t: DocType) => setTypes((prev) => (prev.includes(t) ? prev.filter((x) => x !== t) : [...prev, t]));

  return (
    <div>
      <PageHeader
        title="Regulation Timeline"
        icon={CalendarClock}
        description="Publication dates and effective dates are different things. A document is published once but may take effect later, and may stop applying to some batches while remaining in force for others."
      />

      <Card className="mb-4">
        <CardBody className="space-y-3">
          <div className="flex flex-wrap items-end gap-3">
            <div>
              <label className="label" htmlFor="tl-asof">
                Explore rules as of
              </label>
              <div className="flex items-center gap-1">
                <Button variant="ghost" size="icon" onClick={() => setAsOf(shift(asOf, -1))} aria-label="Previous day">
                  <ChevronLeft className="h-4 w-4" />
                </Button>
                <Input id="tl-asof" type="date" value={asOf} min={MIN} max={MAX} onChange={(e) => e.target.value && setAsOf(e.target.value)} className="w-40" />
                <Button variant="ghost" size="icon" onClick={() => setAsOf(shift(asOf, 1))} aria-label="Next day">
                  <ChevronRight className="h-4 w-4" />
                </Button>
              </div>
            </div>
            <div className="flex flex-wrap gap-1.5">
              {[
                { label: 'Today', date: TODAY },
                { label: '1 Jan 2020', date: '2020-01-01' },
                { label: '1 Sep 2023', date: '2023-09-01' },
                { label: '1 Jul 2024', date: '2024-07-01' },
                { label: '1 Jan 2027', date: '2027-01-01' },
              ].map((p) => (
                <Button key={p.date} variant={asOf === p.date ? 'primary' : 'secondary'} size="sm" onClick={() => setAsOf(p.date)}>
                  {p.label}
                </Button>
              ))}
            </div>
            <div className="ml-auto flex items-center gap-2">
              <Button variant="secondary" size="sm" icon={zoom === 'years' ? ZoomIn : ZoomOut} onClick={() => setZoom((z) => (z === 'years' ? 'months' : 'years'))}>
                {zoom === 'years' ? 'Zoom to months' : 'Zoom to years'}
              </Button>
            </div>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-xs font-medium text-slate-500 dark:text-slate-400">Document types</span>
            {(['regulation', 'amendment', 'circular', 'exam-notice', 'calendar'] as DocType[]).map((t) => (
              <button
                key={t}
                onClick={() => toggleType(t)}
                aria-pressed={types.includes(t)}
                className={cn('chip transition-opacity', types.includes(t) ? 'border-slate-300 bg-white text-slate-700 dark:border-slate-600 dark:bg-slate-800 dark:text-slate-200' : 'border-slate-200 bg-slate-50 text-slate-400 opacity-60 dark:border-slate-800 dark:bg-slate-900')}
              >
                <span className={cn('h-2 w-2 rounded-full', TYPE_COLOR[t])} aria-hidden />
                {t}
              </button>
            ))}
            <div className="ml-auto">
              <Switch checked={showPublication} onChange={setShowPublication} label="Show publication markers" id="tl-pub" />
            </div>
          </div>
        </CardBody>
      </Card>

      <div className="mb-4 grid gap-4 lg:grid-cols-[minmax(0,1fr)_320px]">
        <Card className="overflow-hidden">
          <CardHeader>
            <CardTitle>Documents over time</CardTitle>
            <div className="flex flex-wrap items-center gap-3 text-[11px] text-slate-500 dark:text-slate-400">
              <span className="flex items-center gap-1">
                <span className="h-2.5 w-2.5 rounded-full border-2 border-slate-400 bg-white" aria-hidden />
                publication date
              </span>
              <span className="flex items-center gap-1">
                <span className="h-2 w-4 rounded-sm bg-indigo-500" aria-hidden />
                effective period
              </span>
              <span className="flex items-center gap-1">
                <span className="h-3 w-0.5 bg-red-500" aria-hidden />
                selected date
              </span>
            </div>
          </CardHeader>
          <div className="max-h-[560px] overflow-auto">
            <div className="flex" style={{ width: width + 190 }}>
              <div className="sticky left-0 z-20 w-[190px] shrink-0 border-r border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900">
                <div className="h-7 border-b border-slate-100 px-3 text-[10px] leading-7 font-semibold tracking-wider text-slate-400 uppercase dark:border-slate-800">Document</div>
                {docs.map((d) => (
                  <button
                    key={d.id}
                    onClick={() => setSelected(d.id)}
                    className={cn(
                      'flex w-full items-center gap-1.5 border-b border-slate-50 px-3 text-left dark:border-slate-800/60',
                      selected === d.id ? 'bg-indigo-50 dark:bg-indigo-500/10' : 'hover:bg-slate-50 dark:hover:bg-slate-800/40',
                    )}
                    style={{ height: ROW_H }}
                  >
                    <span className={cn('h-2 w-2 shrink-0 rounded-full', TYPE_COLOR[d.type], d.status === 'superseded' && 'opacity-40')} aria-hidden />
                    <span className="truncate font-mono text-[11px] text-slate-700 dark:text-slate-200">{d.code}</span>
                  </button>
                ))}
              </div>

              <div className="relative" style={{ width, height: 28 + docs.length * ROW_H }}>
                {ticks.map((t) => (
                  <div key={t.date} className={cn('absolute top-0 bottom-0 border-l', t.major ? 'border-slate-200 dark:border-slate-700' : 'border-slate-100 dark:border-slate-800/70')} style={{ left: x(t.date) }}>
                    {t.label && <span className={cn('absolute top-1 pl-1 text-[10px]', t.major ? 'font-semibold text-slate-500 dark:text-slate-400' : 'text-slate-400')}>{t.label}</span>}
                  </div>
                ))}
                <div className="absolute top-0 bottom-0 z-10 w-0.5 bg-slate-400/50" style={{ left: todayX }} aria-hidden>
                  <span className="absolute top-0 left-1 rounded bg-slate-500 px-1 text-[9px] text-white">today</span>
                </div>
                <div className="absolute top-0 bottom-0 z-10 w-0.5 bg-red-500" style={{ left: asOfX }} aria-hidden>
                  <span className="absolute top-0 -left-1 rounded bg-red-500 px-1 text-[9px] text-white">{formatDate(asOf)}</span>
                </div>

                {docs.map((d, i) => {
                  const top = 28 + i * ROW_H;
                  const startX = x(d.effectiveStart);
                  const endX = x(d.effectiveEnd ?? MAX);
                  const pubX = x(d.publicationDate);
                  const isSelected = selected === d.id;
                  const pending = d.status === 'under-review' || d.status === 'pending-verification';
                  return (
                    <div key={d.id} className="absolute right-0 left-0 border-b border-slate-50 dark:border-slate-800/60" style={{ top, height: ROW_H }}>
                      {showPublication && (
                        <>
                          <span className="absolute top-1/2 h-px -translate-y-1/2 border-t border-dashed border-slate-300 dark:border-slate-600" style={{ left: pubX, width: Math.max(0, startX - pubX) }} aria-hidden />
                          <button
                            onClick={() => setSelected(d.id)}
                            title={`${d.code} published ${formatDate(d.publicationDate)}`}
                            className="absolute top-1/2 h-2.5 w-2.5 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-slate-400 bg-white dark:border-slate-500 dark:bg-slate-900"
                            style={{ left: pubX }}
                            aria-label={`${d.code} published ${formatDate(d.publicationDate)}`}
                          />
                        </>
                      )}
                      <button
                        onClick={() => setSelected(d.id)}
                        title={`${d.code} effective ${formatDate(d.effectiveStart)}${d.effectiveEnd ? ` to ${formatDate(d.effectiveEnd)}` : ' onwards'}`}
                        className={cn(
                          'absolute top-1/2 h-3.5 -translate-y-1/2 rounded-sm transition-opacity',
                          d.status === 'superseded' ? 'bg-slate-300 dark:bg-slate-600' : TYPE_COLOR[d.type],
                          pending && 'opacity-40',
                          isSelected && 'ring-2 ring-indigo-500 ring-offset-1',
                        )}
                        style={{ left: startX, width: Math.max(6, endX - startX) }}
                        aria-label={`${d.code} effective ${formatDate(d.effectiveStart)}${d.effectiveEnd ? ` to ${formatDate(d.effectiveEnd)}` : ' onwards'}`}
                      />
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        </Card>

        <div className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle>{selectedDoc ? selectedDoc.code : 'Select a document'}</CardTitle>
              {selectedDoc && <DocStatusBadge status={selectedDoc.status} />}
            </CardHeader>
            <CardBody className="space-y-2 text-xs">
              <AnimatePresence mode="wait" initial={false}>
                <motion.div
                  key={selectedDoc?.id ?? 'empty-selection'}
                  initial={motionMode === 'full' ? { opacity: 0, y: 5 } : { opacity: 0 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: motionMode === 'full' ? -3 : 0 }}
                  transition={{ duration: motionMode === 'full' ? MOTION.panel : 0.12, ease: MOTION.ease }}
                >
                  {!selectedDoc && <p className="muted">Click a bar or a publication marker to inspect its dates and amendment relationships.</p>}
                  {selectedDoc && (
                    <>
                  <p className="font-medium text-slate-800 dark:text-slate-100">{selectedDoc.title}</p>
                  <div className="flex flex-wrap gap-1.5">
                    <DocTypeBadge type={selectedDoc.type} />
                    <Badge tone="neutral">{selectedDoc.authority}</Badge>
                  </div>
                  <dl className="space-y-1 pt-1">
                    <div className="flex justify-between gap-2">
                      <dt className="text-slate-400">Published</dt>
                      <dd className="font-medium text-slate-700 dark:text-slate-200">{formatDate(selectedDoc.publicationDate)}</dd>
                    </div>
                    <div className="flex justify-between gap-2">
                      <dt className="text-slate-400">Effective from</dt>
                      <dd className="font-medium text-slate-700 dark:text-slate-200">{formatDate(selectedDoc.effectiveStart)}</dd>
                    </div>
                    <div className="flex justify-between gap-2">
                      <dt className="text-slate-400">Effective to</dt>
                      <dd className="font-medium text-slate-700 dark:text-slate-200">{selectedDoc.effectiveEnd ? formatDate(selectedDoc.effectiveEnd) : 'open'}</dd>
                    </div>
                    <div className="flex justify-between gap-2">
                      <dt className="text-slate-400">In force on {formatDate(asOf)}</dt>
                      <dd className="font-medium">
                        {selectedDoc.effectiveStart <= asOf && (!selectedDoc.effectiveEnd || selectedDoc.effectiveEnd >= asOf) ? (
                          <span className="text-emerald-600 dark:text-emerald-400">yes</span>
                        ) : (
                          <span className="text-slate-400">no</span>
                        )}
                      </dd>
                    </div>
                  </dl>
                  <div className="space-y-1 pt-1">
                    {selectedDoc.amends.map((id) => (
                      <Link key={id} to={`/library/${id}`} className="link block text-[11px]">
                        Amends {docMap.get(id)?.code}
                      </Link>
                    ))}
                    {selectedDoc.supersedes.map((id) => (
                      <Link key={id} to={`/library/${id}`} className="link block text-[11px]">
                        Supersedes {docMap.get(id)?.code}
                      </Link>
                    ))}
                    {selectedDoc.amendedBy.map((id) => (
                      <Link key={id} to={`/library/${id}`} className="link block text-[11px]">
                        Amended by {docMap.get(id)?.code}
                      </Link>
                    ))}
                    {selectedDoc.references.map((id) => (
                      <Link key={id} to={`/library/${id}`} className="link block text-[11px]">
                        References {docMap.get(id)?.code}
                      </Link>
                    ))}
                  </div>
                  <div className="pt-1">
                    <p className="mb-1 text-[11px] font-medium text-slate-500 dark:text-slate-400">Clauses ({selectedClauses.length})</p>
                    <ul className="space-y-1">
                      {selectedClauses.slice(0, 6).map((c) => (
                        <li key={c.id} className="flex items-center gap-1.5 text-[11px]">
                          <Link to={`/library/${selectedDoc.id}?clause=${encodeURIComponent(c.id)}&page=${c.page}`} className="link font-mono">
                            {c.number}
                          </Link>
                          <span className="truncate text-slate-500 dark:text-slate-400">{c.title}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                    </>
                  )}
                </motion.div>
              </AnimatePresence>
            </CardBody>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Batches on {formatDate(asOf)}</CardTitle>
            </CardHeader>
            <div className="max-h-64 overflow-y-auto">
              <table className="w-full">
                <thead>
                  <tr className="border-b border-slate-100 dark:border-slate-800">
                    <th className="th">Batch</th>
                    <th className="th">Semester</th>
                    <th className="th">Rules</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                  {batchRows.map((r) => (
                    <tr key={r.batch.id}>
                      <td className="td text-xs">{r.batch.shortLabel}</td>
                      <td className="td text-xs">{r.semester >= 1 && r.semester <= 8 ? `S${r.semester}` : r.semester > 8 ? 'graduated' : 'not admitted'}</td>
                      <td className="td text-xs">{r.rules}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </Card>
        </div>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Rules in force on {formatDate(asOf)}</CardTitle>
          <div className="flex items-center gap-2">
            <Select value={topicFilter} onChange={(e) => setTopicFilter(e.target.value as Topic | 'all')} className="h-8 w-44 py-1 text-xs" aria-label="Filter by topic">
              <option value="all">All topics</option>
              {Object.entries(TOPIC_LABEL).map(([k, v]) => (
                <option key={k} value={k}>
                  {v}
                </option>
              ))}
            </Select>
            <Badge tone="success">{inForce.length} in force</Badge>
            <Badge tone="slate">{expired} expired</Badge>
            <Badge tone="indigo">{notYet} not yet</Badge>
          </div>
        </CardHeader>
        <CardBody>
          {grouped.length === 0 ? (
            <p className="muted">No clause is in force on this date for the selected filters.</p>
          ) : (
            <StaggeredGrid className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">
              {grouped.map(([topic, list]) => (
                <div key={topic} className="rounded-lg border border-slate-200 p-3 dark:border-slate-800">
                  <div className="mb-2 flex items-center justify-between">
                    <span className="text-xs font-semibold text-slate-800 dark:text-slate-100">{TOPIC_LABEL[topic]}</span>
                    <Badge tone="neutral">{list.length}</Badge>
                  </div>
                  <ul className="space-y-1.5">
                    {list.map((c) => (
                      <li key={c.id} className="text-[11px]">
                        <Link to={`/library/${c.docId}?clause=${encodeURIComponent(c.id)}&page=${c.page}`} className="link font-mono">
                          {docMap.get(c.docId)?.code} {c.number}
                        </Link>
                        <span className="ml-1.5 text-slate-600 dark:text-slate-300">{formatCondition(c.condition)}</span>
                        <span className="block text-slate-400">
                          {formatDate(c.effectiveStart)} → {c.effectiveEnd ? formatDate(c.effectiveEnd) : 'open'}
                          {c.supersededByClause ? ' · superseded later' : ''}
                        </span>
                      </li>
                    ))}
                  </ul>
                </div>
              ))}
            </StaggeredGrid>
          )}
          <p className="mt-3 flex items-start gap-1.5 text-[11px] text-slate-400">
            <Info className="mt-0.5 h-3.5 w-3.5 shrink-0" aria-hidden />
            A clause is shown when its own validity window covers the date and it has not been validly amended or superseded by another clause that is already in force on that date. Unapproved documents are never shown.
          </p>
        </CardBody>
      </Card>
    </div>
  );
}

function shift(date: string, days: number): string {
  const d = new Date(`${date}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() + days);
  const iso = d.toISOString().slice(0, 10);
  return iso < MIN ? MIN : iso > MAX ? MAX : iso;
}

export { batchMap };
