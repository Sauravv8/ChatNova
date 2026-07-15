// ─── Socket Event Names ─────────────────────────────────────────────────────

// Client → Server events
export const CLIENT_EVENTS = {
  SEND_MESSAGE: 'sendMessage',
  EDIT_MESSAGE: 'editMessage',
  DELETE_MESSAGE: 'deleteMessage',
  TYPING: 'typing',
  STOP_TYPING: 'stopTyping',
  MARK_AS_READ: 'markAsRead',
  MARK_AS_DELIVERED: 'markAsDelivered',
  JOIN_ROOM: 'joinRoom',
  LEAVE_ROOM: 'leaveRoom',
  ADD_REACTION: 'addReaction',
  REMOVE_REACTION: 'removeReaction',
  UPDATE_PRESENCE: 'updatePresence',
  SEND_VOICE_NOTE: 'sendVoiceNote',
} as const;

// Server → Client events
export const SERVER_EVENTS = {
  NEW_MESSAGE: 'newMessage',
  MESSAGE_EDITED: 'messageEdited',
  MESSAGE_DELETED: 'messageDeleted',
  USER_TYPING: 'userTyping',
  USER_STOPPED_TYPING: 'userStoppedTyping',
  MESSAGE_READ: 'messageRead',
  MESSAGE_DELIVERED: 'messageDelivered',
  REACTION_ADDED: 'reactionAdded',
  REACTION_REMOVED: 'reactionRemoved',
  USER_ONLINE: 'userOnline',
  USER_OFFLINE: 'userOffline',
  NOTIFICATION: 'notification',
  PRESENCE_UPDATE: 'presenceUpdate',
  ERROR: 'error',
} as const;

// ─── Socket Payload Types ───────────────────────────────────────────────────

export interface SocketSender {
  id: string;
  displayName: string;
  avatarUrl: string | null;
}

export interface SocketMessage {
  id: string;
  conversationId: string;
  senderId: string;
  content: string | null;
  type: 'TEXT' | 'IMAGE' | 'VIDEO' | 'AUDIO' | 'FILE' | 'GIF';
  replyToId: string | null;
  isEdited: boolean;
  deletedAt: string | null;
  deliveredAt: string | null;
  readAt: string | null;
  createdAt: string;
  sender: SocketSender;
}

export interface MessageEditedEvent {
  messageId: string;
  conversationId: string;
  content: string | null;
  editedAt: string | null;
}

export interface MessageDeletedEvent {
  messageId: string;
  conversationId: string;
  deletedAt: string | null;
}

export interface ReadReceiptEvent {
  messageId: string;
  conversationId: string;
  readAt: string;
}

export interface DeliveredEvent {
  messageId: string;
  conversationId: string;
  deliveredAt: string;
}

export interface SocketReaction {
  messageId: string;
  userId: string;
  emoji: string;
}

export interface PresenceUpdate {
  userId: string;
  status: 'ONLINE' | 'OFFLINE' | 'AWAY';
  lastSeen?: string;
}

export interface TypingEvent {
  conversationId: string;
  userId: string;
  displayName: string;
}

export interface ReactionSummary {
  emoji: string;
  count: number;
  userIds: string[];
}

export interface ReactionAddedEvent {
  messageId: string;
  conversationId: string;
  userId: string;
  emoji: string;
  reactions: ReactionSummary[];
}

export interface ReactionRemovedEvent {
  messageId: string;
  conversationId: string;
  userId: string;
  emoji: string;
  reactions: ReactionSummary[];
}
