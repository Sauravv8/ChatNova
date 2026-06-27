import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useRegister } from '../../hooks/useAuth';
import type { RegisterInput } from '@chatsphere/shared';
import { RegisterSchema } from '@chatsphere/shared';

type FieldErrors = Partial<Record<keyof RegisterInput, string>>;

export default function RegisterForm(): React.ReactElement {
  const navigate = useNavigate();
  const { mutate: register, isPending, error } = useRegister();

  const [form, setForm] = useState<RegisterInput>({
    email: '',
    username: '',
    password: '',
    displayName: '',
  });
  const [fieldErrors, setFieldErrors] = useState<FieldErrors>({});
  const [showPassword, setShowPassword] = useState(false);

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>): void => {
    const { name, value } = e.target;
    setForm((prev) => ({ ...prev, [name]: value }));
    setFieldErrors((prev) => ({ ...prev, [name]: undefined }));
  };

  const handleSubmit = (e: React.FormEvent): void => {
    e.preventDefault();
    const result = RegisterSchema.safeParse(form);
    if (!result.success) {
      const errs: FieldErrors = {};
      result.error.errors.forEach((err) => {
        const field = err.path[0] as keyof RegisterInput;
        if (field) errs[field] = err.message;
      });
      setFieldErrors(errs);
      return;
    }
    register(form, { onSuccess: () => navigate('/') });
  };

  const serverError =
    error instanceof Error
      ? (error as Error & { response?: { data?: { error?: { message?: string } } } }).response?.data
          ?.error?.message ?? error.message
      : null;

  return (
    <form onSubmit={handleSubmit} noValidate style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-4)' }}>
      {serverError && (
        <div role="alert" style={{
          background: 'rgba(239,68,68,0.1)', border: '1px solid rgba(239,68,68,0.3)',
          borderRadius: 'var(--radius-sm)', padding: 'var(--space-3)',
          color: '#ef4444', fontSize: 'var(--font-size-sm)',
        }}>
          {serverError}
        </div>
      )}

      <FormField
        id="reg-displayName" label="Display Name" name="displayName"
        value={form.displayName ?? ''} onChange={handleChange}
        placeholder="Your full name" error={fieldErrors.displayName}
        autoComplete="name"
      />
      <FormField
        id="reg-username" label="Username" name="username"
        value={form.username} onChange={handleChange}
        placeholder="letters, numbers, underscores" error={fieldErrors.username}
        autoComplete="username"
      />
      <FormField
        id="reg-email" label="Email" name="email" type="email"
        value={form.email} onChange={handleChange}
        placeholder="you@example.com" error={fieldErrors.email}
        autoComplete="email"
      />
      <div>
        <FormField
          id="reg-password" label="Password" name="password"
          type={showPassword ? 'text' : 'password'}
          value={form.password} onChange={handleChange}
          placeholder="Min 8 chars, upper + lower + number" error={fieldErrors.password}
          autoComplete="new-password"
          suffix={
            <button
              type="button"
              onClick={() => setShowPassword((v) => !v)}
              style={{ color: 'var(--text-muted)', fontSize: 'var(--font-size-sm)', padding: 'var(--space-1)' }}
            >
              {showPassword ? '🙈' : '👁️'}
            </button>
          }
        />
        {form.password && <PasswordStrength password={form.password} />}
      </div>

      <button
        id="register-submit-btn"
        type="submit"
        disabled={isPending}
        style={{
          background: isPending ? 'var(--accent-light)' : 'var(--accent)',
          color: '#fff', border: 'none', borderRadius: 'var(--radius-full)',
          padding: '12px', fontWeight: 600, fontSize: 'var(--font-size-base)',
          cursor: isPending ? 'not-allowed' : 'pointer',
          transition: 'background var(--transition-fast)',
          marginTop: 'var(--space-2)',
        }}
      >
        {isPending ? 'Creating account…' : 'Create Account'}
      </button>

      <p style={{ textAlign: 'center', fontSize: 'var(--font-size-sm)', color: 'var(--text-muted)' }}>
        Already have an account?{' '}
        <Link to="/login" style={{ color: 'var(--accent)', fontWeight: 500 }}>Sign in</Link>
      </p>
    </form>
  );
}

// ── Sub-components ────────────────────────────────────────────────────────────

interface FormFieldProps {
  id: string; label: string; name: string; value: string;
  onChange: (e: React.ChangeEvent<HTMLInputElement>) => void;
  placeholder?: string; type?: string; error?: string;
  autoComplete?: string; suffix?: React.ReactNode;
}

export function FormField({ id, label, name, value, onChange, placeholder, type = 'text', error, autoComplete, suffix }: FormFieldProps): React.ReactElement {
  return (
    <div>
      <label htmlFor={id} style={{ display: 'block', fontSize: 'var(--font-size-sm)', fontWeight: 500, color: 'var(--text-secondary)', marginBottom: 'var(--space-1)' }}>
        {label}
      </label>
      <div style={{
        display: 'flex', alignItems: 'center',
        background: 'var(--bg-message-input)', border: `1.5px solid ${error ? '#ef4444' : 'var(--border)'}`,
        borderRadius: 'var(--radius-md)', padding: '10px var(--space-3)',
        transition: 'border-color var(--transition-fast)',
      }}
        onFocus={(e) => (e.currentTarget.style.borderColor = error ? '#ef4444' : 'var(--accent)')}
        onBlur={(e) => (e.currentTarget.style.borderColor = error ? '#ef4444' : 'var(--border)')}
      >
        <input
          id={id} name={name} type={type} value={value} onChange={onChange}
          placeholder={placeholder} autoComplete={autoComplete}
          style={{ flex: 1, background: 'transparent', fontSize: 'var(--font-size-base)', color: 'var(--text-primary)' }}
          aria-invalid={!!error} aria-describedby={error ? `${id}-error` : undefined}
        />
        {suffix}
      </div>
      {error && (
        <p id={`${id}-error`} role="alert" style={{ color: '#ef4444', fontSize: 'var(--font-size-xs)', marginTop: 4 }}>
          {error}
        </p>
      )}
    </div>
  );
}

function PasswordStrength({ password }: { password: string }): React.ReactElement {
  const checks = [
    { label: '8+ chars', ok: password.length >= 8 },
    { label: 'Uppercase', ok: /[A-Z]/.test(password) },
    { label: 'Lowercase', ok: /[a-z]/.test(password) },
    { label: 'Number', ok: /\d/.test(password) },
  ];
  const score = checks.filter((c) => c.ok).length;
  const colors = ['#ef4444', '#f97316', '#eab308', '#22c55e'];
  const labels = ['Weak', 'Fair', 'Good', 'Strong'];

  return (
    <div style={{ marginTop: 'var(--space-2)' }}>
      <div style={{ display: 'flex', gap: 4, marginBottom: 'var(--space-1)' }}>
        {[0, 1, 2, 3].map((i) => (
          <div key={i} style={{
            flex: 1, height: 4, borderRadius: 2,
            background: i < score ? colors[score - 1] : 'var(--surface-2)',
            transition: 'background 0.3s',
          }} />
        ))}
      </div>
      <div style={{ display: 'flex', gap: 'var(--space-3)', flexWrap: 'wrap' }}>
        {checks.map((c) => (
          <span key={c.label} style={{ fontSize: 11, color: c.ok ? '#22c55e' : 'var(--text-muted)', display: 'flex', alignItems: 'center', gap: 2 }}>
            {c.ok ? '✓' : '○'} {c.label}
          </span>
        ))}
      </div>
    </div>
  );
}
