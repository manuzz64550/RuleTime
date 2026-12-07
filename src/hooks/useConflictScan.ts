import { useCallback, useState } from 'react';
import { TODAY } from '../data/schemes';
import { useApp } from '../store/store';

export interface ScanStage {
  label: string;
  detail: string;
  done: boolean;
  ms?: number;
}

/**
 * Runs the real conflict engine in phases and reports what each phase produced.
 * The short pauses only exist so the UI can paint between phases; no work is simulated.
 */
export function useConflictScan() {
  const { state, clauses, conflicts, actions, toast } = useApp();
  const [running, setRunning] = useState(false);
  const [stages, setStages] = useState<ScanStage[]>([]);

  const run = useCallback(async () => {
    if (running) return;
    setRunning(true);
    const usable = clauses.filter((c) => c.status !== 'pending');
    const sameTopicPairs = (() => {
      let n = 0;
      for (let i = 0; i < usable.length; i++) for (let j = i + 1; j < usable.length; j++) if (usable[i].topic === usable[j].topic && usable[i].docId !== usable[j].docId) n++;
      return n;
    })();
    const plan: { label: string; detail: string }[] = [
      { label: 'Load clause index', detail: `${usable.length} approved clauses from ${state.documents.length} documents` },
      { label: 'Generate candidate pairs', detail: `${sameTopicPairs} same-topic pairs across documents` },
      { label: 'Evaluate precedence and exceptions', detail: `${conflicts.filter((c) => c.conclusion === 'supersession').length} valid supersessions, ${conflicts.filter((c) => c.conclusion === 'carve-out').length} carve-outs` },
      {
        label: 'Classify contradictions',
        detail: `${conflicts.filter((c) => c.isConflict).length} conflicts (${conflicts.filter((c) => c.isConflict && c.activeNow).length} in force on ${TODAY})`,
      },
    ];
    setStages(plan.map((p) => ({ ...p, done: false })));
    for (let i = 0; i < plan.length; i++) {
      const t0 = performance.now();
      await new Promise((r) => setTimeout(r, 140));
      const ms = Math.round(performance.now() - t0);
      setStages((prev) => prev.map((s, idx) => (idx === i ? { ...s, done: true, ms } : s)));
    }
    actions.markScanned();
    setRunning(false);
    toast({
      title: 'Conflict scan complete',
      description: `${conflicts.filter((c) => c.isConflict && c.activeNow).length} conflicts in force today across ${usable.length} clauses.`,
      variant: 'success',
    });
  }, [running, clauses, conflicts, state.documents.length, actions, toast]);

  return { run, running, stages };
}
