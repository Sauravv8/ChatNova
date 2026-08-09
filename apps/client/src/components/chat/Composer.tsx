import React, { useState, useRef, useCallback, useEffect } from 'react';
import type { ChatMessage } from '../../hooks/useMessages';
import { useVoiceRecorder } from '../../hooks/useVoiceRecorder';
import { apiClient } from '../../lib/apiClient';

const GifPicker = React.lazy(() => import('./GifPicker'));

interface ComposerProps {
  onSend: (content: string, replyToId?: string) => void;
  onTypingStart: () => void;
  onTypingStop: () => void;
  replyTo?: ChatMessage | null;
  onCancelReply: () => void;
  disabled?: boolean;
  conversationId?: string;
  onFileSent?: () => void;
}

const EMOJI_GRID = ['😀','😂','😍','🥰','😎','🤔','😢','😡','👍','👎','❤️','🔥','✅','🎉','💯','🙏','😭','🤣','🥲','😅','🤩','😤','🫡','💪','🎊','✨','🌟','💫','🎶','👏'];

export default function Composer({ onSend, onTypingStart, onTypingStop, replyTo, onCancelReply, disabled, conversationId, onFileSent }: ComposerProps): React.ReactElement {
  const [text, setText] = useState('');
  const [showEmoji, setShowEmoji] = useState(false);
  const [showGif, setShowGif] = useState(false);
  const [uploading, setUploading] = useState(false);
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const typingTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const isTypingRef = useRef(false);

  const voice = useVoiceRecorder();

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
    if (!isTypingRef.current) { isTypingRef.current = true; onTypingStart(); }
    if (typingTimerRef.current) clearTimeout(typingTimerRef.current);
    typingTimerRef.current = setTimeout(() => { isTypingRef.current = false; onTypingStop(); }, 2000);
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
    if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); handleSend(); }
  };

  const insertEmoji = (emoji: string): void => {
    setText((prev) => prev + emoji);
    setShowEmoji(false);
    textareaRef.current?.focus();
  };

  // ─── File upload ──────────────────────────────────────────────────────────
  const handleFileSelect = async (e: React.ChangeEvent<HTMLInputElement>): Promise<void> => {
    const file = e.target.files?.[0];
    if (!file || !conversationId) return;
    setUploading(true);
    try {
      const formData = new FormData();
      formData.append('file', file);
      formData.append('conversationId', conversationId);
      await apiClient.post('/upload', formData, { headers: { 'Content-Type': 'multipart/form-data' } });
      onFileSent?.();
    } catch {
      /* error handled by API client */
    } finally {
      setUploading(false);
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
  };

  // ─── Voice note send ──────────────────────────────────────────────────────
  const sendVoiceNote = useCallback(async () => {
    if (!voice.audioBlob || !conversationId) return;
    setUploading(true);
    try {
      const formData = new FormData();
      formData.append('file', voice.audioBlob, `voice_${Date.now()}.webm`);
      formData.append('conversationId', conversationId);
      await apiClient.post('/upload', formData, { headers: { 'Content-Type': 'multipart/form-data' } });
      voice.reset();
      onFileSent?.();
    } catch {
      /* error handled */
    } finally {
      setUploading(false);
    }
  }, [voice, conversationId, onFileSent]);

  // ─── GIF send ─────────────────────────────────────────────────────────────
  const sendGif = useCallback((url: string) => {
    onSend(url, replyTo?.id);
    setShowGif(false);
    onCancelReply();
  }, [onSend, replyTo, onCancelReply]);

  // ─── Voice recording UI ───────────────────────────────────────────────────
  if (voice.isRecording) {
    return (
      <div style={{ background: 'var(--bg-header)', borderTop: '1px solid var(--border)', padding: 'var(--space-2) var(--space-3)', display: 'flex', alignItems: 'center', gap: 'var(--space-3)' }}>
        <button onClick={voice.cancel} style={{ fontSize: 18, color: '#ef4444', cursor: 'pointer', padding: 6 }}>✕</button>
        <div style={{ flex: 1, display: 'flex', alignItems: 'center', gap: 'var(--space-2)' }}>
          <span style={{ width: 10, height: 10, borderRadius: '50%', background: '#ef4444', animation: 'pulse 1.5s ease infinite' }} />
          <span style={{ fontSize: 'var(--font-size-sm)', color: 'var(--text-primary)', fontVariantNumeric: 'tabular-nums' }}>
            {Math.floor(voice.duration / 60)}:{(voice.duration % 60).toString().padStart(2, '0')}
          </span>
          <span style={{ fontSize: 'var(--font-size-xs)', color: 'var(--text-muted)' }}>Recording…</span>
        </div>
        <button onClick={voice.stop} style={{ width: 42, height: 42, borderRadius: '50%', background: 'var(--accent)', border: 'none', display: 'flex', alignItems: 'center', justifyContent: 'center', cursor: 'pointer', color: '#fff', fontSize: 18 }}>⏹</button>
      </div>
    );
  }

  // ─── Voice note preview (recorded, not sent) ──────────────────────────────
  if (voice.audioBlob) {
    return (
      <div style={{ background: 'var(--bg-header)', borderTop: '1px solid var(--border)', padding: 'var(--space-2) var(--space-3)', display: 'flex', alignItems: 'center', gap: 'var(--space-2)' }}>
        <button onClick={voice.reset} style={{ fontSize: 18, color: 'var(--text-muted)', cursor: 'pointer', padding: 6 }}>✕</button>
        <div style={{ flex: 1, display: 'flex', alignItems: 'center', gap: 'var(--space-2)' }}>
          <span style={{ fontSize: 'var(--font-size-sm)', color: 'var(--text-primary)' }}>🎤 Voice note ({voice.duration}s)</span>
        </div>
        <button
          onClick={() => void sendVoiceNote()}
          disabled={uploading}
          style={{ width: 42, height: 42, borderRadius: '50%', background: 'var(--accent)', border: 'none', display: 'flex', alignItems: 'center', justifyContent: 'center', cursor: uploading ? 'wait' : 'pointer', color: '#fff', fontSize: 16 }}
        >
          {uploading ? '…' : '➤'}
        </button>
      </div>
    );
  }

  return (
    <div style={{ background: 'var(--bg-header)', borderTop: '1px solid var(--border)' }}>
      {/* Reply preview */}
      {replyTo && (
        <div style={{ display: 'flex', alignItems: 'center', gap: 'var(--space-2)', padding: '6px var(--space-4)', background: 'var(--accent-light)', borderLeft: '3px solid var(--accent)' }}>
          <div style={{ flex: 1, minWidth: 0 }}>
            <p style={{ fontSize: 'var(--font-size-xs)', color: 'var(--accent)', fontWeight: 600, margin: 0 }}>Replying to {replyTo.sender.displayName}</p>
            <p style={{ fontSize: 'var(--font-size-xs)', color: 'var(--text-muted)', margin: 0, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{replyTo.content ?? 'Attachment'}</p>
          </div>
          <button onClick={onCancelReply} style={{ color: 'var(--text-muted)', fontSize: 16, lineHeight: 1, background: 'none', border: 'none', cursor: 'pointer', padding: 4, flexShrink: 0 }} aria-label="Cancel reply">✕</button>
        </div>
      )}

      {/* Upload progress */}
      {uploading && (
        <div style={{ padding: '4px var(--space-4)', display: 'flex', alignItems: 'center', gap: 'var(--space-2)' }}>
          <div style={{ width: 16, height: 16, borderRadius: '50%', border: '2px solid var(--accent-light)', borderTopColor: 'var(--accent)', animation: 'spin 0.8s linear infinite' }} />
          <span style={{ fontSize: 'var(--font-size-xs)', color: 'var(--text-muted)' }}>Uploading…</span>
        </div>
      )}

      {/* Main composer row */}
      <div style={{ display: 'flex', alignItems: 'flex-end', gap: 'var(--space-2)', padding: 'var(--space-2) var(--space-3)' }}>
        {/* File attach */}
        <input ref={fileInputRef} type="file" hidden onChange={(e) => void handleFileSelect(e)} />
        <button
          id="file-attach-btn"
          onClick={() => fileInputRef.current?.click()}
          disabled={uploading}
          aria-label="Attach file"
          style={{ fontSize: 20, lineHeight: 1, padding: 6, background: 'none', border: 'none', cursor: 'pointer', color: 'var(--text-muted)', borderRadius: 'var(--radius-sm)', transition: 'color var(--transition-fast)', flexShrink: 0 }}
          onMouseEnter={(e) => (e.currentTarget.style.color = 'var(--accent)')}
          onMouseLeave={(e) => (e.currentTarget.style.color = 'var(--text-muted)')}
        >📎</button>

        {/* Emoji button */}
        <div style={{ position: 'relative' }}>
          <button
            id="emoji-picker-btn"
            onClick={() => { setShowEmoji((v) => !v); setShowGif(false); }}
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

        {/* GIF button */}
        <div style={{ position: 'relative' }}>
          <button
            id="gif-picker-btn"
            onClick={() => { setShowGif((v) => !v); setShowEmoji(false); }}
            aria-label="GIF picker"
            style={{ fontSize: 12, fontWeight: 700, lineHeight: 1, padding: '6px 8px', background: 'none', border: '1.5px solid var(--text-muted)', cursor: 'pointer', color: 'var(--text-muted)', borderRadius: 'var(--radius-sm)', transition: 'all var(--transition-fast)', flexShrink: 0 }}
            onMouseEnter={(e) => { e.currentTarget.style.color = 'var(--accent)'; e.currentTarget.style.borderColor = 'var(--accent)'; }}
            onMouseLeave={(e) => { e.currentTarget.style.color = 'var(--text-muted)'; e.currentTarget.style.borderColor = 'var(--text-muted)'; }}
          >GIF</button>

          {showGif && (
            <>
              <div style={{ position: 'fixed', inset: 0, zIndex: 49 }} onClick={() => setShowGif(false)} />
              <React.Suspense fallback={null}>
                <GifPicker onSelect={sendGif} onClose={() => setShowGif(false)} />
              </React.Suspense>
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

        {/* Voice or Send */}
        {text.trim() ? (
          <button
            id="send-message-btn"
            onClick={handleSend}
            disabled={disabled}
            aria-label="Send message"
            style={{ width: 42, height: 42, borderRadius: '50%', background: 'var(--accent)', border: 'none', display: 'flex', alignItems: 'center', justifyContent: 'center', cursor: 'pointer', transition: 'background var(--transition-fast)', flexShrink: 0 }}
          >
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none">
              <path d="M22 2L11 13" stroke="#fff" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
              <path d="M22 2L15 22L11 13L2 9L22 2Z" stroke="#fff" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
            </svg>
          </button>
        ) : (
          <button
            id="voice-record-btn"
            onClick={() => void voice.start()}
            disabled={disabled}
            aria-label="Record voice note"
            style={{ width: 42, height: 42, borderRadius: '50%', background: 'var(--surface-2)', border: 'none', display: 'flex', alignItems: 'center', justifyContent: 'center', cursor: 'pointer', transition: 'all var(--transition-fast)', flexShrink: 0, fontSize: 20 }}
            onMouseEnter={(e) => (e.currentTarget.style.background = 'var(--accent)')}
            onMouseLeave={(e) => (e.currentTarget.style.background = 'var(--surface-2)')}
          >🎤</button>
        )}
      </div>
      {voice.error && <p style={{ padding: '0 var(--space-3) var(--space-2)', fontSize: 'var(--font-size-xs)', color: '#ef4444', margin: 0 }}>{voice.error}</p>}
    </div>
  );
}
