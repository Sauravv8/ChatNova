import * as convRepo from '../repositories/conversationRepository.js';
import { AuthError } from './authService.js';
import type { CreateConversationInput } from '@chatsphere/shared';
import type { ConversationPreview } from '../repositories/conversationRepository.js';

export type { ConversationPreview };

export async function createDirect(
  userId: string,
  input: CreateConversationInput,
): Promise<{ id: string; isNew: boolean }> {
  if (userId === input.participantId) {
    throw new AuthError('INVALID_PARTICIPANT', 'Cannot start a conversation with yourself', 400);
  }
  return convRepo.findOrCreateDirect(userId, input.participantId);
}

export async function getUserConversations(userId: string): Promise<ConversationPreview[]> {
  return convRepo.getUserConversations(userId);
}

export async function getConversationById(conversationId: string, userId: string): Promise<ConversationPreview> {
  const conv = await convRepo.getConversationById(conversationId, userId);
  if (!conv) throw new AuthError('CONVERSATION_NOT_FOUND', 'Conversation not found', 404);
  return conv;
}
