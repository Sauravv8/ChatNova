import { useEffect, useCallback, useState } from 'react';
import { useInfiniteQuery, useQueryClient } from '@tanstack/react-query';
import { apiClient } from '../lib/apiClient';
import { useSocket } from './useSocket';
import { SERVER_EVENTS, CLIENT_EVENTS } from '@chatsphere/shared';
import type { SocketMessage, MessageEditedEvent, MessageDeletedEvent, ReadReceiptEvent, DeliveredEvent, ReactionAddedEvent, ReactionRemovedEvent, ReactionSummary } from '@chatsphere/shared';
import { useAuthStore } from '../store/authStore';
import { useChatStore } from '../store/chatStore';

// ─── Types ─────────────────────────────────────────────────────────────────

export interface ChatMessage {
  id: string;
  conversationId: string;
  senderId: string;
  content: string | null;
  type: string;
  replyToId: string | null;
  isEdited: boolean;
  deletedAt: string | null;
  deliveredAt: string | null;
  readAt: string | null;
  createdAt: string;
  sender: { id: string; displayName: string; avatarUrl: string | null };
}

interface ApiSuccess<T> { success: true; data: T; meta?: { nextCursor?: string | null; hasMore?: boolean } }

// ─── Hook ───────────────────────────────────────────────────────────────────

