import { useMutation } from '@tanstack/react-query';
import { apiClient } from '../lib/apiClient';
import { useAuthStore } from '../store/authStore';
import type { RegisterInput, LoginInput } from '@chatsphere/shared';
import type { SafeUser } from '../../server/src/services/authService';

interface AuthResponse {
  success: true;
  data: {
    accessToken: string;
    expiresIn: number;
    user: SafeUser;
    requires2FA?: boolean;
    userId?: string;
  };
}

export function useRegister() {
  const setUser = useAuthStore((s) => s.setUser);

  return useMutation({
    mutationFn: async (input: RegisterInput) => {
      const { data } = await apiClient.post<AuthResponse>('/auth/register', input);
      return data.data;
    },
    onSuccess: (data) => {
      if (data.accessToken && data.user) {
        setUser(
          {
            id: data.user.id,
            username: data.user.username,
            displayName: data.user.displayName,
            avatarUrl: data.user.avatarUrl,
            status: 'ONLINE',
            lastSeen: null,
          },
          data.accessToken,
        );
      }
    },
  });
}

export function useLogin() {
  const setUser = useAuthStore((s) => s.setUser);
  const set2FARequired = useAuthStore((s) => s.set2FARequired);

  return useMutation({
    mutationFn: async (input: LoginInput) => {
      const { data } = await apiClient.post<AuthResponse>('/auth/login', input);
      return data.data;
    },
    onSuccess: (data) => {
      if (data.requires2FA) {
        set2FARequired(true);
        return;
      }
      if (data.accessToken && data.user) {
        setUser(
          {
            id: data.user.id,
            username: data.user.username,
            displayName: data.user.displayName,
            avatarUrl: data.user.avatarUrl,
            status: 'ONLINE',
            lastSeen: null,
          },
          data.accessToken,
        );
      }
    },
  });
}

export function useLogout() {
  const logout = useAuthStore((s) => s.logout);

  return useMutation({
    mutationFn: async () => {
      await apiClient.post('/auth/logout');
    },
    onSuccess: () => logout(),
    onError: () => logout(), // Always clear local state on logout
  });
}
