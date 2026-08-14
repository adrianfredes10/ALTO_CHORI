import { useEffect, useState } from 'react'
import { Plus, Pencil, AlertTriangle, CheckCircle } from 'lucide-react'
import { toast } from 'sonner'
import { DataTable, type Column } from '@/components/ui/DataTable'
import IngredientFormModal from '@/components/ingredients/IngredientFormModal'
import { useStockStore } from '@/store/stockStore'
import { api } from '@/lib/api'
import type { Ingredient } from '@/types'
import { cn } from '@/lib/utils'

export default function InventarioPage() {
  const { ingredients, fetchIngredients } = useStockStore()
  const [openModal, setOpenModal] = useState(false)
  const [editing, setEditing] = useState<Ingredient | undefined>()
  const [editingStockId, setEditingStockId] = useState<string | null>(null)
  const [editValue, setEditValue] = useState('')

  useEffect(() => {
    fetchIngredients()
  }, [fetchIngredients])

  async function handleSaveStock(id: string) {
    const val = parseFloat(editValue)
    if (isNaN(val) || val < 0) {
      toast.error('Valor inválido')
      return
    }
    try {
      await api.put(`/api/stock/${id}`, { stock: val })
      toast.success('Stock actualizado')
      setEditingStockId(null)
      fetchIngredients()
    } catch {
      toast.error('Error al actualizar')
    }
  }

  const columns: Column<Ingredient>[] = [
    {
      key: 'name',
      header: 'Item',
      width: '30%',
      truncate: true,
      render: (ing) => <span className="font-medium">{ing.name}</span>,
    },
    {
      key: 'stock',
      header: 'Stock',
      width: '16%',
      className: 'text-right font-[family-name:var(--font-mono)] whitespace-nowrap',
      headerClassName: 'text-right',
      render: (ing) =>
        editingStockId === ing.id ? (
          <input
            value={editValue}
            onChange={(e) => setEditValue(e.target.value)}
            className="w-14 bg-muted border border-primary rounded px-1 py-0.5 text-right text-foreground text-[10px] focus:outline-none ml-auto block"
            onKeyDown={(e) => e.key === 'Enter' && handleSaveStock(ing.id)}
            autoFocus
          />
        ) : (
          <span className={cn('font-medium', ing.is_critical ? 'text-destructive' : '')}>
            {ing.stock} {ing.unit}
          </span>
        ),
    },
    {
      key: 'minimum',
      header: 'Mín.',
      width: '14%',
      hideBelow: 'sm',
      className: 'text-right font-[family-name:var(--font-mono)] text-muted-foreground whitespace-nowrap',
      headerClassName: 'text-right',
      render: (ing) => `${ing.minimum_stock}`,
    },
    {
      key: 'status',
      header: 'Estado',
      width: '14%',
      className: 'text-center whitespace-nowrap',
      headerClassName: 'text-center',
      render: (ing) =>
        ing.is_critical ? (
          <span className="inline-flex items-center gap-0.5 text-destructive text-[9px] sm:text-[10px]">
            <AlertTriangle size={10} /> Crít.
          </span>
        ) : (
          <span className="inline-flex items-center gap-0.5 text-[#22C55E] text-[9px] sm:text-[10px]">
            <CheckCircle size={10} /> OK
          </span>
        ),
    },
    {
      key: 'actions',
      header: '',
      width: '64px',
      className: 'text-right',
      headerClassName: 'text-right',
      render: (ing) => (
        <div className="flex items-center justify-end gap-0.5">
          {editingStockId === ing.id ? (
            <>
              <button
                type="button"
                onClick={() => handleSaveStock(ing.id)}
                className="text-[9px] text-[#22C55E] px-0.5"
              >
                OK
              </button>
              <button
                type="button"
                onClick={() => setEditingStockId(null)}
                className="text-[9px] text-muted-foreground px-0.5"
              >
                ✕
              </button>
            </>
          ) : (
            <>
              <button
                type="button"
                onClick={() => {
                  setEditingStockId(ing.id)
                  setEditValue(String(ing.stock))
                }}
                className="p-0.5 rounded text-muted-foreground hover:text-primary"
                title="Stock"
              >
                <Pencil size={12} />
              </button>
              <button
                type="button"
                onClick={() => {
                  setEditing(ing)
                  setOpenModal(true)
                }}
                className="text-[9px] text-muted-foreground hover:text-foreground px-0.5"
              >
                Ed.
              </button>
            </>
          )}
        </div>
      ),
    },
  ]

  const criticalCount = ingredients.filter((i) => i.is_critical).length

  return (
    <div className="h-full flex flex-col overflow-hidden p-3 md:p-4 gap-2">
      <div className="flex items-center justify-between flex-shrink-0 gap-2">
        <div className="min-w-0">
          <h1 className="page-title text-base truncate">
            Inventario
          </h1>
          <p className="text-[10px] text-muted-foreground">
            {ingredients.length} items
            {criticalCount > 0 && (
              <span className="text-destructive ml-1">· {criticalCount} crít.</span>
            )}
          </p>
        </div>
        <button
          type="button"
          onClick={() => {
            setEditing(undefined)
            setOpenModal(true)
          }}
          className="flex items-center gap-1 btn-brand font-semibold rounded-md px-2.5 py-1.5 text-[10px] sm:text-xs shrink-0"
        >
          <Plus size={13} />
          Nuevo
        </button>
      </div>

      <div className="flex-1 min-h-0 overflow-hidden">
        <DataTable data={ingredients} columns={columns} maxHeight="100%" />
      </div>

      <IngredientFormModal
        open={openModal}
        onClose={() => setOpenModal(false)}
        onSuccess={fetchIngredients}
        ingredient={editing}
      />
    </div>
  )
}
