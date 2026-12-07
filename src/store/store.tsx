import { createContext, useCallback, useContext, useEffect, useMemo, useReducer, useRef, useState, type ReactNode } from 'react';
import { CLAUSES } from '../data/clauses';
import { COHORT } from '../data/cohort';
import { DOCUMENTS } from '../data/documents';
import { batchMap, schemeMap, TODAY } from '../data/schemes';
import { buildSeedAudit, buildSeedDecisions, DEFAULT_PROFILE, DEFAULT_SETTINGS, SEED_BOOKMARKS, SEED_CLARIFICATIONS, SEED_NOTIFICATIONS, USERS } from '../data/seed';
import { uid } from '../lib/utils';
import { authService } from '../services/auth/authService';
import type { AuthUser } from '../services/auth/types';
import { useAuth } from './auth';
import { detectConflicts } from '../services/reasoning/conflictEngine';
import { applyAmendmentWindows } from '../services/reasoning/precedence';
import { ask, type AskInput } from '../services/reasoning/queryEngine';
import type {
  AppNotification,
  AuditEntry,
  Bookmark,
  BookmarkType,
  ChatMessage,
  ChatSession,
  ClarificationRequest,
  Clause,
  CohortStudent,
  Conflict,
  ConflictDecision,
  ConflictStatus,
  DocStatus,
  NotificationCategory,
  RegulationDocument,
  Role,
  SchemeId,
  Settings,
  StudentProfile,
  User,
  Verification,
} from '../types';
import { computeMetrics, type Metrics } from './metrics';

const STORAGE_KEY = 'ruletime-state-v1';
const SUPPLEMENTAL_COHORT_KEY = 'ruletime-supplemental-cohort-v1';
const VERSION = 1;

export type Permission =
  | 'view'
  | 'ask'
  | 'eligibility'
  | 'bookmark'
  | 'upload'
  | 'review'
  | 'resolve'
  | 'manage-rules'
  | 'manage-users'
  | 'impact-simulate'
  | 'reports';

export const PERMISSIONS: Record<Role, Permission[]> = {
  student: ['view', 'ask', 'eligibility', 'bookmark'],
  faculty: ['view', 'ask', 'eligibility', 'bookmark', 'upload', 'review', 'reports'],
  administrator: ['view', 'ask', 'eligibility', 'bookmark', 'upload', 'review', 'resolve', 'manage-rules', 'manage-users', 'impact-simulate', 'reports'],
};

export interface AppState {
  version: number;
  documents: RegulationDocument[];
  clauses: Clause[];
  decisions: Record<string, ConflictDecision>;
  audit: AuditEntry[];
  bookmarks: Bookmark[];
  notifications: AppNotification[];
  users: User[];
  chats: ChatSession[];
  activeChatId: string;
  role: Role;
  authUser: AuthUser | null;
  clarifications: ClarificationRequest[];
  schemeFilter: SchemeId | 'all';
  profile: StudentProfile;
  settings: Settings;
  onboarded: boolean;
  lastScanAt: string;
}

function loadCohort(): CohortStudent[] {
  try {
    const raw = localStorage.getItem(SUPPLEMENTAL_COHORT_KEY);
    if (!raw) return COHORT;
    const extra: unknown = JSON.parse(raw);
    if (!Array.isArray(extra)) throw new Error('Supplemental cohort storage must contain an array.');
    const ids = new Set(COHORT.map((student) => student.id));
    const validated = extra.filter((student): student is CohortStudent => {
      if (!student || typeof student !== 'object') return false;
      const item = student as CohortStudent;
      return (
        typeof item.id === 'string' &&
        typeof item.name === 'string' &&
        typeof item.batchId === 'string' &&
        Boolean(batchMap[item.batchId]) &&
        Number.isInteger(item.semester) &&
        Number.isFinite(item.attendance) &&
        Number.isFinite(item.creditsEarned) &&
        Number.isFinite(item.creditsRegistered) &&
        Number.isInteger(item.backlogs) &&
        typeof item.feePaid === 'boolean' &&
        Number.isFinite(item.daysBeforeCommencement) &&
        Number.isFinite(item.cgpa)
      );
    });
    if (validated.length !== extra.length) throw new Error('Supplemental cohort contains invalid profiles or unknown batches.');
    const unique = validated.filter((student) => {
      if (ids.has(student.id)) return false;
      ids.add(student.id);
      return true;
    });
    return [...COHORT, ...unique];
  } catch (error) {
    console.error('Unable to load supplemental student profiles:', error);
    return COHORT;
  }
}

