import { useState } from 'react';
import { Link } from 'react-router-dom';
import { AlertTriangle, Check, ChevronDown, ChevronRight, Copy, FileText, GitBranch, HelpCircle, Info, ListChecks, ShieldCheck } from 'lucide-react';
import { batchMap, schemeMap } from '../../data/schemes';
import { TOPIC_LABEL } from '../../lib/labels';
import { cn, formatDate } from '../../lib/utils';
import { useApp } from '../../store/store';
import type { Answer, EligibilityResult } from '../../types';
import { BookmarkButton, ConfidenceMeter, EvidenceCard, TracePanel } from '../common/Common';
import { ConditionStatusBadge, EligibilityBadge, SeverityBadge } from '../ui/badges';
import { Badge, Button, Tooltip } from '../ui/primitives';

const STATUS_META: Record<Answer['status'], { label: string; tone: 'success' | 'danger' | 'warning' | 'slate'; icon: typeof ShieldCheck }> = {
  answered: { label: 'Answered from indexed clauses', tone: 'success', icon: ShieldCheck },
  conflict: { label: 'Unresolved conflict', tone: 'danger', icon: AlertTriangle },
  insufficient: { label: 'Insufficient evidence', tone: 'slate', icon: HelpCircle },
  eligibility: { label: 'Eligibility evaluation', tone: 'indigo' as 'success', icon: ListChecks },
};

