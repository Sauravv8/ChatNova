import React from 'react';

interface BlockUserDialogProps {
  userName: string;
  onConfirm: () => void;
  onCancel: () => void;
}

export default function BlockUserDialog({ userName, onConfirm, onCancel }: BlockUserDialogProps): React.ReactElement {
  return (
    <div style={{ position: 'fixed', inset: 0, zIndex: 60, display: 'flex', alignItems: 'center', justifyContent: 'center', background: 'rgba(0,0,0,0.45)' }} onClick={onCancel}>
      <div style={{ background: 'var(--surface-0)', borderRadius: 'var(--radius-md)', width: 340, padding: 'var(--space-5)', boxShadow: 'var(--shadow-lg)', animation: 'fadeIn 150ms ease', textAlign: 'center' }} onClick={(e) => e.stopPropagation()}>
        <div style={{ fontSize: 40, marginBottom: 'var(--space-3)' }}>🚫</div>
        <h3 style={{ fontSize: 'var(--font-size-base)', fontWeight: 700, color: 'var(--text-primary)', margin: '0 0 var(--space-2)' }}>
          Block {userName}?
        </h3>
        <p style={{ fontSize: 'var(--font-size-sm)', color: 'var(--text-muted)', margin: '0 0 var(--space-4)', lineHeight: 1.5 }}>
          Blocked users won't be able to send you messages. You can unblock them anytime.
        </p>
        <div style={{ display: 'flex', gap: 'var(--space-2)', justifyContent: 'center' }}>
          <button
            onClick={onCancel}
            style={{ padding: '8px 20px', borderRadius: 'var(--radius-md)', color: 'var(--text-muted)', fontSize: 'var(--font-size-sm)', cursor: 'pointer', background: 'var(--surface-1)', border: '1px solid var(--border)' }}
          >Cancel</button>
          <button
            onClick={onConfirm}
            style={{ padding: '8px 20px', borderRadius: 'var(--radius-md)', background: '#ef4444', color: '#fff', fontSize: 'var(--font-size-sm)', fontWeight: 600, cursor: 'pointer', border: 'none', transition: 'opacity var(--transition-fast)' }}
            onMouseEnter={(e) => (e.currentTarget.style.opacity = '0.85')}
            onMouseLeave={(e) => (e.currentTarget.style.opacity = '1')}
          >Block</button>
        </div>
      </div>
    </div>
  );
}
