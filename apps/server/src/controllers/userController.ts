import type { Request, Response } from 'express';
import * as userService from '../services/userService.js';
import { AuthError } from '../services/authService.js';
import type { UpdateProfileInput, ChangePasswordInput } from '@chatsphere/shared';

// GET /api/users/me
export async function getMe(req: Request, res: Response): Promise<void> {
  try {
    if (!req.user) { res.status(401).json({ success: false, error: { code: 'UNAUTHORIZED', message: 'Not authenticated' } }); return; }
    const profile = await userService.getMyProfile(req.user.userId);
    res.json({ success: true, data: profile });
  } catch (err) {
    if (err instanceof AuthError) { res.status(err.status).json({ success: false, error: { code: err.code, message: err.message } }); return; }
    throw err;
  }
}

// PATCH /api/users/me
export async function updateMe(req: Request, res: Response): Promise<void> {
  try {
    if (!req.user) { res.status(401).json({ success: false, error: { code: 'UNAUTHORIZED', message: 'Not authenticated' } }); return; }
    const profile = await userService.updateMyProfile(req.user.userId, req.body as UpdateProfileInput);
    res.json({ success: true, data: profile });
  } catch (err) {
    if (err instanceof AuthError) { res.status(err.status).json({ success: false, error: { code: err.code, message: err.message } }); return; }
    throw err;
  }
}

// PATCH /api/users/me/password
export async function changePassword(req: Request, res: Response): Promise<void> {
  try {
    if (!req.user) { res.status(401).json({ success: false, error: { code: 'UNAUTHORIZED', message: 'Not authenticated' } }); return; }
    await userService.changePassword(req.user.userId, req.body as ChangePasswordInput);
    res.json({ success: true, data: { message: 'Password updated successfully' } });
  } catch (err) {
    if (err instanceof AuthError) { res.status(err.status).json({ success: false, error: { code: err.code, message: err.message } }); return; }
    throw err;
  }
}

// POST /api/users/me/avatar
export async function uploadAvatar(req: Request, res: Response): Promise<void> {
  try {
    if (!req.user) { res.status(401).json({ success: false, error: { code: 'UNAUTHORIZED', message: 'Not authenticated' } }); return; }
    if (!req.file) { res.status(400).json({ success: false, error: { code: 'NO_FILE', message: 'No file provided' } }); return; }

    const result = await userService.uploadAvatar(
      req.user.userId,
      req.file.buffer,
      req.file.mimetype,
    );
    res.json({ success: true, data: result });
  } catch (err) {
    if (err instanceof AuthError) { res.status(err.status).json({ success: false, error: { code: err.code, message: err.message } }); return; }
    throw err;
  }
}

// GET /api/users/:userId
export async function getUserById(req: Request, res: Response): Promise<void> {
  try {
    const params = req.params as Record<string, string>;
    const profile = await userService.getUserById(params['userId'] ?? '');
    res.json({ success: true, data: profile });
  } catch (err) {
    if (err instanceof AuthError) { res.status(err.status).json({ success: false, error: { code: err.code, message: err.message } }); return; }
    throw err;
  }
}

// GET /api/users/search?q=
export async function searchUsers(req: Request, res: Response): Promise<void> {
  try {
    const q = ((req.query as Record<string, string>)['q'] ?? '').trim();
    if (!q || q.length < 2) {
      res.json({ success: true, data: [] });
      return;
    }
    const users = await userService.searchUsers(req.user!.userId, q);
    res.json({ success: true, data: users });
  } catch (err) {
    if (err instanceof AuthError) { res.status(err.status).json({ success: false, error: { code: err.code, message: err.message } }); return; }
    throw err;
  }
}
