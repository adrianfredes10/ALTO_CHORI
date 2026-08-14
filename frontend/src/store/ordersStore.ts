import { create } from 'zustand'
import { nanoid } from 'nanoid'
import axios from 'axios'
import { toast } from 'sonner'
import { api } from '@/lib/api'
import { itemSubtotal } from '@/lib/orderModifiers'
import type {
  Order,
  OrderDraft,
  OrderDraftItem,
  OrderDraftModifier,
  OrderType,
  PaymentMethod,
  Product,
} from '@/types'

interface OrdersState {
  draft: OrderDraft
  isSubmitting: boolean
  addItem: (product: Product, modifiers: OrderDraftModifier[]) => void
  removeItem: (id: string) => void
  updateQuantity: (id: string, qty: number) => void
  setCustomerName: (name: string) => void
  setOrderType: (type: OrderType) => void
  setPaymentMethod: (method: PaymentMethod) => void
  clearOrder: () => void
  submitOrder: () => Promise<Order>
}

const EMPTY_DRAFT: OrderDraft = {
  customer_name: '',
  order_type: 'LOCAL',
  payment_method: 'CASH',
  items: [],
}

export const useOrdersStore = create<OrdersState>((set, get) => ({
  draft: { ...EMPTY_DRAFT },
  isSubmitting: false,

  addItem: (product, modifiers) => {
    const item: OrderDraftItem = {
      id: nanoid(),
      product,
      quantity: 1,
      modifiers,
      subtotal: itemSubtotal(product, modifiers, 1),
    }
    set((s) => ({ draft: { ...s.draft, items: [...s.draft.items, item] } }))
  },

  removeItem: (id) =>
    set((s) => ({
      draft: { ...s.draft, items: s.draft.items.filter((i) => i.id !== id) },
    })),

  updateQuantity: (id, qty) =>
    set((s) => ({
      draft: {
        ...s.draft,
        items: s.draft.items.map((i) => {
          if (i.id !== id) return i
          const quantity = Math.max(1, qty)
          return {
            ...i,
            quantity,
            subtotal: itemSubtotal(i.product, i.modifiers, quantity),
          }
        }),
      },
    })),

  setCustomerName: (name) =>
    set((s) => ({ draft: { ...s.draft, customer_name: name } })),

  setOrderType: (order_type) =>
    set((s) => ({ draft: { ...s.draft, order_type } })),

  setPaymentMethod: (payment_method) =>
    set((s) => ({ draft: { ...s.draft, payment_method } })),

  clearOrder: () => set({ draft: { ...EMPTY_DRAFT } }),

  submitOrder: async () => {
    const { draft } = get()
    if (!draft.customer_name.trim()) {
      throw new Error('customer_name required')
    }
    set({ isSubmitting: true })
    try {
      const payload = {
        customer_name: draft.customer_name.trim(),
        order_type: draft.order_type,
        payment_method: draft.payment_method,
        items: draft.items.map((i) => ({
          product_id: i.product.id,
          quantity: i.quantity,
          modifiers: i.modifiers.map((m) => ({
            ingredient_id: m.ingredient_id,
            action: m.action,
          })),
        })),
      }
      const { data } = await api.post<Order>('/api/orders', payload)
      return data
    } catch (error) {
      if (axios.isAxiosError(error)) {
        const detail = error.response?.data?.detail
        if (typeof detail === 'string') toast.error(detail)
      }
      throw error
    } finally {
      set({ isSubmitting: false })
    }
  },
}))
