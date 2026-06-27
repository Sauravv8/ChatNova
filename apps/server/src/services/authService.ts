import bcrypt from 'bcryptjs';
import crypto from 'crypto';
import { logger } from '../lib/logger.js';
import { signAccessToken, signRefreshToken, verifyRefreshToken, ACCESS_EXPIRES_IN } from '../lib/jwt.js';
import {
  generateTotpSecret,
  generateQrCodeDataUrl,
  verifyTotpToken,
  generateBackupCodes,
  verifyBackupCode,
} from '../lib/twoFactor.js';
import * as userRepo from '../repositories/userRepository.js';
import * as sessionRepo from '../repositories/sessionRepository.js';
import type { RegisterInput, LoginInput } from '@chatsphere/shared';

const BCRYPT_ROUNDS = 12;

// ─── Types ────────────────────────────────────────────────────────────────────

export interface AuthResult {
  accessToken: string;
  expiresIn: number;
  refreshToken: string;
  user: SafeUser;
}

export interface SafeUser {
  id: string;
  email: string;
  username: string;
  displayName: string;
  avatarUrl: string | null;
  role: string;
  isVerified: boolean;
  twoFAEnabled: boolean;
}

function toSafeUser(
  user: Awaited<ReturnType<typeof userRepo.findUserById>>,
  twoFAEnabled = false,
): SafeUser {
  if (!user) throw new Error('User not found');
  return {
    id: user.id,
    email: user.email,
    username: user.username,
    displayName: user.displayName,
    avatarUrl: user.profile?.avatarUrl ?? null,
    role: user.role,
    isVerified: user.isVerified,
    twoFAEnabled,
  };
}

async function createAuthTokens(
  user: NonNullable<Awaited<ReturnType<typeof userRepo.findUserById>>>,
  ipAddress?: string,
  userAgent?: string,
): Promise<AuthResult> {
  const twoFAConfig = await userRepo.getTwoFAConfig(user.id);
  const twoFAEnabled = twoFAConfig?.isEnabled ?? false;

  const accessToken = signAccessToken({ userId: user.id, role: user.role });
  const refreshToken = signRefreshToken(user.id);

  const expiresAt = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000); // 7 days
  await sessionRepo.createSession({ userId: user.id, refreshToken, expiresAt, ipAddress, userAgent });

  return {
    accessToken,
    expiresIn: ACCESS_EXPIRES_IN,
    refreshToken,
    user: toSafeUser(user, twoFAEnabled),
  };
}

// ─── Register ─────────────────────────────────────────────────────────────────

export class AuthError extends Error {
  constructor(
    public code: string,
    message: string,
    public status: number = 400,
  ) {
    super(message);
    this.name = 'AuthError';
  }
}

export async function register(
  input: RegisterInput,
  ipAddress?: string,
  userAgent?: string,
): Promise<AuthResult> {
  // Check email uniqueness
  const existingEmail = await userRepo.findUserByEmail(input.email);
  if (existingEmail) {
    throw new AuthError('EMAIL_TAKEN', 'An account with this email already exists');
  }

  // Check username uniqueness
  const existingUsername = await userRepo.findUserByUsername(input.username);
  if (existingUsername) {
    throw new AuthError('USERNAME_TAKEN', 'This username is already taken');
  }

  const passwordHash = await bcrypt.hash(input.password, BCRYPT_ROUNDS);
  const displayName = input.displayName ?? input.username;

  const user = await userRepo.createUser({
    email: input.email,
    username: input.username,
    displayName,
    passwordHash,
  });

  await sessionRepo.writeAuditLog(user.id, 'USER_REGISTER', { ip: ipAddress });
  logger.info('User registered', { userId: user.id, email: user.email });

  return createAuthTokens(user, ipAddress, userAgent);
}

// ─── Login ────────────────────────────────────────────────────────────────────

export async function login(
  input: LoginInput,
  ipAddress?: string,
  userAgent?: string,
): Promise<AuthResult | { requires2FA: true; userId: string }> {
  const user = await userRepo.findUserById(
    (await userRepo.findUserByEmail(input.email))?.id ?? '',
  );

  if (!user || !user.passwordHash) {
    throw new AuthError('INVALID_CREDENTIALS', 'Invalid email or password', 401);
  }

  if (user.isBanned) {
    throw new AuthError('ACCOUNT_BANNED', user.bannedReason ?? 'Your account has been suspended', 403);
  }

  const passwordValid = await bcrypt.compare(input.password, user.passwordHash);
  if (!passwordValid) {
    throw new AuthError('INVALID_CREDENTIALS', 'Invalid email or password', 401);
  }

  const twoFAConfig = await userRepo.getTwoFAConfig(user.id);

  // If 2FA enabled — require TOTP token
  if (twoFAConfig?.isEnabled) {
    if (!input.totpCode) {
      return { requires2FA: true, userId: user.id };
    }

    const validTotp = verifyTotpToken(twoFAConfig.secret, input.totpCode);
    if (!validTotp) {
      // Try backup code
      const { valid, matchedIndex } = await verifyBackupCode(input.totpCode, twoFAConfig.backupCodes);
      if (!valid) {
        throw new AuthError('INVALID_2FA_CODE', 'Invalid 2FA code', 401);
      }
      // Consume (remove) the used backup code
      const updatedCodes = [...twoFAConfig.backupCodes];
      updatedCodes.splice(matchedIndex, 1);
      await userRepo.updateBackupCodes(user.id, updatedCodes);
      logger.info('Backup code used', { userId: user.id, remaining: updatedCodes.length });
    }
  }

  await sessionRepo.writeAuditLog(user.id, 'USER_LOGIN', { ip: ipAddress });
  logger.info('User logged in', { userId: user.id });

  return createAuthTokens(user, ipAddress, userAgent);
}

