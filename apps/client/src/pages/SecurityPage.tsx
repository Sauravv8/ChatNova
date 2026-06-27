import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useMe, useLogout } from '../hooks/useAuth';
import { apiClient } from '../lib/apiClient';
import TwoFASetup from '../components/auth/TwoFASetup';
import type { UpdateProfileInput } from '@chatsphere/shared';

// ─── Helper ───────────────────────────────────────────────────────────────────

function useUpdateProfile() {
  const [isPending, setIsPending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState(false);

  const mutate = async (input: UpdateProfileInput): Promise<void> => {
    setIsPending(true);
    setError(null);
    setSuccess(false);
    try {
      await apiClient.patch('/users/me', input);
      setSuccess(true);
      setTimeout(() => setSuccess(false), 3000);
    } catch (err: unknown) {
      const axErr = err as { response?: { data?: { error?: { message?: string } } } };
      setError(axErr.response?.data?.error?.message ?? 'Update failed');
    } finally {
      setIsPending(false);
    }
  };

  return { mutate, isPending, error, success };
}

// ─── Component ────────────────────────────────────────────────────────────────

export default function SecurityPage(): React.ReactElement {
  const navigate = useNavigate();
  const { data: me, isLoading, refetch } = useMe();
  const { mutate: logout } = useLogout();
  const { mutate: updateProfile, isPending: saving, error: saveError, success: saveSuccess } = useUpdateProfile();

  const [displayName, setDisplayName] = useState('');
  const [bio, setBio] = useState('');
  const [profileInitialized, setProfileInitialized] = useState(false);

  // Sync form with fetched data (only once)
  React.useEffect(() => {
    if (me && !profileInitialized) {
      setDisplayName(me.displayName ?? '');
      setBio((me as { bio?: string | null }).bio ?? '');
      setProfileInitialized(true);
    }
  }, [me, profileInitialized]);

  const handleProfileSave = (e: React.FormEvent): void => {
    e.preventDefault();
    void updateProfile({ displayName, bio });
  };

  const handleLogout = (): void => {
    logout(undefined, {
      onSuccess: () => navigate('/login'),
    });
  };

  // ── Render ────────────────────────────────────────────────────────────────

  if (isLoading) {
    return (
      <div style={pageStyle}>
        <div style={centeredStyle}>
          <Spinner />
        </div>
      </div>
    );
  }

  return (
    <div style={pageStyle}>
      <div style={containerStyle}>
        {/* Header */}
        <div style={headerStyle}>
          <button id="security-back-btn" onClick={() => navigate('/')} style={backBtnStyle}>
            ← Back to Chat
          </button>
          <h1 style={pageTitleStyle}>Account Settings</h1>
        </div>

        {/* Avatar + basic info */}
        <section style={sectionStyle}>
          <div style={avatarRowStyle}>
            <div style={avatarStyle}>
              {me?.avatarUrl ? (
                <img src={me.avatarUrl} alt={me.displayName} style={{ width: '100%', height: '100%', borderRadius: '50%', objectFit: 'cover' }} />
              ) : (
                <span style={{ fontSize: 28 }}>{(me?.displayName ?? '?')[0]?.toUpperCase()}</span>
              )}
            </div>
            <div>
              <p style={nameStyle}>{me?.displayName}</p>
              <p style={usernameStyle}>@{me?.username}</p>
              <p style={emailStyle}>{me?.email}</p>
            </div>
          </div>
        </section>

        {/* Profile edit */}
        <section style={sectionStyle}>
          <h2 style={sectionTitleStyle}>Edit Profile</h2>
          <form onSubmit={handleProfileSave} style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-4)' }}>
            <SettingsField
              id="settings-displayName"
              label="Display Name"
              value={displayName}
              onChange={setDisplayName}
              placeholder="Your name"
            />
            <SettingsField
              id="settings-bio"
              label="Bio"
              value={bio}
              onChange={setBio}
              placeholder="Tell people about yourself…"
              multiline
            />

            {saveError && <ErrorBanner message={saveError} />}
            {saveSuccess && (
              <div style={successBannerStyle}>✓ Profile updated successfully</div>
            )}

            <button
              id="settings-save-btn"
              type="submit"
              disabled={saving}
              style={primaryBtnStyle}
            >
              {saving ? 'Saving…' : 'Save Changes'}
            </button>
          </form>
        </section>

        {/* 2FA */}
        <section style={sectionStyle}>
          <h2 style={sectionTitleStyle}>Security</h2>
          <TwoFASetup
            isEnabled={me?.twoFAEnabled ?? false}
            onSuccess={() => void refetch()}
          />
        </section>

        {/* Danger zone */}
        <section style={{ ...sectionStyle, borderColor: 'rgba(239,68,68,0.2)' }}>
          <h2 style={{ ...sectionTitleStyle, color: '#ef4444' }}>Danger Zone</h2>
          <p style={dangerTextStyle}>Sign out of all devices and revoke all active sessions.</p>
          <button
            id="security-logout-btn"
            style={dangerBtnStyle}
            onClick={handleLogout}
          >
            Sign Out
          </button>
        </section>
      </div>
    </div>
  );
}

// ─── Sub-components ───────────────────────────────────────────────────────────

interface SettingsFieldProps {
  id: string;
  label: string;
  value: string;
  onChange: (v: string) => void;
  placeholder?: string;
  multiline?: boolean;
}

