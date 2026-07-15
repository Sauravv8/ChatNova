import { prisma } from '../lib/prisma.js';

// ─── Types ────────────────────────────────────────────────────────────────────

export interface ReactionSummary {
  emoji: string;
  count: number;
  userIds: string[];
}

// ─── Queries ─────────────────────────────────────────────────────────────────

export async function addReaction(
  messageId: string,
  userId: string,
  emoji: string,
): Promise<{ id: string }> {
  // Upsert: if already exists, just return it
  const existing = await prisma.messageReaction.findUnique({
    where: { messageId_userId_emoji: { messageId, userId, emoji } },
    select: { id: true },
  });
  if (existing) return existing;

  return prisma.messageReaction.create({
    data: { messageId, userId, emoji },
    select: { id: true },
  });
}

export async function removeReaction(
  messageId: string,
  userId: string,
  emoji: string,
): Promise<void> {
  await prisma.messageReaction.deleteMany({
    where: { messageId, userId, emoji },
  });
}

export async function getReactionsForMessage(
  messageId: string,
): Promise<ReactionSummary[]> {
  const reactions = await prisma.messageReaction.findMany({
    where: { messageId },
    select: { emoji: true, userId: true },
    orderBy: { createdAt: 'asc' },
  });

  // Group by emoji
  const map = new Map<string, string[]>();
  for (const r of reactions) {
    const existing = map.get(r.emoji) ?? [];
    existing.push(r.userId);
    map.set(r.emoji, existing);
  }

  return [...map.entries()].map(([emoji, userIds]) => ({
    emoji,
    count: userIds.length,
    userIds,
  }));
}

export async function getReactionsForMessages(
  messageIds: string[],
): Promise<Map<string, ReactionSummary[]>> {
  if (messageIds.length === 0) return new Map();

  const reactions = await prisma.messageReaction.findMany({
    where: { messageId: { in: messageIds } },
    select: { messageId: true, emoji: true, userId: true },
    orderBy: { createdAt: 'asc' },
  });

  const result = new Map<string, ReactionSummary[]>();

  // Group by messageId then emoji
  const byMessage = new Map<string, Map<string, string[]>>();
  for (const r of reactions) {
    if (!byMessage.has(r.messageId)) byMessage.set(r.messageId, new Map());
    const emojiMap = byMessage.get(r.messageId)!;
    const existing = emojiMap.get(r.emoji) ?? [];
    existing.push(r.userId);
    emojiMap.set(r.emoji, existing);
  }

  for (const [msgId, emojiMap] of byMessage) {
    result.set(
      msgId,
      [...emojiMap.entries()].map(([emoji, userIds]) => ({
        emoji,
        count: userIds.length,
        userIds,
      })),
    );
  }

  return result;
}
