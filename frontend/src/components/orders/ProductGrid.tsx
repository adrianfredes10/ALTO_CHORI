import { useState } from 'react'
import { Search, ChevronRight } from 'lucide-react'
import { cn, formatCurrency } from '@/lib/utils'
import type { Product } from '@/types'

interface Props {
  products: Product[]
  selectedId: string | null
  onSelect: (product: Product) => void
}

export default function ProductGrid({ products, selectedId, onSelect }: Props) {
  const [search, setSearch] = useState('')

  const filtered = products.filter((p) =>
    p.name.toLowerCase().includes(search.toLowerCase())
  )

  return (
    <div className="flex flex-col h-full min-h-0">
      <div className="flex-shrink-0 p-3 border-b border-border">
        <label className="relative block">
          <Search
            size={14}
            className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground pointer-events-none"
          />
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Buscar producto…"
            className="w-full bg-background border border-border rounded-xl pl-9 pr-3 py-2.5 text-sm text-foreground placeholder:text-muted-foreground focus:outline-none focus:border-primary focus:ring-2 focus:ring-primary/20"
          />
        </label>
      </div>

      <div className="flex-1 min-h-0 overflow-y-auto p-2.5 space-y-1.5">
        {filtered.map((product) => {
          const selected = selectedId === product.id
          return (
            <button
              key={product.id}
              type="button"
              onClick={() => onSelect(product)}
              className={cn(
                'group w-full flex items-center gap-3 rounded-xl px-3 py-3 text-left border transition-all',
                selected
                  ? 'bg-primary/10 border-primary shadow-[inset_3px_0_0_0_var(--primary)]'
                  : 'bg-background/80 border-border hover:border-primary/35 hover:bg-background'
              )}
            >
              <span
                className={cn(
                  'flex h-9 w-9 shrink-0 items-center justify-center rounded-lg text-xs font-bold uppercase',
                  selected
                    ? 'bg-primary/20 text-primary'
                    : 'bg-muted text-muted-foreground group-hover:text-foreground'
                )}
              >
                {product.name.slice(0, 1)}
              </span>
              <span className="min-w-0 flex-1">
                <span className="block font-medium text-sm text-foreground leading-snug truncate">
                  {product.name}
                </span>
                <span className="price text-[13px] mt-0.5 block">{formatCurrency(product.price)}</span>
              </span>
              <ChevronRight
                size={14}
                className={cn(
                  'shrink-0 transition-colors',
                  selected ? 'text-primary' : 'text-muted-foreground/50 group-hover:text-muted-foreground'
                )}
              />
            </button>
          )
        })}
        {filtered.length === 0 && (
          <div className="rounded-xl border border-dashed border-border px-4 py-12 text-center">
            <p className="text-sm text-muted-foreground">Sin resultados</p>
          </div>
        )}
      </div>
    </div>
  )
}
