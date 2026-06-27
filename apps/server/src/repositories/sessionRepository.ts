import { prisma } from '../lib/prisma.js';

// ─── Session management ───────────────────────────────────────────────────────

export async function createSession(data: {
  userId: string;
  refreshToken: string;
  expiresAt: Date;
  ipAddress?: string;
  userAgent?: string;
}) {
  return prisma.session.create({ data });
}

export async function findSessionByToken(refreshToken: string) {
  return prisma.session.findUnique({
    where: { refreshToken },
    include: { user: { include: { profile: true } } },
  });
}

export async function deleteSession(refreshToken: string) {
  return prisma.session.deleteMany({ where: { refreshToken } });
}

export async function deleteAllUserSessions(userId: string) {
  return prisma.session.deleteMany({ where: { userId } });
}

export async function deleteExpiredSessions() {
  return prisma.session.deleteMany({ where: { expiresAt: { lt: new Date() } } });
}

// ─── Audit log ────────────────────────────────────────────────────────────────

export async function writeAuditLog(
  userId: string,
  action: string,
  metadata?: Record<string, unknown>,
) {
  return prisma.auditLog.create({
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    data: { userId, action: action as any, metadata: (metadata ?? null) as any },
  });
}
