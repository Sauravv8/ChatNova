import { prisma } from '../lib/prisma.js';
import type { AuditAction, ReportReason, Prisma } from '@prisma/client';

// ─── Block ───────────────────────────────────────────────────────────────────

export async function blockUser(blockerId: string, blockedId: string): Promise<void> {
  await prisma.blockedUser.upsert({
    where: { blockerId_blockedId: { blockerId, blockedId } },
    create: { blockerId, blockedId },
    update: {},
  });
}

export async function unblockUser(blockerId: string, blockedId: string): Promise<void> {
  await prisma.blockedUser.deleteMany({ where: { blockerId, blockedId } });
}

export async function isBlocked(blockerId: string, blockedId: string): Promise<boolean> {
  const record = await prisma.blockedUser.findUnique({
    where: { blockerId_blockedId: { blockerId, blockedId } },
    select: { id: true },
  });
  return !!record;
}

export async function getBlockedUsers(userId: string): Promise<{ id: string; blockedId: string; displayName: string; username: string; avatarUrl: string | null; createdAt: Date }[]> {
  const records = await prisma.blockedUser.findMany({
    where: { blockerId: userId },
    include: {
      blocked: {
        select: { id: true, displayName: true, username: true, profile: { select: { avatarUrl: true } } },
      },
    },
    orderBy: { createdAt: 'desc' },
  });
  return records.map((r) => ({
    id: r.id,
    blockedId: r.blockedId,
    displayName: r.blocked.displayName,
    username: r.blocked.username,
    avatarUrl: r.blocked.profile?.avatarUrl ?? null,
    createdAt: r.createdAt,
  }));
}

// ─── Report ──────────────────────────────────────────────────────────────────

export async function createReport(
  reporterId: string,
  reportedId: string,
  reason: ReportReason,
  description?: string,
): Promise<{ id: string }> {
  const report = await prisma.report.create({
    data: { reporterId, reportedId, reason, description },
    select: { id: true },
  });
  return report;
}

// ─── Audit Log ───────────────────────────────────────────────────────────────

export async function writeAuditLog(
  userId: string,
  action: AuditAction,
  metadata?: Record<string, unknown>,
): Promise<void> {
  await prisma.auditLog.create({
    data: { userId, action, metadata: (metadata ?? undefined) as Prisma.InputJsonValue | undefined },
  });
}
