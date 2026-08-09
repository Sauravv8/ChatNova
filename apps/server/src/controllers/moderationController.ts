import type { Request, Response, NextFunction } from 'express';
import * as moderationRepo from '../repositories/moderationRepository.js';
import type { ReportReason } from '@prisma/client';

// ─── Block User ──────────────────────────────────────────────────────────────

export async function blockUser(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const userId = req.user!.userId;
    const targetId = String(req.params['userId'] ?? '');
    if (userId === targetId) { res.status(400).json({ success: false, error: 'Cannot block yourself' }); return; }

    await moderationRepo.blockUser(userId, targetId);
    await moderationRepo.writeAuditLog(userId, 'USER_BANNED', { blockedUserId: targetId });
    res.json({ success: true, message: 'User blocked' });
  } catch (err) { next(err); }
}

export async function unblockUser(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const userId = req.user!.userId;
    const targetId = String(req.params['userId'] ?? '');
    await moderationRepo.unblockUser(userId, targetId);
    await moderationRepo.writeAuditLog(userId, 'USER_UNBANNED', { unblockedUserId: targetId });
    res.json({ success: true, message: 'User unblocked' });
  } catch (err) { next(err); }
}

export async function getBlockedUsers(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const blocked = await moderationRepo.getBlockedUsers(req.user!.userId);
    res.json({ success: true, data: blocked });
  } catch (err) { next(err); }
}

export async function isBlocked(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const userId = req.user!.userId;
    const targetId = String(req.params['userId'] ?? '');
    const blocked = await moderationRepo.isBlocked(userId, targetId);
    res.json({ success: true, data: { isBlocked: blocked } });
  } catch (err) { next(err); }
}

// ─── Report User ─────────────────────────────────────────────────────────────

export async function reportUser(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const userId = req.user!.userId;
    const { reportedId, reason, description } = req.body as {
      reportedId?: string;
      reason?: ReportReason;
      description?: string;
    };
    if (!reportedId || !reason) { res.status(400).json({ success: false, error: 'reportedId and reason are required' }); return; }
    if (userId === reportedId) { res.status(400).json({ success: false, error: 'Cannot report yourself' }); return; }

    const report = await moderationRepo.createReport(userId, reportedId, reason, description);
    res.status(201).json({ success: true, data: report });
  } catch (err) { next(err); }
}
