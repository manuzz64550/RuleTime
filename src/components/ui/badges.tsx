import {
  AlertTriangle,
  Archive,
  CheckCircle2,
  Clock,
  FileCheck2,
  FileClock,
  HelpCircle,
  Lock,
  ShieldAlert,
  ShieldCheck,
  XCircle,
} from 'lucide-react';
import { CONFLICT_KIND_LABEL, DOC_STATUS_LABEL, DOC_TYPE_LABEL, SEVERITY_LABEL, VERIFICATION_LABEL } from '../../lib/labels';
import { cn } from '../../lib/utils';
import type { ClauseStatus, ConflictKind, ConflictStatus, DocStatus, DocType, EligibilityStatus, Severity, Verification } from '../../types';
import { Badge } from './primitives';

export function DocStatusBadge({ status }: { status: DocStatus }) {
  const map: Record<DocStatus, { tone: 'success' | 'slate' | 'warning' | 'indigo' | 'danger'; icon: typeof CheckCircle2 }> = {
    active: { tone: 'success', icon: CheckCircle2 },
    superseded: { tone: 'slate', icon: Archive },
    'under-review': { tone: 'warning', icon: FileClock },
    'pending-verification': { tone: 'indigo', icon: FileClock },
    rejected: { tone: 'danger', icon: XCircle },
  };
  const { tone, icon: Icon } = map[status];
  return (
    <Badge tone={tone}>
      <Icon className="h-3 w-3" aria-hidden />
      {DOC_STATUS_LABEL[status]}
    </Badge>
  );
}

export function DocTypeBadge({ type }: { type: DocType }) {
  const tone = { regulation: 'indigo', amendment: 'warning', circular: 'info', 'exam-notice': 'neutral', calendar: 'neutral' }[type] as 'indigo';
  return <Badge tone={tone}>{DOC_TYPE_LABEL[type]}</Badge>;
}

export function ClauseStatusBadge({ status }: { status: ClauseStatus }) {
  if (status === 'active') return <Badge tone="success">Active</Badge>;
  if (status === 'superseded') return <Badge tone="slate">Superseded</Badge>;
  return <Badge tone="warning">Pending approval</Badge>;
}

export function VerificationBadge({ verification }: { verification: Verification }) {
  if (verification === 'verified')
    return (
      <Badge tone="success">
        <ShieldCheck className="h-3 w-3" aria-hidden />
        {VERIFICATION_LABEL.verified}
      </Badge>
    );
  if (verification === 'flagged')
    return (
      <Badge tone="danger">
        <ShieldAlert className="h-3 w-3" aria-hidden />
        {VERIFICATION_LABEL.flagged}
      </Badge>
    );
  return (
    <Badge tone="warning">
      <Clock className="h-3 w-3" aria-hidden />
      {VERIFICATION_LABEL.unverified}
    </Badge>
  );
}

export function SeverityBadge({ severity }: { severity: Severity }) {
  const tone = { critical: 'danger', high: 'danger', medium: 'warning', low: 'neutral' }[severity] as 'danger';
  const dot = { critical: 'bg-red-600', high: 'bg-red-500', medium: 'bg-amber-500', low: 'bg-slate-400' }[severity];
  return (
    <Badge tone={tone} className={severity === 'critical' ? 'font-semibold' : undefined}>
      <span className={cn('h-1.5 w-1.5 rounded-full', dot)} aria-hidden />
      {SEVERITY_LABEL[severity]}
    </Badge>
  );
}

export function ConflictStatusBadge({ status }: { status: ConflictStatus }) {
  const map: Record<ConflictStatus, { tone: 'danger' | 'warning' | 'success' | 'slate'; label: string; icon: typeof AlertTriangle }> = {
    open: { tone: 'danger', label: 'Unresolved', icon: AlertTriangle },
    acknowledged: { tone: 'warning', label: 'Acknowledged', icon: Clock },
    ambiguous: { tone: 'warning', label: 'Left ambiguous', icon: HelpCircle },
    resolved: { tone: 'success', label: 'Resolved', icon: CheckCircle2 },
    rejected: { tone: 'slate', label: 'Rejected', icon: XCircle },
  };
  const { tone, label, icon: Icon } = map[status];
  return (
    <Badge tone={tone}>
      <Icon className="h-3 w-3" aria-hidden />
      {label}
    </Badge>
  );
}

export function KindBadge({ kind }: { kind: ConflictKind }) {
  return <Badge tone="neutral">{CONFLICT_KIND_LABEL[kind]}</Badge>;
}

export function EligibilityBadge({ status }: { status: EligibilityStatus }) {
  const map: Record<EligibilityStatus, { tone: 'success' | 'danger' | 'warning' | 'slate'; label: string; icon: typeof CheckCircle2 }> = {
    eligible: { tone: 'success', label: 'Eligible', icon: CheckCircle2 },
    'not-eligible': { tone: 'danger', label: 'Not eligible', icon: XCircle },
    conditional: { tone: 'warning', label: 'Conditional', icon: AlertTriangle },
    insufficient: { tone: 'slate', label: 'Insufficient evidence', icon: HelpCircle },
  };
  const { tone, label, icon: Icon } = map[status];
  return (
    <Badge tone={tone} className="px-2 py-1 text-xs">
      <Icon className="h-3.5 w-3.5" aria-hidden />
      {label}
    </Badge>
  );
}

export function ConditionStatusBadge({ status }: { status: 'pass' | 'fail' | 'conflict' | 'unknown' | 'not-applicable' }) {
  const map = {
    pass: { tone: 'success', label: 'Pass', icon: CheckCircle2 },
    fail: { tone: 'danger', label: 'Fail', icon: XCircle },
    conflict: { tone: 'warning', label: 'Conflicting', icon: AlertTriangle },
    unknown: { tone: 'slate', label: 'Unknown', icon: HelpCircle },
    'not-applicable': { tone: 'slate', label: 'Not applicable', icon: Archive },
  } as const;
  const { tone, label, icon: Icon } = map[status];
  return (
    <Badge tone={tone}>
      <Icon className="h-3 w-3" aria-hidden />
      {label}
    </Badge>
  );
}

export function SyntheticBadge({ className }: { className?: string }) {
  return (
    <Badge tone="slate" className={className} title="This document is part of the synthetic demo dataset and is not an official regulation.">
      <Lock className="h-3 w-3" aria-hidden />
      Synthetic demo
    </Badge>
  );
}

export function VerifiedBadge() {
  return (
    <Badge tone="success">
      <FileCheck2 className="h-3 w-3" aria-hidden />
      Verified
    </Badge>
  );
}