export interface Toast {
  id: string;
  title: string;
  description?: string;
  variant: 'default' | 'success' | 'warning' | 'error';
}

type Action =
  | { type: 'HYDRATE'; state: AppState }
  | { type: 'SET_ROLE'; role: Role }
  | { type: 'SET_AUTH_USER'; user: AuthUser | null }
  | { type: 'SYNC_USER'; user: AuthUser }
  | { type: 'ADD_CLARIFICATION'; request: ClarificationRequest; audit: AuditEntry }
  | { type: 'ANSWER_CLARIFICATION'; id: string; answer: string; audit: AuditEntry }
  | { type: 'SET_SCHEME'; scheme: SchemeId | 'all' }
  | { type: 'TOGGLE_BOOKMARK'; bookmark: Bookmark }
  | { type: 'REMOVE_BOOKMARK'; id: string }
  | { type: 'UPDATE_BOOKMARK'; id: string; note: string }
  | { type: 'NOTIFY'; notification: AppNotification }
  | { type: 'READ_NOTIFICATION'; id: string }
  | { type: 'READ_ALL' }
  | { type: 'DECIDE_CONFLICT'; id: string; decision: ConflictDecision; audit: AuditEntry }
  | { type: 'UPDATE_CLAUSE'; id: string; patch: Partial<Clause>; audit: AuditEntry }
  | { type: 'ADD_CLAUSE'; clause: Clause; audit: AuditEntry }
  | { type: 'SET_DOC_STATUS'; id: string; status: DocStatus; note: string; audit: AuditEntry }
  | { type: 'UPDATE_DOC'; id: string; patch: Partial<RegulationDocument>; audit: AuditEntry }
  | { type: 'ADD_DOCUMENT'; doc: RegulationDocument; clauses: Clause[]; audit: AuditEntry }
  | { type: 'ADD_USER'; user: User; audit: AuditEntry }
  | { type: 'UPDATE_USER'; id: string; patch: Partial<User>; audit: AuditEntry }
  | { type: 'CHAT_NEW'; session: ChatSession }
  | { type: 'CHAT_DELETE'; id: string }
  | { type: 'CHAT_RENAME'; id: string; title: string }
  | { type: 'CHAT_SET_ACTIVE'; id: string }
  | { type: 'CHAT_ADD_MESSAGE'; chatId: string; message: ChatMessage }
  | { type: 'UPDATE_PROFILE'; patch: Partial<StudentProfile> }
  | { type: 'UPDATE_SETTINGS'; patch: Partial<Settings> }
  | { type: 'SET_ONBOARDED'; value: boolean }
  | { type: 'SET_LAST_SCAN'; at: string }
  | { type: 'RESET'; state: AppState };

function defaultState(): AppState {
  const resolved = applyAmendmentWindows(CLAUSES, DOCUMENTS);
  const base = { clauses: resolved, docs: DOCUMENTS, decisions: {}, audit: [] as AuditEntry[] };
  const initial = detectConflicts(base);
  const decisions = buildSeedDecisions(initial);
  const audit = buildSeedAudit(initial);
  const conflicts = detectConflicts({ ...base, decisions, audit });
  const chatId = 'chat-seed-1';
  const q = 'What is the minimum attendance for the 2023 admission batch?';
  const answer = ask({ question: q }, { clauses: resolved, docs: DOCUMENTS, conflicts });
  const now = new Date().toISOString();
  return {
    version: VERSION,
    documents: DOCUMENTS,
    clauses: CLAUSES,
    decisions,
    audit,
    bookmarks: SEED_BOOKMARKS,
    notifications: SEED_NOTIFICATIONS,
    users: USERS,
    chats: [
      {
        id: chatId,
        title: 'Attendance for 2023 batch',
        createdAt: now,
        updatedAt: now,
        messages: [
          { id: 'm-seed-q', role: 'user', text: q, at: now },
          { id: 'm-seed-a', role: 'assistant', text: answer.headline, at: now, answer },
        ],
      },
    ],
    activeChatId: chatId,
    role: 'administrator',
    authUser: null,
    clarifications: SEED_CLARIFICATIONS,
    schemeFilter: 'all',
    profile: DEFAULT_PROFILE,
    settings: DEFAULT_SETTINGS,
    onboarded: false,
    lastScanAt: now,
  };
}

