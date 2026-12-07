import { AnimatePresence, MotionConfig, animate, motion, useReducedMotion } from 'framer-motion';
import { Pause, Play } from 'lucide-react';
import { Children, createContext, useContext, useEffect, useRef, useState, type ReactNode } from 'react';
import { useApp } from '../../store/store';

export const MOTION = {
  fast: 0.15,
  standard: 0.22,
  panel: 0.28,
  route: 0.24,
  count: 0.48,
  ease: [0.22, 1, 0.36, 1] as const,
};

export type MotionMode = 'full' | 'reduced' | 'essential';

const MotionModeContext = createContext<MotionMode>('full');

export function useMotionMode() {
  return useContext(MotionModeContext);
}

export function MotionProvider({ children }: { children: ReactNode }) {
  const { state } = useApp();
  const systemReducedMotion = useReducedMotion();
  const preference = state.settings.motionPreference ?? 'system';
  const mode: MotionMode =
    preference === 'system'
      ? systemReducedMotion
        ? 'essential'
        : 'full'
      : preference;

  return (
    <MotionModeContext.Provider value={mode}>
      <MotionConfig
        reducedMotion={mode === 'full' ? 'never' : 'always'}
        transition={{ duration: mode === 'full' ? MOTION.standard : 0.12, ease: MOTION.ease }}
      >
        <div className="contents" data-motion={mode}>
          {children}
        </div>
      </MotionConfig>
    </MotionModeContext.Provider>
  );
}

export function PageTransition({ pathname, children }: { pathname: string; children: ReactNode }) {
  const mode = useMotionMode();
  const initial = mode === 'full' ? { opacity: 0, y: 7 } : { opacity: 0 };
  const exit = mode === 'full' ? { opacity: 0, y: -3 } : { opacity: 0 };

  return (
    <AnimatePresence mode="wait" initial={false}>
      <motion.div
        key={pathname}
        initial={initial}
        animate={{ opacity: 1, y: 0 }}
        exit={exit}
        transition={{ duration: mode === 'full' ? MOTION.route : 0.12, ease: MOTION.ease }}
      >
        {children}
      </motion.div>
    </AnimatePresence>
  );
}

export function StaggeredGrid({ className, children }: { className?: string; children: ReactNode }) {
  const mode = useMotionMode();
  const items = Children.toArray(children);
  if (mode === 'essential') {
    return (
      <div className={className}>
        {items.map((child, index) => <div key={index}>{child}</div>)}
      </div>
    );
  }

  return (
    <motion.div
      className={className}
      initial="hidden"
      animate="visible"
      variants={{ hidden: {}, visible: { transition: { staggerChildren: mode === 'full' ? 0.045 : 0.02 } } }}
    >
      {items.map((child, index) => (
        <motion.div
          key={index}
          variants={{
            hidden: { opacity: 0, y: mode === 'full' ? 8 : 0 },
            visible: { opacity: 1, y: 0 },
          }}
          transition={{ duration: mode === 'full' ? MOTION.panel : 0.12, ease: MOTION.ease }}
        >
          {child}
        </motion.div>
      ))}
    </motion.div>
  );
}

export function AnimatedCount({ value }: { value: number | string }) {
  const mode = useMotionMode();
  const numeric = typeof value === 'number' && Number.isFinite(value) ? value : null;
  const [displayValue, setDisplayValue] = useState(() => (mode === 'full' ? 0 : numeric ?? 0));
  const previousValue = useRef(numeric ?? 0);
  const hasMounted = useRef(false);

  useEffect(() => {
    if (numeric === null) return;
    if (!hasMounted.current) {
      hasMounted.current = true;
      previousValue.current = numeric;
      if (mode !== 'full') return;

      const controls = animate(0, numeric, {
        duration: MOTION.count,
        ease: MOTION.ease,
        onUpdate: (next) => setDisplayValue(Math.round(next)),
      });
      return () => controls.stop();
    }

    const controls = animate(previousValue.current, numeric, {
      duration: mode === 'full' ? MOTION.count : 0,
      ease: MOTION.ease,
      onUpdate: (next) => setDisplayValue(Math.round(next)),
    });
    previousValue.current = numeric;
    return () => controls.stop();
  }, [mode, numeric]);

  if (numeric === null) return <>{value}</>;
  return (
    <>
      <span className="tabular-nums" aria-hidden="true">{new Intl.NumberFormat().format(displayValue)}</span>
      <span className="sr-only">{new Intl.NumberFormat().format(numeric)}</span>
    </>
  );
}

export function RotatingText({ phrases, intervalMs = 4800 }: { phrases: string[]; intervalMs?: number }) {
  const mode = useMotionMode();
  const [index, setIndex] = useState(0);
  const [paused, setPaused] = useState(false);
  const canRotate = mode === 'full' && phrases.length > 1;

  useEffect(() => {
    if (!canRotate || paused) return;
    const timer = window.setInterval(() => setIndex((current) => (current + 1) % phrases.length), intervalMs);
    return () => window.clearInterval(timer);
  }, [canRotate, intervalMs, paused, phrases.length]);

  const phrase = canRotate ? phrases[index] : phrases[0];
  return (
    <div className="flex items-start gap-2 text-xs text-indigo-200">
      <span className="relative block min-h-[1.5em] min-w-0 flex-1 overflow-hidden" aria-live="off">
        <AnimatePresence mode="wait" initial={false}>
          <motion.span
            key={phrase}
            className="absolute inset-x-0 top-0 block"
            initial={mode === 'full' ? { opacity: 0, y: 9 } : { opacity: 0 }}
            animate={{ opacity: 1, y: 0 }}
            exit={mode === 'full' ? { opacity: 0, y: -7 } : { opacity: 0 }}
            transition={{ duration: mode === 'full' ? MOTION.standard : 0.12, ease: MOTION.ease }}
          >
            {phrase}
          </motion.span>
        </AnimatePresence>
      </span>
      {canRotate && (
        <button
          type="button"
          className="mt-[-3px] inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-indigo-200/75 transition-colors hover:bg-white/10 hover:text-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-300"
          aria-label={paused ? 'Resume rotating RuleTime messages' : 'Pause rotating RuleTime messages'}
          aria-pressed={!paused}
          onClick={() => setPaused((value) => !value)}
        >
          {paused ? <Play className="h-3 w-3" aria-hidden="true" /> : <Pause className="h-3 w-3" aria-hidden="true" />}
        </button>
      )}
    </div>
  );
}
