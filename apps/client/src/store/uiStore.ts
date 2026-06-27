import { create } from 'zustand';
import { persist } from 'zustand/middleware';

type Theme = 'light' | 'dark' | 'amoled' | 'system';

interface UIState {
  theme: Theme;
  accentColor: string;
  fontSize: number;
  isSidebarOpen: boolean;
  isSearchOpen: boolean;

  // Actions
  setTheme: (theme: Theme) => void;
  setAccentColor: (color: string) => void;
  setFontSize: (size: number) => void;
  toggleSidebar: () => void;
  toggleSearch: () => void;
  applyTheme: () => void;
}

export const useUIStore = create<UIState>()(
  persist(
    (set, get) => ({
      theme: 'system',
      accentColor: '#25d366',
      fontSize: 15,
      isSidebarOpen: true,
      isSearchOpen: false,

      setTheme: (theme) => {
        set({ theme });
        get().applyTheme();
      },

      setAccentColor: (color) => {
        set({ accentColor: color });
        document.documentElement.style.setProperty('--accent', color);
        document.documentElement.style.setProperty('--bubble-me', color);
      },

      setFontSize: (size) => {
        set({ fontSize: size });
        document.documentElement.style.setProperty('--font-size-base', `${size}px`);
      },

      toggleSidebar: () => set((s) => ({ isSidebarOpen: !s.isSidebarOpen })),
      toggleSearch: () => set((s) => ({ isSearchOpen: !s.isSearchOpen })),

      applyTheme: () => {
        const { theme, accentColor, fontSize } = get();
        const resolved =
          theme === 'system'
            ? window.matchMedia('(prefers-color-scheme: dark)').matches
              ? 'dark'
              : 'light'
            : theme;

        document.documentElement.setAttribute('data-theme', resolved);
        document.documentElement.style.setProperty('--accent', accentColor);
        document.documentElement.style.setProperty('--bubble-me', accentColor);
        document.documentElement.style.setProperty('--font-size-base', `${fontSize}px`);
      },
    }),
    {
      name: 'chatsphere-ui',
      partialize: (state) => ({
        theme: state.theme,
        accentColor: state.accentColor,
        fontSize: state.fontSize,
      }),
    },
  ),
);
