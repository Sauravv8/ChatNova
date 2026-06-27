import jwt from 'jsonwebtoken';
import type { JwtPayload } from '../middlewares/auth.js';

const ACCESS_TTL = parseInt(process.env['JWT_ACCESS_TTL'] ?? '900', 10);   // 15 min
const REFRESH_TTL = parseInt(process.env['JWT_REFRESH_TTL'] ?? '604800', 10); // 7 days

function requireSecret(key: string): string {
  const val = process.env[key];
  if (!val) throw new Error(`Environment variable ${key} is required`);
  return val;
}

export function signAccessToken(payload: Omit<JwtPayload, 'iat' | 'exp'>): string {
  return jwt.sign(payload, requireSecret('JWT_ACCESS_SECRET'), {
    expiresIn: ACCESS_TTL,
  });
}

export function signRefreshToken(userId: string): string {
  return jwt.sign({ userId }, requireSecret('JWT_REFRESH_SECRET'), {
    expiresIn: REFRESH_TTL,
  });
}

export function verifyRefreshToken(token: string): { userId: string } {
  return jwt.verify(token, requireSecret('JWT_REFRESH_SECRET')) as { userId: string };
}

export function getRefreshCookieOptions(): {
  httpOnly: boolean;
  secure: boolean;
  sameSite: 'strict' | 'lax' | 'none';
  maxAge: number;
  path: string;
} {
  return {
    httpOnly: true,
    secure: process.env['NODE_ENV'] === 'production',
    sameSite: 'strict',
    maxAge: REFRESH_TTL * 1000, // ms
    path: '/api/auth',
  };
}

export const ACCESS_EXPIRES_IN = ACCESS_TTL;
