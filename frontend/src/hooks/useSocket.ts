import { useEffect, useRef } from 'react'
import { toast } from 'sonner'
import { disconnectSocket, ensureSocketConnected, getSocket } from '@/lib/socket'
import { useAuthStore } from '@/store/authStore'
import { useDashboardStore } from '@/store/dashboardStore'
import { useKitchenStore } from '@/store/kitchenStore'
import { useProductsStore } from '@/store/productsStore'
import { useRealtimeStore } from '@/store/realtimeStore'
import { useStockStore } from '@/store/stockStore'
import type { Order, OrderStatus } from '@/types'

function isFullOrder(data: Order | { id: string; status: OrderStatus }): data is Order {
  return 'items' in data && Array.isArray((data as Order).items)
}

function syncLiveData(role: string | undefined) {
  if (role === 'COOK' || role === 'ADMIN' || role === 'CASHIER') {
    void useKitchenStore.getState().fetchActiveOrders()
  }

  void useProductsStore.getState().fetchProducts()

  if (role === 'ADMIN') {
    void useProductsStore.getState().fetchAllProducts()
    void useStockStore.getState().fetchIngredients()
    void useDashboardStore.getState().fetchByDate(useDashboardStore.getState().selectedDate)
  }

  useRealtimeStore.getState().bump()
}

export function useSocket() {
  const token = useAuthStore((s) => s.token)
  const role = useAuthStore((s) => s.user?.role)
  const selectedDateRef = useRef(useDashboardStore.getState().selectedDate)
  const roleRef = useRef(role)

  useEffect(() => {
    roleRef.current = role
  }, [role])

  useEffect(() => {
    return useDashboardStore.subscribe((state) => {
      selectedDateRef.current = state.selectedDate
    })
  }, [])

  useEffect(() => {
    if (!token) {
      disconnectSocket()
      return
    }

    const socket = getSocket(token)

    const onConnect = () => {
      syncLiveData(roleRef.current)
    }

    const onOrderCreated = (order: Order) => {
      useKitchenStore.getState().upsertOrder(order)
      useRealtimeStore.getState().bump()

      if (roleRef.current === 'ADMIN') {
        void useDashboardStore.getState().fetchByDate(selectedDateRef.current)
      }

      if (roleRef.current === 'COOK' || roleRef.current === 'ADMIN') {
        toast.info(`Nuevo pedido: ${order.customer_name || 'Sin nombre'}`, {
          duration: 3000,
        })
      }
    }

    const onStatusChanged = (data: Order | { id: string; status: OrderStatus }) => {
      if (isFullOrder(data)) {
        useKitchenStore.getState().upsertOrder(data)
      } else {
        useKitchenStore.getState().updateOrderStatus(data.id, data.status)
      }

      useRealtimeStore.getState().bump()

      if (roleRef.current === 'ADMIN') {
        void useDashboardStore.getState().fetchByDate(selectedDateRef.current)
      }
    }

    const onDashboardRefresh = () => {
      if (roleRef.current === 'ADMIN') {
        void useDashboardStore.getState().fetchByDate(selectedDateRef.current)
      }
      useRealtimeStore.getState().bump()
    }

    const onProductsRefresh = () => {
      void useProductsStore.getState().fetchProducts()
      if (roleRef.current === 'ADMIN') {
        void useProductsStore.getState().fetchAllProducts()
      }
    }

    const onStockRefresh = () => {
      if (roleRef.current === 'ADMIN') {
        void useStockStore.getState().fetchIngredients()
      }
    }

    const onStockAlert = (ingredient: { name?: string }) => {
      if (roleRef.current === 'ADMIN') {
        void useStockStore.getState().fetchIngredients()
        void useDashboardStore.getState().fetchByDate(selectedDateRef.current)
        toast.warning(`Stock crítico: ${ingredient?.name || 'ingrediente'}`, { duration: 4000 })
      }
    }

    const onVisibility = () => {
      if (document.visibilityState === 'visible') {
        ensureSocketConnected(token)
        if (socket.connected) {
          syncLiveData(roleRef.current)
        }
      }
    }

    const onOnline = () => {
      ensureSocketConnected(token)
      syncLiveData(roleRef.current)
    }

    socket.on('connect', onConnect)
    socket.on('reconnect', onConnect)
    socket.on('order:created', onOrderCreated)
    socket.on('order:status_changed', onStatusChanged)
    socket.on('dashboard:refresh', onDashboardRefresh)
    socket.on('products:refresh', onProductsRefresh)
    socket.on('stock:refresh', onStockRefresh)
    socket.on('stock:alert', onStockAlert)

    document.addEventListener('visibilitychange', onVisibility)
    window.addEventListener('online', onOnline)

    if (socket.connected) {
      onConnect()
    } else {
      socket.connect()
    }

    return () => {
      socket.off('connect', onConnect)
      socket.off('reconnect', onConnect)
      socket.off('order:created', onOrderCreated)
      socket.off('order:status_changed', onStatusChanged)
      socket.off('dashboard:refresh', onDashboardRefresh)
      socket.off('products:refresh', onProductsRefresh)
      socket.off('stock:refresh', onStockRefresh)
      socket.off('stock:alert', onStockAlert)
      document.removeEventListener('visibilitychange', onVisibility)
      window.removeEventListener('online', onOnline)
    }
  }, [token, role])
}
