import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useConversationList, useCreateConversation, useUserSearch } from '../../hooks/useConversations';
import type { ConversationPreview } from '../../hooks/useConversations';

// ─── Helpers ─────────────────────────────────────────────────────────────────

function formatTime(iso: string): string {
  const d = new Date(iso);
  const now = new Date();
  const isToday = d.toDateString() === now.toDateString();
  if (isToday) return d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  const diff = (now.getTime() - d.getTime()) / 86400000;
  if (diff < 7) return d.toLocaleDateString([], { weekday: 'short' });
  return d.toLocaleDateString([], { month: 'short', day: 'numeric' });
}

function Avatar({ name, url, size = 40 }: { name: string; url?: string | null; size?: number }): React.ReactElement {
  const initials = (name[0] ?? '?').toUpperCase();
  if (url) return <img src={url} alt={name} style={{ width: size, height: size, borderRadius: '50%', objectFit: 'cover', flexShrink: 0 }} />;
  const hue = [...name].reduce((acc, c) => acc + c.charCodeAt(0), 0) % 360;
  return (
    <div style={{
      width: size, height: size, borderRadius: '50%', flexShrink: 0,
      background: `hsl(${hue},55%,52%)`, display: 'flex', alignItems: 'center', justifyContent: 'center',
      color: '#fff', fontWeight: 700, fontSize: size * 0.38,
    }}>
      {initials}
    </div>
  );
}

// ─── New-chat dialog ──────────────────────────────────────────────────────────

