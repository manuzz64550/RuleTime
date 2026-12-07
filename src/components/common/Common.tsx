import { Link, useNavigate } from 'react-router-dom';
import { Bookmark, ExternalLink, FileText, GitCompareArrows, Paperclip, ShieldAlert, ShieldCheck } from 'lucide-react';
import { formatCondition, TOPIC_LABEL } from '../../lib/labels';
import { cn, formatDate } from '../../lib/utils';
import { useApp, type Permission } from '../../store/store';
import { AnimatedIcon, iconForTitle, toneFor } from './AnimatedIcon';
import type { Clause, Conflict, EvidenceItem, TraceStep } from '../../types';
import { ConflictStatusBadge, KindBadge, SeverityBadge, VerificationBadge } from '../ui/badges';
import { Badge, Button, Card, Progress, Tooltip } from '../ui/primitives';

export function PageHeader({
  title,
  description,
  actions,
  icon: Icon,
  badge,
}: {
  title: string;
  description?: string;
  actions?: React.ReactNode;
  icon?: React.ComponentType<{ className?: string }>;
  badge?: React.ReactNode;
}) {
  const Resolved = Icon ?? iconForTitle(title);
  return (
    <div className="mb-5 flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
      <div className="min-w-0">
        <div className="flex items-center gap-2.5">
          <AnimatedIcon icon={Resolved} tone={toneFor(title)} size="md" />
          <h1 className="truncate text-xl font-semibold tracking-tight text-slate-900 dark:text-white">{title}</h1>
          {badge}
        </div>
        <span className="rt-title-bar mt-2 block" aria-hidden />
        {description && <p className="mt-2 max-w-3xl text-sm text-slate-500 dark:text-slate-400">{description}</p>}
      </div>
      {actions && <div className="flex shrink-0 flex-wrap items-center gap-2">{actions}</div>}
    </div>
  );
}

export function DisclaimerBanner() {
  return (
    <div className="mb-4 flex flex-wrap items-center gap-x-3 gap-y-1 rounded-lg border border-amber-200/80 bg-amber-50/70 px-3 py-2 text-xs text-amber-900 dark:border-amber-500/20 dark:bg-amber-500/5 dark:text-amber-200">
      <ShieldAlert className="h-4 w-4 shrink-0" aria-hidden />
      <span className="min-w-0 flex-1">
        <strong className="font-semibold">Synthetic demo dataset.</strong> Every document, clause number and threshold in RuleTime is fictional and does not represent official KTU regulations. Answers are derived from this dataset only.
      </span>
      <Link to="/settings?tab=about" className="link shrink-0 font-medium">
        How this works
      </Link>
    </div>
  );
}

