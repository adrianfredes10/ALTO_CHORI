import { useEffect, useRef, useState } from 'react'
import { ChevronLeft, ChevronRight } from 'lucide-react'
import { cn } from '@/lib/utils'

export interface Column<T> {
  key: string
  header: string
  className?: string
  headerClassName?: string
  width?: string
  truncate?: boolean
  hideBelow?: 'sm' | 'md' | 'lg'
  render: (row: T, index: number) => React.ReactNode
}

interface Props<T> {
  data: T[]
  columns: Column<T>[]
  pageSize?: number
  autoPageSize?: boolean
  emptyMessage?: string
  maxHeight?: string
}

const ROW_HEIGHT = 30
const HEADER_HEIGHT = 28
const PAGINATION_HEIGHT = 32

function withResponsiveClass<T>(col: Column<T>) {
  const map = {
    sm: 'hidden sm:table-cell',
    md: 'hidden md:table-cell',
    lg: 'hidden lg:table-cell',
  } as const
  return col.hideBelow ? map[col.hideBelow] : ''
}

function PaginationBar({
  page,
  totalPages,
  start,
  effectivePageSize,
  total,
  onGo,
}: {
  page: number
  totalPages: number
  start: number
  effectivePageSize: number
  total: number
  onGo: (p: number) => void
}) {
  const pageNums: (number | '…')[] = []
  if (totalPages <= 5) {
    for (let i = 1; i <= totalPages; i++) pageNums.push(i)
  } else {
    pageNums.push(1)
    if (page > 2) pageNums.push('…')
    for (let i = Math.max(2, page - 1); i <= Math.min(totalPages - 1, page + 1); i++) {
      pageNums.push(i)
    }
    if (page < totalPages - 1) pageNums.push('…')
    pageNums.push(totalPages)
  }

  return (
    <div className="flex items-center justify-between gap-2 flex-shrink-0">
      <span className="text-[10px] text-muted-foreground truncate">
        {start + 1}–{Math.min(start + effectivePageSize, total)} / {total}
      </span>
      {totalPages > 1 && (
        <div className="flex items-center gap-0.5 shrink-0">
          <button
            type="button"
            onClick={() => onGo(page - 1)}
            disabled={page === 1}
            className="w-6 h-6 flex items-center justify-center rounded text-muted-foreground hover:bg-muted disabled:opacity-30"
          >
            <ChevronLeft size={12} />
          </button>
          {pageNums.map((p, i) =>
            p === '…' ? (
              <span key={`e-${i}`} className="w-4 text-center text-muted-foreground text-[10px]">
                …
              </span>
            ) : (
              <button
                key={p}
                type="button"
                onClick={() => onGo(p as number)}
                className={cn(
                  'min-w-6 h-6 px-1 rounded text-[10px] font-medium',
                  page === p ? 'btn-brand' : 'text-muted-foreground hover:bg-muted'
                )}
              >
                {p}
              </button>
            )
          )}
          <button
            type="button"
            onClick={() => onGo(page + 1)}
            disabled={page === totalPages}
            className="w-6 h-6 flex items-center justify-center rounded text-muted-foreground hover:bg-muted disabled:opacity-30"
          >
            <ChevronRight size={12} />
          </button>
        </div>
      )}
    </div>
  )
}

export function DataTable<T>({
  data,
  columns,
  pageSize = 10,
  autoPageSize = true,
  emptyMessage = 'Sin resultados',
  maxHeight = 'calc(100vh - 260px)',
}: Props<T>) {
  const containerRef = useRef<HTMLDivElement>(null)
  const [page, setPage] = useState(1)
  const [dynamicPageSize, setDynamicPageSize] = useState(pageSize)

  const cols = columns.map((col) => ({ ...col, responsiveClass: withResponsiveClass(col) }))
  const isFullHeight = maxHeight === '100%'
  const effectivePageSize = autoPageSize && isFullHeight ? dynamicPageSize : pageSize
  const totalPages = Math.max(1, Math.ceil(data.length / effectivePageSize))
  const start = (page - 1) * effectivePageSize
  const slice = data.slice(start, start + effectivePageSize)

  useEffect(() => {
    setPage(1)
  }, [data.length, effectivePageSize])

  useEffect(() => {
    if (!autoPageSize || !isFullHeight || !containerRef.current) return

    const el = containerRef.current
    function recalc() {
      const h = el.clientHeight
      if (h <= 0) return
      const bodyHeight = h - HEADER_HEIGHT - PAGINATION_HEIGHT
      const rows = Math.floor(bodyHeight / ROW_HEIGHT)
      const next = Math.max(4, Math.min(28, rows))
      setDynamicPageSize((prev) => (prev === next ? prev : next))
    }

    recalc()
    const ro = new ResizeObserver(recalc)
    ro.observe(el)
    return () => ro.disconnect()
  }, [autoPageSize, isFullHeight])

  useEffect(() => {
    if (page > totalPages) setPage(totalPages)
  }, [page, totalPages])

  function goTo(p: number) {
    setPage(Math.max(1, Math.min(totalPages, p)))
  }

  return (
    <div
      ref={containerRef}
      className={cn('flex flex-col gap-1 h-full min-h-0', isFullHeight && 'flex-1')}
    >
      <div
        className={cn(
          'rounded-lg border border-border overflow-hidden flex flex-col min-h-0 data-table-shell',
          isFullHeight ? 'flex-1' : ''
        )}
        style={{
          maxHeight: isFullHeight ? '100%' : maxHeight,
          height: isFullHeight ? '100%' : undefined,
        }}
      >
        <div className="overflow-auto flex-1 min-h-0">
          <table className="w-full table-fixed border-collapse text-[10px] sm:text-xs min-w-0">
            <colgroup>
              {cols.map((col) => (
                <col key={col.key} style={col.width ? { width: col.width } : undefined} />
              ))}
            </colgroup>
            <thead className="sticky top-0 z-10">
              <tr>
                {cols.map((col) => (
                  <th
                    key={col.key}
                    className={cn(
                      'px-1.5 py-1.5 sm:px-2 sm:py-2 text-left text-[9px] sm:text-[10px] font-medium text-muted-foreground uppercase tracking-wide border-b border-border whitespace-nowrap',
                      col.responsiveClass,
                      col.headerClassName
                    )}
                  >
                    {col.header}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {slice.length === 0 ? (
                <tr>
                  <td
                    colSpan={cols.length}
                    className="px-3 py-6 text-center text-muted-foreground text-xs"
                  >
                    {emptyMessage}
                  </td>
                </tr>
              ) : (
                slice.map((row, i) => (
                  <tr
                    key={start + i}
                    className="border-b border-border/80 last:border-b-0 transition-colors"
                  >
                    {cols.map((col) => (
                      <td
                        key={col.key}
                        className={cn(
                          'px-1.5 py-1.5 sm:px-2 sm:py-2 text-foreground align-middle',
                          col.truncate && 'max-w-0',
                          col.responsiveClass,
                          col.className
                        )}
                      >
                        {col.truncate ? (
                          <div className="truncate">{col.render(row, start + i)}</div>
                        ) : (
                          col.render(row, start + i)
                        )}
                      </td>
                    ))}
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {data.length > 0 && (
        <PaginationBar
          page={page}
          totalPages={totalPages}
          start={start}
          effectivePageSize={effectivePageSize}
          total={data.length}
          onGo={goTo}
        />
      )}
    </div>
  )
}
