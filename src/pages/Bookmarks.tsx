import { useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Bookmark, ExternalLink, Trash2 } from 'lucide-react';
import { PageHeader } from '../components/common/Common';
import { Badge, Button, Card, CardBody, EmptyState, Tabs, Textarea } from '../components/ui/primitives';
import { formatDateTime } from '../lib/utils';
import { useApp } from '../store/store';
import type { BookmarkType } from '../types';

const TYPE_LABEL: Record<BookmarkType, string> = {
  document: 'Document',
  clause: 'Clause',
  conflict: 'Conflict',
  answer: 'Answer',
  comparison: 'Comparison',
};

export default function Bookmarks() {
  const { state, actions, clauseMap, conflictMap, docMap } = useApp();
  const navigate = useNavigate();
  const [type, setType] = useState<BookmarkType | 'all'>('all');
  const [editing, setEditing] = useState<string | null>(null);
  const [note, setNote] = useState('');

  const items = useMemo(() => state.bookmarks.filter((b) => type === 'all' || b.type === type), [state.bookmarks, type]);

  const resolveLink = (b: (typeof state.bookmarks)[number]): { to: string; available: boolean } => {
    if (b.type === 'document') return { to: `/library/${b.refId}`, available: docMap.has(b.refId) };
    if (b.type === 'clause') {
      const c = clauseMap.get(b.refId);
      return c ? { to: `/library/${c.docId}?clause=${encodeURIComponent(c.id)}&page=${c.page}`, available: true } : { to: '', available: false };
    }
    if (b.type === 'conflict') return { to: `/conflicts/${encodeURIComponent(b.refId)}`, available: conflictMap.has(b.refId) };
    if (b.type === 'answer') {
      const chat = state.chats.find((c) => c.messages.some((m) => m.answer?.id === b.refId));
      return { to: '/ask', available: Boolean(chat), chatId: chat?.id } as { to: string; available: boolean };
    }
    return { to: '/compare', available: true };
  };

  return (
    <div>
      <PageHeader
        title="Bookmarks"
        icon={Bookmark}
        description="Saved documents, clauses, conflicts and answers. Bookmarks are stored in this browser."
        actions={
          <Button variant="secondary" size="sm" onClick={() => navigate('/library')}>
            Browse library
          </Button>
        }
      />

      <div className="mb-4">
        <Tabs
          tabs={[
            { id: 'all', label: 'All', count: state.bookmarks.length },
            ...(['document', 'clause', 'conflict', 'answer'] as BookmarkType[]).map((t) => ({
              id: t,
              label: TYPE_LABEL[t],
              count: state.bookmarks.filter((b) => b.type === t).length,
            })),
          ]}
          value={type}
          onChange={(v) => setType(v as BookmarkType | 'all')}
        />
      </div>

      {items.length === 0 ? (
        <Card>
          <EmptyState icon={Bookmark} title="No bookmarks yet" description="Use the bookmark button on a document, clause, conflict or answer to save it here." />
        </Card>
      ) : (
        <div className="grid gap-3 md:grid-cols-2">
          {items.map((b) => {
            const link = resolveLink(b);
            return (
              <Card key={b.id}>
                <CardBody className="space-y-2">
                  <div className="flex items-center gap-2">
                    <Badge tone="indigo">{TYPE_LABEL[b.type]}</Badge>
                    <span className="text-[11px] text-slate-400">{formatDateTime(b.createdAt)}</span>
                    <div className="ml-auto flex items-center gap-1">
                      {link.available ? (
                        <Link
                          to={link.to}
                          onClick={() => {
                            const chatId = (link as { chatId?: string }).chatId;
                            if (chatId) actions.setActiveChat(chatId);
                          }}
                          className="btn btn-ghost h-7 w-7 p-0"
                          aria-label={`Open ${b.label}`}
                        >
                          <ExternalLink className="h-3.5 w-3.5" />
                        </Link>
                      ) : (
                        <Badge tone="slate">no longer available</Badge>
                      )}
                      <button onClick={() => actions.removeBookmark(b.id)} className="btn btn-ghost h-7 w-7 p-0 text-slate-400 hover:text-red-600" aria-label={`Remove bookmark ${b.label}`}>
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>
                  <p className="text-sm font-medium text-slate-800 dark:text-slate-100">{b.label}</p>
                  {b.sublabel && <p className="text-[11px] text-slate-500 dark:text-slate-400">{b.sublabel}</p>}
                  {editing === b.id ? (
                    <div className="space-y-2">
                      <Textarea value={note} onChange={(e) => setNote(e.target.value)} placeholder="Add a note" />
                      <div className="flex gap-2">
                        <Button
                          variant="primary"
                          size="xs"
                          onClick={() => {
                            actions.updateBookmarkNote(b.id, note.trim());
                            setEditing(null);
                          }}
                        >
                          Save
                        </Button>
                        <Button variant="ghost" size="xs" onClick={() => setEditing(null)}>
                          Cancel
                        </Button>
                      </div>
                    </div>
                  ) : (
                    <button
                      onClick={() => {
                        setEditing(b.id);
                        setNote(b.note ?? '');
                      }}
                      className="block w-full rounded-md bg-slate-50 px-2.5 py-2 text-left text-xs text-slate-600 hover:bg-slate-100 dark:bg-slate-800/50 dark:text-slate-300 dark:hover:bg-slate-800"
                    >
                      {b.note || 'Add a note…'}
                    </button>
                  )}
                </CardBody>
              </Card>
            );
          })}
        </div>
      )}
    </div>
  );
}
