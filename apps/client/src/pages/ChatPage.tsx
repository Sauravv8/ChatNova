import React from 'react';
import { Link } from 'react-router-dom';
import { useAuthStore } from '../store/authStore';

export default function ChatPage(): React.ReactElement {
  const user = useAuthStore((s) => s.user);
  return (
    <div style={{ display: 'flex', height: '100dvh', background: 'var(--bg-app)' }}>
      {/* Sidebar */}
      <aside
        style={{
          width: 380,
          minWidth: 320,
          background: 'var(--bg-sidebar)',
          borderRight: '1px solid var(--border)',
          display: 'flex',
          flexDirection: 'column',
        }}
      >
        <header
          style={{
            padding: 'var(--space-4)',
            background: 'var(--bg-header)',
            borderBottom: '1px solid var(--border)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
          }}
        >
          <h1
            style={{
              fontSize: 'var(--font-size-lg)',
              fontWeight: 600,
              color: 'var(--text-primary)',
              margin: 0,
            }}
          >
            ChatSphere
          </h1>
          <div style={{ display: 'flex', alignItems: 'center', gap: 'var(--space-3)' }}>
            <span style={{ fontSize: 'var(--font-size-xs)', color: 'var(--accent)', fontWeight: 500 }}>● Online</span>
            <Link
              id="sidebar-settings-btn"
              to="/settings"
              title="Account Settings"
              style={{
                width: 36, height: 36, borderRadius: '50%',
                background: 'var(--accent)',
                display: 'flex', alignItems: 'center', justifyContent: 'center',
                color: '#fff', fontWeight: 700, fontSize: 14,
                textDecoration: 'none', flexShrink: 0,
              }}
            >
              {user?.displayName?.[0]?.toUpperCase() ?? '?'}
            </Link>
          </div>
        </header>
        <div
          style={{
            flex: 1,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            color: 'var(--text-muted)',
            fontSize: 'var(--font-size-sm)',
          }}
        >
          Conversations load here — Phase 2
        </div>
      </aside>

      {/* Chat Area */}
      <main
        style={{
          flex: 1,
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          justifyContent: 'center',
          background: 'var(--bg-chat)',
          color: 'var(--text-muted)',
          gap: 'var(--space-3)',
        }}
      >
        <div style={{ fontSize: 64 }}>💬</div>
        <p style={{ fontSize: 'var(--font-size-lg)', fontWeight: 500, color: 'var(--text-primary)' }}>
          Select a chat to start messaging
        </p>
        <p style={{ fontSize: 'var(--font-size-sm)' }}>
          ChatSphere — Secure, Fast, Customizable
        </p>
      </main>
    </div>
  );
}
