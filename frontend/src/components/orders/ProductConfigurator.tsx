import { useEffect, useMemo, useState } from 'react'
import { Minus, Plus } from 'lucide-react'
import { cn, formatCurrency } from '@/lib/utils'
import {
  extrasTotalFromPortions,
  maxPortionsFromStock,
  modifiersFromPortions,
  portionsFromModifiers,
} from '@/lib/orderModifiers'
import { isCountableUnit } from '@/lib/units'
import { useOrdersStore } from '@/store/ordersStore'
import type { OrderDraftModifier, Product } from '@/types'

const DEFAULT_PORTIONS = 1
const MIN_PORTIONS = 0

interface Props {
  product: Product
  ingredientStock: Record<string, number>
  onAdd: (product: Product, modifiers: OrderDraftModifier[]) => void
  onCancel: () => void
}

function buildInitialPortions(product: Product): Record<string, number> {
  return Object.fromEntries(
    product.ingredients.map((pi) => [pi.ingredient_id, DEFAULT_PORTIONS])
  )
}

function portionsLabel(portions: number): string {
  if (portions === 0) return 'Sin'
  if (portions === DEFAULT_PORTIONS) return 'Normal'
  return 'Extra'
}

export default function ProductConfigurator({
  product,
  ingredientStock,
  onAdd,
  onCancel,
}: Props) {
  const draftItems = useOrdersStore((s) => s.draft.items)
  const [portions, setPortions] = useState<Record<string, number>>(() =>
    buildInitialPortions(product)
  )

  useEffect(() => {
    setPortions(buildInitialPortions(product))
  }, [product.id])

  const reservedStock = useMemo(() => {
    const used: Record<string, number> = {}

    for (const item of draftItems) {
      for (const pi of item.product.ingredients) {
        const itemPortions =
          portionsFromModifiers(item.modifiers, pi.ingredient_id) * item.quantity
        const units = pi.quantity * itemPortions
        used[pi.ingredient_id] = (used[pi.ingredient_id] ?? 0) + units
      }
    }

    return used
  }, [draftItems])

  function availableStock(ingredientId: string, _recipeQty: number): number {
    const total = ingredientStock[ingredientId] ?? 0
    const reserved = reservedStock[ingredientId] ?? 0
    return Math.max(0, total - reserved)
  }

  function maxPortionsFor(
    ingredientId: string,
    recipeQty: number,
    unit: string
  ): number {
    const stockMax = maxPortionsFromStock(
      availableStock(ingredientId, recipeQty),
      recipeQty
    )
    // Extras solo en ingredientes por unidad (0 = Sin, 1 = Normal, 2+ = Extra)
    if (!isCountableUnit(unit)) return Math.min(DEFAULT_PORTIONS, stockMax)
    return stockMax
  }

  function changePortions(
    ingredientId: string,
    recipeQty: number,
    unit: string,
    delta: number
  ) {
    setPortions((prev) => {
      const current = prev[ingredientId] ?? DEFAULT_PORTIONS
      const max = maxPortionsFor(ingredientId, recipeQty, unit)
      const next = Math.min(max, Math.max(MIN_PORTIONS, current + delta))
      if (next === current) return prev
      return { ...prev, [ingredientId]: next }
    })
  }

  const livePrice = useMemo(
    () => product.price + extrasTotalFromPortions(portions, product.ingredients),
    [product.price, product.ingredients, portions]
  )

  function handleAdd() {
    const modifiers: OrderDraftModifier[] = []

    product.ingredients.forEach((pi) => {
      const qty = portions[pi.ingredient_id] ?? DEFAULT_PORTIONS
      modifiers.push(...modifiersFromPortions(pi, qty))
    })

    onAdd(product, modifiers)
    setPortions(buildInitialPortions(product))
  }

  return (
    <div className="flex flex-col h-full min-h-0">
      <div className="flex-shrink-0 px-4 pt-4 pb-3 border-b border-border">
        <p className="page-title text-lg truncate">
          {product.name}
        </p>
        <p className="price text-base mt-1">{formatCurrency(livePrice)}</p>
      </div>

      {product.ingredients.length > 0 ? (
        <div className="flex-1 min-h-0 overflow-y-auto px-3 py-3 space-y-1.5">
          <p className="text-[10px] text-muted-foreground uppercase tracking-wide font-medium px-0.5 mb-1">
            Ingredientes
          </p>
          {product.ingredients.map((pi) => {
            const qty = portions[pi.ingredient_id] ?? DEFAULT_PORTIONS
            const countable = isCountableUnit(pi.unit)
            const max = maxPortionsFor(pi.ingredient_id, pi.quantity, pi.unit)
            const atMax = qty >= max
            const noStock = max === 0
            const canExtra = countable && (pi.extra_price ?? 0) > 0

            return (
              <div
                key={pi.ingredient_id}
                className={cn(
                  'flex items-center justify-between gap-2 rounded-lg px-3 py-2.5 border bg-background/80',
                  qty === 0 && 'border-destructive/40',
                  qty > DEFAULT_PORTIONS && 'border-[#22C55E]/40',
                  qty === DEFAULT_PORTIONS && 'border-border',
                  noStock && qty === 0 && 'opacity-70'
                )}
              >
                <div className="min-w-0 flex-1">
                  <span className="text-sm text-foreground block truncate font-medium">
                    {pi.ingredient_name}
                  </span>
                  <span className="text-[10px] text-muted-foreground">
                    {pi.quantity}
                    {pi.unit} · stock {availableStock(pi.ingredient_id, pi.quantity)}
                    {pi.unit}
                  </span>
                  {canExtra && (
                    <span className="text-[10px] text-[#22C55E] block mt-0.5 price">
                      + {formatCurrency(pi.extra_price)} c/u
                    </span>
                  )}
                </div>

                <div className="flex items-center gap-1 shrink-0">
                  <button
                    type="button"
                    onClick={() =>
                      changePortions(pi.ingredient_id, pi.quantity, pi.unit, -1)
                    }
                    disabled={qty <= MIN_PORTIONS}
                    aria-label={`Quitar ${pi.ingredient_name}`}
                    className={cn(
                      'w-8 h-8 rounded-md border border-border flex items-center justify-center transition-colors',
                      qty <= MIN_PORTIONS
                        ? 'text-muted-foreground/40 cursor-not-allowed'
                        : 'text-foreground hover:bg-destructive/10 hover:text-destructive hover:border-destructive/30'
                    )}
                  >
                    <Minus size={14} strokeWidth={2.5} />
                  </button>

                  <div className="w-11 text-center">
                    <span
                      className={cn(
                        'price text-sm font-bold block leading-none',
                        qty === 0 && 'text-destructive',
                        qty === DEFAULT_PORTIONS && 'text-foreground',
                        qty > DEFAULT_PORTIONS && 'text-[#22C55E]'
                      )}
                    >
                      {qty}
                    </span>
                    <span
                      className={cn(
                        'text-[9px] uppercase tracking-wide',
                        qty === 0 && 'text-destructive',
                        qty === DEFAULT_PORTIONS && 'text-muted-foreground',
                        qty > DEFAULT_PORTIONS && 'text-[#22C55E]'
                      )}
                    >
                      {portionsLabel(qty)}
                    </span>
                  </div>

                  <button
                    type="button"
                    onClick={() =>
                      changePortions(pi.ingredient_id, pi.quantity, pi.unit, 1)
                    }
                    disabled={atMax}
                    aria-label={`Agregar ${pi.ingredient_name}`}
                    title={
                      atMax
                        ? countable
                          ? 'Sin stock disponible'
                          : 'Solo Sin / Normal (no es por unidad)'
                        : undefined
                    }
                    className={cn(
                      'w-8 h-8 rounded-md border border-border flex items-center justify-center transition-colors',
                      atMax
                        ? 'text-muted-foreground/40 cursor-not-allowed'
                        : 'text-foreground hover:bg-[#22C55E]/10 hover:text-[#22C55E] hover:border-[#22C55E]/30'
                    )}
                  >
                    <Plus size={14} strokeWidth={2.5} />
                  </button>
                </div>
              </div>
            )
          })}
        </div>
      ) : (
        <div className="flex-1 flex items-center justify-center p-5">
          <div className="rounded-xl border border-dashed border-border px-5 py-8 text-center max-w-[14rem]">
            <p className="text-xs text-muted-foreground">Sin ingredientes para personalizar</p>
          </div>
        </div>
      )}

      <div className="shrink-0 p-3.5 pt-2 border-t border-border space-y-1.5">
        <button
          type="button"
          onClick={handleAdd}
          className="w-full btn-brand font-semibold rounded-xl py-3 text-sm"
        >
          Agregar · {formatCurrency(livePrice)}
        </button>
        <button
          type="button"
          onClick={onCancel}
          className="w-full text-muted-foreground hover:text-foreground text-xs py-1.5 transition-colors"
        >
          Cancelar
        </button>
      </div>
    </div>
  )
}
