import { prisma } from '../lib/prisma.js';
import { decryptMessage } from '../lib/crypto.js';

// ─── Types ────────────────────────────────────────────────────────────────────

export interface ConversationPreview {
  id: string;
  type: string;
  name: string | null;
  avatarUrl: string | null;
  updatedAt: Date;
  lastMessage: {
    id: string;
    content: string | null;
    type: string;
    senderId: string;
    createdAt: Date;
  } | null;
  otherMember: {
    id: string;
    displayName: string;
    avatarUrl: string | null;
    status: string;
  } | null;
  unreadCount: number;
}

// ─── Queries ─────────────────────────────────────────────────────────────────

export async function findOrCreateDirect(
  userId: string,
  participantId: string,
): Promise<{ id: string; isNew: boolean }> {
  // Find existing direct conversation containing both users
  const existing = await prisma.conversation.findFirst({
    where: {
      type: 'DIRECT',
      AND: [
        { members: { some: { userId } } },
        { members: { some: { userId: participantId } } },
      ],
    },
    select: { id: true },
  });
  if (existing) return { id: existing.id, isNew: false };

  const conv = await prisma.conversation.create({
    data: {
      type: 'DIRECT',
      members: {
        create: [{ userId, role: 'MEMBER' }, { userId: participantId, role: 'MEMBER' }],
      },
    },
    select: { id: true },
  });
  return { id: conv.id, isNew: true };
}

export async function getUserConversations(userId: string): Promise<ConversationPreview[]> {
  const memberships = await prisma.conversationMember.findMany({
    where: { userId },
    include: {
      conversation: {
        include: {
          lastMessage: true,
          members: { include: { user: { include: { profile: true } } } },
        },
      },
    },
    orderBy: { conversation: { updatedAt: 'desc' } },
  });

  return memberships.map((m) => {
    const conv = m.conversation;
    const other = conv.type === 'DIRECT'
      ? conv.members.find((mem) => mem.userId !== userId) ?? null
      : null;

    let lastMsgContent: string | null = null;
    const lm = conv.lastMessage;
    if (lm && !lm.deletedAt && lm.content && lm.contentIv && lm.contentTag) {
      try { lastMsgContent = decryptMessage({ ciphertext: lm.content, iv: lm.contentIv, tag: lm.contentTag }); }
      catch { /* ignore */ }
    }

    return {
      id: conv.id,
      type: conv.type,
      name: conv.type === 'DIRECT' ? (other?.user.displayName ?? null) : conv.name,
      avatarUrl: conv.type === 'DIRECT' ? (other?.user.profile?.avatarUrl ?? null) : conv.avatarUrl,
      updatedAt: conv.updatedAt,
      lastMessage: lm
        ? { id: lm.id, content: lm.deletedAt ? null : lastMsgContent, type: lm.type, senderId: lm.senderId, createdAt: lm.createdAt }
        : null,
      otherMember: other
        ? { id: other.userId, displayName: other.user.displayName, avatarUrl: other.user.profile?.avatarUrl ?? null, status: other.user.status }
        : null,
      unreadCount: 0,
    };
  });
}

export async function getConversationById(conversationId: string, userId: string): Promise<ConversationPreview | null> {
  const m = await prisma.conversationMember.findUnique({
    where: { conversationId_userId: { conversationId, userId } },
    include: {
      conversation: {
        include: {
          lastMessage: true,
          members: { include: { user: { include: { profile: true } } } },
        },
      },
    },
  });
  if (!m) return null;

  const conv = m.conversation;
  const other = conv.type === 'DIRECT' ? conv.members.find((mem) => mem.userId !== userId) ?? null : null;
  const lm = conv.lastMessage;

  return {
    id: conv.id,
    type: conv.type,
    name: conv.type === 'DIRECT' ? (other?.user.displayName ?? null) : conv.name,
    avatarUrl: conv.type === 'DIRECT' ? (other?.user.profile?.avatarUrl ?? null) : conv.avatarUrl,
    updatedAt: conv.updatedAt,
    lastMessage: lm ? { id: lm.id, content: null, type: lm.type, senderId: lm.senderId, createdAt: lm.createdAt } : null,
    otherMember: other
      ? { id: other.userId, displayName: other.user.displayName, avatarUrl: other.user.profile?.avatarUrl ?? null, status: other.user.status }
      : null,
    unreadCount: 0,
  };
}

export async function updateLastMessage(conversationId: string, messageId: string): Promise<void> {
  await prisma.conversation.update({
    where: { id: conversationId },
    data: { lastMessageId: messageId, updatedAt: new Date() },
  });
}

export async function isMember(conversationId: string, userId: string): Promise<boolean> {
  const m = await prisma.conversationMember.findUnique({
    where: { conversationId_userId: { conversationId, userId } },
    select: { id: true },
  });
  return !!m;
}

export async function updateLastReadAt(conversationId: string, userId: string): Promise<void> {
  await prisma.conversationMember.update({
    where: { conversationId_userId: { conversationId, userId } },
    data: { lastReadAt: new Date() },
  });
}
