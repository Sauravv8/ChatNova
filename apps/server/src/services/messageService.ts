import * as messageRepo from '../repositories/messageRepository.js';
import * as convRepo from '../repositories/conversationRepository.js';
import { AuthError } from './authService.js';
import type { SendMessageInput } from '@chatsphere/shared';
import type { DecryptedMessage } from '../repositories/messageRepository.js';

export type { DecryptedMessage };

export async function sendMessage(senderId: string, input: SendMessageInput): Promise<DecryptedMessage> {
  const member = await convRepo.isMember(input.conversationId, senderId);
  if (!member) throw new AuthError('NOT_MEMBER', 'You are not a member of this conversation', 403);

  const content = input.content ?? '';
  if (!content && !input.attachmentUrl) throw new AuthError('EMPTY_MESSAGE', 'Message cannot be empty', 400);

  const msg = await messageRepo.createMessage({
    conversationId: input.conversationId,
    senderId,
    content,
    type: input.type,
    replyToId: input.replyToId,
  });

  await convRepo.updateLastMessage(input.conversationId, msg.id);
  return msg;
}

export async function editMessage(userId: string, messageId: string, content: string): Promise<DecryptedMessage> {
  const msg = await messageRepo.editMessage(messageId, userId, content);
  if (!msg) throw new AuthError('MESSAGE_NOT_FOUND', 'Message not found or not owned by you', 404);
  return msg;
}

export async function deleteMessage(userId: string, messageId: string): Promise<DecryptedMessage> {
  const msg = await messageRepo.softDeleteMessage(messageId, userId);
  if (!msg) throw new AuthError('MESSAGE_NOT_FOUND', 'Message not found or not owned by you', 404);
  return msg;
}

export async function getMessages(
  userId: string,
  conversationId: string,
  cursor?: string,
  limit = 30,
): Promise<{ messages: DecryptedMessage[]; nextCursor: string | null }> {
  const member = await convRepo.isMember(conversationId, userId);
  if (!member) throw new AuthError('NOT_MEMBER', 'You are not a member of this conversation', 403);
  return messageRepo.getMessagePage(conversationId, cursor, limit);
}

export async function markDelivered(messageId: string): Promise<void> {
  await messageRepo.markMessageDelivered(messageId);
}

export async function markRead(userId: string, conversationId: string, messageId: string): Promise<void> {
  await messageRepo.markMessageRead(messageId);
  await convRepo.updateLastReadAt(conversationId, userId);
}

export { messageRepo };
