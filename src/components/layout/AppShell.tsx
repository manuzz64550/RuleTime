import { Suspense, useCallback, useEffect, useMemo, useRef, useState, type RefObject } from 'react';
import { Link, NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import {
  Activity,
  AlertTriangle,
  Bell,
  Bookmark,
  CalendarClock,
  Check,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  FileBarChart2,
  GitCompareArrows,
  HelpCircle,
  LayoutDashboard,
  Library,
  Lock,
  LogOut,
  Menu,
  MessageSquareText,
  Moon,
  Network,
  RotateCcw,
  Search,
  Settings,
  Shield,
  Sun,
  UserCheck,
  X,
  type LucideIcon,
} from 'lucide-react';
import { SCHEMES } from '../../data/schemes';
import { ROLE_LABEL } from '../../lib/labels';
import { cn, formatDateTime } from '../../lib/utils';
import { useAuth } from '../../store/auth';
import { useApp, type Permission, type Toast } from '../../store/store';
import { ROLES_REVIEW } from '../../lib/access';
import type { Role, SchemeId } from '../../types';
import { Badge, DropdownItem, DropdownLabel, DropdownMenu, DropdownSeparator, Select, Spinner, Tooltip } from '../ui/primitives';
import { CommandPalette, PAGES } from './CommandPalette';
import { Onboarding } from './Onboarding';
import { MOTION, PageTransition, useMotionMode } from '../motion/MotionSystem';

interface NavItem {
  to: string;
  label: string;
  icon: LucideIcon;
  iconTone: SidebarIconTone;
  permission?: Permission;
  /** Roles allowed to see this item. Omit for items every signed-in role can open. */
  roles?: readonly Role[];
  badge?: number;
}

type SidebarIconTone = 'indigo' | 'sky' | 'cyan' | 'rose' | 'amber' | 'violet' | 'pink' | 'emerald' | 'orange' | 'lime' | 'teal' | 'fuchsia' | 'blue';

const SIDEBAR_ICON_TONES: Record<SidebarIconTone, { color: string; glow: string }> = {
  indigo: { color: '#a5b4fc', glow: 'rgba(129, 140, 248, 0.72)' },
  sky: { color: '#7dd3fc', glow: 'rgba(56, 189, 248, 0.72)' },
  cyan: { color: '#67e8f9', glow: 'rgba(34, 211, 238, 0.72)' },
  rose: { color: '#fda4af', glow: 'rgba(251, 113, 133, 0.72)' },
  amber: { color: '#fcd34d', glow: 'rgba(251, 191, 36, 0.72)' },
  violet: { color: '#c4b5fd', glow: 'rgba(167, 139, 250, 0.72)' },
  pink: { color: '#f9a8d4', glow: 'rgba(244, 114, 182, 0.72)' },
  emerald: { color: '#6ee7b7', glow: 'rgba(52, 211, 153, 0.72)' },
  orange: { color: '#fdba74', glow: 'rgba(251, 146, 60, 0.72)' },
  lime: { color: '#bef264', glow: 'rgba(163, 230, 53, 0.72)' },
  teal: { color: '#5eead4', glow: 'rgba(45, 212, 191, 0.72)' },
  fuchsia: { color: '#f0abfc', glow: 'rgba(232, 121, 249, 0.72)' },
  blue: { color: '#93c5fd', glow: 'rgba(96, 165, 250, 0.72)' },
};

const NAV: { group: string; items: NavItem[] }[] = [
  {
    group: 'Intelligence',
    items: [
      { to: '/overview', label: 'Overview', icon: LayoutDashboard, iconTone: 'indigo' },
      { to: '/ask', label: 'Ask RuleTime', icon: MessageSquareText, iconTone: 'sky' },
      { to: '/library', label: 'Document Library', icon: Library, iconTone: 'cyan' },
      { to: '/conflicts', label: 'Conflict Detection', icon: AlertTriangle, iconTone: 'rose', roles: ROLES_REVIEW },
    ],
  },
  {
    group: 'Analysis',
    items: [
      { to: '/timeline', label: 'Regulation Timeline', icon: CalendarClock, iconTone: 'amber' },
      { to: '/graph', label: 'Knowledge Graph', icon: Network, iconTone: 'violet' },
      { to: '/compare', label: 'Rule Comparison', icon: GitCompareArrows, iconTone: 'pink' },
      { to: '/eligibility', label: 'Eligibility Checker', icon: UserCheck, iconTone: 'emerald' },
      { to: '/impact', label: 'Impact Analysis', icon: Activity, iconTone: 'orange', roles: ROLES_REVIEW },
    ],
  },
  {
    group: 'Workspace',
    items: [
      { to: '/bookmarks', label: 'Bookmarks', icon: Bookmark, iconTone: 'lime' },
      { to: '/reports', label: 'Reports', icon: FileBarChart2, iconTone: 'teal', roles: ROLES_REVIEW },
    ],
  },
  {
    group: 'Administration',
    items: [
      { to: '/administration', label: 'Administration', icon: Shield, iconTone: 'fuchsia', permission: 'review', roles: ROLES_REVIEW },
      { to: '/settings', label: 'Settings', icon: Settings, iconTone: 'blue' },
    ],
  },
];

function SidebarContent({ collapsed, onNavigate, indicatorId = 'desktop' }: { collapsed: boolean; onNavigate?: () => void; indicatorId?: string }) {
  const { metrics, can } = useApp();
  const { user } = useAuth();
  const openConflicts = metrics.conflictsActive;
  return (
    <div className="flex h-full flex-col bg-[#0B1220] text-slate-300">
      <div className={cn('flex h-14 items-center gap-2.5 border-b border-slate-800/80 px-4', collapsed && 'justify-center px-0')}>
        <Link to="/overview" onClick={onNavigate} className="flex items-center gap-2.5 focus-visible:ring-2 focus-visible:ring-indigo-500 focus-visible:outline-none">
          <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-indigo-600 text-white">
            <svg viewBox="0 0 24 24" className="h-4.5 w-4.5" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
              <circle cx="12" cy="12" r="8.5" />
              <path d="M12 7.5V12l3 2" />
            </svg>
          </span>
          {!collapsed && (
            <span className="min-w-0">
              <span className="block text-sm font-semibold tracking-tight text-white">RuleTime</span>
              <span className="block truncate text-[10px] text-slate-400">Regulation intelligence</span>
            </span>
          )}
        </Link>
      </div>

      <nav className="flex-1 space-y-4 overflow-y-auto px-2.5 py-3" aria-label="Main navigation">
        {NAV.map((group) => {
          const items = group.items.filter((i) => (!i.permission || can(i.permission)) && (!i.roles || (user ? i.roles.includes(user.role) : false)));
          if (!items.length) return null;
          return (
            <div key={group.group}>
              {!collapsed && <div className="mb-1 px-2 text-[10px] font-semibold tracking-wider text-slate-500 uppercase">{group.group}</div>}
              <div className="space-y-0.5">
                {items.map((item) => {
                  const Icon = item.icon;
                  const iconTone = SIDEBAR_ICON_TONES[item.iconTone];
                  const count = item.to === '/conflicts' ? openConflicts : undefined;
                  return (
                    <NavLink
                      key={item.to}
                      to={item.to}
                      end={item.to === '/overview'}
                      onClick={onNavigate}
                      title={collapsed ? item.label : undefined}
                      className={({ isActive }) =>
                        cn(
                          'nav-item relative isolate focus-visible:ring-2 focus-visible:ring-indigo-500 focus-visible:outline-none',
                          collapsed && 'justify-center px-0',
                          isActive ? 'text-white' : 'text-slate-400 hover:bg-slate-800/70 hover:text-slate-100',
                        )
                      }
                    >
                      {({ isActive }) => (
                        <>
                          {isActive && <motion.span layoutId={`rt-sidebar-active-${indicatorId}`} className="absolute inset-0 -z-10 rounded-lg bg-indigo-600/20" transition={{ duration: MOTION.standard, ease: MOTION.ease }} />}
                          <Icon
                            className="sidebar-nav-icon h-4 w-4 shrink-0"
                            style={{ color: iconTone.color, filter: `drop-shadow(0 0 ${isActive ? '5px' : '3px'} ${iconTone.glow})` }}
                            aria-hidden
                          />
                          {!collapsed && <span className="flex-1 truncate">{item.label}</span>}
                          {!collapsed && typeof count === 'number' && count > 0 && (
                            <span className="rounded-full bg-red-500/20 px-1.5 py-0.5 text-[10px] font-semibold text-red-300">{count}</span>
                          )}
                        </>
                      )}
                    </NavLink>
                  );
                })}
              </div>
            </div>
          );
        })}
      </nav>

      {!collapsed && (
        <div className="border-t border-slate-800/80 p-3">
          <div className="rounded-lg bg-slate-900/90 p-2.5 text-[11px] leading-relaxed text-slate-400">
            <div className="mb-1 flex items-center gap-1.5 font-medium text-slate-300">
              <Lock className="h-3 w-3" aria-hidden />
              Synthetic demo dataset
            </div>
            Documents and thresholds are fictional. Not official KTU regulations.
          </div>
        </div>
      )}
    </div>
  );
}

function Topbar({
  onOpenPalette,
  onOpenMobile,
  mobileOpen,
  mobileTriggerRef,
}: {
  onOpenPalette: () => void;
  onOpenMobile: () => void;
  mobileOpen: boolean;
  mobileTriggerRef: RefObject<HTMLButtonElement | null>;
}) {
  const { state, actions, currentUser } = useApp();
  const { user, session, logout, loginDemo } = useAuth();
  const [switching, setSwitching] = useState<Role | null>(null);
  const switchDemo = async (role: Role) => {
    setSwitching(role);
    await loginDemo(role);
    setSwitching(null);
  };
  const navigate = useNavigate();
  const location = useLocation();
  const unread = state.notifications.filter((n) => !n.read).length;

  const pageTitle = useMemo(() => {
    const path = location.pathname;
    const match = PAGES.filter((p) => p.to !== '/').find((p) => path.startsWith(p.to));
    return match?.label ?? 'Overview';
  }, [location.pathname]);

  const roles: Role[] = ['student', 'faculty', 'administrator'];
  const dark = state.settings.theme === 'dark';

  return (
    <header className="sticky top-0 z-30 flex h-14 items-center gap-2 border-b border-slate-200 bg-white/90 px-3 backdrop-blur sm:px-5 dark:border-slate-800 dark:bg-slate-900/90">
      <button
        ref={mobileTriggerRef}
        onClick={onOpenMobile}
        className="btn btn-ghost h-8 w-8 p-0 lg:hidden"
        aria-label={mobileOpen ? 'Close navigation' : 'Open navigation'}
        aria-expanded={mobileOpen}
        aria-controls="mobile-nav-drawer"
      >
        <AnimatePresence mode="wait" initial={false}>
          <motion.span
            key={mobileOpen ? 'close' : 'menu'}
            className="inline-flex"
            initial={{ opacity: 0, rotate: -35, scale: 0.8 }}
            animate={{ opacity: 1, rotate: 0, scale: 1 }}
            exit={{ opacity: 0, rotate: 35, scale: 0.8 }}
            transition={{ duration: MOTION.fast }}
          >
            {mobileOpen ? <X className="h-4 w-4" /> : <Menu className="h-4 w-4" />}
          </motion.span>
        </AnimatePresence>
      </button>
      <span className="hidden text-sm font-semibold text-slate-900 sm:inline dark:text-white">{pageTitle}</span>

      <button
        onClick={onOpenPalette}
        className="ml-1 flex h-8 min-w-0 flex-1 items-center gap-2 rounded-lg border border-slate-200 bg-slate-50 px-2.5 text-left text-xs text-slate-400 transition-colors hover:border-slate-300 sm:max-w-xs md:max-w-md dark:border-slate-700 dark:bg-slate-800/60 dark:hover:border-slate-600"
        aria-label="Open global search"
      >
        <Search className="h-3.5 w-3.5 shrink-0" aria-hidden />
        <span className="flex-1 truncate">Search regulations, clauses, conflicts…</span>
        <kbd className="hidden rounded border border-slate-200 bg-white px-1 text-[10px] text-slate-400 sm:inline dark:border-slate-700 dark:bg-slate-900">⌘K</kbd>
      </button>

      <div className="ml-auto flex items-center gap-1.5">
        <div className="hidden md:block">
          <Select
            value={state.schemeFilter}
            onChange={(e) => actions.setScheme(e.target.value as SchemeId | 'all')}
            aria-label="Academic scheme filter"
            className="h-8 w-40 py-1 text-xs"
          >
            <option value="all">All schemes</option>
            {SCHEMES.map((s) => (
              <option key={s.id} value={s.id}>
                {s.name}
              </option>
            ))}
          </Select>
        </div>

        {session?.demo ? (
          <div className="hidden rounded-lg border border-slate-200 p-0.5 xl:flex dark:border-slate-700" role="group" aria-label="Demo persona">
            {roles.map((r) => (
              <button
                key={r}
                onClick={() => switchDemo(r)}
                disabled={switching !== null}
                aria-pressed={state.role === r}
                className={cn(
                  'rounded-md px-2 py-1 text-[11px] font-medium transition-colors disabled:opacity-60',
                  state.role === r ? 'bg-indigo-600 text-white' : 'text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white',
                )}
              >
                {ROLE_LABEL[r]}
              </button>
            ))}
          </div>
        ) : (
          <Badge tone="indigo" className="hidden xl:inline-flex">
            {ROLE_LABEL[state.role]}
          </Badge>
        )}

        <DropdownMenu
          align="end"
          trigger={({ toggle }) => (
            <button onClick={toggle} className="btn btn-ghost relative h-8 w-8 p-0" aria-label={`Notifications, ${unread} unread`}>
              <Bell className="h-4 w-4" />
              {unread > 0 && <span className="absolute top-1 right-1 h-2 w-2 rounded-full bg-red-500 ring-2 ring-white dark:ring-slate-900" />}
            </button>
          )}
        >
          <div className="flex w-80 items-center justify-between px-3 py-2">
            <span className="text-xs font-semibold text-slate-900 dark:text-white">Notifications</span>
            <button onClick={() => actions.markAllRead()} className="link text-[11px]">
              Mark all read
            </button>
          </div>
          <DropdownSeparator />
          <div className="max-h-80 overflow-y-auto">
            {state.notifications.length === 0 ? (
              <p className="px-3 py-6 text-center text-xs text-slate-500">No notifications</p>
            ) : (
              state.notifications.slice(0, 12).map((n) => (
                <DropdownItem
                  key={n.id}
                  onSelect={() => {
                    actions.markRead(n.id);
                    if (n.link) navigate(n.link);
                  }}
                  className={cn('items-start py-2', !n.read && 'bg-indigo-50/50 dark:bg-indigo-500/5')}
                >
                  <span className={cn('mt-1 h-1.5 w-1.5 shrink-0 rounded-full', n.read ? 'bg-transparent' : 'bg-indigo-500')} aria-hidden />
                  <span className="min-w-0">
                    <span className="block text-xs font-medium text-slate-800 dark:text-slate-100">{n.title}</span>
                    <span className="mt-0.5 block text-[11px] leading-snug text-slate-500 dark:text-slate-400">{n.body}</span>
                    <span className="mt-0.5 block text-[10px] text-slate-400">{formatDateTime(n.at)}</span>
                  </span>
                </DropdownItem>
              ))
            )}
          </div>
        </DropdownMenu>

        <Tooltip content={dark ? 'Switch to light theme' : 'Switch to dark theme'} side="bottom">
          <button
            onClick={() => actions.updateSettings({ theme: dark ? 'light' : 'dark' })}
            className="btn btn-ghost h-8 w-8 p-0"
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
        </Tooltip>

        <DropdownMenu
          align="end"
          trigger={({ toggle }) => (
            <button onClick={toggle} className="flex items-center gap-2 rounded-lg px-1.5 py-1 hover:bg-slate-100 focus-visible:ring-2 focus-visible:ring-indigo-500 focus-visible:outline-none dark:hover:bg-slate-800" aria-label="Account menu">
              {user?.avatar ? (
                <img src={user.avatar} alt="" className="h-7 w-7 rounded-full object-cover" />
              ) : (
                <span className="flex h-7 w-7 items-center justify-center rounded-full bg-indigo-600 text-[11px] font-semibold text-white">
                  {currentUser.name
                    .split(' ')
                    .filter((p) => !p.includes('.'))
                    .slice(0, 2)
                    .map((p) => p[0])
                    .join('')}
                </span>
              )}
              <span className="hidden text-left lg:block">
                <span className="block max-w-[140px] truncate text-xs font-medium text-slate-800 dark:text-slate-100">{currentUser.name}</span>
                <span className="block text-[10px] text-slate-500 dark:text-slate-400">{ROLE_LABEL[state.role]}</span>
              </span>
            </button>
          )}
        >
          <div className="px-3 py-2">
            <p className="text-xs font-semibold text-slate-900 dark:text-white">{currentUser.name}</p>
            <p className="text-[11px] text-slate-500 dark:text-slate-400">{currentUser.email}</p>
            <p className="mt-1 text-[11px] text-slate-500 dark:text-slate-400">{currentUser.department}</p>
          </div>
          {session?.demo && (
            <>
              <DropdownSeparator />
              <DropdownLabel>Switch demo persona</DropdownLabel>
              {roles.map((r) => (
                <DropdownItem key={r} onSelect={() => switchDemo(r)} icon={state.role === r ? Check : undefined}>
                  {ROLE_LABEL[r]}
                </DropdownItem>
              ))}
            </>
          )}
          <DropdownSeparator />
          <DropdownItem onSelect={() => navigate('/settings?tab=profile')} icon={Settings}>
            Account settings
          </DropdownItem>
          <DropdownItem onSelect={() => navigate('/bookmarks')} icon={Bookmark}>
            Bookmarks
          </DropdownItem>
          <DropdownItem onSelect={() => window.dispatchEvent(new CustomEvent('ruletime:onboarding'))} icon={HelpCircle}>
            Replay onboarding
          </DropdownItem>
          <DropdownSeparator />
          <DropdownItem
            onSelect={() => {
              logout();
              navigate('/login', { replace: true });
            }}
            icon={LogOut}
            danger
          >
            Sign out
          </DropdownItem>
          <DropdownItem onSelect={() => actions.resetDemo()} icon={RotateCcw} danger>
            Reset demo data
          </DropdownItem>
        </DropdownMenu>
      </div>
    </header>
  );
}

function ToastItem({ toast, onDismiss }: { toast: Toast; onDismiss: (id: string) => void }) {
  const mode = useMotionMode();
  const [paused, setPaused] = useState(false);
  const remaining = useRef(4800);
  const startedAt = useRef(0);
  const timer = useRef<number | null>(null);
  const pauseReasons = useRef({ pointer: false, focus: false });
  const dismiss = useCallback(() => onDismiss(toast.id), [onDismiss, toast.id]);
  const startTimer = useCallback(() => {
    if (timer.current !== null || remaining.current <= 0) return;
    startedAt.current = Date.now();
    timer.current = window.setTimeout(dismiss, remaining.current);
    setPaused(false);
  }, [dismiss]);
  const pauseTimer = useCallback(() => {
    if (timer.current === null) return;
    window.clearTimeout(timer.current);
    timer.current = null;
    remaining.current = Math.max(0, remaining.current - (Date.now() - startedAt.current));
    setPaused(true);
  }, []);
  useEffect(() => {
    startTimer();
    return () => {
      if (timer.current !== null) window.clearTimeout(timer.current);
    };
  }, [startTimer]);

  const Icon = toast.variant === 'success' ? CheckCircle2 : toast.variant === 'warning' || toast.variant === 'error' ? AlertTriangle : HelpCircle;
  const tone = toast.variant === 'success' ? 'text-emerald-500' : toast.variant === 'warning' ? 'text-amber-500' : toast.variant === 'error' ? 'text-red-500' : 'text-indigo-500';
  const borderTone = toast.variant === 'success' ? 'border-emerald-300 dark:border-emerald-500/40' : toast.variant === 'warning' ? 'border-amber-300 dark:border-amber-500/40' : toast.variant === 'error' ? 'border-red-300 dark:border-red-500/40' : 'border-slate-200 dark:border-slate-700';

  return (
    <motion.div
      layout
      initial={{ opacity: 0, x: mode === 'full' ? 16 : 0, y: mode === 'full' ? 4 : 0 }}
      animate={{ opacity: 1, x: 0, y: 0 }}
      exit={{ opacity: 0, x: mode === 'full' ? 8 : 0 }}
      transition={{ duration: mode === 'full' ? MOTION.panel : 0.12, ease: MOTION.ease }}
      className={cn('pointer-events-auto overflow-hidden rounded-lg border bg-white shadow-lg dark:bg-slate-900', borderTone)}
      role={toast.variant === 'error' ? 'alert' : 'status'}
      onMouseEnter={() => {
        pauseReasons.current.pointer = true;
        pauseTimer();
      }}
      onMouseLeave={() => {
        pauseReasons.current.pointer = false;
        if (!pauseReasons.current.focus) startTimer();
      }}
      onFocusCapture={() => {
        pauseReasons.current.focus = true;
        pauseTimer();
      }}
      onBlurCapture={(event) => {
        const next = event.relatedTarget;
        if (next instanceof Node && event.currentTarget.contains(next)) return;
        pauseReasons.current.focus = false;
        if (!pauseReasons.current.pointer) startTimer();
      }}
    >
      <div className="flex items-start gap-2 p-3">
        <Icon className={cn('mt-0.5 h-4 w-4 shrink-0', tone)} aria-hidden="true" />
        <div className="min-w-0 flex-1">
          <p className="text-xs font-semibold text-slate-900 dark:text-white">{toast.title}</p>
          {toast.description && <p className="mt-0.5 text-[11px] text-slate-500 dark:text-slate-400">{toast.description}</p>}
        </div>
        <button type="button" onClick={dismiss} className="btn btn-ghost h-6 w-6 shrink-0 p-0" aria-label="Dismiss notification">
          <X className="h-3.5 w-3.5" />
        </button>
      </div>
      <div className="h-0.5 bg-slate-100 dark:bg-slate-800" aria-hidden="true">
        <div className={cn('rt-toast-progress h-full origin-left', toast.variant)} style={{ animationPlayState: paused ? 'paused' : 'running' }} />
      </div>
    </motion.div>
  );
}

export function Toasts() {
  const { toasts, dismissToast } = useApp();
  return (
    <div className="pointer-events-none fixed right-4 bottom-4 z-50 flex w-[min(20rem,calc(100vw-2rem))] flex-col gap-2" aria-label="Notifications">
      <AnimatePresence initial={false}>
        {toasts.map((toast) => (
          <ToastItem key={toast.id} toast={toast} onDismiss={dismissToast} />
        ))}
      </AnimatePresence>
    </div>
  );
}

export function AppShell() {
  const { state, actions, conflicts } = useApp();
  const [collapsed, setCollapsed] = useState(() => localStorage.getItem('ruletime-sidebar') === 'collapsed');
  const [mobileOpen, setMobileOpen] = useState(false);
  const [paletteOpen, setPaletteOpen] = useState(false);
  const [onboardOpen, setOnboardOpen] = useState(() => !state.onboarded);
  const mobileTriggerRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setPaletteOpen((o) => !o);
      }
    };
    const onOnboard = () => setOnboardOpen(true);
    document.addEventListener('keydown', onKey);
    window.addEventListener('ruletime:onboarding', onOnboard);
    return () => {
      document.removeEventListener('keydown', onKey);
      window.removeEventListener('ruletime:onboarding', onOnboard);
    };
  }, []);

  useEffect(() => {
    if (!mobileOpen) return;
    const drawer = document.getElementById('mobile-nav-drawer');
    const trigger = mobileTriggerRef.current;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    drawer?.querySelector<HTMLElement>('a, button')?.focus();
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.preventDefault();
        setMobileOpen(false);
        trigger?.focus();
        return;
      }
      if (event.key !== 'Tab' || !drawer) return;
      const focusable = drawer.querySelectorAll<HTMLElement>('a[href], button:not([disabled])');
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
      document.body.style.overflow = previousOverflow;
      document.removeEventListener('keydown', onKey);
      trigger?.focus();
    };
  }, [mobileOpen]);

  const pathname = useLocation().pathname;
  useEffect(() => {
    window.scrollTo({ top: 0, left: 0, behavior: 'instant' as ScrollBehavior });
  }, [pathname]);

  const toggleCollapse = () => {
    setCollapsed((c) => {
      localStorage.setItem('ruletime-sidebar', c ? 'expanded' : 'collapsed');
      return !c;
    });
  };

  const closeOnboarding = () => {
    setOnboardOpen(false);
    if (!state.onboarded) actions.setOnboarded(true);
  };

  return (
    <div className="flex min-h-screen bg-slate-50 dark:bg-slate-950">
      <a href="#main" className="sr-only focus:not-sr-only focus:absolute focus:top-2 focus:left-2 focus:z-50 focus:rounded focus:bg-indigo-600 focus:px-3 focus:py-1.5 focus:text-xs focus:text-white">
        Skip to content
      </a>

      <aside className={cn('hidden shrink-0 border-r border-slate-800 transition-[width] duration-150 lg:block', collapsed ? 'w-16' : 'w-60')} aria-label="Sidebar">
        <div className="sticky top-0 h-screen">
          <SidebarContent collapsed={collapsed} />
          <button
            onClick={toggleCollapse}
            className="absolute top-3 -right-3 flex h-6 w-6 items-center justify-center rounded-full border border-slate-700 bg-[#0B1220] text-slate-400 hover:text-white"
            aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
          >
            {collapsed ? <ChevronRight className="h-3.5 w-3.5" /> : <ChevronLeft className="h-3.5 w-3.5" />}
          </button>
        </div>
      </aside>

      <AnimatePresence>
        {mobileOpen && (
          <motion.div
            id="mobile-nav-drawer"
            className="fixed inset-0 z-50 lg:hidden"
            role="dialog"
            aria-modal="true"
            aria-label="Main navigation"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.18 }}
          >
            <motion.div
              className="fixed inset-0 h-full w-full cursor-default bg-slate-950/60"
              onClick={() => setMobileOpen(false)}
              aria-hidden="true"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
            />
            <motion.div
              className="relative z-10 h-full w-64"
              initial={{ x: -256 }}
              animate={{ x: 0 }}
              exit={{ x: -256 }}
              transition={{ duration: 0.22, ease: MOTION.ease }}
            >
              <SidebarContent collapsed={false} onNavigate={() => setMobileOpen(false)} indicatorId="mobile" />
              <button onClick={() => setMobileOpen(false)} className="absolute top-3 right-3 rounded p-1 text-slate-400 hover:text-white" aria-label="Close navigation">
                <X className="h-4 w-4" />
              </button>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      <div className="flex min-w-0 flex-1 flex-col">
        <Topbar onOpenPalette={() => setPaletteOpen(true)} onOpenMobile={() => setMobileOpen(true)} mobileOpen={mobileOpen} mobileTriggerRef={mobileTriggerRef} />
        <main id="main" className="mx-auto w-full max-w-[1880px] flex-1 px-3 py-5 sm:px-5 lg:px-6 2xl:px-8">
          <PageTransition pathname={pathname}>
            <Suspense fallback={<div className="grid min-h-[40vh] place-items-center"><Spinner className="text-indigo-600" /></div>}>
              <Outlet />
            </Suspense>
          </PageTransition>
        </main>
        <footer className="border-t border-slate-200 px-4 py-3 text-[11px] text-slate-400 dark:border-slate-800">
          <div className="mx-auto flex w-full max-w-[1880px] flex-wrap items-center gap-x-3 gap-y-1">
            <span>RuleTime · B.Tech CSE main project prototype</span>
            <span>·</span>
            <span>Synthetic dataset · {state.documents.length} documents · {state.clauses.length} clauses · {conflicts.filter((c) => c.isConflict).length} detected conflicts</span>
            <span className="ml-auto">Local demo store (no backend connected)</span>
          </div>
        </footer>
      </div>

      <CommandPalette key={paletteOpen ? 'open' : 'closed'} open={paletteOpen} onClose={() => setPaletteOpen(false)} />
      <Onboarding open={onboardOpen} onClose={closeOnboarding} />
    </div>
  );
}
