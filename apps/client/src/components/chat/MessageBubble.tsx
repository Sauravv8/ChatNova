import React, { useState, useRef } from 'react';
import type { ChatMessage } from '../../hooks/useMessages';
import { useAuthStore } from '../../store/authStore';
import type { ReactionSummary } from '@chatsphere/shared';
import ReactionBar from './ReactionBar';
import ReactionPicker from './ReactionPicker';
import MediaRenderer from './MediaRenderer';
import type { Attachment } from './MediaRenderer';
import DOMPurify from 'dompurify';

// ─── Read receipt icon ────────────────────────────────────────────────────────

function ReadReceipt({ msg }: { msg: ChatMessage }): React.ReactElement | null {
  if (msg.readAt) {
    return <span title="Read" style={{ color: '#53bdeb', fontSize: 13 }}>✓✓</span>;
  }
  if (msg.deliveredAt) {
    return <span title="Delivered" style={{ color: 'var(--text-muted)', fontSize: 13 }}>✓✓</span>;
  }
  return <span title="Sent" style={{ color: 'var(--text-muted)', fontSize: 13 }}>✓</span>;
}

// ─── Action menu ──────────────────────────────────────────────────────────────

function ActionMenu({
  isMine,
  position,
  onEdit,
  onDelete,
  onReply,
  onClose,
}: {
  isMine: boolean;
  position: { x: number; y: number };
  onEdit: () => void;
  onDelete: () => void;
  onReply: () => void;
  onClose: () => void;
}): React.ReactElement {
  const actions = [
    { label: '↩ Reply', action: onReply },
    ...(isMine ? [{ label: '✏️ Edit', action: onEdit }, { label: '🗑 Delete', action: onDelete }] : []),
  ];

  return (
    <>
      <div style={{ position: 'fixed', inset: 0, zIndex: 99 }} onClick={onClose} />
      <div style={{
        position: 'fixed', left: position.x, top: position.y, zIndex: 100,
        background: 'var(--surface-0)', border: '1px solid var(--border)', borderRadius: 'var(--radius-md)',
        boxShadow: 'var(--shadow-md)', minWidth: 130, overflow: 'hidden',
      }}>
        {actions.map((a) => (
          <button key={a.label}
            onClick={() => { a.action(); onClose(); }}
            style={{ display: 'block', width: '100%', padding: '9px var(--space-3)', fontSize: 'var(--font-size-sm)', color: 'var(--text-primary)', textAlign: 'left', transition: 'background var(--transition-fast)', background: 'none', border: 'none', cursor: 'pointer' }}
            onMouseEnter={(e) => (e.currentTarget.style.background = 'var(--surface-1)')}
            onMouseLeave={(e) => (e.currentTarget.style.background = 'none')}
          >
            {a.label}
          </button>
        ))}
      </div>
    </>
  );
}

// ─── Main bubble ──────────────────────────────────────────────────────────────

interface MessageBubbleProps {
  message: ChatMessage;
  previousMessage?: ChatMessage;
  onEdit: (id: string, content: string) => void;
  onDelete: (id: string) => void;
  onReply: (msg: ChatMessage) => void;
  reactions?: ReactionSummary[];
  onReact?: (messageId: string, emoji: string) => void;
  attachments?: Attachment[];
}