function EligibilityBlock({ result }: { result: EligibilityResult }) {
  const { docMap, clauseMap } = useApp();
  return (
    <div className="rounded-lg border border-slate-200 dark:border-slate-800">
      <div className="flex flex-wrap items-center gap-2 border-b border-slate-100 px-3 py-2 dark:border-slate-800">
        <span className="text-xs font-semibold text-slate-800 dark:text-slate-100">{result.title}</span>
        <EligibilityBadge status={result.status} />
        <span className="ml-auto text-[11px] text-slate-400">
          {batchMap[result.batchId]?.shortLabel} · S{result.semester}
        </span>
      </div>
      <div className="overflow-x-auto">
        <table className="w-full">
          <thead>
            <tr className="border-b border-slate-100 dark:border-slate-800">
              <th className="th">Condition</th>
              <th className="th">Requirement</th>
              <th className="th">Your value</th>
              <th className="th">Result</th>
              <th className="th">Source</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
            {result.conditions.map((c) => (
              <tr key={c.id}>
                <td className="td text-xs font-medium">
                  {c.label}
                  {c.note && (
                    <span className="mt-0.5 block max-w-xs text-[11px] font-normal text-amber-600 dark:text-amber-400">{c.note}</span>
                  )}
                </td>
                <td className="td text-xs">{c.requirementText}</td>
                <td className="td text-xs">{c.valueText}</td>
                <td className="td">
                  <ConditionStatusBadge status={c.status} />
                </td>
                <td className="td">
                  <div className="flex flex-wrap gap-1">
                    {c.clauseIds.slice(0, 3).map((id) => {
                      const clause = clauseMap.get(id);
                      if (!clause) return null;
                      const doc = docMap.get(clause.docId);
                      return (
                        <Link
                          key={id}
                          to={`/library/${clause.docId}?clause=${encodeURIComponent(id)}&page=${clause.page}`}
                          className="rounded bg-slate-100 px-1.5 py-0.5 font-mono text-[10px] text-slate-700 hover:bg-indigo-50 hover:text-indigo-700 dark:bg-slate-800 dark:text-slate-300"
                        >
                          {doc?.code.split('/').slice(-1)[0]} {clause.number}
                        </Link>
                      );
                    })}
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <div className="border-t border-slate-100 px-3 py-2 text-[11px] text-slate-500 dark:border-slate-800 dark:text-slate-400">{result.summary}</div>
    </div>
  );
}

export function AnswerCard({ answer }: { answer: Answer }) {
  const { state } = useApp();
  const [showTrace, setShowTrace] = useState(false);
  const [copied, setCopied] = useState(false);
  const meta = STATUS_META[answer.status];
  const Icon = meta.icon;

  const copyCitation = () => {
    const text = [
      `Q: ${answer.question}`,
      `A: ${answer.headline}`,
      ...answer.evidence.filter((e) => e.relation === 'primary' || e.relation === 'conflicting').map((e) => `Source: ${e.docCode} ${e.clauseNumber}, p.${e.page}, effective ${formatDate(e.effectiveStart)}`),
      `Evaluated as of ${formatDate(answer.applicability.asOf)}. Confidence ${answer.confidence.score}%.`,
      'RuleTime synthetic demo dataset — not official regulations.',
    ].join('\n');
    navigator.clipboard?.writeText(text);
    setCopied(true);
    setTimeout(() => setCopied(false), 1800);
  };

  return (
    <article className="card overflow-hidden">
      <div className="flex flex-wrap items-center gap-2 border-b border-slate-100 px-4 py-2.5 dark:border-slate-800">
        <Badge tone={meta.tone}>
          <Icon className="h-3 w-3" aria-hidden />
          {meta.label}
        </Badge>
        <span className="text-[11px] text-slate-400">Evaluated as of {formatDate(answer.applicability.asOf)}</span>
        <div className="ml-auto flex items-center gap-1">
          <Tooltip content={copied ? 'Copied' : 'Copy answer with citations'} side="bottom">
            <Button variant="ghost" size="icon" onClick={copyCitation} aria-label="Copy answer with citations">
              {copied ? <Check className="h-4 w-4 text-emerald-500" /> : <Copy className="h-4 w-4" />}
            </Button>
          </Tooltip>
          <BookmarkButton type="answer" refId={answer.id} label={answer.question} sublabel={answer.headline} />
        </div>
      </div>

      <div className="space-y-4 p-4">
        <h3 className="text-base font-semibold leading-snug text-slate-900 dark:text-white">{answer.headline}</h3>

        <div className="space-y-1.5">
          {answer.body.map((line, i) =>
            line.startsWith('• ') ? (
              <p key={i} className="flex gap-2 pl-1 text-sm leading-relaxed text-slate-600 dark:text-slate-300">
                <span className="text-slate-300 dark:text-slate-600" aria-hidden>
                  •
                </span>
                <span>{line.slice(2)}</span>
              </p>
            ) : (
              <p key={i} className="text-sm leading-relaxed text-slate-600 dark:text-slate-300">
                {line}
              </p>
            ),
          )}
        </div>

        <div className="flex flex-wrap gap-1.5">
          {answer.applicability.schemes.map((s) => (
            <Badge key={s} tone="indigo">
              {schemeMap[s]?.name ?? s}
            </Badge>
          ))}
          {answer.applicability.batches.map((b) => (
            <Badge key={b} tone="info">
              {batchMap[b]?.label ?? b}
            </Badge>
          ))}
          {answer.applicability.semester && <Badge tone="neutral">Semester {answer.applicability.semester}</Badge>}
          {answer.effectiveDate && <Badge tone="success">Effective {formatDate(answer.effectiveDate)}</Badge>}
        </div>

        {answer.conflicts.length > 0 && (
          <div className="rounded-lg border border-red-200 bg-red-50/50 p-3 dark:border-red-500/30 dark:bg-red-500/5">
            <div className="mb-2 flex items-center gap-1.5 text-xs font-semibold text-red-700 dark:text-red-300">
              <AlertTriangle className="h-3.5 w-3.5" aria-hidden />
              Conflict warning
            </div>
            <div className="space-y-2">
              {answer.conflicts.map((c) => (
                <div key={c.id} className="rounded-md border border-red-200/70 bg-white p-2.5 dark:border-red-500/20 dark:bg-slate-900">
                  <div className="flex flex-wrap items-center gap-1.5">
                    <SeverityBadge severity={c.severity} />
                    <span className="font-mono text-[11px] text-slate-700 dark:text-slate-200">
                      {c.docA.code} {c.clauseA.number} ↔ {c.docB.code} {c.clauseB.number}
                    </span>
                    <Badge tone={c.status === 'resolved' ? 'success' : 'warning'}>{c.status}</Badge>
                    <Link to={`/conflicts/${encodeURIComponent(c.id)}`} className="link ml-auto text-[11px]">
                      Compare evidence
                    </Link>
                  </div>
                  <p className="mt-1.5 text-[11px] leading-relaxed text-slate-600 dark:text-slate-300">{c.reason}</p>
                </div>
              ))}
            </div>
          </div>
        )}

        {answer.eligibility && (
          <div className="space-y-3">
            {answer.eligibility.map((r) => (
              <EligibilityBlock key={r.type} result={r} />
            ))}
          </div>
        )}

        {answer.evidence.length > 0 && (
          <div>
            <h4 className="mb-2 flex items-center gap-1.5 text-xs font-semibold text-slate-700 dark:text-slate-200">
              <FileText className="h-3.5 w-3.5 text-slate-400" aria-hidden />
              Evidence ({answer.evidence.length})
            </h4>
            <div className="grid gap-2 sm:grid-cols-2">
              {answer.evidence.map((e) => (
                <EvidenceCard key={e.clauseId} item={e} />
              ))}
            </div>
          </div>
        )}

        {answer.amendments.length > 0 && (
          <div>
            <h4 className="mb-1.5 flex items-center gap-1.5 text-xs font-semibold text-slate-700 dark:text-slate-200">
              <GitBranch className="h-3.5 w-3.5 text-slate-400" aria-hidden />
              Related amendments
            </h4>
            <ul className="space-y-1">
              {answer.amendments.map((a) => (
                <li key={a.clauseId} className="text-[11px] text-slate-600 dark:text-slate-300">
                  <Link to={`/library/${a.docId}?clause=${encodeURIComponent(a.clauseId)}`} className="link font-mono">
                    {a.docCode} {a.clauseNumber}
                  </Link>{' '}
                  {a.relation} · {a.summary}
                </li>
              ))}
            </ul>
          </div>
        )}

        {answer.attachmentHits && answer.attachmentHits.length > 0 && (
          <div className="rounded-lg border border-slate-200 p-3 dark:border-slate-800">
            <h4 className="mb-1.5 text-xs font-semibold text-slate-700 dark:text-slate-200">Attachment passages</h4>
            <ul className="space-y-2">
              {answer.attachmentHits.map((h, i) => (
                <li key={i} className="text-[11px] text-slate-600 dark:text-slate-300">
                  <span className="font-medium">
                    {h.label} · p.{h.page}
                  </span>{' '}
                  <span className="text-slate-400">(keyword score {h.score})</span>
                  <p className="mt-0.5 italic">“{h.snippet}”</p>
                </li>
              ))}
            </ul>
            {answer.attachmentNote && (
              <p className="mt-2 flex items-start gap-1 text-[10px] text-slate-400">
                <Info className="mt-0.5 h-3 w-3 shrink-0" aria-hidden />
                {answer.attachmentNote}
              </p>
            )}
          </div>
        )}

        <div className="grid gap-4 border-t border-slate-100 pt-3 sm:grid-cols-2 dark:border-slate-800">
          {state.settings.showConfidence && <ConfidenceMeter score={answer.confidence.score} label={answer.confidence.label} reasons={answer.confidence.reasons} />}
          {answer.nextSteps.length > 0 && (
            <div>
              <h4 className="mb-1.5 text-xs font-semibold text-slate-700 dark:text-slate-200">Next steps</h4>
              <ul className="space-y-1">
                {answer.nextSteps.map((s, i) => (
                  <li key={i} className="flex gap-1.5 text-[11px] leading-snug text-slate-500 dark:text-slate-400">
                    <span aria-hidden>•</span>
                    {s}
                  </li>
                ))}
              </ul>
            </div>
          )}
        </div>

        {state.settings.showTrace && (
          <div className="border-t border-slate-100 pt-2 dark:border-slate-800">
            <button
              onClick={() => setShowTrace((s) => !s)}
              className="flex w-full items-center gap-1.5 py-1 text-left text-xs font-medium text-slate-600 hover:text-slate-900 dark:text-slate-300 dark:hover:text-white"
              aria-expanded={showTrace}
            >
              {showTrace ? <ChevronDown className="h-3.5 w-3.5" /> : <ChevronRight className="h-3.5 w-3.5" />}
              Rule evaluation details ({answer.trace.length} steps)
            </button>
            {showTrace && (
              <div className="mt-2 rounded-lg bg-slate-50 p-3 dark:bg-slate-800/50">
                <TracePanel steps={answer.trace} />
              </div>
            )}
          </div>
        )}
      </div>
    </article>
  );
}

export function TopicChip({ topic }: { topic: keyof typeof TOPIC_LABEL }) {
  return <span className={cn('chip border-slate-200 bg-slate-50 text-slate-600 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300')}>{TOPIC_LABEL[topic]}</span>;
}
