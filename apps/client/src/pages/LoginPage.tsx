import React from 'react';
import { Link } from 'react-router-dom';

export default function LoginPage(): React.ReactElement {
  return (
    <div
      style={{
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        height: '100dvh',
        background: 'var(--bg-app)',
      }}
    >
      <div
        style={{
          background: 'var(--surface-0)',
          borderRadius: 'var(--radius-md)',
          padding: 'var(--space-6)',
          width: '100%',
          maxWidth: 400,
          boxShadow: 'var(--shadow-lg)',
          border: '1px solid var(--border)',
        }}
      >
        <h1
          style={{
            textAlign: 'center',
            color: 'var(--accent)',
            fontSize: '1.5rem',
            fontWeight: 700,
            marginBottom: 'var(--space-6)',
          }}
        >
          ChatSphere
        </h1>
        <p
          style={{
            textAlign: 'center',
            color: 'var(--text-secondary)',
            marginBottom: 'var(--space-5)',
            fontSize: 'var(--font-size-sm)',
          }}
        >
          Sign in to continue — Phase 1 auth UI
        </p>
        <p style={{ textAlign: 'center', fontSize: 'var(--font-size-sm)', color: 'var(--text-muted)' }}>
          No account?{' '}
          <Link
            to="/register"
            style={{ color: 'var(--accent)', fontWeight: 500 }}
          >
            Register
          </Link>
        </p>
      </div>
    </div>
  );
}