function NewChatDialog({ onClose, onSelect }: { onClose: () => void; onSelect: (id: string) => void }): React.ReactElement {
  const [q, setQ] = useState('');
  const { data: results = [], isFetching } = useUserSearch(q);
  const { mutate: createConversation, isPending } = useCreateConversation();

  const handleSelect = (userId: string): void => {
    createConversation(userId, {
      onSuccess: (data) => { onSelect(data.id); onClose(); },
    });
  };

  return (
    <div style={{ position: 'fixed', inset: 0, zIndex: 50, display: 'flex', alignItems: 'center', justifyContent: 'center', background: 'rgba(0,0,0,0.4)' }} onClick={onClose}>
      <div style={{ background: 'var(--surface-0)', borderRadius: 'var(--radius-md)', width: 360, maxHeight: 480, display: 'flex', flexDirection: 'column', overflow: 'hidden', boxShadow: 'var(--shadow-lg)' }} onClick={(e) => e.stopPropagation()}>
        <div style={{ padding: 'var(--space-4)', borderBottom: '1px solid var(--border)' }}>
          <h2 style={{ fontSize: 'var(--font-size-base)', fontWeight: 700, color: 'var(--text-primary)', margin: '0 0 var(--space-3)' }}>New Message</h2>
          <input
            id="new-chat-search"
            autoFocus
            placeholder="Search by username…"
            value={q}
            onChange={(e) => setQ(e.target.value)}
            style={{ width: '100%', padding: '10px var(--space-3)', background: 'var(--bg-message-input)', border: '1.5px solid var(--border)', borderRadius: 'var(--radius-md)', color: 'var(--text-primary)' }}
          />
        </div>
        <div style={{ flex: 1, overflowY: 'auto' }}>
          {isFetching && <p style={{ padding: 'var(--space-4)', color: 'var(--text-muted)', fontSize: 'var(--font-size-sm)' }}>Searching…</p>}
          {!isFetching && q.length >= 2 && results.length === 0 && (
            <p style={{ padding: 'var(--space-4)', color: 'var(--text-muted)', fontSize: 'var(--font-size-sm)' }}>No users found</p>
          )}
          {results.map((u) => (
            <button key={u.id} id={`new-chat-user-${u.id}`} disabled={isPending}
              onClick={() => handleSelect(u.id)}
              style={{ width: '100%', display: 'flex', alignItems: 'center', gap: 'var(--space-3)', padding: 'var(--space-3) var(--space-4)', background: 'none', border: 'none', cursor: 'pointer', textAlign: 'left' }}
              onMouseEnter={(e) => (e.currentTarget.style.background = 'var(--surface-1)')}
              onMouseLeave={(e) => (e.currentTarget.style.background = 'none')}
            >
              <Avatar name={u.displayName} url={u.avatarUrl} size={40} />
              <div>
                <p style={{ fontWeight: 600, color: 'var(--text-primary)', fontSize: 'var(--font-size-sm)', margin: 0 }}>{u.displayName}</p>
                <p style={{ color: 'var(--text-muted)', fontSize: 'var(--font-size-xs)', margin: 0 }}>@{u.username}</p>
              </div>
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}

// ─── Conversation Item ────────────────────────────────────────────────────────

function ConversationItem({ conv, isActive, onClick }: { conv: ConversationPreview; isActive: boolean; onClick: () => void }): React.ReactElement {
  const name = conv.name ?? conv.otherMember?.displayName ?? 'Unknown';
  const avatarUrl = conv.avatarUrl ?? conv.otherMember?.avatarUrl;
  const lastContent = conv.lastMessage?.content;
  const preview = lastContent ? (lastContent.length > 45 ? lastContent.slice(0, 45) + '…' : lastContent) : conv.lastMessage ? '📎 Attachment' : 'No messages yet';
  const ts = conv.lastMessage?.createdAt ?? conv.updatedAt;

  return (
    <button
      id={`conv-item-${conv.id}`}
      onClick={onClick}
      style={{
        width: '100%', display: 'flex', alignItems: 'center', gap: 'var(--space-3)',
        padding: 'var(--space-3) var(--space-4)', background: isActive ? 'var(--accent-light)' : 'transparent',
        border: 'none', cursor: 'pointer', textAlign: 'left', transition: 'background var(--transition-fast)',
        borderLeft: isActive ? '3px solid var(--accent)' : '3px solid transparent',
      }}
      onMouseEnter={(e) => { if (!isActive) e.currentTarget.style.background = 'var(--surface-1)'; }}
      onMouseLeave={(e) => { if (!isActive) e.currentTarget.style.background = 'transparent'; }}
    >
      <Avatar name={name} url={avatarUrl} size={46} />
      <div style={{ flex: 1, minWidth: 0 }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', marginBottom: 2 }}>
          <span style={{ fontWeight: 600, color: 'var(--text-primary)', fontSize: 'var(--font-size-sm)', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', maxWidth: '65%' }}>{name}</span>
          <span style={{ fontSize: 'var(--font-size-xs)', color: 'var(--text-muted)', flexShrink: 0 }}>{formatTime(ts)}</span>
        </div>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <span style={{ fontSize: 'var(--font-size-xs)', color: 'var(--text-muted)', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', maxWidth: '80%' }}>{preview}</span>
          {conv.unreadCount > 0 && (
            <span style={{ background: 'var(--accent)', color: '#fff', fontSize: 10, fontWeight: 700, borderRadius: 'var(--radius-full)', padding: '1px 6px', minWidth: 18, textAlign: 'center', flexShrink: 0 }}>
              {conv.unreadCount > 99 ? '99+' : conv.unreadCount}
            </span>
          )}
        </div>
      </div>
    </button>
  );
}

// ─── Main Component ───────────────────────────────────────────────────────────

interface ConversationListProps {
  activeId?: string;
  onSelect: (id: string) => void;
}

export default function ConversationList({ activeId, onSelect }: ConversationListProps): React.ReactElement {
  const { data: conversations = [], isLoading } = useConversationList();
  const [showNewChat, setShowNewChat] = useState(false);
  const [showCreateGroup, setShowCreateGroup] = useState(false);
  const navigate = useNavigate();

  // Lazy import for CreateGroupDialog
  const CreateGroupDialog = React.lazy(() => import('./CreateGroupDialog'));

  return (
    <div style={{ display: 'flex', flexDirection: 'column', height: '100%' }}>
      {/* Search + action buttons */}
      <div style={{ padding: 'var(--space-3) var(--space-4)', display: 'flex', gap: 'var(--space-2)' }}>
        <button
          id="new-chat-btn"
          onClick={() => setShowNewChat(true)}
          style={{
            flex: 1, display: 'flex', alignItems: 'center', gap: 'var(--space-2)',
            padding: '9px var(--space-3)', background: 'var(--bg-message-input)',
            border: '1px solid var(--border)', borderRadius: 'var(--radius-full)',
            color: 'var(--text-muted)', fontSize: 'var(--font-size-sm)', cursor: 'pointer',
          }}
        >
          <span>🔍</span> <span>Search or start new chat</span>
        </button>
        <button
          id="new-group-btn"
          onClick={() => setShowCreateGroup(true)}
          title="Create group"
          style={{
            padding: '9px 12px', background: 'var(--bg-message-input)',
            border: '1px solid var(--border)', borderRadius: 'var(--radius-full)',
            color: 'var(--text-muted)', fontSize: 16, cursor: 'pointer',
            transition: 'color var(--transition-fast)',
          }}
          onMouseEnter={(e) => (e.currentTarget.style.color = 'var(--accent)')}
          onMouseLeave={(e) => (e.currentTarget.style.color = 'var(--text-muted)')}
        >👥</button>
      </div>

      {/* Conversation list */}
      <div style={{ flex: 1, overflowY: 'auto' }}>
        {isLoading && (
          [...Array(5)].map((_, i) => (
            <div key={i} style={{ display: 'flex', gap: 'var(--space-3)', padding: 'var(--space-3) var(--space-4)', alignItems: 'center' }}>
              <div style={{ width: 46, height: 46, borderRadius: '50%', background: 'var(--surface-2)', animation: 'pulse 2s ease infinite', flexShrink: 0 }} />
              <div style={{ flex: 1 }}>
                <div style={{ height: 12, background: 'var(--surface-2)', borderRadius: 4, marginBottom: 6, width: '60%', animation: 'pulse 2s ease infinite' }} />
                <div style={{ height: 10, background: 'var(--surface-2)', borderRadius: 4, width: '80%', animation: 'pulse 2s ease infinite' }} />
              </div>
            </div>
          ))
        )}

        {!isLoading && conversations.length === 0 && (
          <div style={{ textAlign: 'center', padding: 'var(--space-6)', color: 'var(--text-muted)' }}>
            <p style={{ fontSize: 32, marginBottom: 'var(--space-2)' }}>💬</p>
            <p style={{ fontSize: 'var(--font-size-sm)' }}>No conversations yet</p>
            <p style={{ fontSize: 'var(--font-size-xs)', marginTop: 4 }}>Click above to start a chat</p>
          </div>
        )}

        {conversations.map((conv) => (
          <ConversationItem
            key={conv.id}
            conv={conv}
            isActive={conv.id === activeId}
            onClick={() => { onSelect(conv.id); navigate(`/chat/${conv.id}`); }}
          />
        ))}
      </div>

      {showNewChat && (
        <NewChatDialog
          onClose={() => setShowNewChat(false)}
          onSelect={(id) => { navigate(`/chat/${id}`); }}
        />
      )}

      {showCreateGroup && (
        <React.Suspense fallback={null}>
          <CreateGroupDialog onClose={() => setShowCreateGroup(false)} />
        </React.Suspense>
      )}
    </div>
  );
}
