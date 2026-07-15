import React from 'react';

const QUICK_EMOJIS = ['👍', '❤️', '😂', '😮', '😢', '🔥'];

interface ReactionPickerProps {
  onSelect: (emoji: string) => void;
}

export default function ReactionPicker({ onSelect }: ReactionPickerProps): React.ReactElement {
  return (
    <div style={{
      display: 'flex', gap: 2, padding: '4px 6px',
      background: 'var(--surface-0)', border: '1px solid var(--border)',
      borderRadius: 'var(--radius-full)', boxShadow: 'var(--shadow-md)',
      animation: 'fadeIn 120ms ease',
    }}>
      {QUICK_EMOJIS.map((emoji) => (
        <button
          key={emoji}
          onClick={() => onSelect(emoji)}
          style={{
            fontSize: 18, lineHeight: 1, padding: 5,
            borderRadius: 'var(--radius-sm)', cursor: 'pointer',
            transition: 'transform var(--transition-fast), background var(--transition-fast)',
            background: 'none', border: 'none',
          }}
          onMouseEnter={(e) => { e.currentTarget.style.transform = 'scale(1.3)'; e.currentTarget.style.background = 'var(--surface-1)'; }}
          onMouseLeave={(e) => { e.currentTarget.style.transform = 'scale(1)'; e.currentTarget.style.background = 'none'; }}
        >
          {emoji}
        </button>
      ))}
    </div>
  );
}
