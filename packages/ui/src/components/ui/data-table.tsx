import type { ReactNode } from 'react'
import { ChevronLeft, ChevronRight } from 'lucide-react'
import { cn } from '@/lib/utils'
import { staggerStyle, STAGGER_STEP_MS } from '@/lib/motion'
import { useContentGate } from '@/lib/use-content-gate'
import { InsightCard } from '@/components/ui/insight-card'
import { Skeleton } from '@/components/ui/skeleton'
import { visiblePagesFor } from '@/components/ui/list-pager'
import { scrollToTop } from '@/lib/scroll-to-top'

export type Align = 'left' | 'center' | 'right'

const SKELETON_ROWS = 5

export interface DataTableColumn<T> {
  key: string
  header: string
  render?: (row: T, index: number) => ReactNode
  align?: Align
  width?: string
  hideBelow?: 'sm' | 'md' | 'lg' | 'xl' | '2xl'
  headClass?: string
  cellClass?: string
}

export interface PaginationMeta {
  has_more?: boolean
  current_page: number
  per_page: number
  total?: number
  last_page?: number
}

function alignClass(a: Align | undefined) {
  if (a === 'center') return 'text-center'
  if (a === 'right') return 'text-right'
  return 'text-left'
}

function hideBelowClass(bp: string | undefined) {
  return bp ? `hidden @${bp}:table-cell` : ''
}

