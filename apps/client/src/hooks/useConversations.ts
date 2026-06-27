import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { apiClient } from '../lib/apiClient';

// ─── Types ─────────────────────────────────────────────────────────────────

export interface ConversationPreview {
  id: string;
  type: string;
  name: string | null;
  avatarUrl: string | null;
  updatedAt: string;
  lastMessage: {
    id: string;
    content: string | null;
    type: string;
    senderId: string;
    createdAt: string;
  } | null;
  otherMember: {
    id: string;
    displayName: string;
    avatarUrl: string | null;
    status: string;
  } | null;
  unreadCount: number;
}

export interface UserSearchResult {
  id: string;
  username: string;
  displayName: string;
  avatarUrl: string | null;
}

interface ApiSuccess<T> { success: true; data: T }

// ─── Hooks ──────────────────────────────────────────────────────────────────

export function useConversationList() {
  return useQuery({
    queryKey: ['conversations'],
    queryFn: async (): Promise<ConversationPreview[]> => {
      const { data } = await apiClient.get<ApiSuccess<ConversationPreview[]>>('/conversations');
      return data.data;
    },
    staleTime: 1000 * 30,
  });
}

export function useCreateConversation() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (participantId: string): Promise<{ id: string; isNew: boolean }> => {
      const { data } = await apiClient.post<ApiSuccess<{ id: string; isNew: boolean }>>('/conversations', { participantId });
      return data.data;
    },
    onSuccess: () => void qc.invalidateQueries({ queryKey: ['conversations'] }),
  });
}

export function useUserSearch(query: string) {
  return useQuery({
    queryKey: ['user-search', query],
    queryFn: async (): Promise<UserSearchResult[]> => {
      if (query.length < 2) return [];
      const { data } = await apiClient.get<ApiSuccess<UserSearchResult[]>>(`/users/search?q=${encodeURIComponent(query)}`);
      return data.data;
    },
    enabled: query.length >= 2,
    staleTime: 1000 * 10,
  });
}
