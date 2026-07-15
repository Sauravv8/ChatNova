import type { Server as SocketIOServer, Socket } from 'socket.io';
import {
  CLIENT_EVENTS,
  SERVER_EVENTS,
  SendMessageSchema,
  EditMessageSchema,
  AddReactionSchema,
} from '@chatsphere/shared';
import * as messageService from '../../services/messageService.js';
import * as messageRepo from '../../repositories/messageRepository.js';
import * as reactionRepo from '../../repositories/reactionRepository.js';
import { logger } from '../../lib/logger.js';

// ─── Helper ───────────────────────────────────────────────────────────────────

function emitError(socket: Socket, code: string, message: string): void {
  socket.emit(SERVER_EVENTS.ERROR, { code, message });
}

// ─── Handler Registration ────────────────────────────────────────────────────

export function registerMessageHandlers(io: SocketIOServer, socket: Socket): void {
  const { userId } = socket.data.user;

  // ── sendMessage ──────────────────────────────────────────────────────────
  socket.on(CLIENT_EVENTS.SEND_MESSAGE, async (payload: unknown) => {
    try {
      const input = SendMessageSchema.parse(payload);
      const msg = await messageService.sendMessage(userId, input);

      io.to(`room:${msg.conversationId}`).emit(SERVER_EVENTS.NEW_MESSAGE, {
        id: msg.id,
        conversationId: msg.conversationId,
        senderId: msg.senderId,
        content: msg.content,
        type: msg.type,
        replyToId: msg.replyToId,
        isEdited: false,
        deletedAt: null,
        deliveredAt: null,
        readAt: null,
        createdAt: msg.createdAt.toISOString(),
        sender: msg.sender,
      });

      logger.debug('Message sent', { userId, conversationId: msg.conversationId, messageId: msg.id });
    } catch (err) {
      logger.warn('sendMessage failed', { userId, error: err });
      emitError(socket, 'SEND_FAILED', err instanceof Error ? err.message : 'Failed to send message');
    }
  });

  // ── editMessage ──────────────────────────────────────────────────────────
  socket.on(CLIENT_EVENTS.EDIT_MESSAGE, async (payload: unknown) => {
    try {
      const input = EditMessageSchema.parse(payload);
      const msg = await messageService.editMessage(userId, input.messageId, input.content);

      io.to(`room:${msg.conversationId}`).emit(SERVER_EVENTS.MESSAGE_EDITED, {
        messageId: msg.id,
        conversationId: msg.conversationId,
        content: msg.content,
        editedAt: msg.editedAt?.toISOString() ?? null,
      });
    } catch (err) {
      logger.warn('editMessage failed', { userId, error: err });
      emitError(socket, 'EDIT_FAILED', 'Failed to edit message');
    }
  });

  // ── deleteMessage ────────────────────────────────────────────────────────
  socket.on(CLIENT_EVENTS.DELETE_MESSAGE, async (payload: unknown) => {
    try {
      const { messageId } = payload as { messageId: string };
      if (!messageId) { emitError(socket, 'INVALID_PAYLOAD', 'messageId required'); return; }

      const msg = await messageService.deleteMessage(userId, messageId);
      io.to(`room:${msg.conversationId}`).emit(SERVER_EVENTS.MESSAGE_DELETED, {
        messageId: msg.id,
        conversationId: msg.conversationId,
        deletedAt: msg.deletedAt?.toISOString() ?? new Date().toISOString(),
      });
    } catch (err) {
      logger.warn('deleteMessage failed', { userId, error: err });
      emitError(socket, 'DELETE_FAILED', 'Failed to delete message');
    }
  });

  // ── markAsRead ───────────────────────────────────────────────────────────
  socket.on(CLIENT_EVENTS.MARK_AS_READ, async (payload: unknown) => {
    try {
      const { conversationId, messageId } = payload as { conversationId: string; messageId: string };
      await messageService.markRead(userId, conversationId, messageId);

      // Notify the original sender
      const msg = await messageRepo.findMessageById(messageId);
      if (msg) {
        io.to(`user:${msg.senderId}`).emit(SERVER_EVENTS.MESSAGE_READ, {
          messageId,
          conversationId,
          readAt: new Date().toISOString(),
        });
      }
    } catch (err) {
      logger.warn('markAsRead failed', { userId, error: err });
    }
  });

  // ── markAsDelivered ──────────────────────────────────────────────────────
  socket.on(CLIENT_EVENTS.MARK_AS_DELIVERED, async (payload: unknown) => {
    try {
      const { messageId } = payload as { messageId: string };
      await messageService.markDelivered(messageId);

      const msg = await messageRepo.findMessageById(messageId);
      if (msg) {
        io.to(`user:${msg.senderId}`).emit(SERVER_EVENTS.MESSAGE_DELIVERED, {
          messageId,
          conversationId: msg.conversationId,
          deliveredAt: new Date().toISOString(),
        });
      }
    } catch (err) {
      logger.warn('markAsDelivered failed', { userId, error: err });
    }
  });

  // ── addReaction ───────────────────────────────────────────────────────────
  socket.on(CLIENT_EVENTS.ADD_REACTION, async (payload: unknown) => {
    try {
      const input = AddReactionSchema.parse(payload);
      const msg = await messageRepo.findMessageById(input.messageId);
      if (!msg) { emitError(socket, 'MSG_NOT_FOUND', 'Message not found'); return; }

      await reactionRepo.addReaction(input.messageId, userId, input.emoji);
      const reactions = await reactionRepo.getReactionsForMessage(input.messageId);

      io.to(`room:${msg.conversationId}`).emit(SERVER_EVENTS.REACTION_ADDED, {
        messageId: input.messageId,
        conversationId: msg.conversationId,
        userId,
        emoji: input.emoji,
        reactions,
      });
    } catch (err) {
      logger.warn('addReaction failed', { userId, error: err });
      emitError(socket, 'REACTION_FAILED', 'Failed to add reaction');
    }
  });

  // ── removeReaction ────────────────────────────────────────────────────────
  socket.on(CLIENT_EVENTS.REMOVE_REACTION, async (payload: unknown) => {
    try {
      const input = AddReactionSchema.parse(payload); // same shape
      const msg = await messageRepo.findMessageById(input.messageId);
      if (!msg) { emitError(socket, 'MSG_NOT_FOUND', 'Message not found'); return; }

      await reactionRepo.removeReaction(input.messageId, userId, input.emoji);
      const reactions = await reactionRepo.getReactionsForMessage(input.messageId);

      io.to(`room:${msg.conversationId}`).emit(SERVER_EVENTS.REACTION_REMOVED, {
        messageId: input.messageId,
        conversationId: msg.conversationId,
        userId,
        emoji: input.emoji,
        reactions,
      });
    } catch (err) {
      logger.warn('removeReaction failed', { userId, error: err });
      emitError(socket, 'REACTION_FAILED', 'Failed to remove reaction');
    }
  });
}
