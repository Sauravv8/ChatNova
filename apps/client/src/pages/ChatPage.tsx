import React from 'react';

export default function ChatPage(): React.ReactElement {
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
          <span
            style={{
              fontSize: 'var(--font-size-xs)',
              color: 'var(--accent)',
              fontWeight: 500,
            }}
          >
            ● Online
          </span>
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
