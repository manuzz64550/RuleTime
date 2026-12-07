import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { AlertTriangle, CalendarClock, CheckCircle2, MessageSquareText, Sparkles, UserCheck } from 'lucide-react';
import { useAuth } from '../../store/auth';
import type { Role } from '../../types';
import { Button, Modal } from '../ui/primitives';

const ALL: Role[] = ['student', 'faculty', 'administrator'];

const STEPS: { icon: typeof Sparkles; title: string; body: string; points: string[]; to: string; cta: string; roles: Role[] }[] = [
  {
    roles: ALL,
    icon: Sparkles,
    title: 'Welcome to RuleTime',
    body: 'RuleTime indexes academic regulations as structured clauses, then reasons over them: which rule applies to which batch, on which date, and where two rules contradict each other. Every answer is backed by a clause, a page and an effective date.',
    points: ['One shared dataset powers every module', 'Deterministic reasoning: no generated regulation text', 'All documents here are synthetic demo data'],
    to: '/overview',
    cta: 'Open the overview',
  },
  {
    icon: MessageSquareText,
    title: 'Ask a question, read the evidence',
    body: 'Ask RuleTime answers from the clause index. Each answer shows the applicable scheme and batch, the effective date, the source document and page, the clause excerpt, related amendments, conflict warnings and a confidence explanation.',
    points: ['Set your batch and academic details in the Student context panel', 'Expand the rule evaluation trace to see every step', 'If evidence is missing, the assistant says so'],
    to: '/ask',
    cta: 'Ask a question',
    roles: ALL,
  },
  {
    icon: AlertTriangle,
    title: 'Review conflicts, not just differences',
    body: 'Conflict Detection compares clauses that apply to the same students at the same time. It evaluates authority, explicit amendments, scope, exceptions and dates. A newer document is never assumed to win, and unresolved cases stay unresolved until a human decides.',
    points: ['Side-by-side evidence with highlighted differences', 'Valid supersession is shown separately from contradiction', 'Administrators can approve, reject or resolve with a reason'],
    to: '/conflicts',
    cta: 'Review conflicts',
    roles: ['faculty', 'administrator'],
  },
  {
    roles: ['student'],
    icon: UserCheck,
    title: 'Check your eligibility',
    body: 'Enter your attendance, credits and backlogs once. The checker evaluates examination eligibility, semester registration and promotion against the clauses that apply to your batch, and shows every condition with its source.',
    points: ['Eligible, Not eligible, Conditional or Insufficient evidence', 'Conflicting clauses are shown, not hidden', 'Thresholds come from the synthetic demo dataset'],
    to: '/eligibility',
    cta: 'Open the checker',
  },
  {
    icon: CalendarClock,
    title: 'Travel through time',
    body: 'The Regulation Timeline separates publication dates from effective dates. Pick any past date to see the rules that were in force then, then trace amendment chains in the Knowledge Graph or compare two versions clause by clause.',
    points: ['Batch-specific applicability', 'Amendment chains and conflict paths', 'What-if simulation without touching approved rules'],
    to: '/timeline',
    cta: 'Open the timeline',
    roles: ALL,
  },
];

export function Onboarding({ open, onClose }: { open: boolean; onClose: () => void }) {
  const { user } = useAuth();
  const navigate = useNavigate();
  const steps = STEPS.filter((x) => x.roles.includes(user?.role ?? 'student'));
  const [step, setStep] = useState(0);
  const s = steps[Math.min(step, steps.length - 1)];
  const Icon = s.icon;
  const finish = (go?: string) => {
    setStep(0);
    onClose();
    if (go) navigate(go);
  };
  return (
    <Modal
      open={open}
      onClose={() => finish()}
      title="Getting started"
      description={`Step ${Math.min(step, steps.length - 1) + 1} of ${steps.length}`}
      size="lg"
      footer={
        <>
          <Button variant="ghost" size="sm" onClick={() => finish()}>
            Skip tour
          </Button>
          <div className="flex-1" />
          {step > 0 && (
            <Button variant="secondary" size="sm" onClick={() => setStep((x) => x - 1)}>
              Back
            </Button>
          )}
          <Button variant="secondary" size="sm" onClick={() => finish(s.to)}>
            {s.cta}
          </Button>
          {step < steps.length - 1 ? (
            <Button variant="primary" size="sm" onClick={() => setStep((x) => x + 1)}>
              Next
            </Button>
          ) : (
            <Button variant="primary" size="sm" onClick={() => finish()} icon={CheckCircle2}>
              Finish
            </Button>
          )}
        </>
      }
    >
      <div className="flex gap-4">
        <div className="hidden h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-indigo-50 text-indigo-600 sm:flex dark:bg-indigo-500/10 dark:text-indigo-400">
          <Icon className="h-5 w-5" aria-hidden />
        </div>
        <div>
          <h3 className="text-base font-semibold text-slate-900 dark:text-white">{s.title}</h3>
          <p className="mt-2 text-sm leading-relaxed text-slate-600 dark:text-slate-300">{s.body}</p>
          <ul className="mt-3 space-y-1.5">
            {s.points.map((p) => (
              <li key={p} className="flex items-start gap-2 text-xs text-slate-600 dark:text-slate-300">
                <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-emerald-500" aria-hidden />
                {p}
              </li>
            ))}
          </ul>
        </div>
      </div>
      <div className="mt-5 flex justify-center gap-1.5" aria-hidden>
        {steps.map((_, i) => (
          <span key={i} className={`h-1.5 w-6 rounded-full transition-colors ${i === step ? 'bg-indigo-600' : 'bg-slate-200 dark:bg-slate-700'}`} />
        ))}
      </div>
    </Modal>
  );
}
