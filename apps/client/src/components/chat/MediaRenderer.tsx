import React, { useState } from 'react';

interface Attachment {
  id: string;
  url: string;
  filename: string;
  mimeType: string;
  size: number;
  width?: number | null;
  height?: number | null;
  duration?: number | null;
}

function formatSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

// ─── Image ────────────────────────────────────────────────────────────────────
function ImageMedia({ att }: { att: Attachment }): React.ReactElement {
  const [expanded, setExpanded] = useState(false);
  return (
    <>
      <img
        src={att.url}
        alt={att.filename}
        loading="lazy"
        onClick={() => setExpanded(true)}
        style={{ maxWidth: 280, maxHeight: 220, borderRadius: 'var(--radius-sm)', cursor: 'pointer', objectFit: 'cover' }}
      />
      {expanded && (
        <div
          style={{ position: 'fixed', inset: 0, zIndex: 100, background: 'rgba(0,0,0,0.85)', display: 'flex', alignItems: 'center', justifyContent: 'center', cursor: 'zoom-out' }}
          onClick={() => setExpanded(false)}
        >
          <img src={att.url} alt={att.filename} style={{ maxWidth: '90vw', maxHeight: '90vh', borderRadius: 'var(--radius-md)', boxShadow: 'var(--shadow-lg)' }} />
        </div>
      )}
    </>
  );
}

// ─── Video ────────────────────────────────────────────────────────────────────
function VideoMedia({ att }: { att: Attachment }): React.ReactElement {
  return (
    <video
      src={att.url}
      controls
      preload="metadata"
      style={{ maxWidth: 300, maxHeight: 240, borderRadius: 'var(--radius-sm)', background: '#000' }}
    />
  );
}

// ─── Audio ────────────────────────────────────────────────────────────────────
function AudioMedia({ att }: { att: Attachment }): React.ReactElement {
  return (
    <div style={{ display: 'flex', alignItems: 'center', gap: 'var(--space-2)', padding: '6px 0' }}>
      <span style={{ fontSize: 20 }}>🎵</span>
      <audio src={att.url} controls preload="metadata" style={{ height: 36, maxWidth: 240 }} />
      {att.duration && <span style={{ fontSize: 'var(--font-size-xs)', color: 'var(--text-muted)' }}>{att.duration}s</span>}
    </div>
  );
}

// ─── File ─────────────────────────────────────────────────────────────────────
function FileMedia({ att }: { att: Attachment }): React.ReactElement {
  return (
    <a
      href={att.url}
      target="_blank"
      rel="noopener noreferrer"
      style={{ display: 'flex', alignItems: 'center', gap: 'var(--space-2)', padding: '8px 12px', background: 'var(--surface-1)', borderRadius: 'var(--radius-sm)', border: '1px solid var(--border)', textDecoration: 'none', maxWidth: 280 }}
    >
      <span style={{ fontSize: 22 }}>📄</span>
      <div style={{ flex: 1, minWidth: 0 }}>
        <p style={{ margin: 0, fontSize: 'var(--font-size-xs)', fontWeight: 600, color: 'var(--text-primary)', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{att.filename}</p>
        <p style={{ margin: 0, fontSize: 10, color: 'var(--text-muted)' }}>{formatSize(att.size)}</p>
      </div>
      <span style={{ fontSize: 14, color: 'var(--accent)' }}>⬇</span>
    </a>
  );
}

// ─── GIF ──────────────────────────────────────────────────────────────────────
function GifMedia({ url }: { url: string }): React.ReactElement {
  return (
    <img
      src={url}
      alt="GIF"
      loading="lazy"
      style={{ maxWidth: 260, maxHeight: 200, borderRadius: 'var(--radius-sm)', objectFit: 'cover' }}
    />
  );
}

// ─── Main export ──────────────────────────────────────────────────────────────
interface MediaRendererProps {
  type: string;
  attachments?: Attachment[];
  content?: string | null; // For GIF type, content = GIF URL
}

export default function MediaRenderer({ type, attachments = [], content }: MediaRendererProps): React.ReactElement | null {
  if (type === 'GIF' && content) {
    return <GifMedia url={content} />;
  }

  if (attachments.length === 0) return null;

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
      {attachments.map((att) => {
        if (att.mimeType.startsWith('image/')) return <ImageMedia key={att.id} att={att} />;
        if (att.mimeType.startsWith('video/')) return <VideoMedia key={att.id} att={att} />;
        if (att.mimeType.startsWith('audio/')) return <AudioMedia key={att.id} att={att} />;
        return <FileMedia key={att.id} att={att} />;
      })}
    </div>
  );
}

export type { Attachment };