// ─── Refresh Token ────────────────────────────────────────────────────────────

export async function refreshAccessToken(
  refreshToken: string,
): Promise<{ accessToken: string; expiresIn: number }> {
  // Verify JWT signature first (fast)
  let payload: { userId: string };
  try {
    payload = verifyRefreshToken(refreshToken);
  } catch {
    throw new AuthError('INVALID_REFRESH_TOKEN', 'Invalid or expired refresh token', 401);
  }

  // Verify token exists in DB (not revoked)
  const session = await sessionRepo.findSessionByToken(refreshToken);
  if (!session) {
    throw new AuthError('SESSION_NOT_FOUND', 'Session not found or already revoked', 401);
  }

  if (session.expiresAt < new Date()) {
    await sessionRepo.deleteSession(refreshToken);
    throw new AuthError('SESSION_EXPIRED', 'Session has expired, please log in again', 401);
  }

  const user = session.user;
  const accessToken = signAccessToken({ userId: user.id, role: user.role });

  return { accessToken, expiresIn: ACCESS_EXPIRES_IN };
}

// ─── Logout ───────────────────────────────────────────────────────────────────

export async function logout(refreshToken: string, userId: string): Promise<void> {
  await sessionRepo.deleteSession(refreshToken);
  await sessionRepo.writeAuditLog(userId, 'USER_LOGOUT');
}

export async function logoutAll(userId: string): Promise<void> {
  await sessionRepo.deleteAllUserSessions(userId);
  await sessionRepo.writeAuditLog(userId, 'USER_LOGOUT');
}

// ─── 2FA Setup ────────────────────────────────────────────────────────────────

export async function setup2FA(
  userId: string,
  userEmail: string,
): Promise<{ secret: string; qrCodeUrl: string; otpauthUrl: string }> {
  const { secret, otpauthUrl } = generateTotpSecret();
  const qrCodeUrl = await generateQrCodeDataUrl(otpauthUrl);

  // Store secret but keep isEnabled = false until verified
  await userRepo.upsertTwoFAConfig(userId, {
    secret,
    isEnabled: false,
    backupCodes: [],
  });

  logger.info('2FA setup initiated', { userId, email: userEmail });
  return { secret, qrCodeUrl, otpauthUrl };
}

export async function verify2FASetup(
  userId: string,
  token: string,
): Promise<{ backupCodes: string[] }> {
  const config = await userRepo.getTwoFAConfig(userId);
  if (!config) throw new AuthError('2FA_NOT_SETUP', '2FA has not been initialized');

  const valid = verifyTotpToken(config.secret, token);
  if (!valid) throw new AuthError('INVALID_2FA_CODE', 'Invalid TOTP code', 400);

  const { plaintext, hashed } = generateBackupCodes();

  await userRepo.upsertTwoFAConfig(userId, {
    secret: config.secret,
    isEnabled: true,
    backupCodes: hashed,
  });

  await sessionRepo.writeAuditLog(userId, 'TWO_FA_ENABLED');
  logger.info('2FA enabled', { userId });

  return { backupCodes: plaintext }; // Return plaintext ONCE — never stored
}

export async function disable2FA(userId: string, token: string): Promise<void> {
  const config = await userRepo.getTwoFAConfig(userId);
  if (!config?.isEnabled) throw new AuthError('2FA_NOT_ENABLED', '2FA is not enabled');

  const valid = verifyTotpToken(config.secret, token);
  if (!valid) throw new AuthError('INVALID_2FA_CODE', 'Invalid TOTP code', 400);

  await userRepo.upsertTwoFAConfig(userId, {
    secret: '',
    isEnabled: false,
    backupCodes: [],
  });

  await sessionRepo.writeAuditLog(userId, 'TWO_FA_DISABLED');
}

// ─── Google OAuth ─────────────────────────────────────────────────────────────

export async function handleOAuthLogin(
  provider: string,
  providerId: string,
  data: { email: string; displayName: string; avatarUrl?: string },
  ipAddress?: string,
  userAgent?: string,
): Promise<AuthResult> {
  const user = await userRepo.findOrCreateOAuthUser(provider, providerId, data);
  await sessionRepo.writeAuditLog(user.id, 'USER_LOGIN', { provider, ip: ipAddress });
  return createAuthTokens(user, ipAddress, userAgent);
}
