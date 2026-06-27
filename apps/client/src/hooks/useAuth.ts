import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { apiClient } from '../lib/apiClient';
import { useAuthStore } from '../store/authStore';
import type { RegisterInput, LoginInput, SafeUser, LoginResponse } from '@chatsphere/shared';

// ─── Response Shapes ──────────────────────────────────────────────────────────

interface ApiSuccess<T> {
  success: true;
  data: T;
}

interface AuthResponseData {
  accessToken: string;
  expiresIn: number;
  user: SafeUser;
  requires2FA?: boolean;
  userId?: string;
}

type AuthResponse = ApiSuccess<AuthResponseData>;

// ─── Register ─────────────────────────────────────────────────────────────────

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

// ─── Login ────────────────────────────────────────────────────────────────────

export function useLogin() {
  const setUser = useAuthStore((s) => s.setUser);
  const set2FARequired = useAuthStore((s) => s.set2FARequired);

  return useMutation({
    mutationFn: async (input: LoginInput): Promise<LoginResponse> => {
      const { data } = await apiClient.post<AuthResponse>('/auth/login', input);
      const payload = data.data;
      if (payload.requires2FA && payload.userId) {
        return { requires2FA: true as const, userId: payload.userId };
      }
      return payload as unknown as LoginResponse;
    },
    onSuccess: (data) => {
      if ('requires2FA' in data && data.requires2FA) {
        set2FARequired(true);
        return;
      }
      const auth = data as { accessToken: string; user: SafeUser };
      if (auth.accessToken && auth.user) {
        setUser(
          {
            id: auth.user.id,
            username: auth.user.username,
            displayName: auth.user.displayName,
            avatarUrl: auth.user.avatarUrl,
            status: 'ONLINE',
            lastSeen: null,
          },
          auth.accessToken,
        );
      }
    },
  });
}

// ─── Logout ───────────────────────────────────────────────────────────────────

export function useLogout() {
  const logout = useAuthStore((s) => s.logout);
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async () => {
      await apiClient.post('/auth/logout');
    },
    onSuccess: () => {
      logout();
      queryClient.clear();
    },
    onError: () => logout(), // Always clear local state
  });
}

// ─── 2FA Hooks ────────────────────────────────────────────────────────────────

interface Setup2FAData {
  secret: string;
  qrCodeUrl: string;
  otpauthUrl: string;
}

export function useSetup2FA() {
  return useMutation({
    mutationFn: async (): Promise<Setup2FAData> => {
      const { data } = await apiClient.post<ApiSuccess<Setup2FAData>>('/auth/2fa/setup');
      return data.data;
    },
  });
}

export function useVerify2FA() {
  const setUser = useAuthStore((s) => s.setUser);
  const user = useAuthStore((s) => s.user);
  const accessToken = useAuthStore((s) => s.accessToken);

  return useMutation({
    mutationFn: async (token: string): Promise<{ backupCodes: string[] }> => {
      const { data } = await apiClient.post<ApiSuccess<{ backupCodes: string[] }>>('/auth/2fa/verify', { token });
      return data.data;
    },
    onSuccess: () => {
      // Update local user state: twoFAEnabled=true is implicit from server
      if (user && accessToken) {
        // Refresh user state by re-setting with updated twoFAEnabled flag
        setUser({ ...user }, accessToken);
      }
    },
  });
}

export function useDisable2FA() {
  return useMutation({
    mutationFn: async (token: string): Promise<void> => {
      await apiClient.post('/auth/2fa/disable', { token });
    },
  });
}

// ─── Me Query ─────────────────────────────────────────────────────────────────

export function useMe() {
  const isAuthenticated = useAuthStore((s) => s.isAuthenticated);

  return useQuery({
    queryKey: ['me'],
    queryFn: async () => {
      const { data } = await apiClient.get<ApiSuccess<{ id: string; email: string; username: string; displayName: string; avatarUrl: string | null; bio: string | null; role: string; isVerified: boolean; twoFAEnabled?: boolean }>>('/users/me');
      return data.data;
    },
    enabled: isAuthenticated,
    staleTime: 1000 * 60 * 5, // 5 min
  });
}
