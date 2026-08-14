import { create } from 'zustand'
import { persist } from 'zustand/middleware'

export type ThemeMode = 'dark' | 'light'

interface UiState {
  sidebarCollapsed: boolean
  sidebarHidden: boolean
  theme: ThemeMode
  setSidebarCollapsed: (value: boolean) => void
  setSidebarHidden: (value: boolean) => void
  toggleSidebarCollapsed: () => void
  toggleSidebarHidden: () => void
  setTheme: (theme: ThemeMode) => void
  toggleTheme: () => void
}

export const useUiStore = create<UiState>()(
  persist(
    (set) => ({
      sidebarCollapsed: false,
      sidebarHidden: false,
      theme: 'dark',

      setSidebarCollapsed: (value) => set({ sidebarCollapsed: value }),
      setSidebarHidden: (value) => set({ sidebarHidden: value }),
      toggleSidebarCollapsed: () => set((s) => ({ sidebarCollapsed: !s.sidebarCollapsed })),
      toggleSidebarHidden: () => set((s) => ({ sidebarHidden: !s.sidebarHidden })),
      setTheme: (theme) => set({ theme }),
      toggleTheme: () => set((s) => ({ theme: s.theme === 'dark' ? 'light' : 'dark' })),
    }),
    { name: 'ui-storage' }
  )
)
