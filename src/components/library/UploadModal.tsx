import { useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { AlertTriangle, CheckCircle2, FileText, Upload, X } from 'lucide-react';
import { AUTHORITY_RANK } from '../../data/documents';
import { SCHEMES } from '../../data/schemes';
import { formatDate } from '../../lib/utils';
import { ingestDocument } from '../../services/ingestion/ingest';
import type { Authority, DocType, ProcessingStage, RegulationDocument, SchemeId } from '../../types';
import { useApp } from '../../store/store';
import { Badge, Button, Input, Modal, Select, Textarea } from '../ui/primitives';

const MODE_LABEL: Record<ProcessingStage['mode'], { label: string; tone: 'success' | 'warning' | 'slate' | 'danger'; hint: string }> = {
  real: { label: 'Real processing', tone: 'success', hint: 'Executed in this browser' },
  heuristic: { label: 'Rule-based heuristic', tone: 'warning', hint: 'Pattern rules, not a machine-learning model' },
  simulated: { label: 'Simulated', tone: 'danger', hint: 'Placeholder only' },
  unavailable: { label: 'Unavailable', tone: 'slate', hint: 'Not implemented in this prototype' },
};

function suggestCode(): string {
  return `SYN/CIR/${new Date().getFullYear()}/${String(Math.floor(Math.random() * 90) + 10)}`;
}

export function UploadModal({ open, onClose }: { open: boolean; onClose: () => void }) {
  const { state, clauses, actions, currentUser } = useApp();
  const navigate = useNavigate();
  const [step, setStep] = useState<'select' | 'metadata' | 'processing' | 'done'>('select');
  const [file, setFile] = useState<File | null>(null);
  const [drag, setDrag] = useState(false);
  const [stages, setStages] = useState<ProcessingStage[]>([]);
  const [warnings, setWarnings] = useState<string[]>([]);
  const [result, setResult] = useState<RegulationDocument | null>(null);
  const [error, setError] = useState('');
  const inputRef = useRef<HTMLInputElement>(null);

  const [meta, setMeta] = useState(() => ({
    title: '',
    code: suggestCode(),
    type: 'circular' as DocType,
    authority: 'Controller of Examinations' as Authority,
    schemeIds: [] as SchemeId[],
    publicationDate: '2026-12-02',
    effectiveStart: '2026-12-02',
    effectiveEnd: '',
    summary: '',
  }));

  const reset = () => {
    setStep('select');
    setFile(null);
    setStages([]);
    setWarnings([]);
    setResult(null);
    setError('');
  };

  const close = () => {
    reset();
    onClose();
  };

  const pick = (f: File) => {
    setFile(f);
    setMeta((m) => ({ ...m, title: m.title || f.name.replace(/\.[^.]+$/, '').replace(/[-_]/g, ' ') }));
    setStep('metadata');
  };

  const loadSample = async () => {
    try {
      const res = await fetch('/samples/SYN-CIR-2027-01.pdf');
      if (!res.ok) throw new Error('Sample file not found');
      const blob = await res.blob();
      pick(new File([blob], 'SYN-CIR-2027-01.pdf', { type: 'application/pdf' }));
      setMeta((m) => ({
        ...m,
        title: 'Attendance and registration clarifications for semester 6',
        code: 'SYN/CIR/2027/01',
        type: 'circular',
        authority: 'Controller of Examinations',
        schemeIds: ['SCHEME-2021'],
        summary: 'Sample circular used to demonstrate the ingestion pipeline.',
      }));
    } catch (e) {
      setError((e as Error).message);
    }
  };

  const run = async () => {
    if (!file) return;
    setError('');
    if (!meta.title.trim() || !meta.code.trim()) {
      setError('Title and document code are required.');
      return;
    }
    if (meta.effectiveEnd && meta.effectiveEnd < meta.effectiveStart) {
      setError('The effective end date cannot be before the effective start date.');
      return;
    }
    const duplicate = state.documents.find((doc) => doc.code.trim().toLowerCase() === meta.code.trim().toLowerCase());
    if (duplicate) {
      setError(`A document with code ${duplicate.code} already exists. Use a unique document code.`);
      return;
    }
    setStep('processing');
    try {
      const res = await ingestDocument(
        file,
        {
          title: meta.title.trim(),
          code: meta.code.trim(),
          type: meta.type,
          authority: meta.authority,
          schemeIds: meta.schemeIds,
          publicationDate: meta.publicationDate,
          effectiveStart: meta.effectiveStart,
          effectiveEnd: meta.effectiveEnd || null,
          uploadedBy: currentUser.name,
          summary: meta.summary.trim() || 'Uploaded document awaiting verification.',
        },
        { documents: state.documents, clauses },
        setStages,
      );
      setWarnings(res.warnings);
      setResult(res.doc);
      actions.addDocument(res.doc, res.clauses, `Uploaded ${file.name}; ${res.clauses.length} candidate clauses extracted.`);
      setStep('done');
    } catch (e) {
      setError(`Ingestion failed: ${(e as Error).message}`);
      setStep('metadata');
    }
  };

  return (
    <Modal
      open={open}
      onClose={close}
      title="Upload a regulation document"
      description="Text extraction runs in your browser. Clause and metadata extraction are rule-based heuristics. Nothing is used for reasoning until it is verified."
      size="lg"
      footer={
        step === 'metadata' ? (
          <>
            <Button variant="ghost" size="sm" onClick={() => setStep('select')}>
              Back
            </Button>
            <div className="flex-1" />
            <Button variant="primary" size="sm" onClick={run}>
              Start processing
            </Button>
          </>
        ) : step === 'done' ? (
          <>
            <Button variant="secondary" size="sm" onClick={close}>
              Close
            </Button>
            <Button
              variant="primary"
              size="sm"
              onClick={() => {
                const id = result?.id;
                close();
                if (id) navigate(`/library/${id}`);
              }}
            >
              Open document
            </Button>
          </>
        ) : undefined
      }
    >
      {error && (
        <div className="mb-3 flex items-center gap-2 rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-700 dark:border-red-500/30 dark:bg-red-500/10 dark:text-red-300" role="alert">
          <AlertTriangle className="h-4 w-4 shrink-0" aria-hidden />
          {error}
        </div>
      )}

      {step === 'select' && (
        <div>
          <div
            onDragOver={(e) => {
              e.preventDefault();
              setDrag(true);
            }}
            onDragLeave={() => setDrag(false)}
            onDrop={(e) => {
              e.preventDefault();
              setDrag(false);
              const f = e.dataTransfer.files?.[0];
              if (f) pick(f);
            }}
            className={`flex flex-col items-center justify-center rounded-xl border-2 border-dashed px-6 py-10 text-center transition-colors ${
              drag ? 'border-indigo-500 bg-indigo-50/50 dark:bg-indigo-500/10' : 'border-slate-300 dark:border-slate-700'
            }`}
          >
            <Upload className="mb-3 h-7 w-7 text-slate-400" aria-hidden />
            <p className="text-sm font-medium text-slate-700 dark:text-slate-200">Drag and drop a PDF here</p>
            <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">PDF, TXT and Markdown text are extracted. Unsupported formats and files without extractable text are rejected.</p>
            <div className="mt-4 flex flex-wrap justify-center gap-2">
              <Button variant="secondary" size="sm" onClick={() => inputRef.current?.click()}>
                Choose file
              </Button>
              <Button variant="ghost" size="sm" onClick={loadSample}>
                Try the sample circular
              </Button>
            </div>
            <input
              ref={inputRef}
              type="file"
              accept=".pdf,.txt,.md"
              className="hidden"
              onChange={(e) => {
                const f = e.target.files?.[0];
                if (f) pick(f);
              }}
            />
          </div>
          <div className="mt-4 rounded-lg bg-slate-50 p-3 text-[11px] leading-relaxed text-slate-500 dark:bg-slate-800/50 dark:text-slate-400">
            <strong className="font-medium text-slate-700 dark:text-slate-300">What is real and what is not:</strong> PDF text extraction uses PDF.js in this browser. Clause splitting, threshold detection, stance detection and relationship mapping are transparent pattern rules. No machine-learning model is involved and none is claimed.
          </div>
        </div>
      )}

      {step === 'metadata' && file && (
        <div className="space-y-3">
          <div className="flex items-center gap-2 rounded-lg border border-slate-200 px-3 py-2 dark:border-slate-700">
            <FileText className="h-4 w-4 text-slate-400" aria-hidden />
            <span className="min-w-0 flex-1 truncate text-xs font-medium text-slate-700 dark:text-slate-200">{file.name}</span>
            <span className="text-[11px] text-slate-400">{Math.max(1, Math.round(file.size / 1024))} KB</span>
            <button onClick={() => setStep('select')} className="btn btn-ghost h-6 w-6 p-0" aria-label="Remove file">
              <X className="h-3.5 w-3.5" />
            </button>
          </div>
          <div className="grid gap-3 sm:grid-cols-2">
            <div className="sm:col-span-2">
              <label className="label" htmlFor="up-title">
                Title
              </label>
              <Input id="up-title" value={meta.title} onChange={(e) => setMeta({ ...meta, title: e.target.value })} data-autofocus />
            </div>
            <div>
              <label className="label" htmlFor="up-code">
                Document code
              </label>
              <Input id="up-code" value={meta.code} onChange={(e) => setMeta({ ...meta, code: e.target.value })} />
            </div>
            <div>
              <label className="label" htmlFor="up-type">
                Type
              </label>
              <Select id="up-type" value={meta.type} onChange={(e) => setMeta({ ...meta, type: e.target.value as DocType })}>
                <option value="regulation">Regulation</option>
                <option value="amendment">Amendment</option>
                <option value="circular">Circular</option>
                <option value="exam-notice">Exam notice</option>
                <option value="calendar">Academic calendar</option>
              </Select>
            </div>
            <div>
              <label className="label" htmlFor="up-auth">
                Issuing authority
              </label>
              <Select id="up-auth" value={meta.authority} onChange={(e) => setMeta({ ...meta, authority: e.target.value as Authority })}>
                {Object.keys(AUTHORITY_RANK).map((a) => (
                  <option key={a} value={a}>
                    {a} (rank {AUTHORITY_RANK[a as Authority]})
                  </option>
                ))}
              </Select>
            </div>
            <div>
              <span className="label">Schemes</span>
              <div className="flex flex-wrap gap-2 pt-1">
                {SCHEMES.map((s) => {
                  const on = meta.schemeIds.includes(s.id);
                  return (
                    <label key={s.id} className="flex cursor-pointer items-center gap-1.5 text-xs text-slate-700 dark:text-slate-300">
                      <input
                        type="checkbox"
                        checked={on}
                        onChange={() => setMeta({ ...meta, schemeIds: on ? meta.schemeIds.filter((x) => x !== s.id) : [...meta.schemeIds, s.id] })}
                        className="rounded border-slate-300 text-indigo-600"
                      />
                      {s.code}
                    </label>
                  );
                })}
              </div>
              {meta.schemeIds.length === 0 && <p className="muted mt-1">Leave empty if the document does not state a scheme. It will be flagged as ambiguous.</p>}
            </div>
            <div>
              <label className="label" htmlFor="up-pub">
                Publication date
              </label>
              <Input id="up-pub" type="date" value={meta.publicationDate} onChange={(e) => setMeta({ ...meta, publicationDate: e.target.value })} />
            </div>
            <div>
              <label className="label" htmlFor="up-eff">
                Effective from
              </label>
              <Input id="up-eff" type="date" value={meta.effectiveStart} onChange={(e) => setMeta({ ...meta, effectiveStart: e.target.value })} />
            </div>
            <div>
              <label className="label" htmlFor="up-end">
                Effective to (optional)
              </label>
              <Input id="up-end" type="date" value={meta.effectiveEnd} onChange={(e) => setMeta({ ...meta, effectiveEnd: e.target.value })} />
            </div>
            <div className="sm:col-span-2">
              <label className="label" htmlFor="up-sum">
                Summary
              </label>
              <Textarea id="up-sum" value={meta.summary} onChange={(e) => setMeta({ ...meta, summary: e.target.value })} placeholder="One or two sentences" />
            </div>
          </div>
        </div>
      )}

      {step === 'processing' && (
        <div className="space-y-2">
          {stages.map((s) => {
            const mode = MODE_LABEL[s.mode];
            return (
              <div key={s.key} className="rounded-lg border border-slate-200 p-3 dark:border-slate-700">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="text-xs font-semibold text-slate-800 dark:text-slate-100">{s.label}</span>
                  <Badge tone={mode.tone} title={mode.hint}>
                    {mode.label}
                  </Badge>
                  <span className="ml-auto text-[11px] text-slate-400">
                    {s.status === 'running' ? 'running…' : s.status === 'done' ? `done${s.durationMs ? ` in ${s.durationMs} ms` : ''}` : s.status}
                  </span>
                </div>
                {s.detail && <p className="mt-1.5 text-[11px] leading-relaxed text-slate-500 dark:text-slate-400">{s.detail}</p>}
              </div>
            );
          })}
        </div>
      )}

      {step === 'done' && result && (
        <div className="space-y-3">
          <div className="space-y-1.5">
            {stages.map((s) => {
              const mode = MODE_LABEL[s.mode];
              return (
                <div key={s.key} className="flex flex-wrap items-center gap-2 rounded-md border border-slate-200 px-2.5 py-1.5 dark:border-slate-700">
                  <span className="text-[11px] font-medium text-slate-700 dark:text-slate-200">{s.label}</span>
                  <Badge tone={mode.tone} title={mode.hint}>
                    {mode.label}
                  </Badge>
                  <span className="ml-auto text-[10px] text-slate-400">{s.status}</span>
                  <span className="w-full text-[11px] text-slate-500 dark:text-slate-400">{s.detail}</span>
                </div>
              );
            })}
          </div>
          <div className="flex items-start gap-2 rounded-lg border border-emerald-200 bg-emerald-50/70 p-3 text-xs text-emerald-800 dark:border-emerald-500/30 dark:bg-emerald-500/10 dark:text-emerald-200">
            <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" aria-hidden />
            <div>
              <p className="font-semibold">{result.code} was added as pending verification.</p>
              <p className="mt-0.5">
                {result.processing?.find((s) => s.key === 'clauses')?.detail} It is excluded from answers, eligibility and conflict detection until an administrator approves it.
              </p>
            </div>
          </div>
          {warnings.length > 0 && (
            <div className="rounded-lg border border-amber-200 bg-amber-50/70 p-3 text-xs text-amber-800 dark:border-amber-500/30 dark:bg-amber-500/10 dark:text-amber-200">
              <p className="font-semibold">Metadata warnings</p>
              <ul className="mt-1 list-disc space-y-0.5 pl-4">
                {warnings.map((w, i) => (
                  <li key={i}>{w}</li>
                ))}
              </ul>
            </div>
          )}
          <div className="rounded-lg bg-slate-50 p-3 text-[11px] text-slate-500 dark:bg-slate-800/50 dark:text-slate-400">
            Published {formatDate(result.publicationDate)} · effective {formatDate(result.effectiveStart)} · {result.pages} page{result.pages === 1 ? '' : 's'}
          </div>
        </div>
      )}
    </Modal>
  );
}
