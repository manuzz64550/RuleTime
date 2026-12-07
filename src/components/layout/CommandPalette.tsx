import { useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { AlertTriangle, ArrowRight, BookOpen, CalendarClock, FileText, Hash, Search, Users } from 'lucide-react';
import { BATCHES } from '../../data/schemes';
import { CONFLICT_KIND_LABEL, TOPIC_LABEL } from '../../lib/labels';
import { cn } from '../../lib/utils';
import { useApp } from '../../store/store';

export const PAGES = [
  { to: '/overview', label: 'Overview' },
  { to: '/ask', label: 'Ask RuleTime' },
  { to: '/library', label: 'Document Library' },
  { to: '/conflicts', label: 'Conflict Detection' },
  { to: '/timeline', label: 'Regulation Timeline' },
  { to: '/graph', label: 'Knowledge Graph' },
  { to: '/compare', label: 'Rule Comparison' },
  { to: '/eligibility', label: 'Eligibility Checker' },
  { to: '/impact', label: 'Impact Analysis' },
  { to: '/bookmarks', label: 'Bookmarks' },
  { to: '/reports', label: 'Reports' },
  { to: '/administration', label: 'Administration' },
  { to: '/settings', label: 'Settings' },
];

interface Result {
  id: string;
  group: string;
  label: string;
  sub: string;
  to: string;
  icon: React.ComponentType<{ className?: string }>;
}

export function CommandPalette({ open, onClose }: { open: boolean; onClose: () => void }) {
  const { state, clauses, conflicts } = useApp();
  const [q, setQ] = useState('');
  const [active, setActive] = useState(0);
  const navigate = useNavigate();
  const inputRef = useRef<HTMLInputElement>(null);
  const rootRef = useRef<HTMLDivElement>(null);
  const onCloseRef = useRef(onClose);

  useEffect(() => {
    onCloseRef.current = onClose;
  }, [onClose]);

  useEffect(() => {
    if (!open) return;
    const t = setTimeout(() => inputRef.current?.focus(), 20);
    const previousFocus = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.preventDefault();
        onCloseRef.current();
        return;
      }
      if (event.key !== 'Tab' || !rootRef.current) return;
      const focusable = rootRef.current.querySelectorAll<HTMLElement>('input:not([disabled]), button:not([disabled])');
      const first = focusable[0];
      const last = focusable[focusable.length - 1];
      if (!first || !last) return;
      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first.focus();
      }
    };
    document.addEventListener('keydown', onKey);
    return () => {
      clearTimeout(t);
      document.removeEventListener('keydown', onKey);
      document.body.style.overflow = previousOverflow;
      previousFocus?.focus();
    };
  }, [open]);

  const results = useMemo<Result[]>(() => {
    const term = q.trim().toLowerCase();
    const out: Result[] = [];
    const match = (s: string) => !term || s.toLowerCase().includes(term);

    for (const p of PAGES) if (match(p.label)) out.push({ id: `page-${p.to}`, group: 'Pages', label: p.label, sub: p.to, to: p.to, icon: Hash });
    for (const d of state.documents) {
      if (match(`${d.code} ${d.title} ${d.summary} ${d.authority}`))
        out.push({ id: `doc-${d.id}`, group: 'Documents', label: `${d.code} — ${d.title}`, sub: `${d.type} · ${d.status}`, to: `/library/${d.id}`, icon: FileText });
    }
    for (const c of clauses) {
      if (match(`${c.number} ${c.title} ${c.text} ${TOPIC_LABEL[c.topic]}`))
        out.push({ id: `cl-${c.id}`, group: 'Clauses', label: `${c.number} — ${c.title}`, sub: `${c.docId} · p.${c.page}`, to: `/library/${c.docId}?clause=${encodeURIComponent(c.id)}&page=${c.page}`, icon: BookOpen });
    }
    for (const c of conflicts) {
      if (!c.isConflict) continue;
      if (match(`${c.docA.code} ${c.docB.code} ${c.reason} ${CONFLICT_KIND_LABEL[c.kind]}`))
        out.push({
          id: `cf-${c.id}`,
          group: 'Conflicts',
          label: `${c.docA.code} ${c.clauseA.number} ↔ ${c.docB.code} ${c.clauseB.number}`,
          sub: `${c.severity} · ${c.status}`,
          to: `/conflicts/${encodeURIComponent(c.id)}`,
          icon: AlertTriangle,
        });
    }
    for (const b of BATCHES) {
      if (match(`${b.label} ${b.id}`)) out.push({ id: `b-${b.id}`, group: 'Batches', label: b.label, sub: `${b.schemeId.replace('SCHEME-', 'Scheme ')} · semester ${b.currentSemester}`, to: `/eligibility?batch=${b.id}`, icon: Users });
    }
    for (const s of ['2019', '2021', '2024']) {
      if (match(`scheme ${s}`)) out.push({ id: `s-${s}`, group: 'Schemes', label: `Scheme ${s}`, sub: 'Open the timeline for this scheme', to: `/timeline?scheme=SCHEME-${s}`, icon: CalendarClock });
    }

    const grouped = new Map<string, Result[]>();
    for (const r of out) {
      if (!grouped.has(r.group)) grouped.set(r.group, []);
      const arr = grouped.get(r.group)!;
      if (arr.length < 5) arr.push(r);
    }
    return Array.from(grouped.values()).flat();
  }, [q, state.documents, clauses, conflicts]);

  if (!open) return null;
  const activeIdx = Math.min(active, Math.max(0, results.length - 1));

  const go = (r: Result) => {
    navigate(r.to);
    onClose();
  };

  let index = -1;
  return (
    <div ref={rootRef} className="fixed inset-0 z-50 flex items-start justify-center p-4 pt-[10vh]" role="dialog" aria-modal="true" aria-label="Global search">
      <div className="fixed inset-0 bg-slate-950/50 backdrop-blur-[1px]" onClick={onClose} aria-hidden />
      <div className="relative z-10 w-full max-w-xl overflow-hidden rounded-xl border border-slate-200 bg-white shadow-2xl dark:border-slate-700 dark:bg-slate-900">
        <div className="flex items-center gap-2 border-b border-slate-100 px-3.5 dark:border-slate-800">
          <Search className="h-4 w-4 text-slate-400" aria-hidden />
          <input
            ref={inputRef}
            value={q}
            onChange={(e) => {
              setQ(e.target.value);
              setActive(0);
            }}
            onKeyDown={(e) => {
              if (e.key === 'ArrowDown') {
                e.preventDefault();
                setActive((a) => Math.min(results.length - 1, a + 1));
              } else if (e.key === 'ArrowUp') {
                e.preventDefault();
                setActive((a) => Math.max(0, a - 1));
              } else if (e.key === 'Enter' && results[activeIdx]) {
                e.preventDefault();
                go(results[activeIdx]);
              }
            }}
            placeholder="Search regulations, clauses, conflicts, batches…"
            className="h-11 w-full bg-transparent text-sm text-slate-900 outline-none placeholder:text-slate-400 dark:text-white"
            aria-label="Search"
          />
          <kbd className="rounded border border-slate-200 px-1.5 py-0.5 text-[10px] text-slate-400 dark:border-slate-700">Esc</kbd>
        </div>
        <div className="max-h-[60vh] overflow-y-auto py-1.5" role="listbox">
          {results.length === 0 ? (
            <p className="px-4 py-8 text-center text-xs text-slate-500">No matches for “{q}”.</p>
          ) : (
            Array.from(new Set(results.map((r) => r.group))).map((group) => (
              <div key={group}>
                <div className="px-3.5 py-1 text-[10px] font-semibold tracking-wider text-slate-400 uppercase">{group}</div>
                {results
                  .filter((r) => r.group === group)
                  .map((r) => {
                    index += 1;
                    const i = index;
                    const Icon = r.icon;
                    return (
                      <button
                        key={r.id}
                        role="option"
                        aria-selected={i === activeIdx}
                        onMouseEnter={() => setActive(i)}
                        onClick={() => go(r)}
                        className={cn('flex w-full items-center gap-2.5 px-3.5 py-2 text-left', i === activeIdx ? 'bg-indigo-50 dark:bg-indigo-500/10' : '')}
                      >
                        <Icon className="h-4 w-4 shrink-0 text-slate-400" aria-hidden />
                        <span className="min-w-0 flex-1">
                          <span className="block truncate text-sm text-slate-800 dark:text-slate-100">{r.label}</span>
                          <span className="block truncate text-[11px] text-slate-400">{r.sub}</span>
                        </span>
                        <ArrowRight className={cn('h-3.5 w-3.5 text-slate-300', i === activeIdx && 'text-indigo-500')} aria-hidden />
                      </button>
                    );
                  })}
              </div>
            ))
          )}
        </div>
        <div className="flex items-center gap-3 border-t border-slate-100 px-3.5 py-2 text-[11px] text-slate-400 dark:border-slate-800">
          <span>↑↓ to navigate</span>
          <span>↵ to open</span>
          <span className="ml-auto">{results.length} results</span>
        </div>
      </div>
    </div>
  );
}