function reducer(state: AppState, action: Action): AppState {
  switch (action.type) {
    case 'HYDRATE':
    case 'RESET':
      return action.state;
    case 'SET_ROLE':
      return { ...state, role: action.role };
    case 'SET_AUTH_USER':
      return { ...state, authUser: action.user };
    case 'SYNC_USER': {
      const u = action.user;
      const mapped: User = { id: u.id, name: u.name, email: u.email, role: u.role, department: u.department, status: u.active ? 'active' : 'suspended', lastActive: new Date().toISOString(), batchId: u.batchId };
      // Match by id first, then by email, so a demo persona never creates a duplicate directory entry.
      const idx = state.users.findIndex((x) => x.id === u.id || x.email.toLowerCase() === u.email.toLowerCase());
      if (idx < 0) return { ...state, users: [mapped, ...state.users] };
      return { ...state, users: state.users.map((x, i) => (i === idx ? { ...x, ...mapped, id: x.id, lastActive: x.lastActive } : x)) };
    }
    case 'ADD_CLARIFICATION':
      return { ...state, clarifications: [action.request, ...state.clarifications], audit: [action.audit, ...state.audit] };
    case 'ANSWER_CLARIFICATION':
      return {
        ...state,
        clarifications: state.clarifications.map((r) =>
          r.id === action.id ? { ...r, status: 'answered', answer: action.answer, answeredBy: action.audit.actor, answeredAt: action.audit.at } : r,
        ),
        audit: [action.audit, ...state.audit],
      };
    case 'SET_SCHEME':
      return { ...state, schemeFilter: action.scheme };
    case 'TOGGLE_BOOKMARK': {
      const exists = state.bookmarks.some((b) => b.type === action.bookmark.type && b.refId === action.bookmark.refId);
      return {
        ...state,
        bookmarks: exists
          ? state.bookmarks.filter((b) => !(b.type === action.bookmark.type && b.refId === action.bookmark.refId))
          : [action.bookmark, ...state.bookmarks],
      };
    }
    case 'REMOVE_BOOKMARK':
      return { ...state, bookmarks: state.bookmarks.filter((b) => b.id !== action.id) };
    case 'UPDATE_BOOKMARK':
      return { ...state, bookmarks: state.bookmarks.map((b) => (b.id === action.id ? { ...b, note: action.note } : b)) };
    case 'NOTIFY':
      return { ...state, notifications: [action.notification, ...state.notifications].slice(0, 60) };
    case 'READ_NOTIFICATION':
      return { ...state, notifications: state.notifications.map((n) => (n.id === action.id ? { ...n, read: true } : n)) };
    case 'READ_ALL':
      return { ...state, notifications: state.notifications.map((n) => ({ ...n, read: true })) };
    case 'DECIDE_CONFLICT':
      return {
        ...state,
        decisions: { ...state.decisions, [action.id]: action.decision },
        audit: [action.audit, ...state.audit],
      };
    case 'UPDATE_CLAUSE':
      return {
        ...state,
        clauses: state.clauses.map((c) => (c.id === action.id ? { ...c, ...action.patch } : c)),
        audit: [action.audit, ...state.audit],
      };
    case 'ADD_CLAUSE':
      return { ...state, clauses: [...state.clauses, action.clause], audit: [action.audit, ...state.audit] };
    case 'SET_DOC_STATUS': {
      const doc = state.documents.find((d) => d.id === action.id);
      if (!doc) return state;
      const approved = action.status === 'active';
      const clauses = state.clauses.map((c) =>
        c.docId === action.id
          ? {
              ...c,
              status: approved ? ('active' as const) : c.status === 'active' ? ('superseded' as const) : c.status,
              verification: approved ? ('verified' as const) : c.verification,
            }
          : c,
      );
      const now = new Date().toISOString();
      return {
        ...state,
        documents: state.documents.map((d) =>
          d.id === action.id
            ? {
                ...d,
                status: action.status,
                reviewNote: action.note,
                verifiedBy: approved ? action.audit.actor : d.verifiedBy,
                verifiedAt: approved ? now.slice(0, 10) : d.verifiedAt,
                versions: [...d.versions, { version: d.version, date: now.slice(0, 10), note: action.note || `Status → ${action.status}`, status: action.status }],
              }
            : d,
        ),
        clauses,
        audit: [action.audit, ...state.audit],
      };
    }
    case 'UPDATE_DOC':
      return {
        ...state,
        documents: state.documents.map((d) => (d.id === action.id ? { ...d, ...action.patch } : d)),
        audit: [action.audit, ...state.audit],
      };
    case 'ADD_DOCUMENT':
      return {
        ...state,
        documents: [action.doc, ...state.documents],
        clauses: [...state.clauses, ...action.clauses],
        audit: [action.audit, ...state.audit],
      };
    case 'ADD_USER':
      return { ...state, users: [action.user, ...state.users], audit: [action.audit, ...state.audit] };
    case 'UPDATE_USER':
      return {
        ...state,
        users: state.users.map((u) => (u.id === action.id ? { ...u, ...action.patch } : u)),
        audit: [action.audit, ...state.audit],
      };
    case 'CHAT_NEW':
      return { ...state, chats: [action.session, ...state.chats], activeChatId: action.session.id };
    case 'CHAT_DELETE': {
      const chats = state.chats.filter((c) => c.id !== action.id);
      return { ...state, chats, activeChatId: state.activeChatId === action.id ? (chats[0]?.id ?? '') : state.activeChatId };
    }
    case 'CHAT_RENAME':
      return { ...state, chats: state.chats.map((c) => (c.id === action.id ? { ...c, title: action.title } : c)) };
    case 'CHAT_SET_ACTIVE':
      return { ...state, activeChatId: action.id };
    case 'CHAT_ADD_MESSAGE':
      return {
        ...state,
        chats: state.chats.map((c) =>
          c.id === action.chatId
            ? {
                ...c,
                updatedAt: action.message.at,
                title: c.messages.length === 0 && action.message.role === 'user' ? action.message.text.slice(0, 48) : c.title,
                messages: [...c.messages, action.message],
              }
            : c,
        ),
      };
    case 'UPDATE_PROFILE':
      return { ...state, profile: { ...state.profile, ...action.patch } };
    case 'UPDATE_SETTINGS':
      return { ...state, settings: { ...state.settings, ...action.patch } };
    case 'SET_ONBOARDED':
      return { ...state, onboarded: action.value };
    case 'SET_LAST_SCAN':
      return { ...state, lastScanAt: action.at };
    default:
      return state;
  }
}