export function useMessages(conversationId: string | null) {
  const { socket } = useSocket();
  const qc = useQueryClient();
  const currentUserId = useAuthStore((s) => s.user?.id);
  const setTypingUser = useChatStore((s) => s.setTypingUser);
  const clearTypingUser = useChatStore((s) => s.clearTypingUser);

  // Reactions state: messageId → ReactionSummary[]
  const [reactionsMap, setReactionsMap] = useState<Record<string, ReactionSummary[]>>({});

  // ── Infinite query (cursor-based) ────────────────────────────────────────
  const query = useInfiniteQuery({
    queryKey: ['messages', conversationId],
    queryFn: async ({ pageParam }: { pageParam?: string }) => {
      const url = `/messages?conversationId=${conversationId}${pageParam ? `&cursor=${pageParam}` : ''}`;
      const { data } = await apiClient.get<ApiSuccess<ChatMessage[]>>(url);
      return { messages: data.data, nextCursor: data.meta?.nextCursor ?? null };
    },
    initialPageParam: undefined as string | undefined,
    getNextPageParam: (last) => last.nextCursor ?? undefined,
    enabled: !!conversationId,
    staleTime: 1000 * 60,
  });

  // ── Helpers to mutate cache ──────────────────────────────────────────────
  const appendMessage = useCallback((msg: ChatMessage): void => {
    type PageData = { messages: ChatMessage[]; nextCursor: string | null };
    type QueryData = { pages: PageData[]; pageParams: unknown[] };
    qc.setQueryData<QueryData>(['messages', msg.conversationId], (old) => {
      if (!old) return old;
      const allMsgs = old.pages.flatMap((p) => p.messages);
      if (allMsgs.some((m) => m.id === msg.id)) return old;
      const newPages = [...old.pages];
      const last = newPages[newPages.length - 1];
      if (last) newPages[newPages.length - 1] = { ...last, messages: [...last.messages, msg] };
      return { ...old, pages: newPages };
    });
    void qc.invalidateQueries({ queryKey: ['conversations'] });
  }, [qc]);

  const patchMessage = useCallback((conversationId: string, messageId: string, patch: Partial<ChatMessage>): void => {
    type PageData = { messages: ChatMessage[]; nextCursor: string | null };
    type QueryData = { pages: PageData[]; pageParams: unknown[] };
    qc.setQueryData<QueryData>(['messages', conversationId], (old) => {
      if (!old) return old;
      return {
        ...old,
        pages: old.pages.map((page) => ({
          ...page,
          messages: page.messages.map((m) => m.id === messageId ? { ...m, ...patch } : m),
        })),
      };
    });
  }, [qc]);

  // ── Socket event listeners ───────────────────────────────────────────────
  useEffect(() => {
    if (!socket || !conversationId) return;

    // Join room on mount
    socket.emit(CLIENT_EVENTS.JOIN_ROOM, conversationId);

    const onNewMessage = (msg: SocketMessage): void => {
      appendMessage({ ...msg, isEdited: msg.isEdited ?? false });
      // Auto-deliver: notify sender we received it
      if (msg.senderId !== currentUserId) {
        socket.emit(CLIENT_EVENTS.MARK_AS_DELIVERED, { messageId: msg.id });
      }
    };

    const onMessageEdited = (ev: MessageEditedEvent): void => {
      patchMessage(ev.conversationId, ev.messageId, { content: ev.content, isEdited: true });
    };

    const onMessageDeleted = (ev: MessageDeletedEvent): void => {
      patchMessage(ev.conversationId, ev.messageId, { content: null, deletedAt: ev.deletedAt });
    };

    const onMessageRead = (ev: ReadReceiptEvent): void => {
      patchMessage(ev.conversationId, ev.messageId, { readAt: ev.readAt });
    };

    const onMessageDelivered = (ev: DeliveredEvent): void => {
      patchMessage(ev.conversationId, ev.messageId, { deliveredAt: ev.deliveredAt });
    };

    const onUserTyping = (ev: { conversationId: string; userId: string; displayName: string }): void => {
      setTypingUser(ev.conversationId, ev.userId, ev.displayName);
    };

    const onStopTyping = (ev: { conversationId: string; userId: string }): void => {
      clearTypingUser(ev.conversationId, ev.userId);
    };

    socket.on(SERVER_EVENTS.NEW_MESSAGE, onNewMessage);
    socket.on(SERVER_EVENTS.MESSAGE_EDITED, onMessageEdited);
    socket.on(SERVER_EVENTS.MESSAGE_DELETED, onMessageDeleted);
    socket.on(SERVER_EVENTS.MESSAGE_READ, onMessageRead);
    socket.on(SERVER_EVENTS.MESSAGE_DELIVERED, onMessageDelivered);
    socket.on(SERVER_EVENTS.USER_TYPING, onUserTyping);
    socket.on(SERVER_EVENTS.USER_STOPPED_TYPING, onStopTyping);

    // Reaction events
    const onReactionAdded = (ev: ReactionAddedEvent): void => {
      setReactionsMap((prev) => ({ ...prev, [ev.messageId]: ev.reactions }));
    };
    const onReactionRemoved = (ev: ReactionRemovedEvent): void => {
      setReactionsMap((prev) => ({ ...prev, [ev.messageId]: ev.reactions }));
    };
    socket.on(SERVER_EVENTS.REACTION_ADDED, onReactionAdded);
    socket.on(SERVER_EVENTS.REACTION_REMOVED, onReactionRemoved);

    return () => {
      socket.emit(CLIENT_EVENTS.LEAVE_ROOM, conversationId);
      socket.off(SERVER_EVENTS.NEW_MESSAGE, onNewMessage);
      socket.off(SERVER_EVENTS.MESSAGE_EDITED, onMessageEdited);
      socket.off(SERVER_EVENTS.MESSAGE_DELETED, onMessageDeleted);
      socket.off(SERVER_EVENTS.MESSAGE_READ, onMessageRead);
      socket.off(SERVER_EVENTS.MESSAGE_DELIVERED, onMessageDelivered);
      socket.off(SERVER_EVENTS.USER_TYPING, onUserTyping);
      socket.off(SERVER_EVENTS.USER_STOPPED_TYPING, onStopTyping);
      socket.off(SERVER_EVENTS.REACTION_ADDED, onReactionAdded);
      socket.off(SERVER_EVENTS.REACTION_REMOVED, onReactionRemoved);
    };
  }, [socket, conversationId, currentUserId, appendMessage, patchMessage, setTypingUser, clearTypingUser]);

  // ── Send message ────────────────────────────────────────────────────────
  const sendMessage = useCallback((content: string, replyToId?: string): void => {
    if (!socket || !conversationId || !content.trim()) return;
    socket.emit(CLIENT_EVENTS.SEND_MESSAGE, { conversationId, content: content.trim(), type: 'TEXT', replyToId });
  }, [socket, conversationId]);

  const editMessage = useCallback((messageId: string, content: string): void => {
    if (!socket) return;
    socket.emit(CLIENT_EVENTS.EDIT_MESSAGE, { messageId, content });
  }, [socket]);

  const deleteMessage = useCallback((messageId: string): void => {
    if (!socket) return;
    socket.emit(CLIENT_EVENTS.DELETE_MESSAGE, { messageId });
  }, [socket]);

  const markAsRead = useCallback((messageId: string): void => {
    if (!socket || !conversationId) return;
    socket.emit(CLIENT_EVENTS.MARK_AS_READ, { conversationId, messageId });
  }, [socket, conversationId]);

  const toggleReaction = useCallback((messageId: string, emoji: string): void => {
    if (!socket || !currentUserId) return;
    // Check if user already reacted with this emoji
    const existing = reactionsMap[messageId] ?? [];
    const alreadyReacted = existing.some((r) => r.emoji === emoji && r.userIds.includes(currentUserId));
    if (alreadyReacted) {
      socket.emit(CLIENT_EVENTS.REMOVE_REACTION, { messageId, emoji });
    } else {
      socket.emit(CLIENT_EVENTS.ADD_REACTION, { messageId, emoji });
    }
  }, [socket, currentUserId, reactionsMap]);

  // Flatten pages (newest-first from API, display oldest-first)
  const messages = (query.data?.pages ?? []).flatMap((p) => p.messages).slice().reverse();

  return { messages, query, sendMessage, editMessage, deleteMessage, markAsRead, toggleReaction, reactionsMap };
}
