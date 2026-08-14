import { useCallback, useEffect, useState, type ReactNode } from 'react'
import { MousePointerClick, ShoppingBag } from 'lucide-react'
import { toast } from 'sonner'
import { cn } from '@/lib/utils'
import ProductGrid from '@/components/orders/ProductGrid'
import ProductConfigurator from '@/components/orders/ProductConfigurator'
import OrderSummary from '@/components/orders/OrderSummary'
import { api } from '@/lib/api'
import { useProductsStore } from '@/store/productsStore'
import { useOrdersStore } from '@/store/ordersStore'
import type { Ingredient, OrderDraftModifier, Product } from '@/types'

type CajaTab = 'productos' | 'config' | 'pedido'

function CajaPanel({
  step,
  title,
  badge,
  children,
}: {
  step?: number
  title: string
  badge?: ReactNode
  children: ReactNode
}) {
  return (
    <section className="flex flex-col min-h-0 overflow-hidden rounded-2xl border data-table-shell h-full shadow-sm">
      <header className="panel-header flex-shrink-0 px-4 py-3 border-b border-border flex items-center justify-between gap-2">
        <div className="flex items-center gap-2.5 min-w-0">
          {step != null && (
            <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-primary/15 text-primary text-[11px] font-bold tabular-nums">
              {step}
            </span>
          )}
          <h2 className="page-title text-[13px] tracking-wide uppercase truncate">
            {title}
          </h2>
        </div>
        {badge}
      </header>
      <div className="flex-1 min-h-0 overflow-hidden">{children}</div>
    </section>
  )
}

function CountBadge({ value }: { value: number }) {
  return (
    <span className="inline-flex items-center justify-center min-w-5 h-5 px-1.5 rounded-full bg-muted text-[10px] font-medium text-muted-foreground tabular-nums">
      {value}
    </span>
  )
}

export default function CajaPage() {
  const [selectedProduct, setSelectedProduct] = useState<Product | null>(null)
  const [ingredientStock, setIngredientStock] = useState<Record<string, number>>({})
  const [tab, setTab] = useState<CajaTab>('productos')

  const fetchProducts = useProductsStore((s) => s.fetchProducts)
  const products = useProductsStore((s) => s.products)
  const addItem = useOrdersStore((s) => s.addItem)
  const itemCount = useOrdersStore((s) =>
    s.draft.items.reduce((sum, item) => sum + item.quantity, 0)
  )

  const loadStock = useCallback(async () => {
    const { data } = await api.get<Ingredient[]>('/api/ingredients')
    setIngredientStock(Object.fromEntries(data.map((i) => [i.id, i.stock])))
  }, [])

  useEffect(() => {
    fetchProducts()
    void loadStock()
  }, [fetchProducts, loadStock])

  function handleSelectProduct(product: Product) {
    setSelectedProduct(product)
    setTab('config')
  }

  function handleAddItem(product: Product, modifiers: OrderDraftModifier[]) {
    addItem(product, modifiers)
    setSelectedProduct(null)
    void loadStock()
    setTab('pedido')
    toast.success(`${product.name} agregado`)
  }

  function handleOrderPlaced() {
    void loadStock()
    toast.success('Pedido confirmado')
    setTab('productos')
  }

  const tabClass = (t: CajaTab) =>
    cn(
      'flex-1 py-2 text-xs font-medium rounded-md transition-colors',
      tab === t
        ? 'bg-background text-foreground shadow-sm'
        : 'text-muted-foreground hover:text-foreground'
    )

  const configurator = selectedProduct ? (
    <ProductConfigurator
      product={selectedProduct}
      ingredientStock={ingredientStock}
      onAdd={handleAddItem}
      onCancel={() => {
        setSelectedProduct(null)
        setTab('productos')
      }}
    />
  ) : (
    <div className="h-full flex items-center justify-center p-5">
      <div className="w-full max-w-[15rem] rounded-2xl border border-dashed border-border/80 bg-background/40 px-5 py-9 text-center">
        <div className="mx-auto mb-3.5 flex h-11 w-11 items-center justify-center rounded-full bg-muted">
          <MousePointerClick size={18} className="text-muted-foreground" />
        </div>
        <p className="text-sm font-semibold text-foreground">Elegí un producto</p>
        <p className="text-[11px] text-muted-foreground mt-1.5 leading-relaxed">
          Tocá uno de la lista para armarlo y sumarlo al pedido.
        </p>
      </div>
    </div>
  )

  return (
    <div className="h-full flex flex-col overflow-hidden p-2 sm:p-3 gap-2 sm:gap-3">
      <div className="md:hidden flex-shrink-0 flex gap-1 p-1 rounded-lg bg-muted">
        <button type="button" className={tabClass('productos')} onClick={() => setTab('productos')}>
          Productos
        </button>
        <button type="button" className={tabClass('config')} onClick={() => setTab('config')}>
          Armar
        </button>
        <button type="button" className={tabClass('pedido')} onClick={() => setTab('pedido')}>
          Pedido{itemCount > 0 ? ` (${itemCount})` : ''}
        </button>
      </div>

      <div className="md:hidden flex-1 min-h-0 overflow-hidden">
        {tab === 'productos' && (
          <CajaPanel step={1} title="Productos" badge={<CountBadge value={products.length} />}>
            <ProductGrid
              products={products}
              selectedId={selectedProduct?.id ?? null}
              onSelect={handleSelectProduct}
            />
          </CajaPanel>
        )}
        {tab === 'config' && (
          <CajaPanel step={2} title="Armar producto">
            {configurator}
          </CajaPanel>
        )}
        {tab === 'pedido' && (
          <CajaPanel
            step={3}
            title="Pedido"
            badge={itemCount > 0 ? <CountBadge value={itemCount} /> : undefined}
          >
            <OrderSummary onOrderPlaced={handleOrderPlaced} stickyFooter />
          </CajaPanel>
        )}
      </div>

      <div className="hidden md:flex flex-1 min-h-0 gap-3 overflow-hidden">
        <div className="w-[32%] min-w-0">
          <CajaPanel step={1} title="Productos" badge={<CountBadge value={products.length} />}>
            <ProductGrid
              products={products}
              selectedId={selectedProduct?.id ?? null}
              onSelect={handleSelectProduct}
            />
          </CajaPanel>
        </div>
        <div className="w-[34%] min-w-0">
          <CajaPanel step={2} title="Armar producto">
            {configurator}
          </CajaPanel>
        </div>
        <div className="w-[34%] min-w-0">
          <CajaPanel
            step={3}
            title="Pedido"
            badge={
              itemCount > 0 ? (
                <span className="inline-flex items-center gap-1">
                  <ShoppingBag size={11} className="text-muted-foreground" />
                  <CountBadge value={itemCount} />
                </span>
              ) : undefined
            }
          >
            <OrderSummary onOrderPlaced={handleOrderPlaced} stickyFooter />
          </CajaPanel>
        </div>
      </div>
    </div>
  )
}
