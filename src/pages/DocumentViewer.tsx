import { useEffect, useMemo, useState } from 'react';
import { Link, useParams, useSearchParams } from 'react-router-dom';
import {
  ArrowLeft,
  ChevronLeft,
  ChevronRight,
  Download,
  FileJson,
  FileText,
  GitBranch,
  History,
  Highlighter,
  Info,
  Printer,
  Settings2,
  ShieldCheck,
  XCircle,
} from 'lucide-react';
import { BookmarkButton, ConflictRow, PageHeader } from '../components/common/Common';
import { ClauseStatusBadge, DocStatusBadge, DocTypeBadge, SyntheticBadge, VerificationBadge } from '../components/ui/badges';
import { Badge, Button, Card, CardBody, CardHeader, CardTitle, EmptyState, Input, Modal, Tabs, Textarea, Tooltip } from '../components/ui/primitives';
import { BATCHES, batchMap, SCHEMES } from '../data/schemes';
import { MessageSquarePlus } from 'lucide-react';
import { TOPIC_LABEL, formatCondition } from '../lib/labels';
import { getDocumentPages } from '../lib/pages';
import { cn, downloadFile, formatDate, slug } from '../lib/utils';
import { useApp } from '../store/store';
import type { Clause, SchemeId } from '../types';

