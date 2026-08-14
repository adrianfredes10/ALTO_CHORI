import { create } from 'zustand'
import { api } from '@/lib/api'
import type { DashboardMetrics } from '@/types'

function todayIso(): string {
  return new Date().toISOString().split('T')[0]
}

interface DashboardState {
  metrics: DashboardMetrics | null
  isLoading: boolean
  selectedDate: string
  setDate: (date: string) => void
  fetchToday: () => Promise<void>
  fetchByDate: (date: string) => Promise<void>
}

export const useDashboardStore = create<DashboardState>((set, get) => ({
  metrics: null,
  isLoading: false,
  selectedDate: todayIso(),

  setDate: (date) => set({ selectedDate: date }),

  fetchToday: async () => {
    const date = todayIso()
    set({ selectedDate: date })
    await get().fetchByDate(date)
  },

  fetchByDate: async (date) => {
    set({ isLoading: true, selectedDate: date })
    try {
      const { data } = await api.get<DashboardMetrics>(`/api/dashboard/metrics`, {
        params: { date },
      })
      set({ metrics: data })
    } finally {
      set({ isLoading: false })
    }
  },
}))
