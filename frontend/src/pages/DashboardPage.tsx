import { useEffect } from 'react'
import { TrendingUp, ShoppingBag, DollarSign, ChefHat, AlertTriangle, CalendarDays } from 'lucide-react'
import { useDashboardStore } from '@/store/dashboardStore'
import { formatCurrency } from '@/lib/utils'

function MetricCard({
  label,
  value,
  sub,
  icon,
  color,
}: {
  label: string
  value: string
  sub?: string
  icon: React.ReactNode
  color: string
}) {
  return (
    <div className="data-table-shell border rounded-xl p-5">
      <div className="flex items-center justify-between mb-3">
        <span className="text-muted-foreground text-sm">{label}</span>
        <span style={{ color }} className="opacity-70">{icon}</span>
      </div>
      <p className="font-[family-name:var(--font-mono)] text-2xl font-bold text-foreground">
        {value}
      </p>
      {sub && <p className="text-xs text-muted-foreground mt-1">{sub}</p>}
    </div>
  )
}

export default function DashboardPage() {
  const fetchByDate = useDashboardStore((s) => s.fetchByDate)
  const fetchToday = useDashboardStore((s) => s.fetchToday)
  const metrics = useDashboardStore((s) => s.metrics)
  const isLoading = useDashboardStore((s) => s.isLoading)
  const selectedDate = useDashboardStore((s) => s.selectedDate)
  const setDate = useDashboardStore((s) => s.setDate)

  useEffect(() => {
    fetchToday()
  }, [fetchToday])

  function handleDateChange(e: React.ChangeEvent<HTMLInputElement>) {
    const d = e.target.value
    setDate(d)
    fetchByDate(d)
  }

  const today = new Date().toISOString().split('T')[0]
  const isToday = selectedDate === today

  const cashPct =
    metrics && metrics.payment_split.cash + metrics.payment_split.qr > 0
      ? (metrics.payment_split.cash / (metrics.payment_split.cash + metrics.payment_split.qr)) * 100
      : 0

  return (
    <div className="h-full overflow-y-auto p-4 sm:p-6 space-y-5">
      {/* Header */}
      <div className="flex items-center justify-between">
        <h1 className="page-title text-xl">
          Dashboard
        </h1>
        <div className="flex items-center gap-2">
          <CalendarDays size={16} className="text-muted-foreground" />
          <input
            type="date"
            value={selectedDate}
            max={today}
            onChange={handleDateChange}
            className="bg-muted border border-border rounded-lg px-3 py-1.5 text-sm text-foreground focus:outline-none focus:border-primary transition-colors"
          />
          {!isToday && (
            <button
              onClick={fetchToday}
              className="text-xs text-primary hover:underline"
            >
              Hoy
            </button>
          )}
        </div>
      </div>

      {isLoading && !metrics && (
        <div className="flex items-center justify-center h-40 text-muted-foreground">
          Cargando...
        </div>
      )}

      {metrics && (
        <>
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
            <MetricCard
              label="Ingresos"
              value={formatCurrency(metrics.total_revenue)}
              icon={<DollarSign size={20} />}
              color="#38BDF8"
            />
            <MetricCard
              label="Pedidos"
              value={String(metrics.order_count)}
              icon={<ShoppingBag size={20} />}
              color="#22C55E"
            />
            <MetricCard
              label="Ticket promedio"
              value={formatCurrency(metrics.average_ticket)}
              icon={<TrendingUp size={20} />}
              color="#EAB308"
            />
            <MetricCard
              label="En cocina"
              value={String(metrics.kitchen.pending + metrics.kitchen.preparing)}
              sub={`${metrics.kitchen.finished} finalizados`}
              icon={<ChefHat size={20} />}
              color="var(--muted-foreground)"
            />
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-3 sm:gap-4">
            {/* Split pagos */}
            <div className="data-table-shell border rounded-xl p-5">
              <h2 className="font-semibold text-sm text-foreground mb-4">Método de pago</h2>
              <div className="space-y-4">
                {[
                  { label: 'Efectivo', val: metrics.payment_split.cash, pct: cashPct, color: '#22C55E' },
                  { label: 'QR', val: metrics.payment_split.qr, pct: 100 - cashPct, color: '#38BDF8' },
                ].map((item) => (
                  <div key={item.label}>
                    <div className="flex justify-between text-sm mb-1.5">
                      <span className="text-muted-foreground">{item.label}</span>
                      <span className="font-[family-name:var(--font-mono)] text-foreground">
                        {formatCurrency(item.val)}
                        <span className="text-muted-foreground ml-1 text-xs">
                          ({item.pct.toFixed(0)}%)
                        </span>
                      </span>
                    </div>
                    <div className="h-2 bg-muted rounded-full overflow-hidden">
                      <div
                        className="h-full rounded-full transition-all duration-500"
                        style={{ width: `${item.pct}%`, backgroundColor: item.color }}
                      />
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Top productos */}
            <div className="rounded-xl border border-border overflow-hidden data-table-shell">
              <h2 className="font-semibold text-sm text-foreground px-4 pt-4 pb-2">Top productos</h2>
              {metrics.top_products.length === 0 ? (
                <p className="text-muted-foreground text-sm px-4 pb-4">Sin datos</p>
              ) : (
                <table className="w-full table-fixed border-collapse text-xs">
                  <thead>
                    <tr>
                      <th className="w-8 px-2 py-1.5 text-left text-[10px] font-medium text-muted-foreground uppercase tracking-wide border-b border-border">
                        #
                      </th>
                      <th className="px-2 py-1.5 text-left text-[10px] font-medium text-muted-foreground uppercase tracking-wide border-b border-border">
                        Producto
                      </th>
                      <th className="w-14 px-2 py-1.5 text-right text-[10px] font-medium text-muted-foreground uppercase tracking-wide border-b border-border">
                        Cant.
                      </th>
                      <th className="w-24 px-2 py-1.5 text-right text-[10px] font-medium text-muted-foreground uppercase tracking-wide border-b border-border">
                        Ingresos
                      </th>
                    </tr>
                  </thead>
                  <tbody>
                    {metrics.top_products.map((p, i) => (
                      <tr key={p.product_id} className="border-b border-border/80 last:border-b-0">
                        <td className="px-2 py-1.5 font-[family-name:var(--font-mono)] text-muted-foreground">
                          {i + 1}
                        </td>
                        <td className="px-2 py-1.5 text-foreground truncate">{p.name}</td>
                        <td className="px-2 py-1.5 text-right font-[family-name:var(--font-mono)] text-primary">
                          ×{p.quantity_sold}
                        </td>
                        <td className="px-2 py-1.5 text-right">
                          <span className="price text-xs">{formatCurrency(p.revenue)}</span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              )}
            </div>
          </div>

          {/* Stock crítico */}
          {metrics.stock_alerts.length > 0 && (
            <div className="rounded-xl border border-[#EF4444]/30 overflow-hidden data-table-shell">
              <div className="flex items-center gap-2 px-4 pt-4 pb-2">
                <AlertTriangle size={16} className="text-destructive" />
                <h2 className="font-semibold text-sm text-destructive">
                  Stock crítico ({metrics.stock_alerts.length})
                </h2>
              </div>
              <table className="w-full table-fixed border-collapse text-sm">
                <thead>
                  <tr>
                    <th className="px-4 py-1.5 text-left text-[10px] font-medium text-muted-foreground uppercase tracking-wide border-b border-border">
                      Ingrediente
                    </th>
                    <th className="w-28 px-4 py-1.5 text-right text-[10px] font-medium text-muted-foreground uppercase tracking-wide border-b border-border">
                      Stock
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {metrics.stock_alerts.map((ing) => (
                    <tr key={ing.id} className="border-b border-border/80 last:border-b-0">
                      <td className="px-4 py-2 text-foreground truncate">{ing.name}</td>
                      <td className="px-4 py-2 text-right font-[family-name:var(--font-mono)] text-destructive whitespace-nowrap">
                        {ing.stock} {ing.unit}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </>
      )}
    </div>
  )
}
