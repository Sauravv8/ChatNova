import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import type { PublicUser } from '@chatsphere/shared';

interface AuthState {
  user: PublicUser | null;
  accessToken: string | null;
  isAuthenticated: boolean;
  is2FARequired: boolean;

  // Actions
  setUser: (user: PublicUser, accessToken: string) => void;
  setAccessToken: (token: string) => void;
  set2FARequired: (required: boolean) => void;
  logout: () => void;
}

export const useAuthStore = create<AuthState>()(
  persist(
    (set) => ({
      user: null,
      accessToken: null,
      isAuthenticated: false,
      is2FARequired: false,

      setUser: (user, accessToken) =>
        set({ user, accessToken, isAuthenticated: true, is2FARequired: false }),

      setAccessToken: (token) => set({ accessToken: token }),

      set2FARequired: (required) => set({ is2FARequired: required }),

      logout: () =>
        set({ user: null, accessToken: null, isAuthenticated: false, is2FARequired: false }),
    }),
    {
      name: 'chatsphere-auth',
      // Only persist non-sensitive fields
      partialize: (state) => ({ user: state.user }),
    },
  ),
);
