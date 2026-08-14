import { create } from 'zustand'
import { api } from '@/lib/api'
import { sortOrdersByCreatedAt } from '@/lib/utils'
import type { Order, OrderStatus } from '@/types'

interface KitchenState {
  orders: Order[]
  isLoading: boolean
  fetchActiveOrders: () => Promise<void>
  addOrder: (order: Order) => void
  upsertOrder: (order: Order) => void
  updateOrderStatus: (id: string, status: OrderStatus) => void
  changeStatus: (orderId: string, status: OrderStatus) => Promise<void>
}

export const useKitchenStore = create<KitchenState>((set) => ({
  orders: [],
  isLoading: false,

  fetchActiveOrders: async () => {
    set({ isLoading: true })
    try {
      const { data } = await api.get<Order[]>('/api/orders/active')
      set({ orders: sortOrdersByCreatedAt(data) })
    } finally {
      set({ isLoading: false })
    }
  },

  addOrder: (order) =>
    set((s) => {
      if (s.orders.some((o) => o.id === order.id)) {
        return {
          orders: sortOrdersByCreatedAt(
            s.orders.map((o) => (o.id === order.id ? { ...o, ...order } : o))
          ),
        }
      }
      return { orders: sortOrdersByCreatedAt([...s.orders, order]) }
    }),

  upsertOrder: (order) =>
    set((s) => {
      const exists = s.orders.some((o) => o.id === order.id)
      if (exists) {
        return {
          orders: sortOrdersByCreatedAt(
            s.orders.map((o) => (o.id === order.id ? { ...o, ...order } : o))
          ),
        }
      }
      return { orders: sortOrdersByCreatedAt([...s.orders, order]) }
    }),

  updateOrderStatus: (id, status) =>
    set((s) => ({
      orders: sortOrdersByCreatedAt(
        s.orders.map((o) => (o.id === id ? { ...o, status } : o))
      ),
    })),

  changeStatus: async (orderId, status) => {
    const { data } = await api.patch<Order>(`/api/orders/${orderId}/status`, { status })
    set((s) => {
      const exists = s.orders.some((o) => o.id === data.id)
      if (exists) {
        return {
          orders: sortOrdersByCreatedAt(
            s.orders.map((o) => (o.id === data.id ? data : o))
          ),
        }
      }
      return { orders: sortOrdersByCreatedAt([...s.orders, data]) }
    })
  },
}))
