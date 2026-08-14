import { useEffect, useState } from 'react'
import { toast } from 'sonner'
import { CalendarDays } from 'lucide-react'
import { DataTable, type Column } from '@/components/ui/DataTable'
import { api } from '@/lib/api'
import {
  formatCurrency,
  formatTime,
  ORDER_STATUS_LABEL,
  ORDER_TYPE_LABEL,
  PAYMENT_LABEL,
} from '@/lib/utils'
import { useRealtimeStore } from '@/store/realtimeStore'
import type { DashboardMetrics, HistoryResponse, Order } from '@/types'

function MetricCards({ metrics }: { metrics: DashboardMetrics }) {
  return (
    <div className="grid grid-cols-3 gap-1.5">
      {[
        { label: 'Ingresos', value: formatCurrency(metrics.total_revenue), accent: true },
        { label: 'Pedidos', value: String(metrics.order_count), accent: false },
        { label: 'Ticket', value: formatCurrency(metrics.average_ticket), accent: false },
      ].map((m) => (
        <div key={m.label} className="bg-card border border-border rounded-lg px-2 py-1.5">
          <p className="text-muted-foreground text-[9px]">{m.label}</p>
          <p
            className={`text-[10px] sm:text-xs truncate ${
              m.accent ? 'price' : 'font-[family-name:var(--font-mono)] font-bold text-foreground'
            }`}
          >
            {m.value}
          </p>
        </div>
      ))}
    </div>
  )
}

export default function HistorialPage() {
  const [date, setDate] = useState<string>(new Date().toISOString().split('T')[0])
  const [data, setData] = useState<HistoryResponse | null>(null)
  const [isLoading, setIsLoading] = useState(false)
  const revision = useRealtimeStore((s) => s.revision)

  async function load(selectedDate = date) {
    setIsLoading(true)
    try {
      const res = await api.get<HistoryResponse>('/api/history', { params: { date: selectedDate } })
      setData(res.data)
    } catch {
      toast.error('Error al cargar historial')
    } finally {
      setIsLoading(false)
    }
  }

  useEffect(() => {
    void load(date)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [date, revision])

  function handleDateChange(e: React.ChangeEvent<HTMLInputElement>) {
    setDate(e.target.value)
  }

  const columns: Column<Order>[] = [
    {
      key: 'time',
      header: 'Hora',
      width: '12%',
      className: 'whitespace-nowrap font-[family-name:var(--font-mono)] text-muted-foreground',
      render: (o) => formatTime(o.created_at),
    },
    {
      key: 'customer',
      header: 'Cliente',
      width: '28%',
      truncate: true,
      render: (o) => o.customer_name || '—',
    },
    {
      key: 'type',
      header: 'Tipo',
      width: '14%',
      hideBelow: 'sm',
      className: 'whitespace-nowrap text-muted-foreground',
      render: (o) => ORDER_TYPE_LABEL[o.order_type],
    },
    {
      key: 'payment',
      header: 'Pago',
      width: '14%',
      hideBelow: 'md',
      className: 'whitespace-nowrap text-muted-foreground',
      render: (o) => PAYMENT_LABEL[o.payment_method],
    },
    {
      key: 'status',
      header: 'Estado',
      width: '14%',
      hideBelow: 'sm',
      className: 'whitespace-nowrap text-[#22C55E]',
      render: (o) => ORDER_STATUS_LABEL[o.status],
    },
    {
      key: 'total',
      header: 'Total',
      width: '18%',
      className: 'text-right price whitespace-nowrap text-sm',
      headerClassName: 'text-right',
      render: (o) => formatCurrency(o.total),
    },
  ]

  const today = new Date().toISOString().split('T')[0]

  return (
    <div className="h-full flex flex-col overflow-hidden p-3 md:p-4 gap-2">
      <div className="flex-shrink-0 space-y-2">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h1 className="page-title text-base">
            Historial
          </h1>
          <div className="flex items-center gap-1.5">
            <CalendarDays size={13} className="text-muted-foreground shrink-0" />
            <input
              type="date"
              value={date}
              max={today}
              onChange={handleDateChange}
              className="bg-muted border border-border rounded-md px-1.5 py-1 text-[10px] text-foreground focus:outline-none focus:border-primary"
            />
            {date !== today && (
              <button
                type="button"
                onClick={() => {
                  setDate(today)
                  load(today)
                }}
                className="text-[10px] text-primary hover:underline"
              >
                Hoy
              </button>
            )}
          </div>
        </div>

        {isLoading && !data && <div className="text-muted-foreground text-xs">Cargando...</div>}
        {data && <MetricCards metrics={data.metrics} />}
      </div>

      {data && (
        <div className="flex-1 min-h-0 overflow-hidden flex flex-col gap-1">
          <p className="text-[10px] text-muted-foreground flex-shrink-0">Pedidos ({data.total})</p>
          <div className="flex-1 min-h-0 overflow-hidden">
            <DataTable
              data={data.orders}
              columns={columns}
              maxHeight="100%"
              emptyMessage="Sin pedidos"
            />
          </div>
        </div>
      )}
    </div>
  )
}
