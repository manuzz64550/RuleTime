import type { ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { CalendarClock, FileSearch, Moon, Scale, Sun } from 'lucide-react';
import { AnimatePresence, motion } from 'framer-motion';
import { useApp } from '../../store/store';
import { AnimatedIcon, iconForTitle, toneFor } from '../common/AnimatedIcon';
import { cn } from '../../lib/utils';
import { MOTION, RotatingText, useMotionMode } from '../motion/MotionSystem';

/** Clock-inspired knowledge graph mark: a dial whose hands are graph edges ending in nodes. */
export function RuleTimeMark({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 48 48" className={className} fill="none" aria-hidden>
      <rect width="48" height="48" rx="12" fill="#4F46E5" />
      <circle cx="24" cy="24" r="13.5" stroke="#C7D2FE" strokeWidth="2" />
      <path d="M24 24 13.5 31M24 24l11 6.5" stroke="#A5B4FC" strokeWidth="1.3" strokeLinecap="round" opacity="0.75" />
      <path d="M24 11.5V24l8 4.8" stroke="#fff" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" />
      <circle cx="24" cy="11.5" r="2.7" fill="#fff" />
      <circle cx="35" cy="30.5" r="2.5" fill="#C7D2FE" />
      <circle cx="13.5" cy="31" r="2.5" fill="#C7D2FE" />
    </svg>
  );
}

type NodeKind = 'regulation' | 'amendment' | 'circular' | 'conflict' | 'batch' | 'scheme';

const NODE_COLOR: Record<NodeKind, string> = {
  regulation: '#818cf8',
  amendment: '#a78bfa',
  circular: '#38bdf8',
  conflict: '#f87171',
  batch: '#2dd4bf',
  scheme: '#94a3b8',
};

const NODES: { id: string; x: number; y: number; label: string; kind: NodeKind; delay: string }[] = [
  { id: 'r19', x: 64, y: 168, label: '2019', kind: 'regulation', delay: '0s' },
  { id: 'a1', x: 196, y: 84, label: 'A1', kind: 'amendment', delay: '-1.2s' },
  { id: 'r21', x: 196, y: 236, label: '2021', kind: 'regulation', delay: '-2.4s' },
  { id: 'c1', x: 196, y: 388, label: 'circular', kind: 'circular', delay: '-3.1s' },
  { id: 'a2', x: 338, y: 150, label: 'A2', kind: 'amendment', delay: '-0.7s' },
  { id: 'r24', x: 338, y: 304, label: '2024', kind: 'regulation', delay: '-1.9s' },
  { id: 's', x: 468, y: 78, label: 'scheme', kind: 'scheme', delay: '-2.8s' },
  { id: 'x', x: 468, y: 214, label: 'conflict', kind: 'conflict', delay: '-0.4s' },
  { id: 'b', x: 468, y: 356, label: 'batch', kind: 'batch', delay: '-3.6s' },
];

const EDGES: { from: string; to: string; kind: NodeKind | 'applies'; dashed?: boolean }[] = [
  { from: 'r19', to: 'a1', kind: 'amendment' },
  { from: 'a1', to: 'r21', kind: 'amendment' },
  { from: 'r21', to: 'a2', kind: 'amendment' },
  { from: 'r21', to: 'r24', kind: 'amendment' },
  { from: 'a2', to: 'x', kind: 'conflict', dashed: true },
  { from: 'c1', to: 'x', kind: 'conflict', dashed: true },
  { from: 'r21', to: 's', kind: 'applies' },
  { from: 'r24', to: 'b', kind: 'applies' },
  { from: 'c1', to: 'b', kind: 'applies' },
];

const ROTATING_MESSAGES = [
  'Understand Regulations.',
  'Detect Conflicts.',
  'Resolve Ambiguities.',
  'Explore Academic Policies.',
  'Make Informed Decisions.',
  'Navigate University Rules.',
];

const nodeById = Object.fromEntries(NODES.map((n) => [n.id, n]));

function curve(a: { x: number; y: number }, b: { x: number; y: number }) {
  const mx = (a.x + b.x) / 2;
  return `M${a.x} ${a.y} C ${mx} ${a.y}, ${mx} ${b.y}, ${b.x} ${b.y}`;
}

/** Animated temporal knowledge graph: publication order left to right, amendment chains and conflicts. */
export function AuthGraph({ className, glowColor = '#6366f1' }: { className?: string; glowColor?: string }) {
  const mode = useMotionMode();
  return (
    <svg viewBox="0 0 540 460" className={cn('h-full w-full', className)} role="img" aria-label="Animated temporal knowledge graph of regulations, amendments and conflicts">
      <defs>
        <radialGradient id="rt-glow" cx="50%" cy="50%" r="50%">
          <stop offset="0%" stopColor={glowColor} stopOpacity="0.55" />
          <stop offset="100%" stopColor={glowColor} stopOpacity="0" />
        </radialGradient>
      </defs>

      {[64, 196, 338, 468].map((x, i) => (
        <g key={x}>
          <line x1={x} y1={36} x2={x} y2={430} stroke="#1e293b" strokeWidth="1" strokeDasharray="2 6" />
          <text x={x} y={448} textAnchor="middle" className="fill-slate-600 font-mono text-[9px]">
            {['t₀', 't₁', 't₂', 'now'][i]}
          </text>
        </g>
      ))}

      <circle cx="468" cy="214" r="70" fill="url(#rt-glow)" opacity="0.5" />

      {EDGES.map((e, i) => {
        const a = nodeById[e.from];
        const b = nodeById[e.to];
        const color = e.kind === 'applies' ? '#334155' : NODE_COLOR[e.kind];
        return (
          <g key={`${e.from}-${e.to}`}>
            <path d={curve(a, b)} stroke={color} strokeWidth="1" opacity="0.28" fill="none" />
            <motion.path
              d={curve(a, b)}
              stroke={color}
              strokeWidth="1.4"
              fill="none"
              strokeLinecap="round"
              strokeDasharray={e.dashed ? '3 7' : '4 8'}
              initial={mode === 'full' ? { pathLength: 0, opacity: 0 } : false}
              animate={{ pathLength: 1, opacity: 0.8 }}
              transition={{ duration: mode === 'full' ? 0.5 : 0.12, delay: mode === 'full' ? i * 0.035 : 0, ease: MOTION.ease }}
            />
          </g>
        );
      })}

      {NODES.map((n, i) => (
        <motion.g
          key={n.id}
          initial={mode === 'full' ? { opacity: 0, scale: 0.82 } : false}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ duration: mode === 'full' ? 0.32 : 0.12, delay: mode === 'full' ? 0.18 + i * 0.045 : 0, ease: MOTION.ease }}
          style={{ transformBox: 'fill-box', transformOrigin: 'center' }}
        >
          <circle cx={n.x} cy={n.y} r="17" fill={NODE_COLOR[n.kind]} opacity="0.12" />
          <circle cx={n.x} cy={n.y} r="7" fill="#0B1220" stroke={NODE_COLOR[n.kind]} strokeWidth="2" />
          <circle cx={n.x} cy={n.y} r="2.4" fill={NODE_COLOR[n.kind]} />
          <text x={n.x} y={n.y + 26} textAnchor="middle" className="fill-slate-400 font-mono text-[9px]">
            {n.label}
          </text>
        </motion.g>
      ))}
    </svg>
  );
}

