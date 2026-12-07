import { useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  BookOpen,
  Calendar,
  FileText,
  History,
  MessageSquarePlus,
  Paperclip,
  Send,
  SlidersHorizontal,
  Sparkles,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import { AnswerCard } from '../components/ask/AnswerCard';
import { PageHeader } from '../components/common/Common';
import { Badge, Button, Card, CardBody, CardHeader, CardTitle, Input, Modal, Select, Spinner, Switch } from '../components/ui/primitives';
import { BATCHES, batchMap, TODAY } from '../data/schemes';
import { getDocumentPages, pagesToText } from '../lib/pages';
import { cn, formatDateTime } from '../lib/utils';
import { extractDocument } from '../services/pdf/extraction';
import { SUGGESTED_QUESTIONS } from '../services/reasoning/queryEngine';
import { useApp } from '../store/store';

interface Attachment {
  id: string;
  label: string;
  kind: 'library' | 'file';
  pages: string[];
  note: string;
}

export default function Ask() {
  const { state, actions, clauses, docMap, toast } = useApp();
  const navigate = useNavigate();
  const activeChat = state.chats.find((c) => c.id === state.activeChatId) ?? state.chats[0];
  const [input, setInput] = useState('');
  const [sending, setSending] = useState(false);
  const [asOf, setAsOf] = useState(TODAY);
  const [scope, setScope] = useState<string>(state.role === 'student' ? 'profile' : '');
  const [useProfile, setUseProfile] = useState(true);
  const [attachments, setAttachments] = useState<Attachment[]>([]);
  const [showHistory, setShowHistory] = useState(false);
  const [showContext, setShowContext] = useState(false);
  const [pickerOpen, setPickerOpen] = useState(false);
  const [pickerQuery, setPickerQuery] = useState('');
  const [extracting, setExtracting] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);
  const bottomRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth', block: 'end' });
  }, [activeChat?.messages.length, sending]);

  const profile = state.profile;
  const batch = batchMap[profile.batchId];

  const send = (text?: string) => {
    const q = (text ?? input).trim();
    if (!q || sending) return;
    let chatId = activeChat?.id;
    if (!chatId) chatId = actions.newChat();
    setSending(true);
    setInput('');
    const batchId = scope === 'profile' ? profile.batchId : scope || undefined;
    const att = attachments.map((a) => ({ label: a.label, pages: a.pages }));
    const meta = attachments.map((a) => ({ label: a.label, kind: a.kind }));
    setAttachments([]);
    setTimeout(() => {
      actions.askQuestion(
        chatId!,
        { question: q, asOf, schemeId: state.schemeFilter, batchId, profile: useProfile ? profile : null, attachments: att },
        meta,
      );
      setSending(false);
    }, 240);
  };

  const attachLibraryDoc = (docId: string) => {
    const doc = docMap.get(docId);
    if (!doc) return;
    const pages = pagesToText(getDocumentPages(doc, clauses));
    setAttachments((prev) => [...prev, { id: `${docId}-${Date.now()}`, label: doc.code, kind: 'library', pages, note: `${pages.length} pages from the library` }]);
    setPickerOpen(false);
  };

  const attachFile = async (file: File) => {
    setExtracting(true);
    try {
      const res = await extractDocument(file);
      setAttachments((prev) => [
        ...prev,
        { id: `file-${Date.now()}`, label: file.name, kind: 'file', pages: res.pages, note: res.mode === 'real' ? `${res.engine} · ${res.pageCount} pages` : 'No text could be extracted' },
      ]);
    } catch (e) {
      toast({ title: 'Could not read the file', description: (e as Error).message, variant: 'error' });
    } finally {
      setExtracting(false);
    }
  };

  const pickerDocs = useMemo(
    () => state.documents.filter((d) => `${d.code} ${d.title}`.toLowerCase().includes(pickerQuery.toLowerCase())),
    [state.documents, pickerQuery],
  );

  const updateProfile = (patch: Partial<typeof profile>) => actions.updateProfile(patch);

  const HistoryPanel = (
    <Card>
      <CardHeader>
        <CardTitle>History</CardTitle>
        <Button
          variant="ghost"
          size="icon"
          onClick={() => actions.newChat()}
          aria-label="New conversation"
        >
          <MessageSquarePlus className="h-4 w-4" />
        </Button>
      </CardHeader>
      <div className="max-h-[52vh] divide-y divide-slate-100 overflow-y-auto dark:divide-slate-800">
        {state.chats.length === 0 && <p className="px-4 py-6 text-center text-xs text-slate-500">No conversations yet.</p>}
        {state.chats.map((c) => (
          <div key={c.id} className={cnRow(c.id === activeChat?.id)}>
            <button onClick={() => actions.setActiveChat(c.id)} className="min-w-0 flex-1 text-left">
              <p className="truncate text-xs font-medium text-slate-800 dark:text-slate-100">{c.title}</p>
              <p className="text-[10px] text-slate-400">
                {c.messages.length} message{c.messages.length === 1 ? '' : 's'} · {formatDateTime(c.updatedAt)}
              </p>
            </button>
            <button onClick={() => actions.deleteChat(c.id)} className="btn btn-ghost h-6 w-6 p-0 opacity-60 hover:opacity-100" aria-label={`Delete conversation ${c.title}`}>
              <Trash2 className="h-3.5 w-3.5" />
            </button>
          </div>
        ))}
      </div>
    </Card>
  );

  const ContextPanel = (
    <div className="space-y-3">
      <Card>
        <CardHeader>
          <CardTitle>Question scope</CardTitle>
        </CardHeader>
        <CardBody className="space-y-3">
          <div>
            <label className="label" htmlFor="ask-scope">
              Batch
            </label>
            <Select id="ask-scope" value={scope} onChange={(e) => setScope(e.target.value)}>
              <option value="">All schemes in the scheme filter</option>
              <option value="profile">My batch ({batch?.shortLabel})</option>
              {BATCHES.map((b) => (
                <option key={b.id} value={b.id}>
                  {b.label}
                </option>
              ))}
            </Select>
          </div>
          <div>
            <label className="label" htmlFor="ask-asof">
              Evaluate rules as of
            </label>
            <div className="flex gap-2">
              <Input id="ask-asof" type="date" value={asOf} onChange={(e) => setAsOf(e.target.value)} />
              <Button variant="secondary" size="md" onClick={() => setAsOf(TODAY)}>
                Today
              </Button>
            </div>
            <p className="muted mt-1">Change the date to ask what applied in the past.</p>
          </div>
        </CardBody>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Student context</CardTitle>
          <Switch checked={useProfile} onChange={setUseProfile} id="use-profile" />
        </CardHeader>
        <CardBody className={useProfile ? 'space-y-3' : 'space-y-3 opacity-50'}>
          <div className="grid grid-cols-2 gap-2">
            <div className="col-span-2">
              <label className="label" htmlFor="ctx-batch">
                Batch
              </label>
              <Select
                id="ctx-batch"
                value={profile.batchId}
                onChange={(e) => {
                  const b = batchMap[e.target.value];
                  updateProfile({ batchId: e.target.value, semester: b?.currentSemester ?? profile.semester });
                }}
              >
                {BATCHES.map((b) => (
                  <option key={b.id} value={b.id}>
                    {b.label}
                  </option>
                ))}
              </Select>
            </div>
            <div>
              <label className="label" htmlFor="ctx-sem">
                Semester
              </label>
              <Input id="ctx-sem" type="number" min={1} max={8} value={profile.semester} onChange={(e) => updateProfile({ semester: Math.max(1, Math.min(8, Number(e.target.value) || 1)) })} />
            </div>
            <div>
              <label className="label" htmlFor="ctx-att">
                Attendance %
              </label>
              <Input id="ctx-att" type="number" min={0} max={100} value={profile.attendance} onChange={(e) => updateProfile({ attendance: Math.max(0, Math.min(100, Number(e.target.value) || 0)) })} />
            </div>
            <div>
              <label className="label" htmlFor="ctx-cred">
                Credits earned
              </label>
              <Input id="ctx-cred" type="number" min={0} max={200} value={profile.creditsEarned} onChange={(e) => updateProfile({ creditsEarned: Math.max(0, Number(e.target.value) || 0) })} />
            </div>
            <div>
              <label className="label" htmlFor="ctx-back">
                Backlogs
              </label>
              <Input id="ctx-back" type="number" min={0} max={40} value={profile.backlogs} onChange={(e) => updateProfile({ backlogs: Math.max(0, Number(e.target.value) || 0) })} />
            </div>
            <div>
              <label className="label" htmlFor="ctx-days">
                Days before start
              </label>
              <Input id="ctx-days" type="number" min={-30} max={60} value={profile.daysBeforeCommencement} onChange={(e) => updateProfile({ daysBeforeCommencement: Number(e.target.value) || 0 })} />
            </div>
            <div>
              <label className="label" htmlFor="ctx-cgpa">
                CGPA
              </label>
              <Input id="ctx-cgpa" type="number" step="0.1" min={0} max={10} value={profile.cgpa} onChange={(e) => updateProfile({ cgpa: Math.max(0, Math.min(10, Number(e.target.value) || 0)) })} />
            </div>
          </div>
          <Switch checked={profile.feePaid} onChange={(v) => updateProfile({ feePaid: v })} label="Fee paid" id="ctx-fee" />
          <div className="flex flex-wrap gap-1.5 pt-1">
            <Button variant="secondary" size="xs" onClick={() => updateProfile({ attendance: 68 })}>
              Borderline attendance
            </Button>
            <Button variant="secondary" size="xs" onClick={() => updateProfile({ backlogs: 4 })}>
              4 backlogs
            </Button>
            <Button variant="secondary" size="xs" onClick={() => updateProfile({ attendance: 92, creditsEarned: 26, backlogs: 0, feePaid: true, daysBeforeCommencement: 10 })}>
              Clear record
            </Button>
          </div>
          <p className="muted">Used only for eligibility questions. Stored locally in this browser.</p>
        </CardBody>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Attachments</CardTitle>
        </CardHeader>
        <CardBody className="space-y-2">
          {attachments.length === 0 && <p className="muted">Attach a library document or a local PDF to search inside it with keyword retrieval.</p>}
          {attachments.map((a) => (
            <div key={a.id} className="flex items-start gap-2 rounded-md border border-slate-200 p-2 dark:border-slate-700">
              <FileText className="mt-0.5 h-3.5 w-3.5 shrink-0 text-slate-400" aria-hidden />
              <div className="min-w-0 flex-1">
                <p className="truncate text-xs font-medium text-slate-700 dark:text-slate-200">{a.label}</p>
                <p className="text-[10px] text-slate-400">{a.note}</p>
              </div>
              <button onClick={() => setAttachments((p) => p.filter((x) => x.id !== a.id))} className="btn btn-ghost h-5 w-5 p-0" aria-label={`Remove attachment ${a.label}`}>
                <X className="h-3 w-3" />
              </button>
            </div>
          ))}
          <div className="flex gap-2">
            <Button variant="secondary" size="sm" icon={BookOpen} onClick={() => setPickerOpen(true)} className="flex-1">
              Library
            </Button>
            <Button variant="secondary" size="sm" icon={Upload} loading={extracting} onClick={() => fileRef.current?.click()} className="flex-1">
              PDF / text
            </Button>
          </div>
          <input
            ref={fileRef}
            type="file"
            accept=".pdf,.txt,.md"
            className="hidden"
            onChange={(e) => {
              const f = e.target.files?.[0];
              if (f) attachFile(f);
              e.target.value = '';
            }}
          />
        </CardBody>
      </Card>
    </div>
  );

  return (
    <div>
      <PageHeader
        title="Ask RuleTime"
        description="Answers are derived from the structured clause index. Every answer carries its source, page, effective date and a confidence explanation."
        actions={
          <>
            <Button variant="secondary" size="sm" icon={History} className="lg:hidden" onClick={() => setShowHistory((s) => !s)}>
              History
            </Button>
            <Button variant="secondary" size="sm" icon={SlidersHorizontal} className="lg:hidden" onClick={() => setShowContext((s) => !s)}>
              Context
            </Button>
            <Button variant="primary" size="sm" icon={MessageSquarePlus} onClick={() => actions.newChat()}>
              New chat
            </Button>
          </>
        }
      />

      <div className="grid gap-4 lg:grid-cols-[230px_minmax(0,1fr)_300px]">
        <aside className={cn(showHistory ? 'block lg:block' : 'hidden lg:block', 'lg:sticky lg:top-16 lg:self-start')}>{HistoryPanel}</aside>

        <section className="flex min-w-0 flex-col">
          <div className="mb-3 flex-1 space-y-3">
            {(!activeChat || activeChat.messages.length === 0) && (
              <Card>
                <CardBody className="py-8">
                  <div className="mx-auto max-w-xl text-center">
                    <div className="mx-auto mb-3 flex h-10 w-10 items-center justify-center rounded-xl bg-indigo-50 text-indigo-600 dark:bg-indigo-500/10 dark:text-indigo-400">
                      <Sparkles className="h-5 w-5" aria-hidden />
                    </div>
                    <h2 className="text-base font-semibold text-slate-900 dark:text-white">What would you like to know?</h2>
                    <p className="mt-1 text-xs leading-relaxed text-slate-500 dark:text-slate-400">
                      Ask about attendance, condonation, registration, backlogs, promotion, revaluation, supplementary exams, internship or honours. Add “as of 1 January 2020” to ask about the past.
                    </p>
                  </div>
                  <div className="mx-auto mt-5 grid max-w-2xl gap-2 sm:grid-cols-2">
                    {SUGGESTED_QUESTIONS.map((s) => (
                      <button
                        key={s.q}
                        onClick={() => send(s.q)}
                        className="rounded-lg border border-slate-200 p-2.5 text-left transition-colors hover:border-indigo-300 hover:bg-indigo-50/40 dark:border-slate-700 dark:hover:border-indigo-500/40 dark:hover:bg-indigo-500/5"
                      >
                        <p className="text-xs font-medium text-slate-800 dark:text-slate-100">{s.q}</p>
                        <p className="mt-0.5 text-[10px] text-slate-400">{s.hint}</p>
                      </button>
                    ))}
                  </div>
                </CardBody>
              </Card>
            )}

            {activeChat?.messages.map((m) =>
              m.role === 'user' ? (
                <div key={m.id} className="flex justify-end">
                  <div className="max-w-[85%] rounded-2xl rounded-br-sm bg-indigo-600 px-3.5 py-2 text-sm text-white">
                    {m.text}
                    {m.attachments && m.attachments.length > 0 && (
                      <div className="mt-1.5 flex flex-wrap gap-1">
                        {m.attachments.map((a, i) => (
                          <span key={i} className="inline-flex items-center gap-1 rounded bg-indigo-500/60 px-1.5 py-0.5 text-[10px]">
                            <Paperclip className="h-2.5 w-2.5" aria-hidden />
                            {a.label}
                          </span>
                        ))}
                      </div>
                    )}
                  </div>
                </div>
              ) : m.answer ? (
                <AnswerCard key={m.id} answer={m.answer} />
              ) : (
                <Card key={m.id}>
                  <CardBody>
                    <p className="text-sm text-slate-700 dark:text-slate-200">{m.text}</p>
                  </CardBody>
                </Card>
              ),
            )}

            {sending && (
              <Card>
                <CardBody className="flex items-center gap-2 py-3 text-xs text-slate-500">
                  <Spinner />
                  Evaluating scope, dates, precedence and conflicts…
                </CardBody>
              </Card>
            )}
            <div ref={bottomRef} />
          </div>

          <Card>
            <CardBody className="p-3">
              <label className="sr-only" htmlFor="ask-input">
                Ask a regulation question
              </label>
              <textarea
                id="ask-input"
                value={input}
                onChange={(e) => setInput(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' && !e.shiftKey) {
                    e.preventDefault();
                    send();
                  }
                }}
                rows={2}
                placeholder="Ask a question, e.g. Am I eligible for semester registration?"
                className="input resize-none"
              />
              <div className="mt-2 flex flex-wrap items-center gap-2">
                <div className="flex flex-wrap gap-1">
                  {['attendance', 'registration', 'promotion', 'backlogs'].map((t) => (
                    <button key={t} onClick={() => setInput((v) => (v ? v : `What is the ${t} requirement for my batch?`))} className="rounded-md border border-slate-200 px-2 py-1 text-[11px] text-slate-600 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800">
                      {t}
                    </button>
                  ))}
                </div>
                <div className="ml-auto flex items-center gap-2">
                  <Badge tone="neutral">
                    <Calendar className="h-3 w-3" aria-hidden />
                    as of {asOf}
                  </Badge>
                  <Button variant="primary" size="md" icon={Send} onClick={() => send()} disabled={!input.trim() || sending}>
                    Ask
                  </Button>
                </div>
              </div>
              <p className="mt-2 text-[10px] text-slate-400">
                Deterministic rule engine over {clauses.length} indexed clauses. No language model generates regulation text.
              </p>
            </CardBody>
          </Card>
        </section>

        <aside className={cn(showContext ? 'block lg:block' : 'hidden lg:block', 'lg:sticky lg:top-16 lg:self-start')}>{ContextPanel}</aside>
      </div>

      <Modal open={pickerOpen} onClose={() => setPickerOpen(false)} title="Attach a library document" description="The document text is searched with keyword retrieval alongside the clause index." size="lg">
        <Input value={pickerQuery} onChange={(e) => setPickerQuery(e.target.value)} placeholder="Filter by code or title" data-autofocus />
        <div className="mt-3 max-h-80 divide-y divide-slate-100 overflow-y-auto dark:divide-slate-800">
          {pickerDocs.map((d) => (
            <button key={d.id} onClick={() => attachLibraryDoc(d.id)} className="flex w-full items-center gap-3 px-2 py-2.5 text-left hover:bg-slate-50 dark:hover:bg-slate-800/60">
              <FileText className="h-4 w-4 shrink-0 text-slate-400" aria-hidden />
              <span className="min-w-0 flex-1">
                <span className="block font-mono text-[11px] font-medium text-slate-700 dark:text-slate-200">{d.code}</span>
                <span className="block truncate text-xs text-slate-500 dark:text-slate-400">{d.title}</span>
              </span>
              <Badge tone="neutral">{d.pages} pages</Badge>
            </button>
          ))}
        </div>
        <div className="mt-3 flex justify-end">
          <Button variant="ghost" size="sm" onClick={() => navigate('/library')}>
            Open library
          </Button>
        </div>
      </Modal>
    </div>
  );
}

function cnRow(active: boolean): string {
  return `flex items-center gap-1 px-3 py-2.5 ${active ? 'bg-indigo-50/70 dark:bg-indigo-500/10' : 'hover:bg-slate-50 dark:hover:bg-slate-800/50'}`;
}
