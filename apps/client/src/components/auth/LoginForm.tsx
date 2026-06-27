import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useLogin } from '../../hooks/useAuth';
import { LoginSchema } from '@chatsphere/shared';
import type { LoginInput } from '@chatsphere/shared';
import { FormField } from './RegisterForm';

export default function LoginForm(): React.ReactElement {
  const navigate = useNavigate();
  const { mutate: login, isPending, error } = useLogin();
  const [form, setForm] = useState<LoginInput>({ email: '', password: '' });
  const [fieldErrors, setFieldErrors] = useState<Partial<Record<keyof LoginInput, string>>>({});
  const [showPassword, setShowPassword] = useState(false);
  const [show2FA, setShow2FA] = useState(false);
  const [totpCode, setTotpCode] = useState('');

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>): void => {
    const { name, value } = e.target;
    setForm((prev) => ({ ...prev, [name]: value }));
    setFieldErrors((prev) => ({ ...prev, [name]: undefined }));
  };

  const handleSubmit = (e: React.FormEvent): void => {
    e.preventDefault();
    const payload: LoginInput = show2FA ? { ...form, totpCode } : form;
    const result = LoginSchema.safeParse(payload);
    if (!result.success) {
      const errs: Partial<Record<keyof LoginInput, string>> = {};
      result.error.errors.forEach((err) => {
        const field = err.path[0] as keyof LoginInput;
        if (field) errs[field] = err.message;
      });
      setFieldErrors(errs);
      return;
    }
    login(payload, {
      onSuccess: (data) => {
        if ('requires2FA' in data && data.requires2FA) { setShow2FA(true); return; }
        navigate('/');
      },
    });
  };

  const serverError = error instanceof Error
    ? (error as Error & { response?: { data?: { error?: { message?: string } } } })
        .response?.data?.error?.message ?? error.message
    : null;

  return (
    <form onSubmit={handleSubmit} noValidate style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-4)' }}>
      {serverError && (
        <div role="alert" style={{ background: 'rgba(239,68,68,0.1)', border: '1px solid rgba(239,68,68,0.3)', borderRadius: 'var(--radius-sm)', padding: 'var(--space-3)', color: '#ef4444', fontSize: 'var(--font-size-sm)' }}>
          {serverError}
        </div>
      )}
      {!show2FA ? (
        <>
          <FormField id="login-email" label="Email" name="email" type="email" value={form.email} onChange={handleChange} placeholder="you@example.com" error={fieldErrors.email} autoComplete="email" />
          <FormField id="login-password" label="Password" name="password" type={showPassword ? 'text' : 'password'} value={form.password} onChange={handleChange} placeholder="Your password" error={fieldErrors.password} autoComplete="current-password"
            suffix={<button type="button" onClick={() => setShowPassword((v) => !v)} style={{ color: 'var(--text-muted)', fontSize: 'var(--font-size-sm)', padding: 'var(--space-1)' }}>{showPassword ? '🙈' : '👁️'}</button>}
          />
        </>
      ) : (
        <div style={{ textAlign: 'center' }}>
          <p style={{ fontSize: 32, marginBottom: 'var(--space-2)' }}>🔐</p>
          <p style={{ fontWeight: 600, color: 'var(--text-primary)', marginBottom: 4 }}>Two-Factor Authentication</p>
          <p style={{ fontSize: 'var(--font-size-sm)', color: 'var(--text-muted)', marginBottom: 'var(--space-4)' }}>Enter the 6-digit code from your authenticator app</p>
          <input id="login-totp" type="text" inputMode="numeric" value={totpCode} onChange={(e) => setTotpCode(e.target.value.replace(/\D/g, '').slice(0, 6))} placeholder="000000" maxLength={6}
            style={{ background: 'var(--bg-message-input)', border: '1.5px solid var(--border)', borderRadius: 'var(--radius-md)', padding: '12px', width: '100%', textAlign: 'center', fontSize: '1.5rem', letterSpacing: '0.5em', color: 'var(--text-primary)' }} />
          <button type="button" onClick={() => setShow2FA(false)} style={{ marginTop: 'var(--space-3)', color: 'var(--accent)', fontSize: 'var(--font-size-sm)' }}>← Back</button>
        </div>
      )}
      <button id="login-submit-btn" type="submit" disabled={isPending || (show2FA && totpCode.length < 6)}
        style={{ background: isPending ? 'var(--accent-light)' : 'var(--accent)', color: '#fff', border: 'none', borderRadius: 'var(--radius-full)', padding: '12px', fontWeight: 600, fontSize: 'var(--font-size-base)', cursor: isPending ? 'not-allowed' : 'pointer', transition: 'background var(--transition-fast)' }}>
        {isPending ? 'Signing in…' : show2FA ? 'Verify Code' : 'Sign In'}
      </button>
      {!show2FA && (
        <>
          <div style={{ display: 'flex', alignItems: 'center', gap: 'var(--space-3)' }}>
            <div style={{ flex: 1, height: 1, background: 'var(--border)' }} />
            <span style={{ fontSize: 'var(--font-size-xs)', color: 'var(--text-muted)' }}>or</span>
            <div style={{ flex: 1, height: 1, background: 'var(--border)' }} />
          </div>
          <a id="google-signin-btn" href={`${import.meta.env['VITE_SERVER_URL'] ?? 'http://localhost:4000'}/api/auth/google`}
            style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 'var(--space-3)', background: 'var(--surface-1)', border: '1.5px solid var(--border)', borderRadius: 'var(--radius-full)', padding: '11px', fontWeight: 500, fontSize: 'var(--font-size-sm)', color: 'var(--text-primary)', textDecoration: 'none' }}>
            <svg width="18" height="18" viewBox="0 0 24 24">
              <path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"/>
              <path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"/>
              <path fill="#FBBC05" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"/>
              <path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"/>
            </svg>
            Continue with Google
          </a>
          <p style={{ textAlign: 'center', fontSize: 'var(--font-size-sm)', color: 'var(--text-muted)' }}>
            No account? <Link to="/register" style={{ color: 'var(--accent)', fontWeight: 500 }}>Create one free</Link>
          </p>
        </>
      )}
    </form>
  );
}
