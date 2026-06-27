import React from 'react';
import LoginForm from '../components/auth/LoginForm';

export default function LoginPage(): React.ReactElement {
  return (
    <div style={{ display: 'flex', minHeight: '100dvh', background: 'var(--bg-app)' }}>
      {/* Left panel — branding (hidden on mobile) */}
      <div style={{ flex: 1, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', background: 'var(--accent)', padding: 'var(--space-6)', '@media (max-width: 768px)': { display: 'none' } as React.CSSProperties }}>
        <div style={{ textAlign: 'center', color: '#fff' }}>
          <div style={{ fontSize: 72, marginBottom: 'var(--space-4)' }}>💬</div>
          <h1 style={{ fontSize: '2rem', fontWeight: 700, margin: 0 }}>ChatSphere</h1>
          <p style={{ fontSize: 'var(--font-size-base)', opacity: 0.85, marginTop: 'var(--space-3)', maxWidth: 300 }}>
            Secure, real-time messaging for everyone. Connect instantly, anywhere.
          </p>
        </div>
      </div>

      {/* Right panel — form */}
      <div style={{ flex: '0 0 420px', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', padding: 'var(--space-6)', background: 'var(--surface-0)' }}>
        <div style={{ width: '100%', maxWidth: 360 }}>
          {/* Mobile logo */}
          <div style={{ textAlign: 'center', marginBottom: 'var(--space-6)' }}>
            <span style={{ fontSize: 36 }}>💬</span>
            <h1 style={{ fontSize: '1.5rem', fontWeight: 700, color: 'var(--accent)', margin: '4px 0 4px' }}>ChatSphere</h1>
            <p style={{ fontSize: 'var(--font-size-sm)', color: 'var(--text-muted)' }}>Sign in to your account</p>
          </div>
          <LoginForm />
        </div>
      </div>
    </div>
  );
}
