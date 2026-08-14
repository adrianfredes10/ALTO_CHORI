import { useState, type ReactNode } from 'react'
import { Loader2, Trash2, Plus, Minus, Banknote, QrCode, User, ShoppingBag } from 'lucide-react'
import { toast } from 'sonner'
import { cn, formatCurrency, PAYMENT_LABEL, ORDER_TYPE_LABEL } from '@/lib/utils'
import { groupedModifierLabels } from '@/lib/orderModifiers'
import { useOrdersStore } from '@/store/ordersStore'
import type { OrderType, PaymentMethod } from '@/types'

interface Props {
  onOrderPlaced: () => void
  stickyFooter?: boolean
}

function Segmented<T extends string>({
  value,
  options,
  onChange,
}: {
  value: T
  options: { id: T; label: string; icon?: ReactNode }[]
  onChange: (id: T) => void
}) {
  return (
    <div className="grid grid-cols-2 gap-1 p-1 rounded-lg bg-muted/80">
      {options.map((opt) => (
        <button
          key={opt.id}
          type="button"
          onClick={() => onChange(opt.id)}
          className={cn(
            'flex items-center justify-center gap-1.5 py-2 text-xs font-medium rounded-md transition-colors',
            value === opt.id
              ? 'bg-primary/15 text-primary shadow-sm'
              : 'text-muted-foreground hover:text-foreground'
          )}
        >
          {opt.icon}
          {opt.label}
        </button>
      ))}
    </div>
  )
}