export default function DocumentViewer() {
  const { docId = '' } = useParams();
  const [params, setParams] = useSearchParams();
  const { docMap, clauses, conflicts, can, actions, state } = useApp();
  const doc = docMap.get(docId);

  const docClauses = useMemo(() => clauses.filter((c) => c.docId === docId).sort((a, b) => a.page - b.page || a.number.localeCompare(b.number)), [clauses, docId]);
  const pages = useMemo(() => (doc ? getDocumentPages(doc, clauses) : []), [doc, clauses]);
  const [page, setPage] = useState(1);
  const [selected, setSelected] = useState<string | null>(null);
  const [tab, setTab] = useState('clauses');
  const [highlight, setHighlight] = useState(true);
  const [zoom, setZoom] = useState<'sm' | 'base' | 'lg'>('base');
  const [editOpen, setEditOpen] = useState(false);
  const [rejectOpen, setRejectOpen] = useState(false);
  const [rejectNote, setRejectNote] = useState('');
  const [clarify, setClarify] = useState<Clause | null>(null);
  const [question, setQuestion] = useState('');
  const [edit, setEdit] = useState({ title: '', summary: '', effectiveStart: '', effectiveEnd: '', schemeIds: [] as SchemeId[] });

  // Sync the viewer with the URL so deep links from evidence cards and search open the right page.
  /* eslint-disable react-hooks/set-state-in-effect */
  useEffect(() => {
    const clauseParam = params.get('clause');
    const pageParam = Number(params.get('page'));
    const clause = docClauses.find((c) => c.id === clauseParam);
    if (clause) {
      setSelected(clause.id);
      setPage(clause.page);
    } else if (pageParam >= 1) {
      setPage(Math.min(pages.length || 1, pageParam));
    } else {
      setPage(1);
      setSelected(null);
    }
    setTab('clauses');
  }, [docId, params, docClauses, pages.length]);
  /* eslint-enable react-hooks/set-state-in-effect */

  if (!doc) {
    return (
      <Card>
        <EmptyState
          icon={FileText}
          title="Document not found"
          description="It may have been removed when the demo data was reset."
          action={
            <Link to="/library" className="btn btn-secondary h-8 px-3 text-xs">
              Back to library
            </Link>
          }
        />
      </Card>
    );
  }

  const current = pages[page - 1];
  const relatedDocs = [
    ...doc.amends.map((id) => ({ id, rel: 'Amends' })),
    ...doc.supersedes.map((id) => ({ id, rel: 'Supersedes' })),
    ...doc.amendedBy.map((id) => ({ id, rel: 'Amended by' })),
    ...doc.references.map((id) => ({ id, rel: 'References' })),
  ].filter((r) => docMap.has(r.id));
  const docConflicts = conflicts.filter((c) => c.isConflict && (c.docA.id === doc.id || c.docB.id === doc.id));
  const affectedBatches = BATCHES.filter((b) => doc.batchIds?.includes(b.id) || doc.schemeIds.includes(b.schemeId));
  const canReview = can('review');
  const canEdit = can('manage-rules');

  const downloadText = () => {
    const header = `${doc.code} — ${doc.title}\n${doc.authority} · published ${doc.publicationDate} · effective ${doc.effectiveStart}${doc.effectiveEnd ? ` to ${doc.effectiveEnd}` : ''}\nSYNTHETIC DEMO DOCUMENT — NOT AN OFFICIAL REGULATION\n\n`;
    const body = pages.map((p) => `--- Page ${p.page} ---\n${p.blocks.map((b) => b.text).join('\n\n')}`).join('\n\n');
    downloadFile(`${slug(doc.code)}.txt`, header + body);
  };
  const downloadJson = () => {
    downloadFile(
      `${slug(doc.code)}.json`,
      JSON.stringify({ document: doc, clauses: docClauses, conflicts: docConflicts.map((c) => ({ id: c.id, kind: c.kind, severity: c.severity, status: c.status, reason: c.reason })) }, null, 2),
      'application/json',
    );
  };

  const openEdit = () => {
    setEdit({ title: doc.title, summary: doc.summary, effectiveStart: doc.effectiveStart, effectiveEnd: doc.effectiveEnd ?? '', schemeIds: doc.schemeIds });
    setEditOpen(true);
  };

  const saveEdit = () => {
    if (!edit.title.trim()) return;
    actions.updateDoc(doc.id, { title: edit.title.trim(), summary: edit.summary.trim(), effectiveStart: edit.effectiveStart, effectiveEnd: edit.effectiveEnd || null, schemeIds: edit.schemeIds }, 'Metadata edited from the document viewer');
    setEditOpen(false);
  };

  const selectClause = (id: string) => {
    const c = docClauses.find((x) => x.id === id);
    if (!c) return;
    setSelected(id);
    setPage(c.page);
    setParams({ clause: id, page: String(c.page) }, { replace: true });
  };

  return (
    <div>
      <div className="mb-3">
        <Link to="/library" className="link inline-flex items-center gap-1 text-xs">
          <ArrowLeft className="h-3.5 w-3.5" aria-hidden />
          Document Library
        </Link>
      </div>
      <PageHeader
        title={doc.title}
        description={doc.summary}
        badge={
          <span className="flex flex-wrap items-center gap-1.5">
            <DocTypeBadge type={doc.type} />
            <DocStatusBadge status={doc.status} />
            {doc.origin === 'seed' ? <SyntheticBadge /> : <Badge tone="indigo">Uploaded</Badge>}
          </span>
        }
        actions={
          <>
            <BookmarkButton type="document" refId={doc.id} label={`${doc.code} — ${doc.title}`} sublabel={`${doc.type} · effective ${formatDate(doc.effectiveStart)}`} size="sm" />
            <Tooltip content="Download the text extract (.txt)" side="bottom">
              <Button variant="secondary" size="sm" icon={Download} onClick={downloadText}>
                Text
              </Button>
            </Tooltip>
            <Tooltip content="Download document, clauses and conflicts (.json)" side="bottom">
              <Button variant="secondary" size="sm" icon={FileJson} onClick={downloadJson}>
                JSON
              </Button>
            </Tooltip>
            <Tooltip content="Print this view" side="bottom">
              <Button variant="secondary" size="sm" icon={Printer} onClick={() => window.print()}>
                Print
              </Button>
            </Tooltip>
            {canEdit && (
              <Button variant="secondary" size="sm" icon={Settings2} onClick={openEdit}>
                Edit metadata
              </Button>
            )}
            {canReview && (doc.status === 'pending-verification' || doc.status === 'under-review') && (
              <>
                <Button variant="primary" size="sm" icon={ShieldCheck} onClick={() => actions.setDocStatus(doc.id, 'active', 'Approved from the document viewer')}>
                  Approve
                </Button>
                <Button variant="danger" size="sm" icon={XCircle} onClick={() => setRejectOpen(true)}>
                  Reject
                </Button>
              </>
            )}
          </>
        }
      />

      {doc.status !== 'active' && (
        <div className="mb-4 rounded-lg border border-amber-200 bg-amber-50/70 px-3 py-2 text-xs text-amber-900 dark:border-amber-500/30 dark:bg-amber-500/10 dark:text-amber-200">
          {doc.status === 'superseded'
            ? 'This document has been superseded. Its clauses still apply to the batches and dates in their own validity windows.'
            : doc.status === 'rejected'
              ? 'This document was rejected and is excluded from reasoning.'
              : 'This document is not approved. Its clauses are excluded from answers, eligibility and conflict detection.'}
        </div>
      )}

      <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_360px] lg:items-start">
        <Card className="flex flex-col lg:sticky lg:top-16">
          <CardHeader className="flex-wrap">
            <div className="flex items-center gap-1">
              <Button variant="ghost" size="icon" onClick={() => setPage((p) => Math.max(1, p - 1))} disabled={page <= 1} aria-label="Previous page">
                <ChevronLeft className="h-4 w-4" />
              </Button>
              <span className="px-1 text-xs text-slate-600 dark:text-slate-300">
                Page <strong className="font-semibold">{page}</strong> of {pages.length}
              </span>
              <Button variant="ghost" size="icon" onClick={() => setPage((p) => Math.min(pages.length, p + 1))} disabled={page >= pages.length} aria-label="Next page">
                <ChevronRight className="h-4 w-4" />
              </Button>
            </div>
            <div className="flex items-center gap-1.5">
              <label className="sr-only" htmlFor="page-jump">
                Jump to page
              </label>
              <Input
                id="page-jump"
                type="number"
                min={1}
                max={pages.length}
                value={page}
                onChange={(e) => setPage(Math.max(1, Math.min(pages.length, Number(e.target.value) || 1)))}
                className="h-8 w-16 text-center"
              />
              <div className="flex rounded-lg border border-slate-200 p-0.5 dark:border-slate-700" role="group" aria-label="Text size">
                {(['sm', 'base', 'lg'] as const).map((z) => (
                  <button key={z} onClick={() => setZoom(z)} aria-pressed={zoom === z} className={cn('rounded px-2 py-1 text-[11px]', zoom === z ? 'bg-slate-100 font-semibold text-slate-900 dark:bg-slate-800 dark:text-white' : 'text-slate-400')}>
                    {z === 'sm' ? 'A−' : z === 'base' ? 'A' : 'A+'}
                  </button>
                ))}
              </div>
              <Button variant={highlight ? 'primary' : 'secondary'} size="sm" icon={Highlighter} onClick={() => setHighlight((h) => !h)} aria-pressed={highlight}>
                Highlights
              </Button>
            </div>
          </CardHeader>
          <CardBody className="flex-1">
            <div className={cn('mx-auto max-w-2xl space-y-3', zoom === 'sm' ? 'text-xs' : zoom === 'lg' ? 'text-base' : 'text-sm')}>
              {current?.blocks.map((b, i) => {
                if (b.kind === 'heading') {
                  return (
                    <h2 key={i} className="pt-2 font-semibold text-slate-900 dark:text-white">
                      {b.text}
                    </h2>
                  );
                }
                if (b.kind === 'note') {
                  return (
                    <p key={i} className="rounded-md bg-slate-100 px-3 py-2 text-xs text-slate-500 dark:bg-slate-800 dark:text-slate-400">
                      {b.text}
                    </p>
                  );
                }
                if (b.kind === 'clause') {
                  const clause = docClauses.find((c) => c.id === b.clauseId);
                  const isSelected = selected === b.clauseId;
                  return (
                    <button
                      key={i}
                      onClick={() => b.clauseId && selectClause(b.clauseId)}
                      className={cn(
                        'block w-full rounded-lg border-l-4 px-3 py-2 text-left leading-relaxed transition-colors',
                        highlight ? 'border-indigo-500 bg-indigo-50/60 dark:bg-indigo-500/10' : 'border-transparent bg-transparent',
                        isSelected && 'ring-2 ring-indigo-500/40',
                      )}
                    >
                      <span className="block">{b.text}</span>
                      {clause && (
                        <span className="mt-1.5 flex flex-wrap items-center gap-1.5 text-[11px] text-slate-500 dark:text-slate-400">
                          <span className="font-mono">{clause.number}</span>
                          <span>·</span>
                          <span>{TOPIC_LABEL[clause.topic]}</span>
                          {clause.condition && (
                            <>
                              <span>·</span>
                              <span className="font-medium text-indigo-700 dark:text-indigo-300">{formatCondition(clause.condition)}</span>
                            </>
                          )}
                          <span>·</span>
                          <span>
                            effective {formatDate(clause.effectiveStart)}
                            {clause.effectiveEnd ? ` → ${formatDate(clause.effectiveEnd)}` : ''}
                          </span>
                        </span>
                      )}
                    </button>
                  );
                }
                return (
                  <p key={i} className="leading-relaxed text-slate-600 dark:text-slate-300">
                    {b.text}
                  </p>
                );
              })}
            </div>
          </CardBody>
          <div className="flex items-center justify-between border-t border-slate-100 px-4 py-2 text-[11px] text-slate-400 dark:border-slate-800">
            <span>
              {doc.fileSize} · {doc.pages} pages · version {doc.version}
            </span>
            <span>{doc.extractedPages ? 'Text extracted from the uploaded file' : 'Generated page layout for a synthetic document'}</span>
          </div>
        </Card>

        <div className="space-y-3 lg:max-h-[calc(100vh-5.5rem)] lg:overflow-y-auto lg:pr-1">
          <Tabs
            tabs={[
              { id: 'clauses', label: 'Clauses', count: docClauses.length, icon: FileText },
              { id: 'metadata', label: 'Metadata', icon: Info },
              { id: 'versions', label: 'Versions', count: doc.versions.length, icon: History },
              { id: 'related', label: 'Related', count: relatedDocs.length + docConflicts.length, icon: GitBranch },
            ]}
            value={tab}
            onChange={setTab}
          />

          {tab === 'clauses' && (
            <Card>
              <CardBody className="space-y-2 p-3">
                {docClauses.length === 0 && <p className="muted px-1">No clauses are indexed for this document.</p>}
                {docClauses.map((c) => (
                  <button
                    key={c.id}
                    onClick={() => selectClause(c.id)}
                    className={cn(
                      'block w-full rounded-lg border p-2.5 text-left transition-colors',
                      selected === c.id ? 'border-indigo-400 bg-indigo-50/50 dark:border-indigo-500/50 dark:bg-indigo-500/10' : 'border-slate-200 hover:border-slate-300 dark:border-slate-800',
                    )}
                  >
                    <div className="flex flex-wrap items-center gap-1.5">
                      <span className="font-mono text-[11px] font-semibold text-slate-800 dark:text-slate-100">{c.number}</span>
                      <Badge tone="neutral">{TOPIC_LABEL[c.topic]}</Badge>
                      <ClauseStatusBadge status={c.status} />
                      <VerificationBadge verification={c.verification} />
                    </div>
                    <p className="mt-1 text-xs font-medium text-slate-700 dark:text-slate-200">{c.title}</p>
                    {c.condition && <p className="mt-0.5 text-[11px] font-medium text-indigo-700 dark:text-indigo-300">{formatCondition(c.condition)}</p>}
                    <p className="mt-1 line-clamp-2 text-[11px] text-slate-500 dark:text-slate-400">{c.text}</p>
                    <div className="mt-1.5 flex flex-wrap items-center gap-2">
                      <span className="text-[10px] text-slate-400">
                        p.{c.page} · {formatDate(c.effectiveStart)} → {c.effectiveEnd ? formatDate(c.effectiveEnd) : 'open'}
                      </span>
                      <span className="ml-auto flex items-center" onClick={(e) => e.stopPropagation()}>
                        {canReview && (
                          <Tooltip content="Request a clarification from administrators" side="bottom">
                            <Button
                              variant="ghost"
                              size="icon"
                              onClick={() => {
                                setClarify(c);
                                setQuestion('');
                              }}
                              aria-label={`Request clarification for ${c.number}`}
                            >
                              <MessageSquarePlus className="h-4 w-4" />
                            </Button>
                          </Tooltip>
                        )}
                        <BookmarkButton type="clause" refId={c.id} label={`${c.number} — ${c.title}`} sublabel={`${doc.code} · p.${c.page}`} />
                      </span>
                    </div>
                  </button>
                ))}
              </CardBody>
            </Card>
          )}

          {tab === 'metadata' && (
            <Card>
              <CardBody className="p-3">
                <dl className="divide-y divide-slate-100 text-xs dark:divide-slate-800">
                  {[
                    ['Code', doc.code],
                    ['Type', doc.type],
                    ['Authority', `${doc.authority} (rank ${doc.authorityRank})`],
                    ['Published', formatDate(doc.publicationDate)],
                    ['Effective', `${formatDate(doc.effectiveStart)} → ${doc.effectiveEnd ? formatDate(doc.effectiveEnd) : 'open'}`],
                    ['Schemes', doc.schemeIds.length ? doc.schemeIds.map((s) => s.replace('SCHEME-', '')).join(', ') : 'not stated'],
                    ['Named batches', doc.batchIds?.length ? doc.batchIds.map((b) => batchMap[b]?.shortLabel ?? b).join(', ') : '—'],
                    ['Branches', doc.branches?.join(', ') ?? 'all'],
                    ['Uploaded by', doc.uploadedBy],
                    ['Verified by', doc.verifiedBy ? `${doc.verifiedBy} on ${formatDate(doc.verifiedAt)}` : 'not verified'],
                    ['Version', doc.version],
                    ['File', `${doc.fileName ?? 'synthetic'} · ${doc.fileSize}`],
                  ].map(([k, v]) => (
                    <div key={k} className="flex gap-3 py-2">
                      <dt className="w-28 shrink-0 text-slate-500 dark:text-slate-400">{k}</dt>
                      <dd className="min-w-0 flex-1 text-slate-800 dark:text-slate-200">{v}</dd>
                    </div>
                  ))}
                </dl>
                {doc.reviewNote && (
                  <p className="mt-2 rounded-md bg-slate-50 p-2 text-[11px] text-slate-600 dark:bg-slate-800 dark:text-slate-300">
                    <strong className="font-medium">Review note:</strong> {doc.reviewNote}
                  </p>
                )}
              </CardBody>
            </Card>
          )}

          {tab === 'versions' && (
            <Card>
              <CardBody className="p-3">
                <ol className="space-y-3">
                  {doc.versions.map((v, i) => (
                    <li key={i} className="flex gap-2.5">
                      <span className="mt-1 h-2 w-2 shrink-0 rounded-full bg-indigo-500" aria-hidden />
                      <div>
                        <p className="text-xs font-medium text-slate-800 dark:text-slate-100">
                          v{v.version} · {formatDate(v.date)}
                        </p>
                        <p className="text-[11px] text-slate-500 dark:text-slate-400">{v.note}</p>
                        <DocStatusBadge status={v.status} />
                      </div>
                    </li>
                  ))}
                </ol>
              </CardBody>
            </Card>
          )}

          {tab === 'related' && (
            <div className="space-y-3">
              <Card>
                <CardHeader>
                  <CardTitle>Amendment relationships</CardTitle>
                </CardHeader>
                <CardBody className="space-y-2 p-3">
                  {relatedDocs.length === 0 && <p className="muted">No linked documents.</p>}
                  {relatedDocs.map((r) => {
                    const d = docMap.get(r.id)!;
                    return (
                      <Link key={`${r.rel}-${r.id}`} to={`/library/${r.id}`} className="flex items-center gap-2 rounded-lg border border-slate-200 p-2 hover:border-indigo-300 dark:border-slate-800">
                        <Badge tone="indigo">{r.rel}</Badge>
                        <span className="min-w-0">
                          <span className="block font-mono text-[11px] text-slate-700 dark:text-slate-200">{d.code}</span>
                          <span className="block truncate text-[11px] text-slate-500 dark:text-slate-400">{d.title}</span>
                        </span>
                      </Link>
                    );
                  })}
                  <Link to={`/graph?focus=doc:${doc.id}`} className="link block text-xs">
                    View in knowledge graph
                  </Link>
                </CardBody>
              </Card>

              <Card>
                <CardHeader>
                  <CardTitle>Applicable batches</CardTitle>
                </CardHeader>
                <CardBody className="flex flex-wrap gap-1.5 p-3">
                  {affectedBatches.map((b) => (
                    <Link key={b.id} to={`/eligibility?batch=${b.id}`} className="chip border-slate-200 bg-slate-50 text-slate-700 hover:border-indigo-300 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200">
                      {b.shortLabel}
                    </Link>
                  ))}
                  {affectedBatches.length === 0 && <p className="muted">No batch matches the stated scope.</p>}
                </CardBody>
              </Card>

              <Card>
                <CardHeader>
                  <CardTitle>Conflicts involving this document</CardTitle>
                </CardHeader>
                <CardBody className="space-y-2 p-3">
                  {docConflicts.length === 0 && <p className="muted">No conflicts detected.</p>}
                  {docConflicts.map((c) => (
                    <ConflictRow key={c.id} conflict={c} />
                  ))}
                </CardBody>
              </Card>

              {doc.processing && (
                <Card>
                  <CardHeader>
                    <CardTitle>Processing record</CardTitle>
                  </CardHeader>
                  <CardBody className="space-y-2 p-3">
                    {doc.processing.map((s) => (
                      <div key={s.key} className="rounded-md border border-slate-200 p-2 dark:border-slate-800">
                        <div className="flex items-center gap-2">
                          <span className="text-xs font-medium text-slate-700 dark:text-slate-200">{s.label}</span>
                          <Badge tone={s.mode === 'real' ? 'success' : s.mode === 'heuristic' ? 'warning' : 'slate'}>{s.mode}</Badge>
                        </div>
                        <p className="mt-1 text-[11px] text-slate-500 dark:text-slate-400">{s.detail}</p>
                      </div>
                    ))}
                  </CardBody>
                </Card>
              )}
            </div>
          )}
        </div>
      </div>

      <Modal
        open={editOpen}
        onClose={() => setEditOpen(false)}
        title="Edit document metadata"
        description="Changes are written to the audit log and recompute applicability."
        footer={
          <>
            <Button variant="ghost" size="sm" onClick={() => setEditOpen(false)}>
              Cancel
            </Button>
            <Button variant="primary" size="sm" onClick={saveEdit}>
              Save
            </Button>
          </>
        }
      >
        <div className="space-y-3">
          <div>
            <label className="label" htmlFor="ed-title">
              Title
            </label>
            <Input id="ed-title" value={edit.title} onChange={(e) => setEdit({ ...edit, title: e.target.value })} data-autofocus />
          </div>
          <div>
            <label className="label" htmlFor="ed-sum">
              Summary
            </label>
            <Textarea id="ed-sum" value={edit.summary} onChange={(e) => setEdit({ ...edit, summary: e.target.value })} />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="label" htmlFor="ed-start">
                Effective from
              </label>
              <Input id="ed-start" type="date" value={edit.effectiveStart} onChange={(e) => setEdit({ ...edit, effectiveStart: e.target.value })} />
            </div>
            <div>
              <label className="label" htmlFor="ed-end">
                Effective to
              </label>
              <Input id="ed-end" type="date" value={edit.effectiveEnd} onChange={(e) => setEdit({ ...edit, effectiveEnd: e.target.value })} />
            </div>
          </div>
          <div>
            <span className="label">Schemes</span>
            <div className="flex flex-wrap gap-3">
              {SCHEMES.map((s) => (
                <label key={s.id} className="flex items-center gap-1.5 text-xs">
                  <input
                    type="checkbox"
                    checked={edit.schemeIds.includes(s.id)}
                    onChange={() => setEdit({ ...edit, schemeIds: edit.schemeIds.includes(s.id) ? edit.schemeIds.filter((x) => x !== s.id) : [...edit.schemeIds, s.id] })}
                  />
                  {s.name}
                </label>
              ))}
            </div>
          </div>
          <p className="muted">Clause-level values are edited in Administration → Rule management. Current role: {state.role}.</p>
        </div>
      </Modal>

      <Modal
        open={Boolean(clarify)}
        onClose={() => setClarify(null)}
        title="Request a clarification"
        description={clarify ? `${doc.code} ${clarify.number} — ${clarify.title}` : ''}
        footer={
          <>
            <Button variant="ghost" size="sm" onClick={() => setClarify(null)}>
              Cancel
            </Button>
            <Button
              variant="primary"
              size="sm"
              disabled={question.trim().length < 10}
              onClick={() => {
                if (!clarify) return;
                actions.requestClarification({ clauseId: clarify.id, docId: doc.id, subject: `${doc.code} ${clarify.number} — ${clarify.title}`, question });
                setClarify(null);
              }}
            >
              Submit request
            </Button>
          </>
        }
      >
        <label className="label" htmlFor="clarify-q">
          What needs clarification?
        </label>
        <Textarea id="clarify-q" value={question} onChange={(e) => setQuestion(e.target.value)} placeholder="Describe the ambiguity, for example which batches a clause applies to." data-autofocus />
        <p className="muted mt-1">Administrators answer in Administration → Clarifications. The request is recorded in the audit log.</p>
      </Modal>

      <Modal
        open={rejectOpen}
        onClose={() => setRejectOpen(false)}
        title={`Reject ${doc.code}`}
        description="The document and its clauses will be excluded from reasoning."
        footer={
          <>
            <Button variant="ghost" size="sm" onClick={() => setRejectOpen(false)}>
              Cancel
            </Button>
            <Button
              variant="danger"
              size="sm"
              disabled={!rejectNote.trim()}
              onClick={() => {
                actions.setDocStatus(doc.id, 'rejected', rejectNote.trim());
                setRejectOpen(false);
                setRejectNote('');
              }}
            >
              Reject document
            </Button>
          </>
        }
      >
        <label className="label" htmlFor="reject-note">
          Reason (required)
        </label>
        <Textarea id="reject-note" value={rejectNote} onChange={(e) => setRejectNote(e.target.value)} placeholder="Why is this document being rejected?" data-autofocus />
      </Modal>
    </div>
  );
}
