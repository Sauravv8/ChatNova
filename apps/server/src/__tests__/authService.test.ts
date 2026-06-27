import { describe, it, expect, vi, beforeEach } from 'vitest';
import bcrypt from 'bcryptjs';

// ─── Mock all external dependencies ──────────────────────────────────────────
vi.mock('../lib/prisma.js', () => ({ prisma: {} }));
vi.mock('../lib/logger.js', () => ({
  logger: { info: vi.fn(), warn: vi.fn(), error: vi.fn(), debug: vi.fn() },
}));
vi.mock('../lib/jwt.js', () => ({
  signAccessToken: vi.fn(() => 'mock-access-token'),
  signRefreshToken: vi.fn(() => 'mock-refresh-token'),
  verifyRefreshToken: vi.fn(() => ({ userId: 'user-1' })),
  ACCESS_EXPIRES_IN: 900,
}));
vi.mock('../lib/twoFactor.js', () => ({
  generateTotpSecret: vi.fn(() => ({ secret: 'TOTP_SECRET', otpauthUrl: 'otpauth://...' })),
  generateQrCodeDataUrl: vi.fn(async () => 'data:image/png;base64,...'),
  verifyTotpToken: vi.fn(() => true),
  generateBackupCodes: vi.fn(() => ({
    plaintext: Array(10).fill('ABCD1234'),
    hashed: Array(10).fill('$2b$12$hashed'),
  })),
  verifyBackupCode: vi.fn(async () => ({ valid: false, matchedIndex: -1 })),
}));

// ─── Mock repositories ────────────────────────────────────────────────────────
const mockUser = {
  id: 'user-1',
  email: 'test@example.com',
  username: 'testuser',
  displayName: 'Test User',
  passwordHash: bcrypt.hashSync('Password1', 4), // low rounds for tests
  role: 'USER',
  isVerified: false,
  isBanned: false,
  bannedReason: null,
  bannedAt: null,
  profile: { avatarUrl: null, bio: null },
  createdAt: new Date(),
  updatedAt: new Date(),
  lastSeen: null,
  status: 'OFFLINE',
};

vi.mock('../repositories/userRepository.js', () => ({
  findUserByEmail: vi.fn(async (email: string) =>
    email === 'test@example.com' ? mockUser : null,
  ),
  findUserByUsername: vi.fn(async () => null),
  findUserById: vi.fn(async (id: string) => (id === 'user-1' ? mockUser : null)),
  createUser: vi.fn(async () => mockUser),
  getTwoFAConfig: vi.fn(async () => null),
  upsertTwoFAConfig: vi.fn(async () => ({})),
  updateBackupCodes: vi.fn(async () => ({})),
}));

vi.mock('../repositories/sessionRepository.js', () => ({
  createSession: vi.fn(async () => ({})),
  findSessionByToken: vi.fn(async (token: string) =>
    token === 'valid-token'
      ? { user: mockUser, expiresAt: new Date(Date.now() + 86400000) }
      : null,
  ),
  deleteSession: vi.fn(async () => ({})),
  deleteAllUserSessions: vi.fn(async () => ({})),
  writeAuditLog: vi.fn(async () => ({})),
}));

// ─── Import after mocks ───────────────────────────────────────────────────────
import * as authService from '../services/authService.js';

// ─── Tests ────────────────────────────────────────────────────────────────────

describe('AuthService — register', () => {
  it('should register a new user and return tokens', async () => {
    const result = await authService.register({
      email: 'new@example.com',
      username: 'newuser',
      password: 'Password1',
    });
    expect(result.accessToken).toBe('mock-access-token');
    expect(result.refreshToken).toBe('mock-refresh-token');
    expect(result.user.email).toBe('test@example.com');
  });

  it('should throw EMAIL_TAKEN for existing email', async () => {
    await expect(
      authService.register({
        email: 'test@example.com',
        username: 'different',
        password: 'Password1',
      }),
    ).rejects.toMatchObject({ code: 'EMAIL_TAKEN', status: 400 });
  });
});

describe('AuthService — login', () => {
  it('should login with correct credentials', async () => {
    const result = await authService.login({
      email: 'test@example.com',
      password: 'Password1',
    });
    expect('accessToken' in result).toBe(true);
  });

  it('should reject wrong password', async () => {
    await expect(
      authService.login({ email: 'test@example.com', password: 'WrongPass1' }),
    ).rejects.toMatchObject({ code: 'INVALID_CREDENTIALS', status: 401 });
  });

  it('should reject unknown email', async () => {
    await expect(
      authService.login({ email: 'unknown@example.com', password: 'Password1' }),
    ).rejects.toMatchObject({ code: 'INVALID_CREDENTIALS', status: 401 });
  });

  it('should return requires2FA when 2FA enabled but no TOTP code', async () => {
    const { getTwoFAConfig } = await import('../repositories/userRepository.js');
    vi.mocked(getTwoFAConfig).mockResolvedValueOnce({
      id: '1',
      userId: 'user-1',
      secret: 'TOTP_SECRET',
      isEnabled: true,
      backupCodes: [],
      createdAt: new Date(),
      updatedAt: new Date(),
    });

    const result = await authService.login({
      email: 'test@example.com',
      password: 'Password1',
    });
    expect('requires2FA' in result).toBe(true);
  });
});

describe('AuthService — refreshAccessToken', () => {
  it('should return new access token for valid refresh token', async () => {
    const result = await authService.refreshAccessToken('valid-token');
    expect(result.accessToken).toBe('mock-access-token');
    expect(result.expiresIn).toBe(900);
  });

  it('should throw for invalid token signature', async () => {
    const { verifyRefreshToken } = await import('../lib/jwt.js');
    vi.mocked(verifyRefreshToken).mockImplementationOnce(() => {
      throw new Error('invalid signature');
    });
    await expect(authService.refreshAccessToken('bad-token')).rejects.toMatchObject({
      code: 'INVALID_REFRESH_TOKEN',
    });
  });

  it('should throw SESSION_NOT_FOUND for revoked session', async () => {
    await expect(authService.refreshAccessToken('revoked-token')).rejects.toMatchObject({
      code: 'SESSION_NOT_FOUND',
    });
  });
});

describe('AuthService — 2FA', () => {
  it('setup2FA should return qrCode and secret', async () => {
    const result = await authService.setup2FA('user-1', 'test@example.com');
    expect(result.secret).toBe('TOTP_SECRET');
    expect(result.qrCodeUrl).toContain('data:image/png');
  });

  it('verify2FASetup should enable 2FA and return backup codes', async () => {
    const { getTwoFAConfig } = await import('../repositories/userRepository.js');
    vi.mocked(getTwoFAConfig).mockResolvedValueOnce({
      id: '1', userId: 'user-1', secret: 'TOTP_SECRET', isEnabled: false,
      backupCodes: [], createdAt: new Date(), updatedAt: new Date(),
    });

    const result = await authService.verify2FASetup('user-1', '123456');
    expect(result.backupCodes).toHaveLength(10);
  });
});
