import React, { useState, useRef, useCallback, useEffect } from 'react';
import type { ChatMessage } from '../../hooks/useMessages';

interface ComposerProps {
  onSend: (content: string, replyToId?: string) => void;
  onTypingStart: () => void;
  onTypingStop: () => void;
  replyTo?: ChatMessage | null;
  onCancelReply: () => void;
  disabled?: boolean;
}

const EMOJI_GRID = ['😀','😂','😍','🥰','😎','🤔','😢','😡','👍','👎','❤️','🔥','✅','🎉','💯','🙏','😭','🤣','🥲','😅','🤩','😤','🫡','💪','🎊','✨','🌟','💫','🎶','👏'];

export default function Composer({ onSend, onTypingStart, onTypingStop, replyTo, onCancelReply, disabled }: ComposerProps): React.ReactElement {
  const [text, setText] = useState('');
  const [showEmoji, setShowEmoji] = useState(false);
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const typingTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const isTypingRef = useRef(false);

  // Auto-resize textarea
  useEffect(() => {
    const ta = textareaRef.current;
    if (!ta) return;
    ta.style.height = 'auto';
    ta.style.height = Math.min(ta.scrollHeight, 120) + 'px';
  }, [text]);

  // Focus textarea when reply selected
  useEffect(() => {
    if (replyTo) textareaRef.current?.focus();
  }, [replyTo]);

  const handleChange = (e: React.ChangeEvent<HTMLTextAreaElement>): void => {
    setText(e.target.value);

    if (!isTypingRef.current) {
      isTypingRef.current = true;
      onTypingStart();
    }

    if (typingTimerRef.current) clearTimeout(typingTimerRef.current);
    typingTimerRef.current = setTimeout(() => {
      isTypingRef.current = false;
      onTypingStop();
    }, 2000);
  };

  const handleSend = useCallback((): void => {
    const trimmed = text.trim();
    if (!trimmed || disabled) return;
    onSend(trimmed, replyTo?.id);
    setText('');
    onCancelReply();
    if (typingTimerRef.current) clearTimeout(typingTimerRef.current);
    isTypingRef.current = false;
    onTypingStop();
  }, [text, disabled, onSend, replyTo, onCancelReply, onTypingStop]);

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>): void => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSend();
    }
  };

  const insertEmoji = (emoji: string): void => {
    setText((prev) => prev + emoji);
    setShowEmoji(false);
    textareaRef.current?.focus();
  };

  return (
    <div style={{ background: 'var(--bg-header)', borderTop: '1px solid var(--border)' }}>
      {/* Reply preview */}
      {replyTo && (
        <div style={{ display: 'flex', alignItems: 'center', gap: 'var(--space-2)', padding: '6px var(--space-4)', background: 'var(--accent-light)', borderLeft: '3px solid var(--accent)' }}>
          <div style={{ flex: 1, minWidth: 0 }}>
            <p style={{ fontSize: 'var(--font-size-xs)', color: 'var(--accent)', fontWeight: 600, margin: 0 }}>Replying to {replyTo.sender.displayName}</p>
            <p style={{ fontSize: 'var(--font-size-xs)', color: 'var(--text-muted)', margin: 0, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{replyTo.content ?? 'Attachment'}</p>
          </div>
          <button
            onClick={onCancelReply}
            style={{ color: 'var(--text-muted)', fontSize: 16, lineHeight: 1, background: 'none', border: 'none', cursor: 'pointer', padding: 4, flexShrink: 0 }}
            aria-label="Cancel reply"
          >✕</button>
        </div>
      )}

      {/* Main composer row */}
      <div style={{ display: 'flex', alignItems: 'flex-end', gap: 'var(--space-2)', padding: 'var(--space-2) var(--space-3)' }}>
        {/* Emoji button */}
        <div style={{ position: 'relative' }}>
          <button
            id="emoji-picker-btn"
            onClick={() => setShowEmoji((v) => !v)}
            aria-label="Emoji picker"
            style={{ fontSize: 22, lineHeight: 1, padding: 6, background: 'none', border: 'none', cursor: 'pointer', color: 'var(--text-muted)', borderRadius: 'var(--radius-sm)', transition: 'color var(--transition-fast)', flexShrink: 0 }}
            onMouseEnter={(e) => (e.currentTarget.style.color = 'var(--accent)')}
            onMouseLeave={(e) => (e.currentTarget.style.color = 'var(--text-muted)')}
          >😊</button>

          {showEmoji && (
            <>
              <div style={{ position: 'fixed', inset: 0, zIndex: 49 }} onClick={() => setShowEmoji(false)} />
              <div style={{ position: 'absolute', bottom: 44, left: 0, zIndex: 50, background: 'var(--surface-0)', border: '1px solid var(--border)', borderRadius: 'var(--radius-md)', boxShadow: 'var(--shadow-lg)', padding: 'var(--space-2)', width: 264 }}>
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(6, 1fr)', gap: 2 }}>
                  {EMOJI_GRID.map((emoji) => (
                    <button key={emoji} onClick={() => insertEmoji(emoji)}
                      style={{ fontSize: 22, padding: 6, borderRadius: 6, border: 'none', background: 'none', cursor: 'pointer', lineHeight: 1, transition: 'background var(--transition-fast)' }}
                      onMouseEnter={(e) => (e.currentTarget.style.background = 'var(--surface-1)')}
                      onMouseLeave={(e) => (e.currentTarget.style.background = 'none')}
                    >{emoji}</button>
                  ))}
                </div>
              </div>
            </>
          )}
        </div>

        {/* Textarea */}
        <div style={{ flex: 1, display: 'flex', alignItems: 'flex-end', background: 'var(--bg-message-input)', border: '1.5px solid var(--border)', borderRadius: 'var(--radius-full)', padding: '6px var(--space-3)', transition: 'border-color var(--transition-fast)' }}
          onFocus={(e) => (e.currentTarget.style.borderColor = 'var(--accent)')}
          onBlur={(e) => (e.currentTarget.style.borderColor = 'var(--border)')}
        >
          <textarea
            ref={textareaRef}
            id="message-input"
            value={text}
            onChange={handleChange}
            onKeyDown={handleKeyDown}
            placeholder="Type a message…"
            rows={1}
            disabled={disabled}
            aria-label="Message input"
            style={{ flex: 1, resize: 'none', background: 'transparent', border: 'none', outline: 'none', fontSize: 'var(--font-size-sm)', color: 'var(--text-primary)', lineHeight: 1.5, maxHeight: 120, overflowY: 'auto', fontFamily: 'inherit', padding: 0 }}
          />
        </div>

        {/* Send button */}
        <button
          id="send-message-btn"
          onClick={handleSend}
          disabled={!text.trim() || disabled}
          aria-label="Send message"
          style={{ width: 42, height: 42, borderRadius: '50%', background: text.trim() && !disabled ? 'var(--accent)' : 'var(--surface-2)', border: 'none', display: 'flex', alignItems: 'center', justifyContent: 'center', cursor: text.trim() && !disabled ? 'pointer' : 'not-allowed', transition: 'background var(--transition-fast)', flexShrink: 0 }}
        >
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none">
            <path d="M22 2L11 13" stroke={text.trim() && !disabled ? '#fff' : 'var(--text-muted)'} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
            <path d="M22 2L15 22L11 13L2 9L22 2Z" stroke={text.trim() && !disabled ? '#fff' : 'var(--text-muted)'} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
          </svg>
        </button>
      </div>
    </div>
  );
}