export default function MessageBubble({ message, previousMessage, onEdit, onDelete, onReply, reactions = [], onReact, attachments = [] }: MessageBubbleProps): React.ReactElement {
  const currentUserId = useAuthStore((s) => s.user?.id);
  const isMine = message.senderId === currentUserId;
  const [menu, setMenu] = useState<{ x: number; y: number } | null>(null);
  const [editMode, setEditMode] = useState(false);
  const [editContent, setEditContent] = useState(message.content ?? '');
  const [showReactionPicker, setShowReactionPicker] = useState(false);
  const editRef = useRef<HTMLTextAreaElement>(null);

  const isDeleted = !!message.deletedAt;
  const showSenderLabel = !isMine && message.sender.displayName !== previousMessage?.sender.displayName;

  const handleContextMenu = (e: React.MouseEvent): void => {
    if (isDeleted) return;
    e.preventDefault();
    setMenu({ x: Math.min(e.clientX, window.innerWidth - 150), y: Math.min(e.clientY, window.innerHeight - 120) });
  };

  const submitEdit = (): void => {
    if (editContent.trim() && editContent.trim() !== message.content) onEdit(message.id, editContent.trim());
    setEditMode(false);
  };

  const bubbleBase: React.CSSProperties = {
    maxWidth: '65%', padding: '7px var(--space-3)', borderRadius: 12,
    fontSize: 'var(--font-size-sm)', lineHeight: 1.5, wordBreak: 'break-word',
    position: 'relative', boxShadow: '0 1px 2px rgba(0,0,0,0.08)',
  };

  const mineBubble: React.CSSProperties = {
    ...bubbleBase,
    background: 'var(--bubble-me)', color: 'var(--bubble-me-text)',
    borderTopRightRadius: 4, alignSelf: 'flex-end',
  };

  const theirBubble: React.CSSProperties = {
    ...bubbleBase,
    background: 'var(--bubble-them)', color: 'var(--bubble-them-text)',
    border: '1px solid var(--bubble-them-border)', borderTopLeftRadius: 4, alignSelf: 'flex-start',
  };

  return (
    <div
      style={{ display: 'flex', flexDirection: 'column', alignItems: isMine ? 'flex-end' : 'flex-start', marginBottom: 2, padding: '1px var(--space-4)', animation: 'fadeIn 150ms ease', position: 'relative' }}
      onMouseEnter={() => !isDeleted && setShowReactionPicker(true)}
      onMouseLeave={() => setShowReactionPicker(false)}
    >
      {showSenderLabel && (
        <span style={{ fontSize: 'var(--font-size-xs)', color: 'var(--accent)', fontWeight: 600, marginBottom: 2, marginLeft: 4 }}>
          {message.sender.displayName}
        </span>
      )}

      <div style={isMine ? mineBubble : theirBubble} onContextMenu={handleContextMenu}>
        {isDeleted ? (
          <em style={{ opacity: 0.6 }}>This message was deleted</em>
        ) : editMode ? (
          <div>
            <textarea
              ref={editRef}
              value={editContent}
              onChange={(e) => setEditContent(e.target.value)}
              onKeyDown={(e) => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); submitEdit(); } if (e.key === 'Escape') setEditMode(false); }}
              autoFocus
              rows={2}
              style={{ width: '100%', resize: 'none', background: 'rgba(255,255,255,0.15)', border: '1px solid rgba(255,255,255,0.3)', borderRadius: 6, padding: '4px 6px', color: 'inherit', fontSize: 'inherit', fontFamily: 'inherit' }}
            />
            <div style={{ display: 'flex', gap: 6, marginTop: 4, justifyContent: 'flex-end' }}>
              <button onClick={() => setEditMode(false)} style={{ fontSize: 11, opacity: 0.7, cursor: 'pointer', color: 'inherit', background: 'none', border: 'none' }}>Cancel</button>
              <button onClick={submitEdit} style={{ fontSize: 11, fontWeight: 700, cursor: 'pointer', color: 'inherit', background: 'none', border: 'none' }}>Save</button>
            </div>
          </div>
        ) : (
          <>
            {/* Media content for non-text messages */}
            {message.type !== 'TEXT' && (
              <MediaRenderer type={message.type} attachments={attachments} content={message.content} />
            )}
            {/* Text content — sanitized with DOMPurify */}
            {message.type === 'TEXT' && message.content && (
              <span dangerouslySetInnerHTML={{ __html: DOMPurify.sanitize(message.content, { ALLOWED_TAGS: [], ALLOWED_ATTR: [] }) }} />
            )}
          </>
        )}

        {/* Timestamp + receipt */}
        <div style={{ display: 'flex', alignItems: 'center', gap: 3, justifyContent: 'flex-end', marginTop: 3 }}>
          {message.isEdited && !isDeleted && (
            <span style={{ fontSize: 10, opacity: 0.65 }}>edited</span>
          )}
          <span style={{ fontSize: 10, opacity: 0.65 }}>
            {new Date(message.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
          </span>
          {isMine && !isDeleted && <ReadReceipt msg={message} />}
        </div>
      </div>

      {/* Reaction picker on hover */}
      {showReactionPicker && onReact && (
        <div style={{ position: 'absolute', [isMine ? 'right' : 'left']: 'var(--space-4)', top: -8, zIndex: 10 }}>
          <ReactionPicker onSelect={(emoji) => { onReact(message.id, emoji); setShowReactionPicker(false); }} />
        </div>
      )}

      {/* Reactions beneath bubble */}
      {reactions.length > 0 && onReact && (
        <ReactionBar reactions={reactions} onToggle={(emoji) => onReact(message.id, emoji)} />
      )}

      {menu && (
        <ActionMenu
          isMine={isMine}
          position={menu}
          onClose={() => setMenu(null)}
          onReply={() => onReply(message)}
          onEdit={() => { setEditMode(true); setEditContent(message.content ?? ''); }}
          onDelete={() => onDelete(message.id)}
        />
      )}
    </div>
  );
}