function SettingsField({ id, label, value, onChange, placeholder, multiline }: SettingsFieldProps): React.ReactElement {
  const inputStyle: React.CSSProperties = {
    background: 'var(--bg-message-input)',
    border: '1.5px solid var(--border)',
    borderRadius: 'var(--radius-md)',
    padding: '10px var(--space-3)',
    color: 'var(--text-primary)',
    fontSize: 'var(--font-size-base)',
    width: '100%',
    resize: 'vertical' as const,
  };

  return (
    <div>
      <label htmlFor={id} style={labelStyle}>{label}</label>
      {multiline ? (
        <textarea
          id={id}
          value={value}
          onChange={(e) => onChange(e.target.value)}
          placeholder={placeholder}
          rows={3}
          style={inputStyle}
        />
      ) : (
        <input
          id={id}
          type="text"
          value={value}
          onChange={(e) => onChange(e.target.value)}
          placeholder={placeholder}
          style={inputStyle}
        />
      )}
    </div>
  );
}

function ErrorBanner({ message }: { message: string }): React.ReactElement {
  return (
    <div role="alert" style={{
      background: 'rgba(239,68,68,0.1)',
      border: '1px solid rgba(239,68,68,0.3)',
      borderRadius: 'var(--radius-sm)',
      padding: 'var(--space-3)',
      color: '#ef4444',
      fontSize: 'var(--font-size-sm)',
    }}>
      {message}
    </div>
  );
}

function Spinner(): React.ReactElement {
  return (
    <div style={{
      width: 40, height: 40, borderRadius: '50%',
      border: '3px solid var(--accent-light)',
      borderTopColor: 'var(--accent)',
      animation: 'spin 0.8s linear infinite',
    }} />
  );
}

// ─── Styles ───────────────────────────────────────────────────────────────────

const pageStyle: React.CSSProperties = {
  minHeight: '100dvh',
  background: 'var(--bg-app)',
  padding: 'var(--space-6) var(--space-4)',
};

const containerStyle: React.CSSProperties = {
  maxWidth: 600,
  margin: '0 auto',
  display: 'flex',
  flexDirection: 'column',
  gap: 'var(--space-5)',
};

const centeredStyle: React.CSSProperties = {
  display: 'flex',
  justifyContent: 'center',
  alignItems: 'center',
  height: '100dvh',
};

const headerStyle: React.CSSProperties = {
  display: 'flex',
  alignItems: 'center',
  gap: 'var(--space-4)',
};

const pageTitleStyle: React.CSSProperties = {
  fontSize: '1.5rem',
  fontWeight: 700,
  color: 'var(--text-primary)',
  margin: 0,
};

const sectionStyle: React.CSSProperties = {
  background: 'var(--surface-0)',
  border: '1px solid var(--border)',
  borderRadius: 'var(--radius-md)',
  padding: 'var(--space-6)',
};

const sectionTitleStyle: React.CSSProperties = {
  fontSize: 'var(--font-size-base)',
  fontWeight: 700,
  color: 'var(--text-primary)',
  margin: '0 0 var(--space-5)',
};

const avatarRowStyle: React.CSSProperties = {
  display: 'flex',
  alignItems: 'center',
  gap: 'var(--space-4)',
};

const avatarStyle: React.CSSProperties = {
  width: 72,
  height: 72,
  borderRadius: '50%',
  background: 'var(--accent)',
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'center',
  color: '#fff',
  fontWeight: 700,
  fontSize: 28,
  flexShrink: 0,
};

const nameStyle: React.CSSProperties = {
  fontWeight: 700,
  color: 'var(--text-primary)',
  fontSize: 'var(--font-size-base)',
  margin: 0,
};

const usernameStyle: React.CSSProperties = {
  color: 'var(--accent)',
  fontSize: 'var(--font-size-sm)',
  margin: '2px 0',
};

const emailStyle: React.CSSProperties = {
  color: 'var(--text-muted)',
  fontSize: 'var(--font-size-sm)',
  margin: 0,
};

const labelStyle: React.CSSProperties = {
  display: 'block',
  fontSize: 'var(--font-size-sm)',
  fontWeight: 500,
  color: 'var(--text-secondary)',
  marginBottom: 'var(--space-1)',
};

const primaryBtnStyle: React.CSSProperties = {
  background: 'var(--accent)',
  color: '#fff',
  border: 'none',
  borderRadius: 'var(--radius-full)',
  padding: '12px',
  fontWeight: 600,
  fontSize: 'var(--font-size-base)',
  cursor: 'pointer',
};

const dangerBtnStyle: React.CSSProperties = {
  background: 'rgba(239,68,68,0.1)',
  color: '#ef4444',
  border: '1px solid rgba(239,68,68,0.3)',
  borderRadius: 'var(--radius-full)',
  padding: '11px 20px',
  fontWeight: 600,
  fontSize: 'var(--font-size-sm)',
  cursor: 'pointer',
  marginTop: 'var(--space-3)',
};

const dangerTextStyle: React.CSSProperties = {
  fontSize: 'var(--font-size-sm)',
  color: 'var(--text-muted)',
  margin: '0 0 var(--space-2)',
};

const backBtnStyle: React.CSSProperties = {
  background: 'transparent',
  border: '1px solid var(--border)',
  borderRadius: 'var(--radius-full)',
  padding: '8px 14px',
  color: 'var(--text-secondary)',
  fontSize: 'var(--font-size-sm)',
  cursor: 'pointer',
};

const successBannerStyle: React.CSSProperties = {
  background: 'rgba(34,197,94,0.1)',
  border: '1px solid rgba(34,197,94,0.25)',
  borderRadius: 'var(--radius-sm)',
  padding: 'var(--space-3)',
  color: '#16a34a',
  fontSize: 'var(--font-size-sm)',
};
