import type { ComponentType } from 'react';
import {
  Activity,
  AlertTriangle,
  ArrowRightLeft,
  BarChart3,
  Bell,
  Bookmark,
  CalendarClock,
  CheckCircle2,
  Compass,
  Database,
  FileBarChart2,
  FileCheck2,
  FileSearch,
  FileText,
  FlaskConical,
  GitBranch,
  GitCompareArrows,
  History,
  Info,
  KeyRound,
  Layers,
  Library,
  ListChecks,
  LogOut,
  MailCheck,
  Map,
  MessageSquare,
  Monitor,
  Network,
  Palette,
  Paperclip,
  Scale,
  Server,
  Settings,
  Shield,
  ShieldCheck,
  Sparkles,
  User,
  UserCheck,
  UserPlus,
  Users,
  Zap,
  type LucideIcon,
} from 'lucide-react';
import { cn } from '../../lib/utils';

export type IconTone = 'indigo' | 'sky' | 'emerald' | 'amber' | 'rose' | 'violet' | 'teal' | 'blue';

const TONES: Record<IconTone, [string, string]> = {
  indigo: ['#6366f1', '#8b5cf6'],
  sky: ['#0ea5e9', '#6366f1'],
  emerald: ['#10b981', '#14b8a6'],
  amber: ['#f59e0b', '#f97316'],
  rose: ['#f43f5e', '#ec4899'],
  violet: ['#8b5cf6', '#d946ef'],
  teal: ['#14b8a6', '#06b6d4'],
  blue: ['#3b82f6', '#06b6d4'],
};

const TONE_ORDER: IconTone[] = ['indigo', 'sky', 'emerald', 'amber', 'rose', 'violet', 'teal', 'blue'];

/** Stable colour for a section, derived from its title so neighbouring sections differ. */
export function toneFor(key: string): IconTone {
  let h = 0;
  for (let i = 0; i < key.length; i++) h = (h * 31 + key.charCodeAt(i)) >>> 0;
  return TONE_ORDER[h % TONE_ORDER.length];
}

const RULES: [RegExp, LucideIcon][] = [
  [/^syn\/|^(r|c|e|a|t) \d/, FileText],
  [/conflict|contradiction|severity|resolution|flags|invalid|expired/, AlertTriangle],
  [/precedence|authority|decision/, Scale],
  [/clarification|message|request/, MessageSquare],
  [/approval|approve|verify email|verification/, FileCheck2],
  [/before and after|compar|diff|version/, GitCompareArrows],
  [/amendment|dependen|path|related/, GitBranch],
  [/audit|history/, History],
  [/published|chart/, BarChart3],
  [/over time|timeline|calendar|date|schedule/, CalendarClock],
  [/legend/, Map],
  [/graph|node|knowledge|connected|preview/, Network],
  [/what-if|simulation|test/, FlaskConical],
  [/impact/, Activity],
  [/eligib|promotion|registration|attendance/, UserCheck],
  [/condition|checklist|evaluation|trace/, ListChecks],
  [/clause|rule|threshold|evidence|scope/, ShieldCheck],
  [/detection|scan|processing|engine|activity/, Activity],
  [/document|library|circular|notice|source|upload|file|page/, Library],
  [/batch|student|cohort|affected|users|user management/, Users],
  [/profile|account|persona|welcome/, User],
  [/create your account|register/, UserPlus],
  [/password/, KeyRound],
  [/session/, Monitor],
  [/sign out|logout/, LogOut],
  [/reset/, Database],
  [/verify|code/, MailCheck],
  [/service|server|system|status/, Server],
  [/security|permission/, Shield],
  [/appearance|theme/, Palette],
  [/notification/, Bell],
  [/data|dataset|export|import/, Database],
  [/bookmark/, Bookmark],
  [/report/, FileBarChart2],
  [/attach/, Paperclip],
  [/question|scope/, Compass],
  [/quick action/, Zap],
  [/setting|configuration/, Settings],
  [/about|metadata|how |info/, Info],
  [/type|structured|field|scheme|step/, Layers],
  [/search|find/, FileSearch],
  [/complete|done|success/, CheckCircle2],
  [/change|swap/, ArrowRightLeft],
];

export function iconForTitle(title: string): LucideIcon {
  const t = title.toLowerCase();
  for (const [re, icon] of RULES) if (re.test(t)) return icon;
  return Sparkles;
}

const SIZE = {
  xs: { tile: 'h-5 w-5 rounded-md', icon: 'h-3 w-3' },
  sm: { tile: 'h-6 w-6 rounded-md', icon: 'h-3.5 w-3.5' },
  md: { tile: 'h-9 w-9 rounded-lg', icon: 'h-4.5 w-4.5' },
  lg: { tile: 'h-11 w-11 rounded-xl', icon: 'h-5 w-5' },
} as const;

/**
 * Colourful animated icon tile used by every section heading.
 * Motion is CSS-only (entrance, slow gradient drift and float) and is disabled when the
 * user prefers reduced motion. The glyph reacts to hover on the surrounding section.
 */
export function AnimatedIcon({
  icon: Icon,
  tone = 'indigo',
  size = 'sm',
  className,
}: {
  icon: ComponentType<{ className?: string }>;
  tone?: IconTone;
  size?: keyof typeof SIZE;
  className?: string;
}) {
  const [from, to] = TONES[tone];
  const s = SIZE[size];
  return (
    <span className={cn('rt-icon-wrap inline-flex shrink-0', className)}>
      <span
        className={cn('rt-icon inline-flex items-center justify-center text-white', s.tile)}
        style={{ backgroundImage: `linear-gradient(135deg, ${from}, ${to})`, boxShadow: `0 6px 14px -6px ${from}99` }}
      >
        <Icon className={cn(s.icon, 'transition-transform duration-300')} aria-hidden />
      </span>
    </span>
  );
}