export function ConfidenceMeter({ score, label, reasons, compact }: { score: number; label: string; reasons: string[]; compact?: boolean }) {
  const tone = score >= 80 ? 'emerald' : score >= 60 ? 'amber' : 'red';
  return (
    <div>
      <div className="flex items-center justify-between gap-2 text-xs">
        <span className="font-medium text-slate-600 dark:text-slate-300">Confidence</span>
        <span className="font-semibold text-slate-900 dark:text-white">
          {score}% · {label}
        </span>
      </div>
      <Progress value={score} tone={tone} className="mt-1.5" label={`Confidence ${score}%`} />
      {!compact && (
        <ul className="mt-2 space-y-1">
          {reasons.map((r, i) => (
            <li key={i} className="flex gap-1.5 text-[11px] leading-snug text-slate-500 dark:text-slate-400">
              <span aria-hidden>•</span>
              <span>{r}</span>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

export function TracePanel({ steps }: { steps: TraceStep[] }) {
  const tone = {
    ok: 'border-emerald-200 bg-emerald-50 text-emerald-700 dark:border-emerald-500/30 dark:bg-emerald-500/10 dark:text-emerald-300',
    warn: 'border-amber-200 bg-amber-50 text-amber-700 dark:border-amber-500/30 dark:bg-amber-500/10 dark:text-amber-300',
    stop: 'border-red-200 bg-red-50 text-red-700 dark:border-red-500/30 dark:bg-red-500/10 dark:text-red-300',
    info: 'border-slate-200 bg-slate-50 text-slate-600 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300',
  };
  return (
    <ol className="space-y-2">
      {steps.map((s) => (
        <li key={s.step} className="flex gap-3">
          <span className={cn('mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full border text-[10px] font-semibold', tone[s.outcome])}>{s.step}</span>
          <div className="min-w-0">
            <p className="text-xs font-medium text-slate-800 dark:text-slate-200">{s.title}</p>
            <p className="text-[11px] leading-relaxed text-slate-500 dark:text-slate-400">{s.detail}</p>
          </div>
        </li>
      ))}
    </ol>
  );
}

const RELATION_LABEL: Record<EvidenceItem['relation'], { label: string; tone: 'success' | 'danger' | 'warning' | 'slate' | 'indigo' }> = {
  primary: { label: 'Applied', tone: 'success' },
  conflicting: { label: 'Conflicting', tone: 'danger' },
  amending: { label: 'Related amendment', tone: 'indigo' },
  superseded: { label: 'Superseded', tone: 'slate' },
  exempting: { label: 'Exemption', tone: 'warning' },
  attachment: { label: 'Attachment (unverified)', tone: 'slate' },
};

export function EvidenceCard({ item, onOpen }: { item: EvidenceItem; onOpen?: (item: EvidenceItem) => void }) {
  const navigate = useNavigate();
  const rel = RELATION_LABEL[item.relation];
  const clickable = Boolean(item.docId);
  const open = () => {
    if (onOpen) return onOpen(item);
    if (item.docId) navigate(`/library/${item.docId}?clause=${encodeURIComponent(item.clauseId)}&page=${item.page}`);
  };
  return (
    <button
      type="button"
      onClick={open}
      disabled={!clickable}
      className={cn(
        'group w-full rounded-lg border border-slate-200 bg-white p-3 text-left transition-colors dark:border-slate-800 dark:bg-slate-900',
        clickable ? 'hover:border-indigo-300 hover:bg-indigo-50/30 dark:hover:border-indigo-500/40 dark:hover:bg-indigo-500/5' : 'cursor-default',
      )}
    >
      <div className="flex flex-wrap items-center gap-1.5">
        <Badge tone={rel.tone}>{rel.label}</Badge>
        <span className="font-mono text-[11px] font-medium text-slate-700 dark:text-slate-200">{item.docCode}</span>
        <span className="text-[11px] text-slate-500 dark:text-slate-400">
          {item.clauseNumber} · p.{item.page}
        </span>
        {item.relation === 'attachment' ? <Paperclip className="h-3 w-3 text-slate-400" /> : <VerificationBadge verification={item.verification} />}
        {clickable && <ExternalLink className="ml-auto h-3.5 w-3.5 text-slate-300 transition-colors group-hover:text-indigo-500" aria-hidden />}
      </div>
      <p className="mt-1.5 line-clamp-3 text-xs leading-relaxed text-slate-600 dark:text-slate-300">“{item.excerpt}”</p>
      <div className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] text-slate-500 dark:text-slate-400">
        {item.conditionText && <span className="font-medium text-slate-700 dark:text-slate-200">{item.conditionText}</span>}
        <span>{item.authority}</span>
        <span>
          Effective {formatDate(item.effectiveStart)}
          {item.effectiveEnd ? ` → ${formatDate(item.effectiveEnd)}` : ' → open'}
        </span>
      </div>
    </button>
  );
}

export function BookmarkButton({ type, refId, label, sublabel, size = 'icon' }: { type: 'document' | 'clause' | 'conflict' | 'answer' | 'comparison'; refId: string; label: string; sublabel?: string; size?: 'icon' | 'sm' }) {
  const { actions } = useApp();
  const saved = actions.isBookmarked(type, refId);
  return (
    <Tooltip content={saved ? 'Remove bookmark' : 'Bookmark'} side="bottom">
      <Button
        variant="ghost"
        size={size}
        onClick={() => actions.toggleBookmark(type, refId, label, sublabel)}
        aria-label={saved ? `Remove bookmark: ${label}` : `Bookmark: ${label}`}
        aria-pressed={saved}
        className={cn(saved && 'text-indigo-600 dark:text-indigo-400')}
      >
        <Bookmark className={cn('h-4 w-4', saved && 'fill-current')} aria-hidden />
        {size === 'sm' && (saved ? 'Bookmarked' : 'Bookmark')}
      </Button>
    </Tooltip>
  );
}

export function ConflictRow({ conflict, onOpen, showStatus = true }: { conflict: Conflict; onOpen?: (c: Conflict) => void; showStatus?: boolean }) {
  const navigate = useNavigate();
  const open = () => (onOpen ? onOpen(conflict) : navigate(`/conflicts/${encodeURIComponent(conflict.id)}`));
  const upcoming = conflict.flags.includes('upcoming');
  return (
    <button
      type="button"
      onClick={open}
      className="group block w-full rounded-lg border border-slate-200 bg-white p-3 text-left transition-colors hover:border-indigo-300 dark:border-slate-800 dark:bg-slate-900 dark:hover:border-indigo-500/40"
    >
      <div className="flex flex-wrap items-center gap-1.5">
        <SeverityBadge severity={conflict.severity} />
        <KindBadge kind={conflict.kind} />
        {conflict.secondaryKinds.map((k) => (
          <KindBadge key={k} kind={k} />
        ))}
        {showStatus && <ConflictStatusBadge status={conflict.status} />}
        {!conflict.activeNow && (
          <Badge tone="slate">{upcoming ? 'Upcoming' : 'Historical'}</Badge>
        )}
        <span className="ml-auto text-[11px] text-slate-400">{conflict.confidence}% confidence</span>
      </div>
      <div className="mt-2 flex flex-wrap items-center gap-1.5 text-xs">
        <span className="inline-flex items-center gap-1 rounded bg-slate-100 px-1.5 py-0.5 font-mono text-[11px] text-slate-700 dark:bg-slate-800 dark:text-slate-200">
          <FileText className="h-3 w-3 opacity-60" aria-hidden />
          {conflict.docA.code} {conflict.clauseA.number}
        </span>
        <GitCompareArrows className="h-3.5 w-3.5 text-slate-400" aria-hidden />
        <span className="inline-flex items-center gap-1 rounded bg-slate-100 px-1.5 py-0.5 font-mono text-[11px] text-slate-700 dark:bg-slate-800 dark:text-slate-200">
          <FileText className="h-3 w-3 opacity-60" aria-hidden />
          {conflict.docB.code} {conflict.clauseB.number}
        </span>
        {conflict.clauseA.condition && conflict.clauseB.condition && (
          <span className="text-[11px] text-slate-500 dark:text-slate-400">
            {formatCondition(conflict.clauseA.condition)} vs {formatCondition(conflict.clauseB.condition)}
          </span>
        )}
      </div>
      <p className="mt-2 line-clamp-2 text-xs leading-relaxed text-slate-600 dark:text-slate-300">{conflict.reason}</p>
      <div className="mt-2 flex flex-wrap items-center gap-2 text-[11px] text-slate-500 dark:text-slate-400">
        <span>{conflict.affectedBatchIds.length} batch{conflict.affectedBatchIds.length === 1 ? '' : 'es'} affected</span>
        <span>·</span>
        <span>
          Overlap {formatDate(conflict.overlapStart)} → {conflict.overlapEnd ? formatDate(conflict.overlapEnd) : 'open'}
        </span>
        {conflict.flags.includes('invalid-amendment') && <Badge tone="danger">Authority mismatch</Badge>}
        {conflict.flags.includes('orphaned-amendment') && <Badge tone="warning">Broken amendment chain</Badge>}
      </div>
    </button>
  );
}

export function ClausePill({ clause, onClick }: { clause: Clause; onClick?: () => void }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="inline-flex items-center gap-1.5 rounded-md border border-slate-200 bg-white px-2 py-1 text-[11px] text-slate-700 hover:border-indigo-300 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200"
    >
      <span className="font-mono font-medium">{clause.number}</span>
      <span className="text-slate-400">·</span>
      <span>{TOPIC_LABEL[clause.topic]}</span>
      {clause.condition && <span className="text-slate-500 dark:text-slate-400">{formatCondition(clause.condition)}</span>}
    </button>
  );
}

export function PermissionGate({ permission, children, what }: { permission: Permission; children: React.ReactNode; what: string }) {
  const { can, state, actions } = useApp();
  if (can(permission)) return <>{children}</>;
  return (
    <Card className="mx-auto max-w-lg p-6 text-center">
      <div className="mx-auto mb-3 flex h-10 w-10 items-center justify-center rounded-full bg-slate-100 text-slate-500 dark:bg-slate-800">
        <ShieldCheck className="h-5 w-5" aria-hidden />
      </div>
      <h2 className="text-sm font-semibold text-slate-900 dark:text-white">Permission required</h2>
      <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
        {what} is not available to the <strong className="font-medium capitalize">{state.role}</strong> role in this demo.
      </p>
      <div className="mt-4 flex justify-center gap-2">
        <Button variant="primary" size="sm" onClick={() => actions.setRole('administrator')}>
          Switch to Administrator
        </Button>
        <Button variant="secondary" size="sm" onClick={() => actions.setRole('faculty')}>
          Switch to Faculty
        </Button>
      </div>
    </Card>
  );
}