function load(): AppState {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as AppState;
      if (parsed && parsed.version === VERSION && Array.isArray(parsed.clauses) && Array.isArray(parsed.documents) && parsed.clauses.length > 0) {
        const defaults = defaultState();
        return { ...defaults, ...parsed, settings: { ...defaults.settings, ...parsed.settings } };
      }
    }
  } catch {
    // ignore corrupt state
  }
  return defaultState();
}

export interface AppContextValue {
  state: AppState;
  /** Clauses with amendment-adjusted effective windows (derived from state.clauses). */
  clauses: Clause[];
  conflicts: Conflict[];
  conflictMap: Map<string, Conflict>;
  docMap: Map<string, RegulationDocument>;
  clauseMap: Map<string, Clause>;
  currentUser: User;
  can: (p: Permission) => boolean;
  metrics: Metrics;
  cohort: CohortStudent[];
  toasts: Toast[];
  toast: (t: Omit<Toast, 'id'>) => void;
  dismissToast: (id: string) => void;
  actions: {
    setRole: (role: Role) => void;
    setRoleSilently: (role: Role) => void;
    setAuthUser: (user: AuthUser | null) => void;
    syncUser: (user: AuthUser) => void;
    requestClarification: (input: { clauseId?: string; conflictId?: string; docId?: string; subject: string; question: string }) => void;
    answerClarification: (id: string, answer: string) => void;
    setScheme: (scheme: SchemeId | 'all') => void;
    toggleBookmark: (type: BookmarkType, refId: string, label: string, sublabel?: string) => void;
    removeBookmark: (id: string) => void;
    updateBookmarkNote: (id: string, note: string) => void;
    isBookmarked: (type: BookmarkType, refId: string) => boolean;
    notify: (title: string, body: string, category: NotificationCategory, link?: string) => void;
    markRead: (id: string) => void;
    markAllRead: () => void;
    decideConflict: (id: string, input: { status: ConflictStatus; rationale: string; prevailing?: ConflictDecision['prevailing']; ruling?: string }) => void;
    updateClause: (id: string, patch: Partial<Clause>, note: string) => void;
    addClause: (clause: Clause, note: string) => void;
    setDocStatus: (id: string, status: DocStatus, note: string) => void;
    updateDoc: (id: string, patch: Partial<RegulationDocument>, note: string) => void;
    addDocument: (doc: RegulationDocument, clauses: Clause[], note: string) => void;
    verifyClause: (id: string, verification: Verification, note: string) => void;
    addUser: (user: Omit<User, 'id' | 'lastActive'> & { id?: string }, password?: string, note?: string) => Promise<{ ok: boolean; error?: string }>;
    updateUser: (id: string, patch: Partial<User>, note: string) => void;
    newChat: () => string;
    deleteChat: (id: string) => void;
    renameChat: (id: string, title: string) => void;
    setActiveChat: (id: string) => void;
    askQuestion: (chatId: string, input: AskInput, attachments?: ChatMessage['attachments']) => void;
    updateProfile: (patch: Partial<StudentProfile>) => void;
    updateSettings: (patch: Partial<Settings>) => void;
    setOnboarded: (value: boolean) => void;
    markScanned: () => void;
    resetDemo: () => void;
  };
}

