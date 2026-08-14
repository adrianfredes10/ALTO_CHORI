import { useEffect } from 'react'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { Loader2 } from 'lucide-react'
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { api } from '@/lib/api'
import type { Ingredient } from '@/types'

const UNITS = ['kg', 'g', 'l', 'ml', 'u', 'porciones']

const schema = z.object({
  name: z.string().min(1, 'Requerido'),
  unit: z.string().min(1, 'Requerido'),
  stock: z.number().min(0, 'Debe ser ≥ 0'),
  minimum_stock: z.number().min(0, 'Debe ser ≥ 0'),
})

type FormData = z.infer<typeof schema>

interface Props {
  open: boolean
  onClose: () => void
  onSuccess: () => void
  ingredient?: Ingredient
}

export default function IngredientFormModal({ open, onClose, onSuccess, ingredient }: Props) {
  const isEdit = !!ingredient

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<FormData>({
    resolver: zodResolver(schema),
    defaultValues: { name: '', unit: 'kg', stock: 0, minimum_stock: 0 },
  })

  useEffect(() => {
    if (ingredient) {
      reset({
        name: ingredient.name,
        unit: ingredient.unit,
        stock: ingredient.stock,
        minimum_stock: ingredient.minimum_stock,
      })
    } else {
      reset({ name: '', unit: 'kg', stock: 0, minimum_stock: 0 })
    }
  }, [ingredient, reset, open])

  async function onSubmit(data: FormData) {
    if (isEdit) {
      await api.put(`/api/ingredients/${ingredient!.id}`, data)
    } else {
      await api.post('/api/ingredients', data)
    }
    onSuccess()
    onClose()
  }

  return (
    <Dialog open={open} onOpenChange={onClose}>
      <DialogContent className="bg-card border border-border text-foreground w-full max-w-[calc(100%-2rem)] sm:max-w-sm max-h-[90vh] overflow-hidden flex flex-col p-0">
        <DialogHeader className="px-6 pt-5 pb-4 border-b border-border flex-shrink-0">
          <DialogTitle className="page-title text-lg">
            {isEdit ? 'Editar ingrediente' : 'Nuevo ingrediente'}
          </DialogTitle>
        </DialogHeader>

        <form onSubmit={handleSubmit(onSubmit)} className="px-6 py-5 space-y-4 overflow-y-auto flex-1 min-h-0">
          <div>
            <label className="block text-xs font-medium text-muted-foreground mb-1.5 uppercase tracking-wide">
              Nombre *
            </label>
            <input
              {...register('name')}
              className="w-full bg-muted border border-border rounded-lg px-3 py-2 text-sm text-foreground focus:outline-none focus:border-primary transition-colors"
              placeholder="Ej: Chorizo"
            />
            {errors.name && <p className="text-destructive text-xs mt-1">{errors.name.message}</p>}
          </div>

          <div>
            <label className="block text-xs font-medium text-muted-foreground mb-1.5 uppercase tracking-wide">
              Unidad *
            </label>
            <select
              {...register('unit')}
              className="w-full bg-muted border border-border rounded-lg px-3 py-2 text-sm text-foreground focus:outline-none focus:border-primary transition-colors"
            >
              {UNITS.map((u) => (
                <option key={u} value={u}>{u}</option>
              ))}
            </select>
            {errors.unit && <p className="text-destructive text-xs mt-1">{errors.unit.message}</p>}
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium text-muted-foreground mb-1.5 uppercase tracking-wide">
                Stock actual
              </label>
              <input
                {...register('stock', { valueAsNumber: true })}
                type="number"
                step="0.1"
                className="w-full bg-muted border border-border rounded-lg px-3 py-2 text-sm text-foreground focus:outline-none focus:border-primary font-[family-name:var(--font-mono)]"
              />
              {errors.stock && <p className="text-destructive text-xs mt-1">{errors.stock.message}</p>}
            </div>
            <div>
              <label className="block text-xs font-medium text-muted-foreground mb-1.5 uppercase tracking-wide">
                Mínimo
              </label>
              <input
                {...register('minimum_stock', { valueAsNumber: true })}
                type="number"
                step="0.1"
                className="w-full bg-muted border border-border rounded-lg px-3 py-2 text-sm text-foreground focus:outline-none focus:border-primary font-[family-name:var(--font-mono)]"
              />
              {errors.minimum_stock && (
                <p className="text-destructive text-xs mt-1">{errors.minimum_stock.message}</p>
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
              {isEdit ? 'Guardar' : 'Crear ingrediente'}
            </button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  )
}
