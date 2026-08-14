import { memo } from 'react'
import { Loader2 } from 'lucide-react'
import { cn, formatTime } from '@/lib/utils'
import { groupedOrderModifierLabels } from '@/lib/orderModifiers'
import type { Order, OrderStatus } from '@/types'

interface Props {
  order: Order
  onAction: (orderId: string, nextStatus: OrderStatus) => Promise<void>
  isLoading: boolean
}

function KitchenCard({ order, onAction, isLoading }: Props) {
  const isNew = order.status === 'NEW'
  const isPreparing = order.status === 'PREPARING'

  return (
    <div
      className={cn(
        'kitchen-card rounded-lg border-l-[3px] p-2 sm:p-2.5 space-y-1.5 sm:space-y-2',
        isNew && 'border-l-[#22C55E]',
        isPreparing && 'border-l-[#EAB308]',
        !isNew && !isPreparing && 'border-l-[#4B5563]'
      )}
    >
      <div className="flex items-start justify-between gap-1.5">
        <div className="min-w-0">
          <span className="font-[family-name:var(--font-mono)] text-[10px] sm:text-[11px] text-muted-foreground">
            {formatTime(order.created_at)}
          </span>
          <p className="font-semibold text-xs sm:text-sm text-foreground mt-0.5 truncate">
            {order.customer_name || 'Sin nombre'}
          </p>
        </div>
        <span
          className={cn(
            'shrink-0 text-[10px] px-1.5 py-0.5 rounded-full font-medium',
            order.order_type === 'LOCAL'
              ? 'bg-[#22C55E]/10 text-[#22C55E]'
              : 'bg-primary/10 text-primary'
          )}
        >
          {order.order_type === 'LOCAL' ? 'Local' : 'Deliv.'}
        </span>
      </div>

      <div className="space-y-1">
        {order.items.map((item) => (
          <div key={item.id} className="text-[11px] sm:text-xs leading-snug">
            <span className="text-foreground">
              <span className="font-[family-name:var(--font-mono)] font-bold mr-0.5">
                {item.quantity}×
              </span>
              {item.product_name}
            </span>
            {item.modifiers.length > 0 && (
              <div className="ml-3.5 mt-0.5 space-y-0.5">
                {groupedOrderModifierLabels(item.modifiers).map((m) => (
                  <span
                    key={m.text}
                    className={cn(
                      'text-[10px] block',
                      m.tone === 'remove' ? 'text-destructive' : 'text-[#22C55E]'
                    )}
                  >
                    {m.text}
                  </span>
                ))}
              </div>
            )}
          </div>
        ))}
      </div>

      {(isNew || isPreparing) && (
        <button
          onClick={() => onAction(order.id, isNew ? 'PREPARING' : 'FINISHED')}
          disabled={isLoading}
          className={cn(
            'w-full py-1.5 sm:py-2 rounded-md text-[11px] sm:text-xs font-semibold transition-colors flex items-center justify-center gap-1.5',
            isNew
              ? 'bg-[#22C55E]/10 text-[#22C55E] hover:bg-[#22C55E]/20'
              : 'bg-[#EAB308]/10 text-[#EAB308] hover:bg-[#EAB308]/20'
          )}
        >
          {isLoading && <Loader2 size={12} className="animate-spin" />}
          {isNew ? 'TOMAR' : 'FINALIZAR'}
        </button>
      )}
    </div>
  )
}

export default memo(KitchenCard)
