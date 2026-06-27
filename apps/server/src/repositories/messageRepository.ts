import { prisma } from '../lib/prisma.js';
import { encryptMessage, decryptMessage } from '../lib/crypto.js';
import type { Message } from '@prisma/client';

// ─── Types ────────────────────────────────────────────────────────────────────

export interface DecryptedMessage {
  id: string;
  conversationId: string;
  senderId: string;
  content: string | null;
  type: string;
  replyToId: string | null;
  isEdited: boolean;
  editedAt: Date | null;
  deletedAt: Date | null;
  deliveredAt: Date | null;
  readAt: Date | null;
  createdAt: Date;
  sender: {
    id: string;
    displayName: string;
    avatarUrl: string | null;
  };
}

function toDecrypted(msg: Message & { sender: { id: string; displayName: string; profile: { avatarUrl: string | null } | null } }): DecryptedMessage {
  let content: string | null = null;
  if (!msg.deletedAt && msg.content && msg.contentIv && msg.contentTag) {
    try {
      content = decryptMessage({ ciphertext: msg.content, iv: msg.contentIv, tag: msg.contentTag });
    } catch {
      content = '[decryption error]';
    }
  }
  return {
    id: msg.id,
    conversationId: msg.conversationId,
    senderId: msg.senderId,
    content,
    type: msg.type,
    replyToId: msg.replyToId,
    isEdited: msg.isEdited,
    editedAt: msg.editedAt,
    deletedAt: msg.deletedAt,
    deliveredAt: msg.deliveredAt,
    readAt: msg.readAt,
    createdAt: msg.createdAt,
    sender: {
      id: msg.sender.id,
      displayName: msg.sender.displayName,
      avatarUrl: msg.sender.profile?.avatarUrl ?? null,
    },
  };
}

const SENDER_INCLUDE = {
  sender: { select: { id: true, displayName: true, profile: { select: { avatarUrl: true } } } },
} as const;

// ─── Queries ─────────────────────────────────────────────────────────────────

export async function createMessage(data: {
  conversationId: string;
  senderId: string;
  content: string;
  type?: string;
  replyToId?: string;
}): Promise<DecryptedMessage> {
  const encrypted = encryptMessage(data.content);
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const msg = await prisma.message.create({
    data: {
      conversationId: data.conversationId,
      senderId: data.senderId,
      content: encrypted.ciphertext,
      contentIv: encrypted.iv,
      contentTag: encrypted.tag,
      type: (data.type ?? 'TEXT') as any,
      replyToId: data.replyToId,
    },
    include: SENDER_INCLUDE,
  });
  return toDecrypted(msg);
}

export async function findMessageById(id: string): Promise<DecryptedMessage | null> {
  const msg = await prisma.message.findUnique({ where: { id }, include: SENDER_INCLUDE });
  return msg ? toDecrypted(msg) : null;
}

export async function getMessagePage(
  conversationId: string,
  cursor?: string,
  limit = 30,
): Promise<{ messages: DecryptedMessage[]; nextCursor: string | null }> {
  const take = limit + 1;
  const msgs = await prisma.message.findMany({
    where: { conversationId },
    take,
    ...(cursor ? { cursor: { id: cursor }, skip: 1 } : {}),
    orderBy: { createdAt: 'desc' },
    include: SENDER_INCLUDE,
  });

  const hasMore = msgs.length > limit;
  const items = hasMore ? msgs.slice(0, limit) : msgs;
  return {
    messages: items.map(toDecrypted),
    nextCursor: hasMore ? (items[items.length - 1]?.id ?? null) : null,
  };
}

export async function softDeleteMessage(messageId: string, userId: string): Promise<DecryptedMessage | null> {
  const msg = await prisma.message.findUnique({ where: { id: messageId } });
  if (!msg || msg.senderId !== userId || msg.deletedAt) return null;
  const deleted = await prisma.message.update({
    where: { id: messageId },
    data: { deletedAt: new Date(), content: null, contentIv: null, contentTag: null },
    include: SENDER_INCLUDE,
  });
  return toDecrypted(deleted);
}

export async function editMessage(messageId: string, userId: string, newContent: string): Promise<DecryptedMessage | null> {
  const msg = await prisma.message.findUnique({ where: { id: messageId } });
  if (!msg || msg.senderId !== userId || msg.deletedAt) return null;
  const encrypted = encryptMessage(newContent);
  const updated = await prisma.message.update({
    where: { id: messageId },
    data: { content: encrypted.ciphertext, contentIv: encrypted.iv, contentTag: encrypted.tag, isEdited: true, editedAt: new Date() },
    include: SENDER_INCLUDE,
  });
  return toDecrypted(updated);
}

export async function markMessageDelivered(messageId: string): Promise<void> {
  await prisma.message.updateMany({ where: { id: messageId, deliveredAt: null }, data: { deliveredAt: new Date() } });
}

export async function markMessageRead(messageId: string): Promise<void> {
  await prisma.message.updateMany({ where: { id: messageId, readAt: null }, data: { readAt: new Date() } });
}
