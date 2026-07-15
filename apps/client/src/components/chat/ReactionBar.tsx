import React from 'react';
import { useAuthStore } from '../../store/authStore';
import type { ReactionSummary } from '@chatsphere/shared';

interface ReactionBarProps {
  reactions: ReactionSummary[];
  onToggle: (emoji: string) => void;
}

export default function ReactionBar({ reactions, onToggle }: ReactionBarProps): React.ReactElement | null {
  const currentUserId = useAuthStore((s) => s.user?.id);
  if (reactions.length === 0) return null;

  return (
    <div style={{ display: 'flex', flexWrap: 'wrap', gap: 3, marginTop: 3, padding: '0 2px' }}>
      {reactions.map((r) => {
        const isMine = currentUserId ? r.userIds.includes(currentUserId) : false;
        return (
          <button
            key={r.emoji}
            onClick={() => onToggle(r.emoji)}
            style={{
              display: 'inline-flex', alignItems: 'center', gap: 3,
              padding: '2px 7px', borderRadius: 'var(--radius-full)',
              fontSize: 13, lineHeight: 1.4,
              background: isMine ? 'var(--accent-light)' : 'var(--surface-1)',
              border: isMine ? '1px solid var(--accent)' : '1px solid var(--border)',
              cursor: 'pointer',
              transition: 'all var(--transition-fast)',
            }}
            onMouseEnter={(e) => (e.currentTarget.style.transform = 'scale(1.1)')}
            onMouseLeave={(e) => (e.currentTarget.style.transform = 'scale(1)')}
            title={`${r.count} ${r.count === 1 ? 'reaction' : 'reactions'}`}
          >
            <span>{r.emoji}</span>
            <span style={{ fontSize: 11, fontWeight: 600, color: isMine ? 'var(--accent)' : 'var(--text-muted)' }}>{r.count}</span>
          </button>
        );
      })}
    </div>
  );
}
