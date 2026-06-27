import React from 'react';
import RegisterForm from '../components/auth/RegisterForm';

export default function RegisterPage(): React.ReactElement {
  return (
    <div style={{ display: 'flex', minHeight: '100dvh', background: 'var(--bg-app)', alignItems: 'center', justifyContent: 'center', padding: 'var(--space-4)' }}>
      <div style={{ width: '100%', maxWidth: 400, background: 'var(--surface-0)', borderRadius: 'var(--radius-md)', padding: 'var(--space-6)', boxShadow: 'var(--shadow-lg)', border: '1px solid var(--border)' }}>
        <div style={{ textAlign: 'center', marginBottom: 'var(--space-6)' }}>
          <span style={{ fontSize: 36 }}>💬</span>
          <h1 style={{ fontSize: '1.5rem', fontWeight: 700, color: 'var(--accent)', margin: '4px 0 4px' }}>Create Account</h1>
          <p style={{ fontSize: 'var(--font-size-sm)', color: 'var(--text-muted)' }}>Join ChatSphere — it's free forever</p>
        </div>
        <RegisterForm />
      </div>
    </div>
  );
}