const AppContext = createContext<AppContextValue | null>(null);

export function AppProvider({ children }: { children: ReactNode }) {
  const { user: authenticatedUser } = useAuth();
  const [state, dispatch] = useReducer(reducer, undefined, load);
  const [toasts, setToasts] = useState<Toast[]>([]);

  useEffect(() => {
    try {
      // The signed-in user is session state, not demo data, so it is never persisted here.
      localStorage.setItem(STORAGE_KEY, JSON.stringify({ ...state, authUser: null }));
    } catch {
      // storage quota or private mode: the demo keeps working in memory
    }
  }, [state]);

  useEffect(() => {
    const root = document.documentElement;
    const prefersDark = window.matchMedia?.('(prefers-color-scheme: dark)').matches;
    const dark = state.settings.theme === 'dark' || (state.settings.theme === 'system' && prefersDark);
    root.classList.toggle('dark', dark);
  }, [state.settings.theme]);

  const toast = useCallback((t: Omit<Toast, 'id'>) => {
    setToasts((prev) => {
      if (prev.some((item) => item.title === t.title && item.description === t.description && item.variant === t.variant)) return prev;
      return [...prev, { ...t, id: uid('toast') }];
    });
  }, []);
  const dismissToast = useCallback((id: string) => setToasts((prev) => prev.filter((x) => x.id !== id)), []);

  const clauses = useMemo(() => applyAmendmentWindows(state.clauses, state.documents), [state.clauses, state.documents]);
  const conflicts = useMemo(
    () => detectConflicts({ clauses, docs: state.documents, decisions: state.decisions, audit: state.audit, asOf: TODAY }),
    [clauses, state.documents, state.decisions, state.audit],
  );
  const conflictMap = useMemo(() => new Map(conflicts.map((c) => [c.id, c])), [conflicts]);
  const docMap = useMemo(() => new Map(state.documents.map((d) => [d.id, d])), [state.documents]);
  const clauseMap = useMemo(() => new Map(clauses.map((c) => [c.id, c])), [clauses]);
  const metrics = useMemo(() => computeMetrics(clauses, state.documents, conflicts), [clauses, state.documents, conflicts]);

  const currentUser = useMemo<User>(() => {
    const a = state.authUser;
    if (a) {
      return { id: a.id, name: a.name, email: a.email, role: a.role, department: a.department, status: a.active ? 'active' : 'suspended', lastActive: new Date().toISOString(), batchId: a.batchId };
    }
    return state.users.find((u) => u.role === state.role && u.status === 'active') ?? state.users[0];
  }, [state.authUser, state.users, state.role]);
  const can = useCallback((p: Permission) => PERMISSIONS[state.role].includes(p), [state.role]);

  /**
   * Client-side authorization guard for privileged operations. It mirrors the route guards
   * so a restricted action cannot be triggered from a role that may not perform it.
   * Real enforcement belongs on a server; none is connected in this prototype.
   */
  const guard = useCallback(
    (perm: Permission, label: string) => {
      if (PERMISSIONS[state.role].includes(perm)) return true;
      toast({ title: 'Permission denied', description: `${label} is not available to the ${state.role} role.`, variant: 'error' });
      return false;
    },
    [state.role, toast],
  );

  const makeAudit = useCallback(
    (action: string, targetType: AuditEntry['targetType'], targetId: string, targetLabel: string, note?: string): AuditEntry => ({
      id: uid('aud'),
      at: new Date().toISOString(),
      actor: currentUser.name,
      role: state.role,
      action,
      targetType,
      targetId,
      targetLabel,
      note,
    }),
    [currentUser.name, state.role],
  );

  const notify = useCallback(
    (title: string, body: string, category: NotificationCategory, link?: string) => {
      if (!state.settings.notifications[category]) return;
      dispatch({ type: 'NOTIFY', notification: { id: uid('ntf'), title, body, category, at: new Date().toISOString(), read: false, link } });
    },
    [state.settings.notifications],
  );

  const actions = useMemo<AppContextValue['actions']>(
    () => ({
      setRole: (role) => {
        dispatch({ type: 'SET_ROLE', role });
        toast({ title: `Switched to ${role} view`, description: 'Permissions and dashboards updated.', variant: 'default' });
      },
      setRoleSilently: (role) => dispatch({ type: 'SET_ROLE', role }),
      setAuthUser: (user) => dispatch({ type: 'SET_AUTH_USER', user }),
      syncUser: (user) => dispatch({ type: 'SYNC_USER', user }),
      setScheme: (scheme) => dispatch({ type: 'SET_SCHEME', scheme }),
      toggleBookmark: (type, refId, label, sublabel) => {
        const exists = state.bookmarks.some((b) => b.type === type && b.refId === refId);
        dispatch({
          type: 'TOGGLE_BOOKMARK',
          bookmark: { id: uid('bm'), type, refId, label, sublabel, createdAt: new Date().toISOString() },
        });
        toast({ title: exists ? 'Bookmark removed' : 'Bookmarked', description: label, variant: 'default' });
      },
      removeBookmark: (id) => dispatch({ type: 'REMOVE_BOOKMARK', id }),
      updateBookmarkNote: (id, note) => dispatch({ type: 'UPDATE_BOOKMARK', id, note }),
      isBookmarked: (type, refId) => state.bookmarks.some((b) => b.type === type && b.refId === refId),
      notify,
      markRead: (id) => dispatch({ type: 'READ_NOTIFICATION', id }),
      markAllRead: () => dispatch({ type: 'READ_ALL' }),
      decideConflict: (id, input) => {
        if (!guard('resolve', 'Recording a conflict decision')) return;
        const c = conflictMap.get(id);
        const decision: ConflictDecision = {
          status: input.status,
          rationale: input.rationale,
          prevailing: input.prevailing,
          ruling: input.ruling,
          actor: currentUser.name,
          at: new Date().toISOString(),
        };
        dispatch({
          type: 'DECIDE_CONFLICT',
          id,
          decision,
          audit: makeAudit(`Conflict ${input.status}`, 'conflict', id, c ? `${c.docA.code} ${c.clauseA.number} ↔ ${c.docB.code} ${c.clauseB.number}` : id, input.ruling ?? input.rationale),
        });
        toast({ title: `Conflict marked ${input.status}`, description: 'Answers, eligibility and metrics now use this decision.', variant: 'success' });
        if (c) notify(`Conflict ${input.status}`, `${c.docA.code} ${c.clauseA.number} ↔ ${c.docB.code} ${c.clauseB.number}`, 'conflict', '/conflicts');
      },
      updateClause: (id, patch, note) => {
        if (!guard('manage-rules', 'Editing rules')) return;
        const c = clauseMap.get(id);
        dispatch({ type: 'UPDATE_CLAUSE', id, patch, audit: makeAudit('Edited rule', 'rule', id, c ? `${c.number} — ${c.title}` : id, note) });
        toast({ title: 'Rule updated', description: 'Conflicts, answers and metrics were recomputed.', variant: 'success' });
      },
      addClause: (clause, note) => {
        if (!guard('manage-rules', 'Adding rules')) return;
        dispatch({ type: 'ADD_CLAUSE', clause, audit: makeAudit('Added rule', 'rule', clause.id, `${clause.number} — ${clause.title}`, note) });
        toast({ title: 'Clause added', description: `${clause.number} added to the index.`, variant: 'success' });
      },
      setDocStatus: (id, status, note) => {
        if (!guard('review', 'Approving or rejecting documents')) return;
        const d = docMap.get(id);
        dispatch({ type: 'SET_DOC_STATUS', id, status, note, audit: makeAudit(`Document ${status}`, 'document', id, d?.code ?? id, note) });
        toast({ title: `Document ${status}`, description: d?.code, variant: status === 'rejected' ? 'warning' : 'success' });
        if (d) notify(`Document ${status}`, `${d.code} — ${d.title}`, 'review', '/library');
      },
      updateDoc: (id, patch, note) => {
        if (!guard('review', 'Editing document metadata')) return;
        const d = docMap.get(id);
        dispatch({ type: 'UPDATE_DOC', id, patch, audit: makeAudit('Edited document metadata', 'document', id, d?.code ?? id, note) });
        toast({ title: 'Metadata saved', description: d?.code, variant: 'success' });
      },
      addDocument: (doc, clauses, note) => {
        if (!guard('upload', 'Adding documents')) return;
        dispatch({ type: 'ADD_DOCUMENT', doc, clauses, audit: makeAudit('Added document', doc.origin === 'proposal' ? 'proposal' : 'document', doc.id, doc.code, note) });
        toast({ title: doc.origin === 'proposal' ? 'Proposal submitted' : 'Document added', description: `${doc.code} is pending verification.`, variant: 'success' });
        notify('Document awaiting verification', `${doc.code} — ${doc.title}`, 'review', '/administration');
      },
      verifyClause: (id, verification, note) => {
        if (!guard('review', 'Verifying clauses')) return;
        const c = clauseMap.get(id);
        dispatch({
          type: 'UPDATE_CLAUSE',
          id,
          patch: { verification, verificationNote: note },
          audit: makeAudit(`Clause ${verification}`, 'clause', id, c ? `${c.number} — ${c.title}` : id, note),
        });
        toast({ title: `Clause ${verification}`, description: c ? `${c.number} — ${c.title}` : id, variant: verification === 'flagged' ? 'warning' : 'success' });
      },
      addUser: async (user, password, note) => {
        let id = user.id;
        if (password) {
          // Administrator provisioning: creates a real (simulated) account with a hashed password.
          if (!guard('manage-users', 'Provisioning accounts')) return { ok: false, error: 'Permission denied.' };
          const res = await authService.provisionAccount({ name: user.name, email: user.email, role: user.role, department: user.department, password });
          if (!res.ok) {
            toast({ title: 'Could not create the account', description: res.error, variant: 'error' });
            return { ok: false, error: res.error };
          }
          id = res.user.id;
        }
        const u: User = { ...user, id: id ?? uid('usr'), lastActive: new Date().toISOString() };
        const audit = makeAudit(password ? 'Provisioned user account' : 'Added user', 'user', u.id, u.name, note ?? `${u.role} · ${u.department}`);
        // Self-registration happens before sign-in, so attribute it to the new account, not the previous persona.
        if (!password) audit.actor = u.name;
        dispatch({ type: 'ADD_USER', user: u, audit });
        toast({ title: password ? 'Account provisioned' : 'User added', description: u.name, variant: 'success' });
        return { ok: true };
      },
      updateUser: (id, patch, note) => {
        if (!guard('manage-users', 'Managing users')) return;
        const u = state.users.find((x) => x.id === id);
        if (patch.role) authService.setAccountRole(id, patch.role);
        if (patch.status) authService.setAccountStatus(id, patch.status === 'active');
        dispatch({ type: 'UPDATE_USER', id, patch, audit: makeAudit('Updated user', 'user', id, u?.name ?? id, note) });
        toast({ title: 'User updated', description: u?.name, variant: 'success' });
        if (state.authUser?.id === id) window.dispatchEvent(new CustomEvent('ruletime:auth-refresh'));
      },
      requestClarification: (input) => {
        if (!guard('review', 'Requesting clarification')) return;
        const request: ClarificationRequest = {
          id: uid('clr'),
          clauseId: input.clauseId,
          conflictId: input.conflictId,
          docId: input.docId,
          subject: input.subject,
          question: input.question.trim(),
          requestedBy: currentUser.name,
          requestedAt: new Date().toISOString(),
          status: 'open',
        };
        dispatch({ type: 'ADD_CLARIFICATION', request, audit: makeAudit('Requested clarification', 'clause', input.clauseId ?? input.conflictId ?? request.id, input.subject, request.question) });
        toast({ title: 'Clarification requested', description: 'Administrators can respond in Administration.', variant: 'success' });
        notify('Clarification requested', `${currentUser.name}: ${input.subject}`, 'review', '/administration?tab=clarifications');
      },
      answerClarification: (id, answer) => {
        if (!guard('resolve', 'Answering clarification requests')) return;
        const r = state.clarifications.find((x) => x.id === id);
        dispatch({ type: 'ANSWER_CLARIFICATION', id, answer: answer.trim(), audit: makeAudit('Answered clarification', 'clause', r?.clauseId ?? id, r?.subject ?? id, answer.trim()) });
        toast({ title: 'Clarification answered', description: r?.subject, variant: 'success' });
      },
      newChat: () => {
        const id = uid('chat');
        const now = new Date().toISOString();
        dispatch({ type: 'CHAT_NEW', session: { id, title: 'New conversation', createdAt: now, updatedAt: now, messages: [] } });
        return id;
      },
      deleteChat: (id) => dispatch({ type: 'CHAT_DELETE', id }),
      renameChat: (id, title) => dispatch({ type: 'CHAT_RENAME', id, title }),
      setActiveChat: (id) => dispatch({ type: 'CHAT_SET_ACTIVE', id }),
      askQuestion: (chatId, input, attachments) => {
        const now = new Date().toISOString();
        dispatch({ type: 'CHAT_ADD_MESSAGE', chatId, message: { id: uid('msg'), role: 'user', text: input.question, at: now, attachments } });
        const answer = ask(input, { clauses, docs: state.documents, conflicts });
        dispatch({
          type: 'CHAT_ADD_MESSAGE',
          chatId,
          message: { id: uid('msg'), role: 'assistant', text: answer.headline, at: new Date().toISOString(), answer },
        });
      },
      updateProfile: (patch) => dispatch({ type: 'UPDATE_PROFILE', patch }),
      updateSettings: (patch) => dispatch({ type: 'UPDATE_SETTINGS', patch }),
      setOnboarded: (value) => dispatch({ type: 'SET_ONBOARDED', value }),
      markScanned: () => dispatch({ type: 'SET_LAST_SCAN', at: new Date().toISOString() }),
      resetDemo: () => {
        localStorage.removeItem(STORAGE_KEY);
        localStorage.removeItem(SUPPLEMENTAL_COHORT_KEY);
        const reset = defaultState();
        if (authenticatedUser) {
          reset.authUser = authenticatedUser;
          reset.role = authenticatedUser.role;
          const batch = authenticatedUser.batchId ? batchMap[authenticatedUser.batchId] : undefined;
          if (batch) reset.profile = { ...reset.profile, batchId: batch.id, semester: batch.currentSemester };
        }
        dispatch({ type: 'RESET', state: reset });
        toast({ title: 'Demo data reset', description: 'All local changes were discarded.', variant: 'default' });
      },
    }),
    [state.bookmarks, state.users, state.clarifications, state.authUser, authenticatedUser, clauses, state.documents, conflicts, conflictMap, clauseMap, docMap, currentUser.name, makeAudit, notify, toast, guard],
  );

  const cohort = useMemo(() => loadCohort(), []);
  const value: AppContextValue = {
    state,
    clauses,
    conflicts,
    conflictMap,
    docMap,
    clauseMap,
    currentUser,
    can,
    metrics,
    cohort,
    toasts,
    toast,
    dismissToast,
    actions,
  };

  return (
    <AppContext.Provider value={value}>
      <AuthBridge />
      {children}
    </AppContext.Provider>
  );
}

export function useApp(): AppContextValue {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error('useApp must be used inside AppProvider');
  return ctx;
}

export { batchMap, schemeMap };

/**
 * Keeps the application store aligned with the authenticated session: the signed-in user,
 * the active role and, for students, the batch used by Ask RuleTime and the Eligibility Checker.
 */
function AuthBridge() {
  const { user } = useAuth();
  const { actions } = useApp();
  const key = user ? `${user.id}|${user.role}|${user.updatedAt}|${user.name}|${user.department}|${user.batchId ?? ''}|${user.avatar ?? ''}` : '';
  const last = useRef('');

  useEffect(() => {
    if (key === last.current) return;
    last.current = key;
    actions.setAuthUser(user);
    if (user) {
      actions.setRoleSilently(user.role);
      const batch = user.batchId ? batchMap[user.batchId] : undefined;
      if (batch) actions.updateProfile({ batchId: batch.id, semester: batch.currentSemester });
    }
    // The key encodes every field that matters, so the effect runs only when the session changes.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key]);

  return null;
}
