import {
  Activity,
  AlertTriangle,
  ArrowRight,
  ArrowUpRight,
  BookOpen,
  CalendarClock,
  ClipboardList,
  GitCompareArrows,
  MessageSquareText,
  ShieldCheck,
  UserCheck,
  type LucideIcon,
} from 'lucide-react';
import { Link } from 'react-router-dom';
import { AuthGraph, RuleTimeMark } from '../components/auth/AuthLayout';
import { StaggeredGrid } from '../components/motion/MotionSystem';

const CAPABILITIES: {
  icon: LucideIcon;
  title: string;
  description: string;
  color: string;
  glow: string;
  to: string;
  action: string;
}[] = [
  {
    icon: CalendarClock,
    title: 'Follow rules through time',
    description: 'Separate publication from effective dates and trace how amendments change what applies to a batch.',
    color: '#fbbf24',
    glow: 'rgba(251, 191, 36, 0.68)',
    to: '/timeline',
    action: 'Explore the timeline',
  },
  {
    icon: AlertTriangle,
    title: 'See where rules conflict',
    description: 'Review overlapping clauses with their scope, dates and authority visible—without assuming the newest rule wins.',
    color: '#fb7185',
    glow: 'rgba(249, 115, 22, 0.64)',
    to: '/conflicts',
    action: 'Review conflicts',
  },
  {
    icon: UserCheck,
    title: 'Check eligibility with evidence',
    description: 'Evaluate academic conditions against the rules for a student’s scheme and batch, with each condition explained.',
    color: '#fb923c',
    glow: 'rgba(249, 115, 22, 0.68)',
    to: '/eligibility',
    action: 'Check eligibility',
  },
  {
    icon: MessageSquareText,
    title: 'Ask, then inspect the source',
    description: 'Get answers grounded in indexed clauses, source documents and effective dates. Missing evidence stays visible.',
    color: '#fdba74',
    glow: 'rgba(251, 146, 60, 0.68)',
    to: '/ask',
    action: 'Ask RuleTime',
  },
];

const FLOW = [
  { title: 'Find the rule', description: 'Search the regulation library by topic, clause or document.' },
  { title: 'Trace what changed', description: 'Follow amendments and compare versions across effective dates.' },
  { title: 'Review the evidence', description: 'See the clauses and context behind an answer or conflict.' },
];

const WORKSPACE_FEATURES: {
  icon: LucideIcon;
  label: string;
  title: string;
  description: string;
  color: string;
  glow: string;
  to: string;
  action: string;
}[] = [
  {
    icon: BookOpen,
    label: 'DOCUMENT LIBRARY',
    title: 'Keep source documents in view',
    description: 'Browse regulations, amendments, circulars, exam notices and calendars. Filter by batch, document type, verification status or date.',
    color: '#fdba74',
    glow: 'rgba(251, 146, 60, 0.68)',
    to: '/library',
    action: 'Browse the library',
  },
  {
    icon: GitCompareArrows,
    label: 'VERSION REVIEW',
    title: 'Compare rules clause by clause',
    description: 'See additions, removals and changed conditions between two versions, then download a comparison for further review.',
    color: '#fb923c',
    glow: 'rgba(249, 115, 22, 0.68)',
    to: '/compare',
    action: 'Compare versions',
  },
  {
    icon: Activity,
    label: 'CHANGE SCENARIOS',
    title: 'Preview downstream effects',
    description: 'Run a what-if simulation against a synthetic student cohort and review modeled outcomes by batch. Approved rules stay unchanged.',
    color: '#fbbf24',
    glow: 'rgba(251, 191, 36, 0.68)',
    to: '/impact',
    action: 'Explore impact analysis',
  },
  {
    icon: ClipboardList,
    label: 'REPORTING & AUDIT',
    title: 'Make review activity traceable',
    description: 'Review conflict, amendment and affected-batch summaries, export report data and inspect the audit log of recorded actions.',
    color: '#fb7185',
    glow: 'rgba(249, 115, 22, 0.64)',
    to: '/reports',
    action: 'View reports',
  },
];

