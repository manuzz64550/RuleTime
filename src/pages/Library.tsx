import { useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { FileUp, Grid2X2, List, Search, ShieldAlert } from 'lucide-react';
import { DisclaimerBanner, PageHeader } from '../components/common/Common';
import { UploadModal } from '../components/library/UploadModal';
import { DocStatusBadge, DocTypeBadge, SyntheticBadge } from '../components/ui/badges';
import { Badge, Button, Card, CardBody, EmptyState, Input, Select, Tooltip } from '../components/ui/primitives';
import { BATCHES, batchMap } from '../data/schemes';
import { formatDate } from '../lib/utils';
import { useApp } from '../store/store';
import type { DocStatus, DocType } from '../types';

type SortKey = 'date-desc' | 'date-asc' | 'code' | 'title';

export default function Library() {
  const { state, clauses, can } = useApp();
  const [params, setParams] = useSearchParams();
  const [query, setQuery] = useState('');
  const [type, setType] = useState<DocType | 'all'>('all');
  const [status, setStatus] = useState<DocStatus | 'all'>('all');
  const [batchId, setBatchId] = useState('all');
  const [from, setFrom] = useState('');
  const [to, setTo] = useState('');
  const [sort, setSort] = useState<SortKey>('date-desc');
  const [view, setView] = useState<'table' | 'grid'>('table');
  const [uploadOpen, setUploadOpen] = useState(() => params.get('upload') === '1');
  const closeUpload = () => {
    setUploadOpen(false);
    if (params.get('upload')) setParams({}, { replace: true });
  };

  const clauseCount = useMemo(() => {
    const m = new Map<string, number>();
    for (const c of clauses) m.set(c.docId, (m.get(c.docId) ?? 0) + 1);
    return m;
  }, [clauses]);

  const docs = useMemo(() => {
    const q = query.trim().toLowerCase();
    const batch = batchId !== 'all' ? batchMap[batchId] : undefined;
    return state.documents
      .filter((d) => {
        if (state.schemeFilter !== 'all' && d.schemeIds.length && !d.schemeIds.includes(state.schemeFilter)) return false;
        if (type !== 'all' && d.type !== type) return false;
        if (status !== 'all' && d.status !== status) return false;
        if (batch && !(d.batchIds?.includes(batch.id) || d.schemeIds.includes(batch.schemeId))) return false;
        if (from && d.publicationDate < from) return false;
        if (to && d.publicationDate > to) return false;
        if (q && !`${d.code} ${d.title} ${d.summary} ${d.authority}`.toLowerCase().includes(q)) return false;
        return true;
      })
      .sort((a, b) => {
        if (sort === 'date-desc') return b.publicationDate.localeCompare(a.publicationDate);
        if (sort === 'date-asc') return a.publicationDate.localeCompare(b.publicationDate);
        if (sort === 'code') return a.code.localeCompare(b.code);
        return a.title.localeCompare(b.title);
      });
  }, [state.documents, state.schemeFilter, query, type, status, batchId, from, to, sort]);

  const activeFilters = [query, type !== 'all', status !== 'all', batchId !== 'all', from, to].filter(Boolean).length;
  const canUpload = can('upload');

  return (
    <div>
      <DisclaimerBanner />
      <PageHeader
        title="Document Library"
        description="Regulations, amendments, circulars, examination notices and academic calendars. Every document carries its authority, publication date, effective window and verification state."
        actions={
          <>
            <div className="flex rounded-lg border border-slate-200 p-0.5 dark:border-slate-700" role="group" aria-label="View">
              <button onClick={() => setView('table')} aria-pressed={view === 'table'} className={`rounded-md p-1.5 ${view === 'table' ? 'bg-slate-100 text-slate-900 dark:bg-slate-800 dark:text-white' : 'text-slate-400'}`} aria-label="Table view">
                <List className="h-4 w-4" />
              </button>
              <button onClick={() => setView('grid')} aria-pressed={view === 'grid'} className={`rounded-md p-1.5 ${view === 'grid' ? 'bg-slate-100 text-slate-900 dark:bg-slate-800 dark:text-white' : 'text-slate-400'}`} aria-label="Grid view">
                <Grid2X2 className="h-4 w-4" />
              </button>
            </div>
            {canUpload ? (
              <Button variant="primary" size="sm" icon={FileUp} onClick={() => setUploadOpen(true)}>
                Upload document
              </Button>
            ) : (
              <Tooltip content="Uploading requires the Faculty or Administrator role" side="bottom">
                <span>
                  <Button variant="secondary" size="sm" icon={ShieldAlert} disabled>
                    Upload (Faculty+)
                  </Button>
                </span>
              </Tooltip>
            )}
          </>
        }
      />

      <Card className="mb-4">
        <CardBody className="grid gap-3 sm:grid-cols-2 lg:grid-cols-6">
          <div className="lg:col-span-2">
            <label className="label" htmlFor="lib-q">
              Search
            </label>
            <div className="relative">
              <Search className="pointer-events-none absolute top-1/2 left-2.5 h-4 w-4 -translate-y-1/2 text-slate-400" aria-hidden />
              <Input id="lib-q" value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Code, title, authority…" className="pl-8" />
            </div>
          </div>
          <div>
            <label className="label" htmlFor="lib-type">
              Document type
            </label>
            <Select id="lib-type" value={type} onChange={(e) => setType(e.target.value as DocType | 'all')}>
              <option value="all">All types</option>
              <option value="regulation">Regulation</option>
              <option value="amendment">Amendment</option>
              <option value="circular">Circular</option>
              <option value="exam-notice">Exam notice</option>
              <option value="calendar">Academic calendar</option>
            </Select>
          </div>
          <div>
            <label className="label" htmlFor="lib-status">
              Status
            </label>
            <Select id="lib-status" value={status} onChange={(e) => setStatus(e.target.value as DocStatus | 'all')}>
              <option value="all">All statuses</option>
              <option value="active">Active</option>
              <option value="superseded">Superseded</option>
              <option value="under-review">Under review</option>
              <option value="pending-verification">Pending verification</option>
              <option value="rejected">Rejected</option>
            </Select>
          </div>
          <div>
            <label className="label" htmlFor="lib-batch">
              Applies to batch
            </label>
            <Select id="lib-batch" value={batchId} onChange={(e) => setBatchId(e.target.value)}>
              <option value="all">Any batch</option>
              {BATCHES.map((b) => (
                <option key={b.id} value={b.id}>
                  {b.shortLabel}
                </option>
              ))}
            </Select>
          </div>
          <div>
            <label className="label" htmlFor="lib-sort">
              Sort
            </label>
            <Select id="lib-sort" value={sort} onChange={(e) => setSort(e.target.value as SortKey)}>
              <option value="date-desc">Newest published</option>
              <option value="date-asc">Oldest published</option>
              <option value="code">Document code</option>
              <option value="title">Title</option>
            </Select>
          </div>
          <div className="sm:col-span-2 lg:col-span-6 flex flex-wrap items-end gap-3">
            <div>
              <label className="label" htmlFor="lib-from">
                Published from
              </label>
              <Input id="lib-from" type="date" value={from} onChange={(e) => setFrom(e.target.value)} className="w-40" />
            </div>
            <div>
              <label className="label" htmlFor="lib-to">
                Published to
              </label>
              <Input id="lib-to" type="date" value={to} onChange={(e) => setTo(e.target.value)} className="w-40" />
            </div>
            {activeFilters > 0 && (
              <Button
                variant="ghost"
                size="sm"
                onClick={() => {
                  setQuery('');
                  setType('all');
                  setStatus('all');
                  setBatchId('all');
                  setFrom('');
                  setTo('');
                }}
              >
                Clear {activeFilters} filter{activeFilters === 1 ? '' : 's'}
              </Button>
            )}
            <span className="ml-auto text-xs text-slate-500 dark:text-slate-400">
              {docs.length} of {state.documents.length} documents
            </span>
          </div>
        </CardBody>
      </Card>

      {docs.length === 0 ? (
        <Card>
          <EmptyState icon={Search} title="No documents match these filters" description="Try clearing a filter or searching by document code." />
        </Card>
      ) : view === 'table' ? (
        <Card className="overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead>
                <tr className="border-b border-slate-100 bg-slate-50/60 dark:border-slate-800 dark:bg-slate-900">
                  <th className="th">Document</th>
                  <th className="th">Type</th>
                  <th className="th">Authority</th>
                  <th className="th">Schemes</th>
                  <th className="th">Published</th>
                  <th className="th">Effective</th>
                  <th className="th">Status</th>
                  <th className="th">Clauses</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {docs.map((d) => (
                  <tr key={d.id} className="hover:bg-slate-50/70 dark:hover:bg-slate-800/40">
                    <td className="td max-w-xs">
                      <Link to={`/library/${d.id}`} className="block">
                        <span className="font-mono text-[11px] font-medium text-indigo-600 dark:text-indigo-400">{d.code}</span>
                        <span className="mt-0.5 block text-sm font-medium text-slate-800 hover:underline dark:text-slate-100">{d.title}</span>
                      </Link>
                      {d.origin !== 'seed' && <Badge tone="indigo" className="mt-1">Uploaded</Badge>}
                    </td>
                    <td className="td">
                      <DocTypeBadge type={d.type} />
                    </td>
                    <td className="td text-xs">
                      {d.authority}
                      <span className="block text-[10px] text-slate-400">rank {d.authorityRank}</span>
                    </td>
                    <td className="td text-xs">{d.schemeIds.length ? d.schemeIds.map((s) => s.replace('SCHEME-', '')).join(', ') : <span className="text-amber-600 dark:text-amber-400">not stated</span>}</td>
                    <td className="td text-xs whitespace-nowrap">{formatDate(d.publicationDate)}</td>
                    <td className="td text-xs whitespace-nowrap">
                      {formatDate(d.effectiveStart)}
                      <span className="block text-[10px] text-slate-400">→ {d.effectiveEnd ? formatDate(d.effectiveEnd) : 'open'}</span>
                    </td>
                    <td className="td">
                      <DocStatusBadge status={d.status} />
                    </td>
                    <td className="td text-xs">{clauseCount.get(d.id) ?? 0}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Card>
      ) : (
        <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
          {docs.map((d) => (
            <Link key={d.id} to={`/library/${d.id}`} className="card block p-4 transition-colors hover:border-indigo-300 dark:hover:border-indigo-500/40">
              <div className="flex flex-wrap items-center gap-1.5">
                <DocTypeBadge type={d.type} />
                <DocStatusBadge status={d.status} />
                {d.origin === 'seed' && <SyntheticBadge />}
              </div>
              <p className="mt-2 font-mono text-[11px] text-slate-500 dark:text-slate-400">{d.code}</p>
              <h3 className="mt-0.5 line-clamp-2 text-sm font-semibold text-slate-900 dark:text-white">{d.title}</h3>
              <p className="mt-1.5 line-clamp-2 text-xs leading-relaxed text-slate-500 dark:text-slate-400">{d.summary}</p>
              <div className="mt-3 flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] text-slate-500 dark:text-slate-400">
                <span>{d.authority}</span>
                <span>·</span>
                <span>{formatDate(d.publicationDate)}</span>
                <span>·</span>
                <span>{clauseCount.get(d.id) ?? 0} clauses</span>
              </div>
            </Link>
          ))}
        </div>
      )}

      <UploadModal open={uploadOpen} onClose={closeUpload} />
    </div>
  );
}
