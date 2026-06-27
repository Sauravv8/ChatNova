import { create } from 'zustand';

// ─── Types ─────────────────────────────────────────────────────────────────

interface TypingUser {
  userId: string;
  displayName: string;
  timestamp: number;
}

interface ChatState {
  activeConversationId: string | null;
  typingUsers: Record<string, TypingUser[]>;   // conversationId → list

  setActiveConversation: (id: string | null) => void;
  setTypingUser: (conversationId: string, userId: string, displayName: string) => void;
  clearTypingUser: (conversationId: string, userId: string) => void;
}

// ─── Store ──────────────────────────────────────────────────────────────────

export const useChatStore = create<ChatState>((set) => ({
  activeConversationId: null,
  typingUsers: {},

  setActiveConversation: (id) => set({ activeConversationId: id }),

  setTypingUser: (conversationId, userId, displayName) =>
    set((state) => {
      const existing = state.typingUsers[conversationId] ?? [];
      const filtered = existing.filter((u) => u.userId !== userId);
      return {
        typingUsers: {
          ...state.typingUsers,
          [conversationId]: [...filtered, { userId, displayName, timestamp: Date.now() }],
        },
      };
    }),

  clearTypingUser: (conversationId, userId) =>
    set((state) => ({
      typingUsers: {
        ...state.typingUsers,
        [conversationId]: (state.typingUsers[conversationId] ?? []).filter((u) => u.userId !== userId),
      },
    })),
}));