export default function OrderSummary({ onOrderPlaced, stickyFooter = false }: Props) {
  const draft = useOrdersStore((s) => s.draft)
  const isSubmitting = useOrdersStore((s) => s.isSubmitting)
  const setCustomerName = useOrdersStore((s) => s.setCustomerName)
  const setOrderType = useOrdersStore((s) => s.setOrderType)
  const setPaymentMethod = useOrdersStore((s) => s.setPaymentMethod)
  const removeItem = useOrdersStore((s) => s.removeItem)
  const updateQuantity = useOrdersStore((s) => s.updateQuantity)
  const submitOrder = useOrdersStore((s) => s.submitOrder)
  const clearOrder = useOrdersStore((s) => s.clearOrder)
  const [nameError, setNameError] = useState(false)

  const total = draft.items.reduce((sum, i) => sum + i.subtotal, 0)
  const canSubmit = draft.items.length > 0 && draft.customer_name.trim().length > 0

  async function handleSubmit() {
    if (draft.items.length === 0) return
    if (!draft.customer_name.trim()) {
      setNameError(true)
      toast.error('Ingresá el nombre del cliente')
      return
    }
    setNameError(false)
    try {
      await submitOrder()
      clearOrder()
      onOrderPlaced()
    } catch {
      // toast handled at page level
    }
  }

  const submitButton = (
    <button
      type="button"
      onClick={handleSubmit}
      disabled={isSubmitting || !canSubmit}
      className={cn(
        'w-full font-semibold rounded-xl py-3.5 text-sm flex items-center justify-center gap-2 transition-all',
        canSubmit && !isSubmitting
          ? 'btn-brand'
          : 'bg-muted text-muted-foreground cursor-not-allowed'
      )}
    >
      {isSubmitting && <Loader2 size={16} className="animate-spin" />}
      {isSubmitting ? 'Confirmando…' : 'Confirmar pedido'}
    </button>
  )

  const content = (
    <div className="flex flex-col gap-3 h-full min-h-0">
      <label className="block shrink-0">
        <span className="text-[10px] uppercase tracking-wide text-muted-foreground font-medium">
          Cliente
        </span>
        <div className="relative mt-1.5">
          <User
            size={14}
            className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground pointer-events-none"
          />
          <input
            value={draft.customer_name}
            onChange={(e) => {
              setCustomerName(e.target.value)
              if (e.target.value.trim()) setNameError(false)
            }}
            placeholder="Nombre"
            required
            className={cn(
              'w-full bg-background border rounded-xl pl-9 pr-3 py-2.5 text-sm text-foreground placeholder:text-muted-foreground focus:outline-none transition-colors',
              nameError
                ? 'border-destructive'
                : 'border-border focus:border-primary focus:ring-2 focus:ring-primary/20'
            )}
          />
        </div>
        {nameError && <p className="text-destructive text-xs mt-1">El nombre es obligatorio</p>}
      </label>

      <div className="shrink-0">
        <p className="text-[10px] uppercase tracking-wide text-muted-foreground font-medium mb-1.5">
          Tipo
        </p>
        <Segmented
          value={draft.order_type}
          onChange={setOrderType}
          options={(['LOCAL', 'DELIVERY'] as OrderType[]).map((t) => ({
            id: t,
            label: ORDER_TYPE_LABEL[t],
          }))}
        />
      </div>

      <div className={cn('min-h-0', stickyFooter ? 'flex-1 overflow-y-auto' : '')}>
        <p className="text-[10px] uppercase tracking-wide text-muted-foreground font-medium mb-1.5">
          Items
        </p>
        {draft.items.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-border/80 bg-background/30 px-4 py-10 text-center">
            <ShoppingBag size={20} className="mx-auto text-muted-foreground/60 mb-2.5" />
            <p className="text-xs font-medium text-muted-foreground">Todavía no hay items</p>
            <p className="text-[10px] text-muted-foreground/80 mt-1">Sumá productos desde la izquierda</p>
          </div>
        ) : (
          <ul className="space-y-1.5">
            {draft.items.map((item) => (
              <li key={item.id} className="rounded-xl border border-border bg-background/90 p-3">
                <div className="flex justify-between items-start gap-2">
                  <span className="text-sm font-medium text-foreground flex-1 leading-snug">
                    {item.product.name}
                  </span>
                  <button
                    type="button"
                    onClick={() => removeItem(item.id)}
                    className="text-muted-foreground hover:text-destructive transition-colors p-0.5"
                    aria-label="Quitar"
                  >
                    <Trash2 size={13} />
                  </button>
                </div>

                {item.modifiers.length > 0 && (
                  <div className="mt-1 space-y-0.5">
                    {groupedModifierLabels(item.modifiers, item.product.ingredients).map((m) => (
                      <span
                        key={m.text}
                        className={cn(
                          'text-[11px] block',
                          m.tone === 'remove' ? 'text-destructive' : 'text-[#22C55E]'
                        )}
                      >
                        {m.text}
                      </span>
                    ))}
                  </div>
                )}

                <div className="flex items-center justify-between mt-2">
                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      onClick={() => updateQuantity(item.id, item.quantity - 1)}
                      className="w-7 h-7 border border-border rounded-md flex items-center justify-center text-muted-foreground hover:text-foreground hover:bg-muted"
                    >
                      <Minus size={12} />
                    </button>
                    <span className="text-sm font-semibold w-6 text-center tabular-nums">
                      {item.quantity}
                    </span>
                    <button
                      type="button"
                      onClick={() => updateQuantity(item.id, item.quantity + 1)}
                      className="w-7 h-7 border border-border rounded-md flex items-center justify-center text-muted-foreground hover:text-foreground hover:bg-muted"
                    >
                      <Plus size={12} />
                    </button>
                  </div>
                  <span className="price text-sm">{formatCurrency(item.subtotal)}</span>
                </div>
              </li>
            ))}
          </ul>
        )}
      </div>

      <div className="shrink-0">
        <p className="text-[10px] uppercase tracking-wide text-muted-foreground font-medium mb-1.5">
          Pago
        </p>
        <Segmented
          value={draft.payment_method}
          onChange={setPaymentMethod}
          options={[
            { id: 'CASH' as PaymentMethod, label: PAYMENT_LABEL.CASH, icon: <Banknote size={13} /> },
            { id: 'QR' as PaymentMethod, label: PAYMENT_LABEL.QR, icon: <QrCode size={13} /> },
          ]}
        />
      </div>

      <div className="shrink-0 rounded-xl bg-background border border-border px-4 py-3.5 flex justify-between items-center shadow-sm">
        <span className="text-[10px] text-muted-foreground uppercase tracking-wide font-semibold">
          Total
        </span>
        <span className="price text-[1.65rem] leading-none">{formatCurrency(total)}</span>
      </div>
    </div>
  )

  if (stickyFooter) {
    return (
      <div className="flex flex-col h-full min-h-0">
        <div className="flex-1 min-h-0 overflow-y-auto p-3.5">{content}</div>
        <div className="flex-shrink-0 p-3.5 pt-2 border-t border-border">{submitButton}</div>
      </div>
    )
  }

  return <div className="flex flex-col h-full min-h-0 p-3.5">{content}</div>
}
