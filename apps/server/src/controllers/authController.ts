import type { Request, Response } from 'express';
import * as authService from '../services/authService.js';
import { getRefreshCookieOptions } from '../lib/jwt.js';
import { logger } from '../lib/logger.js';

const COOKIE_NAME = 'refreshToken';

function sendAuthResponse(res: Response, result: authService.AuthResult): void {
  res.cookie(COOKIE_NAME, result.refreshToken, getRefreshCookieOptions());
  res.json({
    success: true,
    data: {
      accessToken: result.accessToken,
      expiresIn: result.expiresIn,
      user: result.user,
    },
  });
}

// POST /api/auth/register
export async function register(req: Request, res: Response): Promise<void> {
  try {
    const result = await authService.register(
      req.body as Parameters<typeof authService.register>[0],
      req.ip,
      req.headers['user-agent'],
    );
    res.status(201);
    sendAuthResponse(res, result);
  } catch (err) {
    if (err instanceof authService.AuthError) {
      res.status(err.status).json({ success: false, error: { code: err.code, message: err.message } });
      return;
    }
    throw err;
  }
}

// POST /api/auth/login
export async function login(req: Request, res: Response): Promise<void> {
  try {
    const result = await authService.login(
      req.body as Parameters<typeof authService.login>[0],
      req.ip,
      req.headers['user-agent'],
    );

    if ('requires2FA' in result) {
      res.status(200).json({ success: true, data: { requires2FA: true, userId: result.userId } });
      return;
    }

    sendAuthResponse(res, result);
  } catch (err) {
    if (err instanceof authService.AuthError) {
      res.status(err.status).json({ success: false, error: { code: err.code, message: err.message } });
      return;
    }
    throw err;
  }
}

// POST /api/auth/refresh
export async function refresh(req: Request, res: Response): Promise<void> {
  try {
    const refreshToken = (req.cookies as Record<string, string | undefined>)[COOKIE_NAME];
    if (!refreshToken) {
      res.status(401).json({ success: false, error: { code: 'NO_REFRESH_TOKEN', message: 'No refresh token provided' } });
      return;
    }

    const result = await authService.refreshAccessToken(refreshToken);
    res.json({ success: true, data: result });
  } catch (err) {
    if (err instanceof authService.AuthError) {
      res.clearCookie(COOKIE_NAME, { path: '/api/auth' });
      res.status(err.status).json({ success: false, error: { code: err.code, message: err.message } });
      return;
    }
    throw err;
  }
}

// POST /api/auth/logout
export async function logout(req: Request, res: Response): Promise<void> {
  const refreshToken = (req.cookies as Record<string, string | undefined>)[COOKIE_NAME];
  if (refreshToken && req.user) {
    await authService.logout(refreshToken, req.user.userId);
  }
  res.clearCookie(COOKIE_NAME, { path: '/api/auth' });
  res.json({ success: true, data: { message: 'Logged out successfully' } });
}

// POST /api/auth/logout-all  
export async function logoutAll(req: Request, res: Response): Promise<void> {
  if (!req.user) {
    res.status(401).json({ success: false, error: { code: 'UNAUTHORIZED', message: 'Not authenticated' } });
    return;
  }
  await authService.logoutAll(req.user.userId);
  res.clearCookie(COOKIE_NAME, { path: '/api/auth' });
  res.json({ success: true, data: { message: 'All sessions revoked' } });
}

// POST /api/auth/2fa/setup
export async function setup2FA(req: Request, res: Response): Promise<void> {
  try {
    if (!req.user) { res.status(401).json({ success: false, error: { code: 'UNAUTHORIZED', message: 'Not authenticated' } }); return; }
    const result = await authService.setup2FA(req.user.userId, '');
    res.json({ success: true, data: result });
  } catch (err) {
    if (err instanceof authService.AuthError) {
      res.status(err.status).json({ success: false, error: { code: err.code, message: err.message } });
      return;
    }
    throw err;
  }
}

// POST /api/auth/2fa/verify
export async function verify2FA(req: Request, res: Response): Promise<void> {
  try {
    if (!req.user) { res.status(401).json({ success: false, error: { code: 'UNAUTHORIZED', message: 'Not authenticated' } }); return; }
    const { token } = req.body as { token: string };
    const result = await authService.verify2FASetup(req.user.userId, token);
    res.json({ success: true, data: result });
  } catch (err) {
    if (err instanceof authService.AuthError) {
      res.status(err.status).json({ success: false, error: { code: err.code, message: err.message } });
      return;
    }
    throw err;
  }
}

// POST /api/auth/2fa/disable
export async function disable2FA(req: Request, res: Response): Promise<void> {
  try {
    if (!req.user) { res.status(401).json({ success: false, error: { code: 'UNAUTHORIZED', message: 'Not authenticated' } }); return; }
    const { token } = req.body as { token: string };
    await authService.disable2FA(req.user.userId, token);
    res.json({ success: true, data: { message: '2FA disabled' } });
  } catch (err) {
    if (err instanceof authService.AuthError) {
      res.status(err.status).json({ success: false, error: { code: err.code, message: err.message } });
      return;
    }
    throw err;
  }
}

// GET /api/auth/google/callback (called by Passport)
export async function googleCallback(req: Request, res: Response): Promise<void> {
  try {
    const profile = req.user as unknown as {
      id: string; emails: Array<{ value: string }>; displayName: string; photos: Array<{ value: string }>
    };
    const result = await authService.handleOAuthLogin(
      'google',
      profile.id,
      {
        email: profile.emails[0]?.value ?? '',
        displayName: profile.displayName,
        avatarUrl: profile.photos[0]?.value,
      },
      req.ip,
      req.headers['user-agent'],
    );

    // For OAuth flow, redirect with token in URL param (client picks it up)
    const clientUrl = process.env['CLIENT_URL'] ?? 'http://localhost:5173';
    res.cookie('refreshToken', result.refreshToken, getRefreshCookieOptions());
    res.redirect(`${clientUrl}/auth/callback?token=${result.accessToken}`);
  } catch (err) {
    logger.error('Google OAuth callback error', { error: err });
    const clientUrl = process.env['CLIENT_URL'] ?? 'http://localhost:5173';
    res.redirect(`${clientUrl}/login?error=oauth_failed`);
  }
}