export default function Landing() {
  return (
    <div className="landing-page min-h-screen overflow-hidden bg-slate-50 text-slate-900 dark:bg-slate-950 dark:text-slate-100">
      <section className="relative isolate overflow-hidden bg-[#0B1220] text-white">
        <div
          className="pointer-events-none absolute inset-0 opacity-35"
          style={{
            backgroundImage: 'linear-gradient(to right, rgba(253,186,116,0.08) 1px, transparent 1px), linear-gradient(to bottom, rgba(253,186,116,0.08) 1px, transparent 1px)',
            backgroundSize: '40px 40px',
          }}
          aria-hidden
        />
        <div className="pointer-events-none absolute -top-56 left-[18%] h-[34rem] w-[34rem] rounded-full bg-orange-500/25 blur-3xl" aria-hidden />
        <div className="pointer-events-none absolute -right-36 bottom-[-15rem] h-[38rem] w-[38rem] rounded-full bg-amber-500/15 blur-3xl" aria-hidden />

        <a href="#main-content" className="sr-only focus:not-sr-only focus:absolute focus:top-3 focus:left-3 focus:z-50 focus:rounded-lg focus:bg-white focus:px-3 focus:py-2 focus:text-sm focus:font-medium focus:text-slate-900">
          Skip to content
        </a>
        <header className="relative z-10 mx-auto flex max-w-[1880px] items-center justify-between gap-5 px-4 py-4 sm:px-8 lg:px-12">
          <Link to="/" className="flex min-w-0 items-center gap-3 rounded-lg focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-indigo-300">
            <RuleTimeMark className="landing-flip-mark h-10 w-10 shrink-0" />
            <span className="min-w-0">
              <span className="block text-base font-semibold tracking-tight">RuleTime</span>
              <span className="hidden text-[11px] text-slate-400 sm:block">University regulation intelligence</span>
            </span>
          </Link>
          <nav className="flex items-center gap-2 sm:gap-5" aria-label="Landing page navigation">
            <a href="#capabilities" className="hidden rounded-md px-2 py-2 text-sm text-slate-300 transition-colors hover:text-white focus-visible:outline-2 focus-visible:outline-indigo-300 sm:inline-flex">
              Capabilities
            </a>
            <Link to="/login" className="landing-flip-control btn btn-ghost h-9 shrink-0 whitespace-nowrap px-2.5 text-sm text-slate-200 hover:bg-white/10 hover:text-white sm:px-3">
              Sign in
            </Link>
            <Link to="/register" className="landing-flip-control btn btn-primary h-9 shrink-0 whitespace-nowrap px-2.5 text-xs sm:px-4 sm:text-sm">
              <span className="sm:hidden">Get started</span>
              <span className="hidden sm:inline">Create account</span>
              <ArrowUpRight className="rt-button-icon h-3.5 w-3.5 sm:h-4 sm:w-4" aria-hidden />
            </Link>
          </nav>
        </header>

        <div className="relative z-10 mx-auto grid max-w-[1880px] items-center gap-10 px-4 pt-12 pb-16 sm:px-8 sm:pt-16 sm:pb-20 lg:grid-cols-[minmax(0,0.95fr)_minmax(480px,1.05fr)] lg:gap-8 lg:px-12 lg:pt-20 lg:pb-24">
          <div className="landing-copy max-w-3xl">
            <div className="mb-6 inline-flex items-center gap-2 rounded-full border border-orange-300/25 bg-orange-300/[0.09] px-3 py-1.5 text-[10px] font-semibold tracking-[0.16em] text-orange-100 uppercase sm:text-[11px]">
              <span className="h-1.5 w-1.5 rounded-full bg-amber-300 shadow-[0_0_10px_rgba(251,146,60,0.85)]" aria-hidden />
              Regulation intelligence · synthetic prototype
            </div>
            <h1 className="max-w-3xl text-4xl leading-[1.08] font-semibold tracking-[-0.045em] text-white sm:text-5xl lg:text-6xl xl:text-7xl">
              Know which rule applies<span className="text-orange-300">—</span>
              <span className="block text-slate-400">and see why.</span>
            </h1>
            <p className="mt-6 max-w-2xl text-base leading-7 text-slate-300 sm:text-lg sm:leading-8">
              Follow university regulations, amendments and circulars across time. Inspect conflicts, check eligibility and trace every answer back to its source.
            </p>
            <div className="mt-8 flex flex-wrap items-center gap-3">
              <Link to="/login" className="landing-flip-control btn btn-primary h-11 px-5 text-sm">
                Open the workspace
                <ArrowRight className="rt-button-icon h-4 w-4" aria-hidden />
              </Link>
              <a href="#capabilities" className="landing-flip-control btn h-11 border border-white/15 bg-white/[0.04] px-5 text-sm text-slate-200 hover:bg-white/10">
                See how it works
              </a>
            </div>
            <div className="mt-9 flex flex-wrap gap-x-6 gap-y-3 text-xs text-slate-400">
              <span className="inline-flex items-center gap-2"><GitCompareArrows className="h-4 w-4 text-orange-300" style={{ filter: 'drop-shadow(0 0 4px rgba(249,115,22,.8))' }} aria-hidden /> Amendment-aware</span>
              <span className="inline-flex items-center gap-2"><ShieldCheck className="h-4 w-4 text-amber-300" style={{ filter: 'drop-shadow(0 0 4px rgba(251,191,36,.8))' }} aria-hidden /> Evidence-linked</span>
            </div>
          </div>

          <div className="relative mx-auto w-full max-w-3xl lg:ml-auto">
            <div className="pointer-events-none absolute -inset-5 rounded-[2rem] bg-orange-500/15 blur-2xl" aria-hidden />
            <div className="landing-flip-surface relative overflow-hidden rounded-3xl border border-white/10 bg-slate-900/65 p-4 shadow-[0_32px_100px_-44px_rgba(249,115,22,0.48)] backdrop-blur-2xl sm:p-6">
              <div className="flex flex-wrap items-start justify-between gap-4 border-b border-white/10 pb-4">
                <div>
                  <p className="text-[10px] font-semibold tracking-[0.16em] text-slate-400 uppercase">A rule, in context</p>
                  <h2 className="mt-1 text-sm font-semibold text-slate-100 sm:text-base">Trace the regulation chain</h2>
                </div>
                <span className="rounded-full border border-orange-300/20 bg-orange-300/[0.08] px-2.5 py-1 text-[10px] font-medium text-orange-100">Illustrative dataset</span>
              </div>
              <div className="h-[270px] sm:h-[350px] lg:h-[390px]">
                <AuthGraph glowColor="#f97316" />
              </div>
              <div className="flex flex-wrap items-center gap-x-4 gap-y-2 border-t border-white/10 pt-4 text-[10px] text-slate-400 sm:text-[11px]">
                <span className="inline-flex items-center gap-1.5"><i className="h-1.5 w-1.5 rounded-full bg-indigo-400" /> Regulation</span>
                <span className="inline-flex items-center gap-1.5"><i className="h-1.5 w-1.5 rounded-full bg-violet-400" /> Amendment</span>
                <span className="inline-flex items-center gap-1.5"><i className="h-1.5 w-1.5 rounded-full bg-rose-400" /> Conflict</span>
                <span className="inline-flex items-center gap-1.5"><i className="h-1.5 w-1.5 rounded-full bg-teal-300" /> Applicability</span>
              </div>
            </div>
          </div>
        </div>

        <div className="relative z-10 border-t border-white/[0.08] bg-white/[0.025]">
          <div className="mx-auto grid max-w-[1880px] gap-px px-4 sm:grid-cols-3 sm:px-8 lg:px-12">
            {[
              ['Temporal context', 'Publication and effective dates stay distinct.'],
              ['Clause-level evidence', 'Inspect the source behind a decision.'],
              ['Human-reviewed conflicts', 'Unresolved ambiguity remains visible.'],
            ].map(([title, detail]) => (
              <div key={title} className="py-4 sm:px-5 sm:py-5">
                <p className="text-xs font-semibold text-orange-100">{title}</p>
                <p className="mt-1 text-[11px] leading-relaxed text-slate-400">{detail}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      <main id="main-content">
        <section id="capabilities" className="mx-auto max-w-[1880px] scroll-mt-8 px-4 py-16 sm:px-8 sm:py-20 lg:px-12 lg:py-24">
          <div className="mb-9 flex flex-col gap-4 sm:mb-11 sm:flex-row sm:items-end sm:justify-between">
            <div className="landing-flip-in max-w-2xl">
              <p className="text-[11px] font-semibold tracking-[0.15em] text-orange-700 uppercase dark:text-orange-300">From rule text to clear context</p>
              <h2 className="mt-3 text-3xl font-semibold tracking-tight text-slate-900 dark:text-white sm:text-4xl">A connected view of the rules.</h2>
            </div>
            <p className="max-w-lg text-sm leading-6 text-slate-600 dark:text-slate-400">
              Work across the same regulation library—from the original clause to later changes and the students they affect.
            </p>
          </div>

          <StaggeredGrid className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
            {CAPABILITIES.map(({ icon: Icon, ...item }) => (
              <Link key={item.title} to={item.to} className="landing-flip-card card group flex min-h-56 flex-col p-5 sm:p-6">
                <Icon className="landing-flip-icon h-5 w-5 transition-transform duration-200 group-hover:scale-110" style={{ color: item.color, filter: `drop-shadow(0 0 5px ${item.glow})` }} aria-hidden />
                <h3 className="mt-5 text-base font-semibold text-slate-900 dark:text-white">{item.title}</h3>
                <p className="mt-2 flex-1 text-sm leading-6 text-slate-600 dark:text-slate-400">{item.description}</p>
                <span className="mt-5 inline-flex items-center gap-1.5 text-xs font-semibold text-orange-700 transition-colors group-hover:text-orange-600 dark:text-orange-300 dark:group-hover:text-orange-200">
                  {item.action}
                  <ArrowRight className="landing-flip-icon h-3.5 w-3.5 transition-transform group-hover:translate-x-1" aria-hidden />
                </span>
              </Link>
            ))}
          </StaggeredGrid>
        </section>

        <section id="tools" className="border-y border-slate-200/80 bg-white/55 dark:border-slate-800 dark:bg-slate-900/35">
          <div className="mx-auto max-w-[1880px] px-4 py-16 sm:px-8 sm:py-20 lg:px-12 lg:py-24">
            <div className="mb-9 flex flex-col gap-4 sm:mb-11 sm:flex-row sm:items-end sm:justify-between">
              <div className="landing-flip-in max-w-2xl">
                <p className="text-[11px] font-semibold tracking-[0.15em] text-orange-700 uppercase dark:text-orange-300">More than a search</p>
                <h2 className="mt-3 text-3xl font-semibold tracking-tight text-slate-900 dark:text-white sm:text-4xl">Tools for the full review.</h2>
              </div>
              <p className="max-w-lg text-sm leading-6 text-slate-600 dark:text-slate-400">
                Move from source documents to version changes, modeled outcomes and review records in one connected workspace.
              </p>
            </div>

            <StaggeredGrid className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
              {WORKSPACE_FEATURES.map(({ icon: Icon, ...item }) => (
                <Link key={item.title} to={item.to} className="landing-flip-card card group flex min-h-64 flex-col p-5 sm:p-6">
                  <div className="flex items-center justify-between gap-3">
                    <Icon className="landing-flip-icon h-5 w-5 transition-transform duration-200 group-hover:scale-110" style={{ color: item.color, filter: `drop-shadow(0 0 5px ${item.glow})` }} aria-hidden />
                    <span className="text-[9px] font-semibold tracking-[0.13em] text-slate-500 dark:text-slate-400">{item.label}</span>
                  </div>
                  <h3 className="mt-5 text-base font-semibold text-slate-900 dark:text-white">{item.title}</h3>
                  <p className="mt-2 flex-1 text-sm leading-6 text-slate-600 dark:text-slate-400">{item.description}</p>
                  <span className="mt-5 inline-flex items-center gap-1.5 text-xs font-semibold text-orange-700 transition-colors group-hover:text-orange-600 dark:text-orange-300 dark:group-hover:text-orange-200">
                    {item.action}
                    <ArrowRight className="landing-flip-icon h-3.5 w-3.5 transition-transform group-hover:translate-x-1" aria-hidden />
                  </span>
                </Link>
              ))}
            </StaggeredGrid>
          </div>
        </section>

        <section className="border-y border-slate-200/80 bg-white/55 dark:border-slate-800 dark:bg-slate-900/35">
          <div className="mx-auto grid max-w-[1880px] gap-10 px-4 py-16 sm:px-8 sm:py-20 lg:grid-cols-[0.8fr_1.2fr] lg:items-center lg:gap-16 lg:px-12 lg:py-24">
            <div className="landing-flip-in">
              <p className="text-[11px] font-semibold tracking-[0.15em] text-orange-700 uppercase dark:text-orange-300">Built for traceability</p>
              <h2 className="mt-3 max-w-xl text-3xl font-semibold tracking-tight text-slate-900 dark:text-white sm:text-4xl">Move from a question to its evidence.</h2>
              <p className="mt-4 max-w-xl text-sm leading-6 text-slate-600 dark:text-slate-400">
                RuleTime brings source documents, clause relationships and applicability into one reviewable path. Explore each step without losing sight of where the rule came from.
              </p>
              <Link to="/login" className="landing-flip-control btn btn-primary mt-7 h-10 px-4 text-sm">
                Explore the workspace
                <ArrowUpRight className="rt-button-icon h-4 w-4" aria-hidden />
              </Link>
            </div>
            <div className="grid gap-3 sm:grid-cols-3">
              {FLOW.map((step, index) => (
                <div key={step.title} className="landing-flip-card card relative min-h-44 p-5">
                  <span className="font-mono text-[11px] font-medium tracking-wide text-orange-700 dark:text-orange-300">STEP 0{index + 1}</span>
                  <h3 className="mt-4 text-sm font-semibold text-slate-900 dark:text-white">{step.title}</h3>
                  <p className="mt-2 text-xs leading-5 text-slate-600 dark:text-slate-400">{step.description}</p>
                  {index < FLOW.length - 1 && <ArrowRight className="absolute top-5 right-4 hidden h-4 w-4 text-slate-400 sm:block lg:hidden" aria-hidden />}
                </div>
              ))}
            </div>
          </div>
        </section>

        <section className="mx-auto max-w-[1880px] px-4 py-14 sm:px-8 sm:py-16 lg:px-12">
          <div className="landing-flip-card card flex flex-col gap-5 p-5 sm:flex-row sm:items-center sm:justify-between sm:p-7">
            <div className="flex items-start gap-4">
              <ShieldCheck className="mt-0.5 h-5 w-5 shrink-0 text-orange-600 dark:text-orange-300" style={{ filter: 'drop-shadow(0 0 5px rgba(249,115,22,.6))' }} aria-hidden />
              <div>
                <h2 className="text-sm font-semibold text-slate-900 dark:text-white">A transparent prototype, using synthetic data.</h2>
                <p className="mt-1 max-w-3xl text-xs leading-5 text-slate-600 dark:text-slate-400">
                  This demonstration is designed around university regulation workflows. Documents, people and thresholds are fictional; it is not an official source of university policy.
                </p>
              </div>
            </div>
            <Link to="/login" className="landing-flip-control btn btn-secondary h-9 shrink-0 px-3 text-xs">
              View demo options
              <ArrowRight className="rt-button-icon h-3.5 w-3.5" aria-hidden />
            </Link>
          </div>
        </section>
      </main>

      <footer className="border-t border-slate-200 bg-white/60 dark:border-slate-800 dark:bg-slate-900/45">
        <div className="mx-auto flex max-w-[1880px] flex-col gap-4 px-4 py-6 sm:flex-row sm:items-center sm:justify-between sm:px-8 lg:px-12">
          <Link to="/" className="inline-flex items-center gap-2.5">
            <RuleTimeMark className="landing-flip-mark h-7 w-7" />
            <span className="text-xs font-semibold text-slate-800 dark:text-slate-200">RuleTime</span>
          </Link>
          <p className="text-[10px] leading-5 text-slate-500 dark:text-slate-400">Regulation intelligence for a synthetic university dataset · Not official policy advice</p>
          <Link to="/login" className="landing-flip-control link text-xs font-medium">Sign in to the workspace</Link>
        </div>
      </footer>
    </div>
  );
}
