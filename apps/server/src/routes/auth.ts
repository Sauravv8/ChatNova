import type { Router as ExpressRouter } from 'express';
import { Router } from 'express';
import passport from 'passport';
import { Strategy as GoogleStrategy } from 'passport-google-oauth20';
import * as authController from '../controllers/authController.js';
import { validate } from '../middlewares/validate.js';
import { requireAuth } from '../middlewares/auth.js';
import { authRateLimit } from '../middlewares/rateLimit.js';
import { RegisterSchema, LoginSchema, TwoFAVerifySchema } from '@chatsphere/shared';

const router: ExpressRouter = Router();

// ── Google OAuth Strategy ─────────────────────────────────────────────────────
if (process.env['GOOGLE_CLIENT_ID'] && process.env['GOOGLE_CLIENT_SECRET']) {
  passport.use(
    new GoogleStrategy(
      {
        clientID: process.env['GOOGLE_CLIENT_ID'],
        clientSecret: process.env['GOOGLE_CLIENT_SECRET'],
        callbackURL: `${process.env['SERVER_URL'] ?? 'http://localhost:4000'}/api/auth/google/callback`,
      },
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      (_accessToken: string, _refreshToken: string, profile: any, done: (err: null, user: any) => void) => {
        done(null, profile);
      },
    ),
  );
}

// ── Auth Routes ───────────────────────────────────────────────────────────────

// POST /api/auth/register
router.post(
  '/register',
  authRateLimit,
  validate(RegisterSchema),
  authController.register,
);

// POST /api/auth/login
router.post(
  '/login',
  authRateLimit,
  validate(LoginSchema),
  authController.login,
);

// POST /api/auth/refresh
router.post('/refresh', authController.refresh);

// POST /api/auth/logout
router.post('/logout', authController.logout);

// POST /api/auth/logout-all
router.post('/logout-all', requireAuth, authController.logoutAll);

// ── 2FA Routes ────────────────────────────────────────────────────────────────

// POST /api/auth/2fa/setup — initiate 2FA (returns QR code)
router.post('/2fa/setup', requireAuth, authController.setup2FA);

// POST /api/auth/2fa/verify — verify TOTP and enable 2FA
router.post(
  '/2fa/verify',
  requireAuth,
  validate(TwoFAVerifySchema),
  authController.verify2FA,
);

// POST /api/auth/2fa/disable
router.post(
  '/2fa/disable',
  requireAuth,
  validate(TwoFAVerifySchema),
  authController.disable2FA,
);

// ── Google OAuth ──────────────────────────────────────────────────────────────

// GET /api/auth/google
router.get(
  '/google',
  passport.authenticate('google', {
    scope: ['profile', 'email'],
    session: false,
  }),
);

// GET /api/auth/google/callback
router.get(
  '/google/callback',
  passport.authenticate('google', { session: false, failureRedirect: '/login?error=oauth' }),
  authController.googleCallback,
);

export default router;
