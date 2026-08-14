import { formatCurrency } from '@/lib/utils'
import { isCountableUnit } from '@/lib/units'
import type {
  ModifierAction,
  OrderDraftModifier,
  OrderItemModifier,
  Product,
  ProductIngredient,
} from '@/types'

const DEFAULT_PORTIONS = 1

/** Porciones de receta a partir de modificadores (0 = sin, 1 = normal, 2+ = extras). */
export function portionsFromModifiers(
  modifiers: OrderDraftModifier[],
  ingredientId: string
): number {
  const mods = modifiers.filter((m) => m.ingredient_id === ingredientId)
  if (mods.some((m) => m.action === 'REMOVE')) return 0
  const extras = mods.filter((m) => m.action === 'ADD').length
  return DEFAULT_PORTIONS + extras
}

/** Convierte porciones elegidas en modificadores para la API. */
export function modifiersFromPortions(
  ingredient: ProductIngredient,
  portions: number
): OrderDraftModifier[] {
  if (portions <= 0) {
    return [
      {
        ingredient_id: ingredient.ingredient_id,
        ingredient_name: ingredient.ingredient_name,
        action: 'REMOVE' as ModifierAction,
      },
    ]
  }

  const extras = portions - DEFAULT_PORTIONS
  return Array.from({ length: extras }, () => ({
    ingredient_id: ingredient.ingredient_id,
    ingredient_name: ingredient.ingredient_name,
    action: 'ADD' as ModifierAction,
  }))
}

/** Máximo de porciones según stock disponible (unidades de receta). */
export function maxPortionsFromStock(stock: number, recipeQty: number): number {
  if (recipeQty <= 0 || stock <= 0) return 0
  return Math.floor(stock / recipeQty)
}

/** Suma del costo de extras según porciones elegidas. */
export function extrasTotalFromPortions(
  portions: Record<string, number>,
  ingredients: ProductIngredient[]
): number {
  let total = 0
  for (const ing of ingredients) {
    if (!isCountableUnit(ing.unit)) continue
    const p = portions[ing.ingredient_id] ?? DEFAULT_PORTIONS
    const extras = Math.max(0, p - DEFAULT_PORTIONS)
    const extraPrice = ing.extra_price ?? 0
    if (extras > 0 && extraPrice > 0) {
      total += extras * extraPrice
    }
  }
  return total
}

/** Precio unitario = base + extras cobrables. */
export function itemUnitPrice(
  product: Product,
  modifiers: OrderDraftModifier[]
): number {
  let unit = product.price
  for (const pi of product.ingredients) {
    if (!isCountableUnit(pi.unit)) continue
    const portions = portionsFromModifiers(modifiers, pi.ingredient_id)
    const extras = Math.max(0, portions - DEFAULT_PORTIONS)
    const extraPrice = pi.extra_price ?? 0
    if (extras > 0 && extraPrice > 0) {
      unit += extras * extraPrice
    }
  }
  return unit
}

/** Subtotal del ítem (unitario × cantidad). */
export function itemSubtotal(
  product: Product,
  modifiers: OrderDraftModifier[],
  quantity: number
): number {
  return itemUnitPrice(product, modifiers) * quantity
}

/** Agrupa modificadores de un item para mostrar sin repetir. */
export function groupedModifierLabels(
  modifiers: OrderDraftModifier[],
  ingredients: ProductIngredient[]
): { text: string; tone: 'remove' | 'extra' }[] {
  const labels: { text: string; tone: 'remove' | 'extra' }[] = []

  for (const ing of ingredients) {
    const portions = portionsFromModifiers(modifiers, ing.ingredient_id)
    if (portions === 0) {
      labels.push({ text: `Sin ${ing.ingredient_name}`, tone: 'remove' })
    } else if (portions > DEFAULT_PORTIONS) {
      const extras = portions - DEFAULT_PORTIONS
      const extraPrice =
        isCountableUnit(ing.unit) && (ing.extra_price ?? 0) > 0
          ? ing.extra_price ?? 0
          : 0
      if (extraPrice > 0) {
        const cost = extras * extraPrice
        labels.push({
          text: `+${extras} ${ing.ingredient_name} (${formatCurrency(cost)})`,
          tone: 'extra',
        })
      } else {
        labels.push({ text: `+${extras} ${ing.ingredient_name}`, tone: 'extra' })
      }
    }
  }

  return labels
}

function portionsFromOrderModifiers(
  modifiers: OrderItemModifier[],
  ingredientId: string
): number {
  const mods = modifiers.filter((m) => m.ingredient_id === ingredientId)
  if (mods.some((m) => m.action === 'REMOVE')) return 0
  return DEFAULT_PORTIONS + mods.filter((m) => m.action === 'ADD').length
}

/** Etiquetas agrupadas para items ya confirmados (cocina/historial). */
export function groupedOrderModifierLabels(
  modifiers: OrderItemModifier[]
): { text: string; tone: 'remove' | 'extra' }[] {
  const byIngredient = new Map<string, OrderItemModifier[]>()

  for (const mod of modifiers) {
    const list = byIngredient.get(mod.ingredient_id) ?? []
    list.push(mod)
    byIngredient.set(mod.ingredient_id, list)
  }

  const labels: { text: string; tone: 'remove' | 'extra' }[] = []

  for (const [, mods] of byIngredient) {
    const name = mods[0]?.ingredient_name ?? 'Ingrediente'
    const portions = portionsFromOrderModifiers(mods, mods[0].ingredient_id)
    if (portions === 0) {
      labels.push({ text: `Sin ${name}`, tone: 'remove' })
    } else if (portions > DEFAULT_PORTIONS) {
      labels.push({ text: `×${portions} ${name}`, tone: 'extra' })
    }
  }

  return labels
}
