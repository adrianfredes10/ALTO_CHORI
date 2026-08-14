import { create } from 'zustand'
import { api } from '@/lib/api'
import type { Product } from '@/types'

interface ProductsState {
  products: Product[]
  allProducts: Product[]
  isLoading: boolean
  fetchProducts: () => Promise<void>
  fetchAllProducts: () => Promise<void>
}

export const useProductsStore = create<ProductsState>((set) => ({
  products: [],
  allProducts: [],
  isLoading: false,

  fetchProducts: async () => {
    set({ isLoading: true })
    try {
      const { data } = await api.get<Product[]>('/api/products')
      set({ products: data })
    } finally {
      set({ isLoading: false })
    }
  },

  fetchAllProducts: async () => {
    set({ isLoading: true })
    try {
      const { data } = await api.get<Product[]>('/api/products/all')
      set({ allProducts: data })
    } finally {
      set({ isLoading: false })
    }
  },
}))
