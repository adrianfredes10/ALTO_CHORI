import { useEffect, useState } from 'react'
import { useForm, useFieldArray, useWatch } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { Plus, Trash2, Loader2 } from 'lucide-react'
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { api } from '@/lib/api'
import { isCountableUnit } from '@/lib/units'
import type { Ingredient, Product } from '@/types'

const CATEGORIES = ['Sandwich', 'Bebida', 'Acompañamiento', 'Postre', 'Otro']

const schema = z.object({
  name: z.string().min(1, 'Requerido'),
  category: z.string().optional(),
  subcategory: z.string().optional(),
  price: z.number().positive('Debe ser mayor a 0'),
  ingredients: z.array(
    z.object({
      ingredient_id: z.string().min(1, 'Seleccioná un ingrediente'),
      quantity: z.number().positive('Mayor a 0'),
      extra_price: z.number().min(0).optional(),
    })
  ),
})

type FormData = z.infer<typeof schema>

interface Props {
  open: boolean
  onClose: () => void
  onSuccess: () => void
  product?: Product
}

export default function ProductFormModal({ open, onClose, onSuccess, product }: Props) {
  const [ingredients, setIngredients] = useState<Ingredient[]>([])
  const isEdit = !!product

  const {
    register,
    handleSubmit,
    control,
    reset,
    setValue,
    formState: { errors, isSubmitting },
  } = useForm<FormData>({
    resolver: zodResolver(schema),
    defaultValues: { name: '', category: '', subcategory: '', price: 0, ingredients: [] },
  })

  const { fields, append, remove } = useFieldArray({ control, name: 'ingredients' })
  const watchedIngredients = useWatch({ control, name: 'ingredients' })

  useEffect(() => {
    api.get<Ingredient[]>('/api/ingredients').then(({ data }) => setIngredients(data))
  }, [])

  useEffect(() => {
    if (product) {
      reset({
        name: product.name,
        category: product.category ?? '',
        subcategory: product.subcategory ?? '',
        price: product.price,
        ingredients: product.ingredients.map((pi) => ({
          ingredient_id: pi.ingredient_id,
          quantity: pi.quantity,
          extra_price: pi.extra_price ?? 0,
        })),
      })
    } else {
      reset({ name: '', category: '', subcategory: '', price: 0, ingredients: [] })
    }
  }, [product, reset, open])

  function unitFor(ingredientId: string | undefined): string {
    if (!ingredientId) return ''
    return ingredients.find((i) => i.id === ingredientId)?.unit ?? ''
  }

  async function onSubmit(data: FormData) {
    const payload = {
      ...data,
      category: data.category || undefined,
      subcategory: data.subcategory || undefined,
      ingredients: data.ingredients.map((ing) => {
        const unit = unitFor(ing.ingredient_id)
        const countable = isCountableUnit(unit)
        return {
          ingredient_id: ing.ingredient_id,
          quantity: countable ? Math.max(1, Math.round(ing.quantity)) : ing.quantity,
          extra_price: countable
            ? typeof ing.extra_price === 'number' && Number.isFinite(ing.extra_price)
              ? ing.extra_price
              : 0
            : 0,
        }
      }),
    }
    if (isEdit) {
      await api.put(`/api/products/${product!.id}`, payload)
    } else {
      await api.post('/api/products', payload)
    }
    onSuccess()
    onClose()
  }

  return (
    <Dialog open={open} onOpenChange={(next) => !next && onClose()}>
      <DialogContent className="bg-card border border-border text-foreground w-full max-w-[calc(100%-2rem)] sm:max-w-lg max-h-[90vh] overflow-hidden flex flex-col p-0">
        <DialogHeader className="px-6 pt-5 pb-4 border-b border-border flex-shrink-0">
          <DialogTitle className="page-title text-lg">
            {isEdit ? 'Editar producto' : 'Nuevo producto'}
          </DialogTitle>
        </DialogHeader>

        <form onSubmit={handleSubmit(onSubmit)} className="px-6 py-5 space-y-4 overflow-y-auto flex-1 min-h-0">
          <div>
            <label className="ui-label block mb-1.5">Nombre *</label>
            <input
              {...register('name')}
              className="w-full bg-muted border border-border rounded-lg px-3 py-2 text-sm text-foreground focus:outline-none focus:border-primary transition-colors"
              placeholder="Ej: Choripán Clásico"
            />
            {errors.name && <p className="text-destructive text-xs mt-1">{errors.name.message}</p>}
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            <div>
              <label className="ui-label block mb-1.5">Categoría</label>
              <select
                {...register('category')}
                className="w-full bg-muted border border-border rounded-lg px-3 py-2 text-sm text-foreground focus:outline-none focus:border-primary transition-colors"
              >
                <option value="">Sin categoría</option>
                {CATEGORIES.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="ui-label block mb-1.5">Subcategoría</label>
              <input
                {...register('subcategory')}
                className="w-full bg-muted border border-border rounded-lg px-3 py-2 text-sm text-foreground focus:outline-none focus:border-primary transition-colors"
                placeholder="Ej: Con chimichurri"
              />
            </div>
          </div>

          <div>
            <label className="ui-label block mb-1.5">Precio *</label>
            <div className="relative">
              <span className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground text-sm price">
                $
              </span>
              <input
                {...register('price', { valueAsNumber: true })}
                type="number"
                step="50"
                className="w-full bg-muted border border-border rounded-lg pl-7 pr-3 py-2 text-sm text-foreground focus:outline-none focus:border-primary transition-colors price"
                placeholder="0"
              />
            </div>
            {errors.price && <p className="text-destructive text-xs mt-1">{errors.price.message}</p>}
          </div>

          <div>
            <div className="flex items-center justify-between mb-2">
              <label className="ui-label">Ingredientes</label>
              <button
                type="button"
                onClick={() => append({ ingredient_id: '', quantity: 1, extra_price: 0 })}
                className="flex items-center gap-1 text-xs text-primary hover:text-brand-hover transition-colors"
              >
                <Plus size={12} /> Agregar
              </button>
            </div>

            <p className="text-[10px] text-muted-foreground mb-2">
              Precio por + extra solo en ingredientes por unidad (de a 1).
            </p>

            <div className="space-y-2">
              {fields.map((field, i) => {
                const selectedId = watchedIngredients?.[i]?.ingredient_id
                const unit = unitFor(selectedId)
                const countable = isCountableUnit(unit)

                return (
                  <div key={field.id} className="rounded-lg border border-border bg-muted/30 p-2 space-y-2">
                    <div className="flex gap-2 items-start">
                      <select
                        {...register(`ingredients.${i}.ingredient_id`, {
                          onChange: (e) => {
                            const nextUnit = unitFor(e.target.value)
                            if (!isCountableUnit(nextUnit)) {
                              setValue(`ingredients.${i}.extra_price`, 0)
                            } else {
                              const q = watchedIngredients?.[i]?.quantity
                              if (typeof q === 'number' && Number.isFinite(q)) {
                                setValue(`ingredients.${i}.quantity`, Math.max(1, Math.round(q)))
                              }
                            }
                          },
                        })}
                        className="flex-1 min-w-0 bg-muted border border-border rounded-lg px-2 py-2 text-sm text-foreground focus:outline-none focus:border-primary transition-colors"
                      >
                        <option value="">Ingrediente</option>
                        {ingredients.map((ing) => (
                          <option key={ing.id} value={ing.id}>
                            {ing.name} ({ing.unit})
                          </option>
                        ))}
                      </select>
                      <button
                        type="button"
                        onClick={() => remove(i)}
                        className="p-2 text-muted-foreground hover:text-destructive transition-colors"
                      >
                        <Trash2 size={14} />
                      </button>
                    </div>

                    <div className={`grid gap-2 ${countable ? 'grid-cols-2' : 'grid-cols-1'}`}>
                      <div>
                        <label className="block text-[10px] text-muted-foreground mb-1">
                          Cant. receta{countable ? ' (enteros)' : ''}
                        </label>
                        <input
                          {...register(`ingredients.${i}.quantity`, { valueAsNumber: true })}
                          type="number"
                          step={countable ? 1 : 0.1}
                          min={countable ? 1 : 0.1}
                          placeholder="1"
                          className="w-full bg-muted border border-border rounded-lg px-2 py-2 text-sm text-foreground focus:outline-none focus:border-primary text-center price"
                        />
                      </div>

                      {countable && (
                        <div>
                          <label className="block text-[10px] text-muted-foreground mb-1">
                            Precio por + extra
                          </label>
                          <div className="relative">
                            <span className="absolute left-2 top-1/2 -translate-y-1/2 text-muted-foreground text-[10px] price">
                              $
                            </span>
                            <input
                              {...register(`ingredients.${i}.extra_price`, { valueAsNumber: true })}
                              type="number"
                              step="50"
                              min={0}
                              placeholder="0"
                              className="w-full bg-muted border border-border rounded-lg pl-5 pr-2 py-2 text-sm text-foreground focus:outline-none focus:border-primary text-center price"
                            />
                          </div>
                        </div>
                      )}
                    </div>
                  </div>
                )
              })}
              {fields.length === 0 && (
                <p className="text-xs text-muted-foreground py-2">Sin ingredientes configurados</p>
              )}
            </div>
          </div>

          <div className="flex gap-3 pt-2 border-t border-border">
            <button
              type="button"
              onClick={onClose}
              className="flex-1 py-2.5 rounded-lg text-sm text-muted-foreground hover:bg-muted transition-colors"
            >
              Cancelar
            </button>
            <button
              type="submit"
              disabled={isSubmitting}
              className="flex-1 btn-brand disabled:opacity-50 font-semibold rounded-lg py-2.5 text-sm transition-colors flex items-center justify-center gap-2"
            >
              {isSubmitting && <Loader2 size={14} className="animate-spin" />}
              {isEdit ? 'Guardar cambios' : 'Crear producto'}
            </button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  )
}
