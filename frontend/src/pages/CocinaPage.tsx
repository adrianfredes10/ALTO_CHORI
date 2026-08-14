import { useEffect, useState } from 'react'

import { toast } from 'sonner'

import KitchenCard from '@/components/kitchen/KitchenCard'

import { sortOrdersByCreatedAt } from '@/lib/utils'

import { useKitchenStore } from '@/store/kitchenStore'

import type { OrderStatus } from '@/types'

const COLUMNS: { status: OrderStatus; label: string }[] = [
  { status: 'NEW', label: 'Nuevos' },
  { status: 'PREPARING', label: 'En preparación' },
  { status: 'FINISHED', label: 'Finalizados' },
]

function KitchenColumn({
  col,
  orders,
  loadingId,
  onAction,
}: {
  col: (typeof COLUMNS)[number]
  orders: ReturnType<typeof useKitchenStore.getState>['orders']
  loadingId: string | null
  onAction: (orderId: string, nextStatus: OrderStatus) => Promise<void>
}) {
  const colOrders = sortOrdersByCreatedAt(orders.filter((o) => o.status === col.status))

  return (
    <div className="flex-1 flex flex-col min-h-0 overflow-hidden rounded-xl border data-table-shell">
      <div className="panel-header flex-shrink-0 px-3 sm:px-4 py-2.5 sm:py-3 border-b border-border flex items-center justify-between">
        <span className="text-xs sm:text-sm font-medium text-foreground uppercase tracking-wide">
          {col.label}
        </span>
        <span className="bg-muted text-muted-foreground text-[10px] sm:text-xs px-2 py-0.5 rounded-full">
          {colOrders.length}
        </span>
      </div>

      <div className="flex-1 min-h-0 overflow-y-auto overscroll-contain p-2 sm:p-3 space-y-2 sm:space-y-3">
        {colOrders.map((order) => (
          <KitchenCard
            key={order.id}
            order={order}
            onAction={onAction}
            isLoading={loadingId === order.id}
          />
        ))}
        {colOrders.length === 0 && (
          <p className="text-center text-muted-foreground text-xs py-6">Sin pedidos</p>
        )}
      </div>
    </div>
  )
}

export default function CocinaPage() {
  const fetchActiveOrders = useKitchenStore((s) => s.fetchActiveOrders)
  const orders = useKitchenStore((s) => s.orders)
  const changeStatus = useKitchenStore((s) => s.changeStatus)

  const [loadingId, setLoadingId] = useState<string | null>(null)
  const [tab, setTab] = useState<OrderStatus>('NEW')

  useEffect(() => {
    fetchActiveOrders()
  }, [fetchActiveOrders])

  async function handleAction(orderId: string, nextStatus: OrderStatus) {
    setLoadingId(orderId)
    try {
      await changeStatus(orderId, nextStatus)
      toast.success(nextStatus === 'PREPARING' ? 'Pedido tomado' : 'Pedido finalizado')
    } catch {
      toast.error('Error al cambiar estado')
    } finally {
      setLoadingId(null)
    }
  }

  function tabClass(status: OrderStatus) {
    return `flex-1 py-2.5 text-xs sm:text-sm font-medium border-b-2 transition-colors ${
      tab === status
        ? 'border-primary text-primary'
        : 'border-transparent text-muted-foreground hover:text-foreground'
    }`
  }

  const activeCol = COLUMNS.find((c) => c.status === tab) ?? COLUMNS[0]

  return (
    <div className="h-full flex flex-col overflow-hidden p-3 sm:p-4 gap-3 sm:gap-4">
      <div className="flex-shrink-0 flex items-center justify-between">
        <h1 className="page-title text-lg sm:text-xl">
          Cocina
        </h1>
        <span className="text-xs text-muted-foreground">
          {orders.filter((o) => o.status !== 'FINISHED').length} activos
        </span>
      </div>

      <div className="md:hidden flex-shrink-0 flex border-b border-border">
        {COLUMNS.map((col) => (
          <button key={col.status} type="button" className={tabClass(col.status)} onClick={() => setTab(col.status)}>
            {col.label}
          </button>
        ))}
      </div>

      <div className="md:hidden flex-1 min-h-0 overflow-hidden">
        <KitchenColumn col={activeCol} orders={orders} loadingId={loadingId} onAction={handleAction} />
      </div>

      <div className="hidden md:flex flex-1 min-h-0 gap-3 sm:gap-4 overflow-hidden">
        {COLUMNS.map((col) => (
          <KitchenColumn key={col.status} col={col} orders={orders} loadingId={loadingId} onAction={handleAction} />
        ))}
      </div>
    </div>
  )
}
