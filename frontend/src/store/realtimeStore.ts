import { create } from 'zustand'

/** Contador global para que historial y otras pantallas se refresquen en vivo. */
interface RealtimeState {
  revision: number
  bump: () => void
}

export const useRealtimeStore = create<RealtimeState>((set) => ({
  revision: 0,
  bump: () => set((s) => ({ revision: s.revision + 1 })),
}))