export function DataTable<T extends object>({
  rows,
  columns,
  rowKey = 'id',
  loading = false,
  pagination = null,
  emptyIcon: EmptyIcon,
  emptyMessage = 'No data.',
  rowClickable = false,
  onRowClick,
  busyRow = null,
  onPageChange,
  header,
  headerActions,
  footer,
}: {
  rows: T[]
  columns: DataTableColumn<T>[]
  rowKey?: string
  loading?: boolean
  pagination?: PaginationMeta | null
  emptyIcon?: (props: { className?: string; strokeWidth?: number }) => ReactNode
  emptyMessage?: string
  rowClickable?: boolean
  onRowClick?: (row: T, index: number) => void
  busyRow?: number | null
  onPageChange?: (page: number) => void
  header?: ReactNode
  headerActions?: ReactNode
  footer?: ReactNode
}) {
  const hasRows = rows.length > 0
  const { showPlaceholder } = useContentGate(loading, hasRows)
  const cur = pagination?.current_page ?? 1
  const showPagination = pagination && (pagination.last_page ?? 2) > 1
  function keyFor(row: T, index: number) {
    const k = (row as Record<string, unknown>)[rowKey]
    return k !== undefined && k !== null ? `${String(k)}::${index}` : String(index)
  }
  const head = (
    <thead>
      <tr className="border-b border-border">
        {columns.map((c) => (
          <th
            key={c.key}
            className={cn(
              'sticky top-0 z-10 h-9 bg-card px-2 align-middle text-xs font-medium text-muted-foreground',
              alignClass(c.align),
              c.width,
              hideBelowClass(c.hideBelow),
              c.headClass,
            )}
          >
            {c.header}
          </th>
        ))}
      </tr>
    </thead>
  )
  return (
    <InsightCard className="overflow-clip p-0">
      {(header || headerActions) && (
        <div className="flex items-center justify-between px-4 pt-4 pb-3">
          {header}
          {headerActions}
        </div>
      )}
      {showPlaceholder ? (
        <table className="w-full caption-bottom text-sm" aria-busy="true">
          {head}
          <tbody>
            {Array.from({ length: SKELETON_ROWS }, (_, rowIndex) => (
              <tr key={rowIndex} className="border-b border-border/60 last:border-0">
                {columns.map((c, colIndex) => (
                  <td key={c.key} className={cn('px-2 py-2.5 align-middle', hideBelowClass(c.hideBelow))}>
                    <Skeleton
                      className={cn('h-5', colIndex === 0 ? 'w-3/4' : 'w-1/2', c.align === 'right' && 'ml-auto')}
                      delay={rowIndex * STAGGER_STEP_MS}
                    />
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      ) : (
        <>
          <table className="w-full caption-bottom text-sm">
            {head}
            <tbody>
              {!hasRows ? (
                <tr>
                  <td colSpan={columns.length} className="py-12">
                    <div className="flex flex-col items-center gap-2.5">
                      {EmptyIcon ? (
                        <span className="flex size-9 items-center justify-center rounded-lg bg-muted text-muted-foreground">
                          <EmptyIcon className="size-5" />
                        </span>
                      ) : null}
                      <span className="text-sm text-muted-foreground">{emptyMessage}</span>
                    </div>
                  </td>
                </tr>
              ) : (
                rows.map((row, index) => {
                  const busy = busyRow !== null && index === busyRow
                  return (
                  <tr
                    key={keyFor(row, index)}
                    style={staggerStyle(index * STAGGER_STEP_MS)}
                    aria-busy={busy || undefined}
                    tabIndex={rowClickable && !busy ? 0 : undefined}
                    onClick={rowClickable && !busy ? () => onRowClick?.(row, index) : undefined}
                    onKeyDown={
                      rowClickable && !busy
                        ? (event) => {
                            if (event.key === 'Enter' || event.key === ' ') {
                              event.preventDefault()
                              onRowClick?.(row, index)
                            }
                          }
                        : undefined
                    }
                    className={cn(
                      'group border-b border-border/60 outline-none transition-colors duration-fast ease-standard last:border-0 hover:bg-muted/40 focus-visible:bg-muted/50 motion-safe:animate-in motion-safe:fade-in-0',
                      rowClickable && !busy && 'cursor-pointer',
                      busy && 'opacity-50',
                    )}
                  >
                    {columns.map((c) => (
                      <td
                        key={c.key}
                        className={cn(
                          'px-2 py-2.5 align-middle',
                          alignClass(c.align),
                          hideBelowClass(c.hideBelow),
                          c.cellClass,
                        )}
                      >
                        {c.render ? c.render(row, index) : (((row as Record<string, unknown>)[c.key] as ReactNode) ?? '—')}
                      </td>
                    ))}
                  </tr>
                  )
                })
              )}
            </tbody>
          </table>
          {footer ? (
            <div className="border-t border-border bg-muted/5 px-4 py-2.5">{footer}</div>
          ) : null}
          {showPagination && (
            <div className="flex items-center justify-between border-t border-border bg-muted/10 px-4 py-2.5">
              {pagination.total !== undefined ? (
                <span className="text-sm tabular-nums text-muted-foreground">
                  {(cur - 1) * pagination.per_page + 1}–
                  {Math.min(cur * pagination.per_page, pagination.total)} of {pagination.total}
                </span>
              ) : (
                <span className="text-sm text-muted-foreground" />
              )}
              <div className="flex items-center gap-1">
                <button
                  type="button"
                  disabled={cur <= 1}
                  onClick={() => { scrollToTop(); onPageChange?.(cur - 1) }}
                  className="inline-flex h-8 items-center gap-1 rounded-lg border border-border bg-background px-2.5 text-sm text-foreground shadow-xs transition-colors duration-fast ease-standard hover:bg-muted focus-ring disabled:pointer-events-none disabled:opacity-50"
                >
                  <ChevronLeft className="size-3.5" /> Previous
                </button>
                {visiblePagesFor(pagination.last_page ?? 1, cur).map((p, idx) =>
                  p === '...' ? (
                    <span key={`e${idx}`} className="px-1 text-sm text-muted-foreground">
                      …
                    </span>
                  ) : (
                    <button
                      key={p}
                      type="button"
                      onClick={() => { scrollToTop(); onPageChange?.(p) }}
                      className={cn(
                        'inline-flex size-8 items-center justify-center rounded-lg text-sm tabular-nums transition-colors duration-fast ease-standard focus-ring',
                        p === cur
                          ? 'bg-secondary text-secondary-foreground'
                          : 'text-muted-foreground hover:bg-muted hover:text-foreground',
                      )}
                    >
                      {p}
                    </button>
                  ),
                )}
                <button
                  type="button"
                  disabled={
                    pagination.last_page !== undefined
                      ? cur >= pagination.last_page
                      : !pagination.has_more
                  }
                  onClick={() => { scrollToTop(); onPageChange?.(cur + 1) }}
                  className="inline-flex h-8 items-center gap-1 rounded-lg border border-border bg-background px-2.5 text-sm text-foreground shadow-xs transition-colors duration-fast ease-standard hover:bg-muted focus-ring disabled:pointer-events-none disabled:opacity-50"
                >
                  Next <ChevronRight className="size-3.5" />
                </button>
              </div>
            </div>
          )}
        </>
      )}
    </InsightCard>
  )
}
