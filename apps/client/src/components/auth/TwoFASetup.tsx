import React, { useState } from 'react';
import { useSetup2FA, useVerify2FA, useDisable2FA } from '../../hooks/useAuth';

// ─── Types ────────────────────────────────────────────────────────────────────

type Step = 'idle' | 'loading_qr' | 'scan' | 'verify' | 'backup_codes' | 'enabled' | 'disable_confirm';

interface TwoFASetupProps {
  /** Whether 2FA is currently enabled for this user */
  isEnabled: boolean;
  onSuccess?: () => void;
}

// ─── Component ────────────────────────────────────────────────────────────────

export default function TwoFASetup({ isEnabled, onSuccess }: TwoFASetupProps): React.ReactElement {
  const [step, setStep] = useState<Step>(isEnabled ? 'enabled' : 'idle');
  const [qrData, setQrData] = useState<{ qrCodeUrl: string; secret: string } | null>(null);
  const [otpInput, setOtpInput] = useState('');
  const [backupCodes, setBackupCodes] = useState<string[]>([]);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);

  const setup2FA = useSetup2FA();
  const verify2FA = useVerify2FA();
  const disable2FA = useDisable2FA();

  // ── Handlers ──────────────────────────────────────────────────────────────

  const handleBeginSetup = async (): Promise<void> => {
    setErrorMsg(null);
    setStep('loading_qr');
    setup2FA.mutate(undefined, {
      onSuccess: (data) => {
        setQrData({ qrCodeUrl: data.qrCodeUrl, secret: data.secret });
        setStep('scan');
      },
      onError: (err) => {
        setErrorMsg(getErrorMsg(err));
        setStep('idle');
      },
    });
  };

  const handleVerify = (): void => {
    if (otpInput.length !== 6) return;
    setErrorMsg(null);
    verify2FA.mutate(otpInput, {
      onSuccess: (data) => {
        setBackupCodes(data.backupCodes);
        setStep('backup_codes');
        onSuccess?.();
      },
      onError: (err) => setErrorMsg(getErrorMsg(err)),
    });
  };

  const handleDisable = (): void => {
    if (otpInput.length !== 6) return;
    setErrorMsg(null);
    disable2FA.mutate(otpInput, {
      onSuccess: () => {
        setStep('idle');
        setOtpInput('');
        onSuccess?.();
      },
      onError: (err) => setErrorMsg(getErrorMsg(err)),
    });
  };

  const handleCopySecret = (): void => {
    if (!qrData) return;
    void navigator.clipboard.writeText(qrData.secret);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  // ── Render ────────────────────────────────────────────────────────────────

  return (
    <div style={cardStyle}>
      <div style={headerStyle}>
        <span style={{ fontSize: 28 }}>🔐</span>
        <div>
          <h2 style={titleStyle}>Two-Factor Authentication</h2>
          <p style={subtitleStyle}>
            {isEnabled || step === 'enabled' || step === 'backup_codes'
              ? 'Your account is protected with 2FA'
              : 'Add an extra layer of security to your account'}
          </p>
        </div>
        <StatusBadge enabled={isEnabled || step === 'enabled' || step === 'backup_codes'} />
      </div>

      <div style={{ marginTop: 'var(--space-5)' }}>
        {/* ── idle: not set up ───────────────────────────────────────────── */}
        {step === 'idle' && (
          <div>
            <p style={bodyTextStyle}>
              Use an authenticator app like <strong>Google Authenticator</strong>, <strong>Authy</strong>, or{' '}
              <strong>1Password</strong> to generate time-based codes for each login.
            </p>
            <button id="2fa-begin-btn" style={primaryBtnStyle} onClick={handleBeginSetup}>
              Enable 2FA
            </button>
          </div>
        )}

        {/* ── loading QR ─────────────────────────────────────────────────── */}
        {step === 'loading_qr' && (
          <div style={centeredStyle}>
            <Spinner />
            <p style={{ ...subtitleStyle, marginTop: 'var(--space-3)' }}>Generating QR code…</p>
          </div>
        )}

        {/* ── scan QR ────────────────────────────────────────────────────── */}
        {step === 'scan' && qrData && (
          <div>
            <p style={bodyTextStyle}>
              Scan this QR code with your authenticator app, then enter the 6-digit code to verify.
            </p>

            {/* QR Code */}
            <div style={qrContainerStyle}>
              <img src={qrData.qrCodeUrl} alt="QR Code for 2FA setup" width={180} height={180} style={{ imageRendering: 'pixelated' }} />
            </div>

            {/* Manual entry */}
            <details style={{ marginBottom: 'var(--space-4)' }}>
              <summary style={{ fontSize: 'var(--font-size-sm)', color: 'var(--accent)', cursor: 'pointer', userSelect: 'none' }}>
                Can't scan? Enter manually
              </summary>
              <div style={secretBoxStyle}>
                <code style={{ fontSize: 'var(--font-size-sm)', letterSpacing: '0.08em', wordBreak: 'break-all' }}>
                  {qrData.secret}
                </code>
                <button style={ghostBtnStyle} onClick={handleCopySecret}>
                  {copied ? '✓ Copied' : 'Copy'}
                </button>
              </div>
            </details>

            <button
              id="2fa-next-btn"
              style={primaryBtnStyle}
              onClick={() => { setOtpInput(''); setStep('verify'); }}
            >
              I've scanned it — Next →
            </button>
          </div>
        )}

        {/* ── verify OTP ─────────────────────────────────────────────────── */}
        {step === 'verify' && (
          <div>
            <p style={bodyTextStyle}>Enter the 6-digit code from your authenticator app to complete setup.</p>

            <OtpInput value={otpInput} onChange={setOtpInput} id="2fa-verify-input" />

            {errorMsg && <ErrorBanner message={errorMsg} />}

            <div style={{ display: 'flex', gap: 'var(--space-3)', marginTop: 'var(--space-4)' }}>
              <button style={ghostBtnStyle} onClick={() => setStep('scan')}>← Back</button>
              <button
                id="2fa-verify-btn"
                style={{ ...primaryBtnStyle, flex: 1, marginTop: 0 }}
                disabled={otpInput.length < 6 || verify2FA.isPending}
                onClick={handleVerify}
              >
                {verify2FA.isPending ? 'Verifying…' : 'Verify & Enable'}
              </button>
            </div>
          </div>
        )}

        {/* ── backup codes ───────────────────────────────────────────────── */}
        {step === 'backup_codes' && (
          <div>
            <div style={successBannerStyle}>
              <span>✅</span>
              <span>2FA enabled! Save these backup codes — each can only be used once.</span>
            </div>

            <div style={backupGridStyle}>
              {backupCodes.map((code, i) => (
                <code key={i} style={backupCodeStyle}>{code}</code>
              ))}
            </div>

            <button
              style={secondaryBtnStyle}
              onClick={() => {
                void navigator.clipboard.writeText(backupCodes.join('\n'));
                setCopied(true);
                setTimeout(() => setCopied(false), 2000);
              }}
            >
              {copied ? '✓ Copied' : '📋 Copy all codes'}
            </button>

            <button
              id="2fa-done-btn"
              style={{ ...primaryBtnStyle, marginTop: 'var(--space-3)' }}
              onClick={() => setStep('enabled')}
            >
              Done — I've saved my codes
            </button>
          </div>
        )}

        {/* ── enabled state ──────────────────────────────────────────────── */}
        {step === 'enabled' && (
          <div>
            <div style={successBannerStyle}>
              <span>🛡️</span>
              <span>2FA is active. Your account is protected.</span>
            </div>
            <button
              id="2fa-disable-btn"
              style={dangerBtnStyle}
              onClick={() => { setOtpInput(''); setStep('disable_confirm'); }}
            >
              Disable 2FA
            </button>
          </div>
        )}

        {/* ── disable confirm ────────────────────────────────────────────── */}
        {step === 'disable_confirm' && (
          <div>
            <div style={warningBannerStyle}>
              <span>⚠️</span>
              <span>Enter your current authenticator code to confirm disabling 2FA.</span>
            </div>

            <OtpInput value={otpInput} onChange={setOtpInput} id="2fa-disable-input" />

            {errorMsg && <ErrorBanner message={errorMsg} />}

            <div style={{ display: 'flex', gap: 'var(--space-3)', marginTop: 'var(--space-4)' }}>
              <button style={ghostBtnStyle} onClick={() => setStep('enabled')}>← Cancel</button>
              <button
                id="2fa-confirm-disable-btn"
                style={{ ...dangerBtnStyle, flex: 1 }}
                disabled={otpInput.length < 6 || disable2FA.isPending}
                onClick={handleDisable}
              >
                {disable2FA.isPending ? 'Disabling…' : 'Confirm Disable'}
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

// ─── Sub-components ───────────────────────────────────────────────────────────

function OtpInput({ value, onChange, id }: { value: string; onChange: (v: string) => void; id: string }): React.ReactElement {
  return (
    <input
      id={id}
      type="text"
      inputMode="numeric"
      value={value}
      onChange={(e) => onChange(e.target.value.replace(/\D/g, '').slice(0, 6))}
      placeholder="000 000"
      maxLength={6}
      style={otpInputStyle}
      autoFocus
    />
  );
}

function StatusBadge({ enabled }: { enabled: boolean }): React.ReactElement {
  return (
    <span style={{
      marginLeft: 'auto',
      padding: '4px 12px',
      borderRadius: 'var(--radius-full)',
      fontSize: 'var(--font-size-xs)',
      fontWeight: 600,
      background: enabled ? 'rgba(34,197,94,0.15)' : 'rgba(239,68,68,0.12)',
      color: enabled ? '#22c55e' : '#ef4444',
      border: `1px solid ${enabled ? 'rgba(34,197,94,0.3)' : 'rgba(239,68,68,0.2)'}`,
      whiteSpace: 'nowrap' as const,
    }}>
      {enabled ? '✓ Active' : '✗ Inactive'}
    </span>
  );
}

function Spinner(): React.ReactElement {
  return (
    <div style={{
      width: 36, height: 36, borderRadius: '50%',
      border: '3px solid var(--accent-light)',
      borderTopColor: 'var(--accent)',
      animation: 'spin 0.8s linear infinite',
    }} />
  );
}

function ErrorBanner({ message }: { message: string }): React.ReactElement {
  return (
    <div role="alert" style={{
      marginTop: 'var(--space-3)',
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

// ─── Style Objects ────────────────────────────────────────────────────────────

const cardStyle: React.CSSProperties = {
  background: 'var(--surface-0)',
  border: '1px solid var(--border)',
  borderRadius: 'var(--radius-md)',
  padding: 'var(--space-6)',
};

const headerStyle: React.CSSProperties = {
  display: 'flex',
  alignItems: 'center',
  gap: 'var(--space-3)',
  flexWrap: 'wrap',
};

const titleStyle: React.CSSProperties = {
  fontSize: 'var(--font-size-base)',
  fontWeight: 700,
  color: 'var(--text-primary)',
  margin: 0,
};

const subtitleStyle: React.CSSProperties = {
  fontSize: 'var(--font-size-sm)',
  color: 'var(--text-muted)',
  margin: '2px 0 0',
};

const bodyTextStyle: React.CSSProperties = {
  fontSize: 'var(--font-size-sm)',
  color: 'var(--text-secondary)',
  lineHeight: 1.6,
  marginBottom: 'var(--space-4)',
};

const centeredStyle: React.CSSProperties = {
  display: 'flex',
  flexDirection: 'column',
  alignItems: 'center',
  padding: 'var(--space-6) 0',
};

const qrContainerStyle: React.CSSProperties = {
  display: 'flex',
  justifyContent: 'center',
  padding: 'var(--space-4)',
  background: '#fff',
  borderRadius: 'var(--radius-md)',
  margin: '0 auto var(--space-4)',
  width: 'fit-content',
  border: '1px solid var(--border)',
};

const secretBoxStyle: React.CSSProperties = {
  display: 'flex',
  alignItems: 'center',
  gap: 'var(--space-3)',
  background: 'var(--surface-1)',
  border: '1px solid var(--border)',
  borderRadius: 'var(--radius-sm)',
  padding: 'var(--space-3)',
  marginTop: 'var(--space-2)',
};

const backupGridStyle: React.CSSProperties = {
  display: 'grid',
  gridTemplateColumns: 'repeat(2, 1fr)',
  gap: 'var(--space-2)',
  margin: 'var(--space-4) 0',
};

const backupCodeStyle: React.CSSProperties = {
  background: 'var(--surface-1)',
  border: '1px solid var(--border)',
  borderRadius: 'var(--radius-sm)',
  padding: '6px 10px',
  fontSize: 'var(--font-size-sm)',
  letterSpacing: '0.1em',
  textAlign: 'center' as const,
  fontFamily: 'monospace',
  color: 'var(--text-primary)',
};

const otpInputStyle: React.CSSProperties = {
  width: '100%',
  background: 'var(--bg-message-input)',
  border: '1.5px solid var(--border)',
  borderRadius: 'var(--radius-md)',
  padding: '14px',
  textAlign: 'center' as const,
  fontSize: '1.8rem',
  letterSpacing: '0.6em',
  color: 'var(--text-primary)',
  marginBottom: 4,
};

const primaryBtnStyle: React.CSSProperties = {
  width: '100%',
  marginTop: 'var(--space-4)',
  background: 'var(--accent)',
  color: '#fff',
  border: 'none',
  borderRadius: 'var(--radius-full)',
  padding: '12px',
  fontWeight: 600,
  fontSize: 'var(--font-size-base)',
  cursor: 'pointer',
};

const secondaryBtnStyle: React.CSSProperties = {
  width: '100%',
  background: 'var(--surface-1)',
  color: 'var(--text-primary)',
  border: '1px solid var(--border)',
  borderRadius: 'var(--radius-full)',
  padding: '11px',
  fontWeight: 500,
  fontSize: 'var(--font-size-sm)',
  cursor: 'pointer',
};

const ghostBtnStyle: React.CSSProperties = {
  background: 'transparent',
  color: 'var(--accent)',
  border: '1px solid var(--border)',
  borderRadius: 'var(--radius-full)',
  padding: '10px 16px',
  fontWeight: 500,
  fontSize: 'var(--font-size-sm)',
  cursor: 'pointer',
};

const dangerBtnStyle: React.CSSProperties = {
  width: '100%',
  marginTop: 'var(--space-4)',
  background: 'rgba(239,68,68,0.1)',
  color: '#ef4444',
  border: '1px solid rgba(239,68,68,0.3)',
  borderRadius: 'var(--radius-full)',
  padding: '12px',
  fontWeight: 600,
  fontSize: 'var(--font-size-sm)',
  cursor: 'pointer',
};

const successBannerStyle: React.CSSProperties = {
  display: 'flex',
  alignItems: 'flex-start',
  gap: 'var(--space-2)',
  padding: 'var(--space-3)',
  background: 'rgba(34,197,94,0.1)',
  border: '1px solid rgba(34,197,94,0.25)',
  borderRadius: 'var(--radius-sm)',
  fontSize: 'var(--font-size-sm)',
  color: '#16a34a',
  marginBottom: 'var(--space-4)',
};

const warningBannerStyle: React.CSSProperties = {
  display: 'flex',
  alignItems: 'flex-start',
  gap: 'var(--space-2)',
  padding: 'var(--space-3)',
  background: 'rgba(234,179,8,0.1)',
  border: '1px solid rgba(234,179,8,0.25)',
  borderRadius: 'var(--radius-sm)',
  fontSize: 'var(--font-size-sm)',
  color: '#a16207',
  marginBottom: 'var(--space-4)',
};

// ─── Helpers ─────────────────────────────────────────────────────────────────

function getErrorMsg(err: unknown): string {
  if (err instanceof Error) {
    const axErr = err as Error & { response?: { data?: { error?: { message?: string } } } };
    return axErr.response?.data?.error?.message ?? err.message;
  }
  return 'Something went wrong';
}
