import React, { useRef, useEffect, useCallback, useState } from 'react';
import type { ChatMessage } from '../../hooks/useMessages';
import type { ReactionSummary } from '@chatsphere/shared';
import MessageBubble from './MessageBubble';

interface ChatWindowProps {
  messages: ChatMessage[];
  isLoading: boolean;
  hasMore: boolean;
  onLoadMore: () => void;
  onEdit: (id: string, content: string) => void;
  onDelete: (id: string) => void;
  onReply: (msg: ChatMessage) => void;
  onRead: (id: string) => void;
  typingUsers: { userId: string; displayName: string }[];
  reactionsMap?: Record<string, ReactionSummary[]>;
  onReact?: (messageId: string, emoji: string) => void;
}

// ─── Date separator ────────────────────────────────────────────────────────────
function DateSeparator({ date }: { date: string }): React.ReactElement {
  const d = new Date(date);
  const now = new Date();
  const isToday = d.toDateString() === now.toDateString();
  const yesterday = new Date(now); yesterday.setDate(now.getDate() - 1);
  const isYesterday = d.toDateString() === yesterday.toDateString();
  const label = isToday ? 'Today' : isYesterday ? 'Yesterday' : d.toLocaleDateString([], { weekday: 'long', month: 'short', day: 'numeric' });

  return (
    <div style={{ display: 'flex', alignItems: 'center', gap: 'var(--space-3)', padding: 'var(--space-2) var(--space-4)', margin: '4px 0' }}>
      <div style={{ flex: 1, height: 1, background: 'var(--border)' }} />
      <span style={{ fontSize: 'var(--font-size-xs)', color: 'var(--text-muted)', background: 'var(--bg-chat)', padding: '2px 10px', borderRadius: 'var(--radius-full)', border: '1px solid var(--border)', whiteSpace: 'nowrap' }}>
        {label}
      </span>
      <div style={{ flex: 1, height: 1, background: 'var(--border)' }} />
    </div>
  );
}

// ─── Typing indicator ─────────────────────────────────────────────────────────
function TypingIndicator({ users }: { users: { displayName: string }[] }): React.ReactElement | null {
  if (users.length === 0) return null;
  const names = users.length === 1
    ? users[0]!.displayName
    : users.length === 2
    ? `${users[0]!.displayName} and ${users[1]!.displayName}`
    : `${users[0]!.displayName} and ${users.length - 1} others`;

  return (
    <div style={{ padding: '4px var(--space-4) var(--space-2)', display: 'flex', alignItems: 'center', gap: 'var(--space-2)' }}>
      <div style={{ display: 'flex', gap: 3 }}>
        {[0, 1, 2].map((i) => (
          <span key={i} style={{ width: 6, height: 6, borderRadius: '50%', background: 'var(--text-muted)', display: 'inline-block', animation: `bounce 1.2s ${i * 0.2}s ease infinite` }} />
        ))}
      </div>
      <span style={{ fontSize: 'var(--font-size-xs)', color: 'var(--text-muted)', fontStyle: 'italic' }}>
        {names} {users.length === 1 ? 'is' : 'are'} typing…
      </span>
    </div>
  );
}

// ─── Main ─────────────────────────────────────────────────────────────────────
export default function ChatWindow({ messages, isLoading, hasMore, onLoadMore, onEdit, onDelete, onReply, onRead, typingUsers, reactionsMap = {}, onReact }: ChatWindowProps): React.ReactElement {
  const bottomRef = useRef<HTMLDivElement>(null);
  const containerRef = useRef<HTMLDivElement>(null);
  const [autoScroll, setAutoScroll] = useState(true);

  // Auto-scroll on new messages if near bottom
  useEffect(() => {
    if (autoScroll && bottomRef.current) {
      bottomRef.current.scrollIntoView({ behavior: 'smooth' });
    }
  }, [messages.length, autoScroll]);

  const handleScroll = useCallback((): void => {
    const el = containerRef.current;
    if (!el) return;
    const nearBottom = el.scrollHeight - el.scrollTop - el.clientHeight < 120;
    setAutoScroll(nearBottom);

    // Load more when scrolled to top
    if (el.scrollTop < 80 && hasMore && !isLoading) {
      onLoadMore();
    }
  }, [hasMore, isLoading, onLoadMore]);

  // Intersection observer for read receipts on last message
  useEffect(() => {
    const last = messages[messages.length - 1];
    if (!last) return;
    const observer = new IntersectionObserver(([entry]) => {
      if (entry?.isIntersecting && !last.readAt) onRead(last.id);
    }, { threshold: 0.5 });
    if (bottomRef.current) observer.observe(bottomRef.current);
    return () => observer.disconnect();
  }, [messages, onRead]);

  if (isLoading && messages.length === 0) {
    return (
      <div style={{ flex: 1, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
        <div style={{ width: 32, height: 32, borderRadius: '50%', border: '3px solid var(--accent-light)', borderTopColor: 'var(--accent)', animation: 'spin 0.8s linear infinite' }} />
      </div>
    );
  }

  // Group messages by date for separators
  const grouped: { date: string; messages: ChatMessage[] }[] = [];
  for (const msg of messages) {
    const day = new Date(msg.createdAt).toDateString();
    const last = grouped[grouped.length - 1];
    if (!last || last.date !== day) grouped.push({ date: day, messages: [msg] });
    else last.messages.push(msg);
  }

  return (
    <div
      ref={containerRef}
      onScroll={handleScroll}
      style={{ flex: 1, overflowY: 'auto', display: 'flex', flexDirection: 'column', background: 'var(--bg-chat)', scrollBehavior: 'smooth' }}
    >
      {/* Load more trigger */}
      {hasMore && (
        <div style={{ textAlign: 'center', padding: 'var(--space-3)' }}>
          <button
            onClick={onLoadMore}
            disabled={isLoading}
            style={{ fontSize: 'var(--font-size-xs)', color: 'var(--text-muted)', background: 'var(--surface-1)', border: '1px solid var(--border)', borderRadius: 'var(--radius-full)', padding: '4px 12px', cursor: 'pointer' }}
          >
            {isLoading ? 'Loading…' : '↑ Load older messages'}
          </button>
        </div>
      )}

      <div style={{ flex: 1 }} />

      {grouped.map((group) => (
        <React.Fragment key={group.date}>
          <DateSeparator date={group.messages[0]!.createdAt} />
          {group.messages.map((msg, i) => (
            <MessageBubble
              key={msg.id}
              message={msg}
              previousMessage={i > 0 ? group.messages[i - 1] : undefined}
              onEdit={onEdit}
              onDelete={onDelete}
              onReply={onReply}
              reactions={reactionsMap[msg.id] ?? []}
              onReact={onReact}
            />
          ))}
        </React.Fragment>
      ))}

      <TypingIndicator users={typingUsers} />
      <div ref={bottomRef} />

      <style>{`
        @keyframes bounce { 0%,60%,100% { transform: translateY(0); } 30% { transform: translateY(-5px); } }
        @keyframes spin { to { transform: rotate(360deg); } }
        @keyframes fadeIn { from { opacity:0; transform: translateY(4px); } to { opacity:1; transform: translateY(0); } }
      `}</style>
    </div>
  );
}