const HIGHLIGHTS = [
  { icon: CalendarClock, title: 'Regulation intelligence', body: 'Every regulation, amendment and circular indexed with its authority, scope and effective window.' },
  { icon: FileSearch, title: 'Conflict detection', body: 'Contradictions are found deterministically and never resolved by assuming the newest document wins.' },
  { icon: Scale, title: 'Evidence-backed decisions', body: 'Every answer carries its clause, page, effective date and a confidence explanation.' },
];

export function AuthLayout({ title, subtitle, children, footer }: { title: string; subtitle?: string; children: ReactNode; footer?: ReactNode }) {
  const { state, actions } = useApp();
  const dark = state.settings.theme === 'dark' || (state.settings.theme === 'system' && typeof window !== 'undefined' && Boolean(window.matchMedia?.('(prefers-color-scheme: dark)').matches));

  return (
    <div className="min-h-screen bg-white lg:grid lg:grid-cols-[minmax(0,1.05fr)_minmax(0,1fr)] dark:bg-slate-950">
      <aside className="relative hidden flex-col justify-between overflow-hidden bg-[#0B1220] p-10 text-slate-300 lg:flex xl:p-14">
        <div
          className="pointer-events-none absolute inset-0 opacity-60"
          style={{
            backgroundImage: 'linear-gradient(to right, rgba(148,163,184,0.07) 1px, transparent 1px), linear-gradient(to bottom, rgba(148,163,184,0.07) 1px, transparent 1px)',
            backgroundSize: '36px 36px',
          }}
          aria-hidden
        />
        <div className="auth-ambient auth-ambient-one pointer-events-none absolute -top-32 -left-24 h-96 w-96 rounded-full bg-indigo-600/20 blur-3xl" aria-hidden />
        <div className="auth-ambient auth-ambient-two pointer-events-none absolute right-0 bottom-0 h-80 w-80 rounded-full bg-sky-500/10 blur-3xl" aria-hidden />

        <div className="relative z-10 flex items-center gap-3">
          <RuleTimeMark className="h-10 w-10" />
          <div>
            <span className="block text-base font-semibold tracking-tight text-white">RuleTime</span>
            <span className="block text-[11px] text-slate-400">Intelligent University Regulation Conflict Detection and Resolution</span>
          </div>
        </div>

        <div className="relative z-10 my-6 flex min-h-0 flex-1 items-center">
          <AuthGraph className="max-h-[420px]" />
        </div>

        <div className="relative z-10">
          <p className="text-lg font-medium tracking-tight text-white">Every regulation. Every amendment. One clear answer.</p>
          <div className="mt-2 max-w-sm">
            <RotatingText phrases={ROTATING_MESSAGES} />
          </div>
          <ul className="mt-4 space-y-3">
            {HIGHLIGHTS.map((h) => (
              <li key={h.title} className="flex gap-3">
                <AnimatedIcon icon={h.icon} tone={(['indigo', 'sky', 'emerald'] as const)[HIGHLIGHTS.indexOf(h)]} size="md" />
                <span>
                  <span className="block text-xs font-semibold text-slate-100">{h.title}</span>
                  <span className="block text-[11px] leading-relaxed text-slate-400">{h.body}</span>
                </span>
              </li>
            ))}
          </ul>
          <p className="mt-5 text-[10px] text-slate-500">Designed for APJ Abdul Kalam Technological University (KTU), Kerala · B.Tech CSE main project prototype · synthetic dataset</p>
        </div>
      </aside>

      <main className="relative flex min-h-screen flex-col justify-center px-5 py-10 sm:px-10 lg:px-14">
        <button
          type="button"
          onClick={() => actions.updateSettings({ theme: dark ? 'light' : 'dark' })}
          className="absolute top-4 right-4 rounded-lg p-2 text-slate-400 hover:bg-slate-100 hover:text-slate-700 focus-visible:ring-2 focus-visible:ring-indigo-500 focus-visible:outline-none dark:hover:bg-slate-800 dark:hover:text-slate-200"
          aria-label={dark ? 'Switch to light theme' : 'Switch to dark theme'}
        >
          <AnimatePresence mode="wait" initial={false}>
            <motion.span
              key={dark ? 'sun' : 'moon'}
              className="inline-flex"
              initial={{ opacity: 0, rotate: -35, scale: 0.8 }}
              animate={{ opacity: 1, rotate: 0, scale: 1 }}
              exit={{ opacity: 0, rotate: 35, scale: 0.8 }}
              transition={{ duration: MOTION.fast }}
            >
              {dark ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
            </motion.span>
          </AnimatePresence>
        </button>

        <div className="rt-enter mx-auto w-full max-w-sm">
          <Link to="/login" className="mb-8 flex items-center gap-2.5 lg:hidden">
            <RuleTimeMark className="h-9 w-9" />
            <span>
              <span className="block text-sm font-semibold tracking-tight text-slate-900 dark:text-white">RuleTime</span>
              <span className="block text-[10px] text-slate-500 dark:text-slate-400">Every regulation. Every amendment. One clear answer.</span>
            </span>
          </Link>

          <div className="flex items-center gap-3">
            <AnimatedIcon icon={iconForTitle(title)} tone={toneFor(title)} size="lg" />
            <div className="min-w-0">
              <h1 className="text-xl font-semibold tracking-tight text-slate-900 dark:text-white">{title}</h1>
              <span className="rt-title-bar mt-1.5 block" aria-hidden />
            </div>
          </div>
          {subtitle && <p className="mt-2.5 text-sm text-slate-500 dark:text-slate-400">{subtitle}</p>}
          <div className="mt-6">{children}</div>
          {footer && <div className="mt-6">{footer}</div>}
        </div>
      </main>
    </div>
  );
}
