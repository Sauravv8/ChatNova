import React from 'react';
import { useUIStore } from '../../store/uiStore';

const ACCENT_PRESETS = [
  '#25d366', '#00a884', '#3b82f6', '#8b5cf6',
  '#ec4899', '#f59e0b', '#ef4444', '#06b6d4',
  '#10b981', '#6366f1', '#f97316', '#14b8a6',
];

type Theme = 'light' | 'dark' | 'amoled' | 'system';

const THEME_OPTIONS: { value: Theme; label: string; icon: string; desc: string }[] = [
  { value: 'system', label: 'System', icon: '💻', desc: 'Match your OS' },
  { value: 'light', label: 'Light', icon: '☀️', desc: 'Classic bright' },
  { value: 'dark', label: 'Dark', icon: '🌙', desc: 'Easy on eyes' },
  { value: 'amoled', label: 'AMOLED', icon: '🖤', desc: 'True black' },
];

export default function ThemePanel({ onClose }: { onClose: () => void }): React.ReactElement {
  const { theme, accentColor, fontSize, setTheme, setAccentColor, setFontSize } = useUIStore();

  return (
    <div style={{ position: 'fixed', inset: 0, zIndex: 60, display: 'flex', alignItems: 'center', justifyContent: 'center', background: 'rgba(0,0,0,0.45)' }} onClick={onClose}>
      <div style={{ background: 'var(--surface-0)', borderRadius: 'var(--radius-md)', width: 380, maxHeight: '80vh', display: 'flex', flexDirection: 'column', overflow: 'hidden', boxShadow: 'var(--shadow-lg)', animation: 'fadeIn 150ms ease' }} onClick={(e) => e.stopPropagation()}>

        {/* Header */}
        <div style={{ padding: 'var(--space-4)', borderBottom: '1px solid var(--border)', display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
          <h2 style={{ fontSize: 'var(--font-size-base)', fontWeight: 700, color: 'var(--text-primary)', margin: 0 }}>🎨 Appearance</h2>
          <button onClick={onClose} style={{ fontSize: 16, color: 'var(--text-muted)', cursor: 'pointer' }}>✕</button>
        </div>

        <div style={{ flex: 1, overflowY: 'auto', padding: 'var(--space-4)', display: 'flex', flexDirection: 'column', gap: 'var(--space-5)' }}>

          {/* Theme selector */}
          <div>
            <label style={{ fontSize: 'var(--font-size-xs)', fontWeight: 600, color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.5px', marginBottom: 'var(--space-2)', display: 'block' }}>Theme</label>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 'var(--space-2)' }}>
              {THEME_OPTIONS.map((opt) => (
                <button
                  key={opt.value}
                  onClick={() => setTheme(opt.value)}
                  style={{
                    display: 'flex', alignItems: 'center', gap: 'var(--space-2)',
                    padding: '10px var(--space-3)',
                    borderRadius: 'var(--radius-md)',
                    border: theme === opt.value ? '2px solid var(--accent)' : '1.5px solid var(--border)',
                    background: theme === opt.value ? 'var(--accent-light)' : 'var(--surface-1)',
                    cursor: 'pointer', transition: 'all var(--transition-fast)',
                    textAlign: 'left',
                  }}
                >
                  <span style={{ fontSize: 20 }}>{opt.icon}</span>
                  <div>
                    <div style={{ fontSize: 'var(--font-size-sm)', fontWeight: 600, color: 'var(--text-primary)' }}>{opt.label}</div>
                    <div style={{ fontSize: 10, color: 'var(--text-muted)' }}>{opt.desc}</div>
                  </div>
                </button>
              ))}
            </div>
          </div>

          {/* Accent color */}
          <div>
            <label style={{ fontSize: 'var(--font-size-xs)', fontWeight: 600, color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.5px', marginBottom: 'var(--space-2)', display: 'block' }}>Accent Color</label>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 'var(--space-2)', marginBottom: 'var(--space-2)' }}>
              {ACCENT_PRESETS.map((color) => (
                <button
                  key={color}
                  onClick={() => setAccentColor(color)}
                  style={{
                    width: 32, height: 32, borderRadius: '50%',
                    background: color, border: accentColor === color ? '3px solid var(--text-primary)' : '2px solid transparent',
                    cursor: 'pointer', transition: 'transform var(--transition-fast)',
                    boxShadow: accentColor === color ? `0 0 0 2px ${color}40` : 'none',
                  }}
                  onMouseEnter={(e) => (e.currentTarget.style.transform = 'scale(1.15)')}
                  onMouseLeave={(e) => (e.currentTarget.style.transform = 'scale(1)')}
                  title={color}
                />
              ))}
            </div>
            <div style={{ display: 'flex', alignItems: 'center', gap: 'var(--space-2)' }}>
              <span style={{ fontSize: 'var(--font-size-xs)', color: 'var(--text-muted)' }}>Custom:</span>
              <input
                type="color"
                value={accentColor}
                onChange={(e) => setAccentColor(e.target.value)}
                style={{ width: 28, height: 28, border: 'none', borderRadius: 4, cursor: 'pointer', background: 'none' }}
              />
              <span style={{ fontSize: 'var(--font-size-xs)', color: 'var(--text-muted)', fontFamily: 'monospace' }}>{accentColor}</span>
            </div>
          </div>

          {/* Font size slider */}
          <div>
            <label style={{ fontSize: 'var(--font-size-xs)', fontWeight: 600, color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.5px', marginBottom: 'var(--space-2)', display: 'block' }}>
              Font Size: {fontSize}px
            </label>
            <input
              type="range"
              min={12}
              max={20}
              value={fontSize}
              onChange={(e) => setFontSize(Number(e.target.value))}
              style={{ width: '100%', accentColor: accentColor, cursor: 'pointer' }}
            />
            <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 10, color: 'var(--text-muted)' }}>
              <span>Small</span><span>Default</span><span>Large</span>
            </div>
          </div>

          {/* Live preview */}
          <div>
            <label style={{ fontSize: 'var(--font-size-xs)', fontWeight: 600, color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.5px', marginBottom: 'var(--space-2)', display: 'block' }}>Preview</label>
            <div style={{ background: 'var(--bg-chat)', borderRadius: 'var(--radius-md)', padding: 'var(--space-3)', border: '1px solid var(--border)' }}>
              <div style={{ display: 'flex', justifyContent: 'flex-end', marginBottom: 4 }}>
                <div style={{ background: accentColor, color: '#fff', padding: '6px 12px', borderRadius: '12px 12px 4px 12px', fontSize: `${fontSize}px`, maxWidth: '70%' }}>
                  Hey! Looking good 😊
                </div>
              </div>
              <div style={{ display: 'flex', justifyContent: 'flex-start' }}>
                <div style={{ background: 'var(--bubble-them)', color: 'var(--bubble-them-text)', padding: '6px 12px', borderRadius: '12px 12px 12px 4px', fontSize: `${fontSize}px`, border: '1px solid var(--bubble-them-border)', maxWidth: '70%' }}>
                  Thanks! The theme looks amazing ✨
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
