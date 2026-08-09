import React, { useState, useEffect, useRef, useCallback } from 'react';

const GIPHY_KEY = import.meta.env.VITE_GIPHY_API_KEY ?? '';
const GIPHY_BASE = 'https://api.giphy.com/v1/gifs';

interface GifItem {
  id: string;
  title: string;
  previewUrl: string; // fixed_height_small
  fullUrl: string;    // fixed_height
  width: number;
  height: number;
}

interface GifPickerProps {
  onSelect: (url: string) => void;
  onClose: () => void;
}

export default function GifPicker({ onSelect, onClose }: GifPickerProps): React.ReactElement {
  const [query, setQuery] = useState('');
  const [gifs, setGifs] = useState<GifItem[]>([]);
  const [loading, setLoading] = useState(false);
  const debounceRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const fetchGifs = useCallback(async (q: string) => {
    if (!GIPHY_KEY) {
      setGifs([]);
      return;
    }
    setLoading(true);
    try {
      const endpoint = q.trim()
        ? `${GIPHY_BASE}/search?api_key=${GIPHY_KEY}&q=${encodeURIComponent(q)}&limit=24&rating=g`
        : `${GIPHY_BASE}/trending?api_key=${GIPHY_KEY}&limit=24&rating=g`;
      const res = await fetch(endpoint);
      const json = await res.json();
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      const items: GifItem[] = (json.data ?? []).map((g: any) => ({
        id: g.id,
        title: g.title,
        previewUrl: g.images?.fixed_height_small?.url ?? g.images?.fixed_height?.url ?? '',
        fullUrl: g.images?.fixed_height?.url ?? '',
        width: parseInt(g.images?.fixed_height?.width ?? '200', 10),
        height: parseInt(g.images?.fixed_height?.height ?? '200', 10),
      }));
      setGifs(items);
    } catch {
      setGifs([]);
    } finally {
      setLoading(false);
    }
  }, []);

  // Load trending on mount
  useEffect(() => { void fetchGifs(''); }, [fetchGifs]);

  // Debounced search
  useEffect(() => {
    if (debounceRef.current) clearTimeout(debounceRef.current);
    debounceRef.current = setTimeout(() => void fetchGifs(query), 350);
    return () => { if (debounceRef.current) clearTimeout(debounceRef.current); };
  }, [query, fetchGifs]);

  return (
    <div style={{ position: 'absolute', bottom: 56, left: 0, zIndex: 50, width: 340, maxHeight: 400, display: 'flex', flexDirection: 'column', background: 'var(--surface-0)', border: '1px solid var(--border)', borderRadius: 'var(--radius-md)', boxShadow: 'var(--shadow-lg)', overflow: 'hidden', animation: 'fadeIn 150ms ease' }}>
      {/* Header */}
      <div style={{ padding: '8px 10px', borderBottom: '1px solid var(--border)', display: 'flex', alignItems: 'center', gap: 'var(--space-2)' }}>
        <input
          autoFocus
          placeholder="Search GIFs…"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          style={{ flex: 1, padding: '6px 10px', background: 'var(--bg-message-input)', border: '1px solid var(--border)', borderRadius: 'var(--radius-full)', color: 'var(--text-primary)', fontSize: 'var(--font-size-xs)', outline: 'none' }}
        />
        <button onClick={onClose} style={{ fontSize: 14, color: 'var(--text-muted)', cursor: 'pointer' }}>✕</button>
      </div>

      {/* Grid */}
      <div style={{ flex: 1, overflowY: 'auto', padding: 4 }}>
        {!GIPHY_KEY && (
          <p style={{ textAlign: 'center', padding: 'var(--space-4)', color: 'var(--text-muted)', fontSize: 'var(--font-size-xs)' }}>
            Set VITE_GIPHY_API_KEY in .env to enable GIF search
          </p>
        )}
        {loading && (
          <div style={{ textAlign: 'center', padding: 'var(--space-4)' }}>
            <div style={{ width: 24, height: 24, borderRadius: '50%', border: '3px solid var(--accent-light)', borderTopColor: 'var(--accent)', animation: 'spin 0.8s linear infinite', margin: '0 auto' }} />
          </div>
        )}
        {!loading && GIPHY_KEY && (
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 4 }}>
            {gifs.map((gif) => (
              <button
                key={gif.id}
                onClick={() => onSelect(gif.fullUrl)}
                style={{ padding: 0, border: 'none', background: 'var(--surface-1)', borderRadius: 4, overflow: 'hidden', cursor: 'pointer', aspectRatio: '1', display: 'flex', alignItems: 'center', justifyContent: 'center' }}
                title={gif.title}
              >
                <img
                  src={gif.previewUrl}
                  alt={gif.title}
                  loading="lazy"
                  style={{ width: '100%', height: '100%', objectFit: 'cover' }}
                />
              </button>
            ))}
          </div>
        )}
      </div>

      {/* Giphy attribution */}
      <div style={{ padding: '4px 8px', borderTop: '1px solid var(--border)', textAlign: 'center' }}>
        <span style={{ fontSize: 9, color: 'var(--text-muted)' }}>Powered by GIPHY</span>
      </div>
    </div>
  );
}
