import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { apiClient } from '../lib/apiClient';

// ─── Types ─────────────────────────────────────────────────────────────────

export interface GroupInfo {
  id: string;
  name: string;
  description: string | null;
  avatarUrl: string | null;
  createdBy: string | null;
  createdAt: string;
  memberCount: number;
}

export interface GroupMember {
  id: string;
  userId: string;
  role: 'OWNER' | 'ADMIN' | 'MEMBER';
  joinedAt: string;
  user: {
    id: string;
    displayName: string;
    username: string;
    status: string;
    profile: { avatarUrl: string | null } | null;
  };
}

interface ApiSuccess<T> { success: true; data: T }

// ─── Hooks ──────────────────────────────────────────────────────────────────

export function useCreateGroup() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (input: { name: string; description?: string; memberIds: string[] }): Promise<{ id: string }> => {
      const { data } = await apiClient.post<ApiSuccess<{ id: string }>>('/groups', input);
      return data.data;
    },
    onSuccess: () => void qc.invalidateQueries({ queryKey: ['conversations'] }),
  });
}

export function useGroupInfo(groupId: string | null) {
  return useQuery({
    queryKey: ['group-info', groupId],
    queryFn: async (): Promise<GroupInfo> => {
      const { data } = await apiClient.get<ApiSuccess<GroupInfo>>(`/groups/${groupId}`);
      return data.data;
    },
    enabled: !!groupId,
    staleTime: 1000 * 60,
  });
}

export function useGroupMembers(groupId: string | null) {
  return useQuery({
    queryKey: ['group-members', groupId],
    queryFn: async (): Promise<GroupMember[]> => {
      const { data } = await apiClient.get<ApiSuccess<GroupMember[]>>(`/groups/${groupId}/members`);
      return data.data;
    },
    enabled: !!groupId,
    staleTime: 1000 * 30,
  });
}

export function useAddMember(groupId: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (userId: string): Promise<void> => {
      await apiClient.post(`/groups/${groupId}/members`, { userId });
    },
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: ['group-members', groupId] });
      void qc.invalidateQueries({ queryKey: ['group-info', groupId] });
    },
  });
}

export function useRemoveMember(groupId: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (userId: string): Promise<void> => {
      await apiClient.delete(`/groups/${groupId}/members/${userId}`);
    },
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: ['group-members', groupId] });
      void qc.invalidateQueries({ queryKey: ['group-info', groupId] });
    },
  });
}
