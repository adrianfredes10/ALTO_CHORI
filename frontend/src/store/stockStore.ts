import { create } from 'zustand'
import { api } from '@/lib/api'
import type { Ingredient } from '@/types'

interface StockState {
  ingredients: Ingredient[]
  isLoading: boolean
  fetchIngredients: () => Promise<void>
}

export const useStockStore = create<StockState>((set) => ({
  ingredients: [],
  isLoading: false,

  fetchIngredients: async () => {
    set({ isLoading: true })
    try {
      const { data } = await api.get<Ingredient[]>('/api/ingredients')
      set({ ingredients: data })
    } finally {
      set({ isLoading: false })
    }
  },
}))
