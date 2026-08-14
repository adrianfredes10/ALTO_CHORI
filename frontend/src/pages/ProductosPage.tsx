import { useEffect, useState } from 'react'
import { Plus, Pencil, PowerOff, Power } from 'lucide-react'
import { DataTable, type Column } from '@/components/ui/DataTable'
import ProductFormModal from '@/components/products/ProductFormModal'
import { useProductsStore } from '@/store/productsStore'
import { formatCurrency } from '@/lib/utils'
import { api } from '@/lib/api'
import type { Product } from '@/types'
import { cn } from '@/lib/utils'

export default function ProductosPage() {
  const allProducts = useProductsStore((s) => s.allProducts)
  const fetchAllProducts = useProductsStore((s) => s.fetchAllProducts)
  const [openModal, setOpenModal] = useState(false)
  const [editing, setEditing] = useState<Product | undefined>()

  useEffect(() => {
    fetchAllProducts()
  }, [fetchAllProducts])

  function handleEdit(p: Product) {
    setEditing(p)
    setOpenModal(true)
  }

  async function toggleActive(p: Product) {
    if (p.active) {
      await api.delete(`/api/products/${p.id}`)
    } else {
      await api.put(`/api/products/${p.id}`, { active: true })
    }
    fetchAllProducts()
  }

  const columns: Column<Product>[] = [
    {
      key: 'name',
      header: 'Producto',
      width: '32%',
      truncate: true,
      render: (p) => <span className="font-medium">{p.name}</span>,
    },
    {
      key: 'price',
      header: 'Precio',
      width: '14%',
      className: 'price whitespace-nowrap text-sm',
      render: (p) => formatCurrency(p.price),
    },
    {
      key: 'ingredients',
      header: 'Ingredientes',
      width: '30%',
      truncate: true,
      hideBelow: 'md',
      render: (p) => (
        <span className="text-muted-foreground">
          {p.ingredients.length === 0
            ? '—'
            : p.ingredients
                .map((i) =>
                  (i.extra_price ?? 0) > 0
                    ? `${i.ingredient_name} (+${formatCurrency(i.extra_price)})`
                    : i.ingredient_name
                )
                .join(', ')}
        </span>
      ),
    },
    {
      key: 'status',
      header: 'Estado',
      width: '12%',
      className: 'whitespace-nowrap',
      render: (p) => (
        <span
          className={cn(
            'text-[9px] sm:text-[10px] px-1.5 py-0.5 rounded-full font-medium inline-block',
            p.active ? 'bg-[#22C55E]/10 text-[#22C55E]' : 'bg-muted text-muted-foreground'
          )}
        >
          {p.active ? 'Activo' : 'Off'}
        </span>
      ),
    },
    {
      key: 'actions',
      header: '',
      width: '52px',
      className: 'text-right',
      headerClassName: 'text-right',
      render: (p) => (
        <div className="flex items-center justify-end gap-0.5">
          <button
            type="button"
            onClick={() => handleEdit(p)}
            className="p-0.5 rounded text-muted-foreground hover:text-primary"
            title="Editar"
          >
            <Pencil size={12} />
          </button>
          <button
            type="button"
            onClick={() => toggleActive(p)}
            className="p-0.5 rounded text-muted-foreground hover:text-destructive"
            title={p.active ? 'Desactivar' : 'Activar'}
          >
            {p.active ? <PowerOff size={12} /> : <Power size={12} />}
          </button>
        </div>
      ),
    },
  ]

  return (
    <div className="h-full flex flex-col overflow-hidden p-3 md:p-4 gap-2">
      <div className="flex items-center justify-between flex-shrink-0 gap-2">
        <div className="min-w-0">
          <h1 className="page-title text-base truncate">
            Productos
          </h1>
          <p className="text-[10px] text-muted-foreground">{allProducts.length} total</p>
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
        <DataTable data={allProducts} columns={columns} maxHeight="100%" emptyMessage="Sin productos" />
      </div>

      <ProductFormModal
        open={openModal}
        onClose={() => setOpenModal(false)}
        onSuccess={fetchAllProducts}
        product={editing}
      />
    </div>
  )
}
