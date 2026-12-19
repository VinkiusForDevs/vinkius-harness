import type { ReactNode } from 'react'
import type { LucideIcon } from 'lucide-react'
import { cn, staggerStyle, STAGGER_STEP_MS, useContentGate, useTranslation } from '@vinkius/ui'
import { PaginationBar } from './pagination-bar'

/**
 * The governance DataTable — the table the Spaces sessions list renders:
 * raised card chrome, a muted-20 header band and keyset pagination. The
 * `@vinkius/ui` DataTable is the design-system one; this is the table the
 * session list actually answers with.
 */

export type Align = 'left' | 'center' | 'right'

export interface DataTableColumn<T> {
  key: string
  header?: ReactNode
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
  total_exact?: boolean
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
  rows: rowsProp,
  columns,
  rowKey = 'id',
  loading = false,
  pagination = null,
  emptyIcon: EmptyIcon,
  emptyMessage,
  rowClickable = false,
  onRowClick,
  onPageChange,
  header,
  headerActions,
  rowClass,
  hideHeader = false,
  fixedLayout = false,
  flat = false,
}: {
  rows: T[] | undefined
  columns: DataTableColumn<T>[]
  rowKey?: string
  loading?: boolean
  pagination?: PaginationMeta | null
  emptyIcon?: LucideIcon
  emptyMessage?: string
  rowClickable?: boolean
  onRowClick?: (row: T, index: number) => void
  onPageChange?: (page: number) => void
  header?: ReactNode
  headerActions?: ReactNode
  rowClass?: (row: T, index: number) => string
  hideHeader?: boolean
  fixedLayout?: boolean
  flat?: boolean
}) {
  const { t } = useTranslation()
  const rows = rowsProp ?? []
  const hasRows = rows.length > 0
  const { showPlaceholder } = useContentGate(loading, hasRows)
  const showPagination = pagination && (pagination.last_page ?? 2) > 1
  function keyFor(row: T, index: number) {
    const k = (row as Record<string, unknown>)[rowKey]
    return k !== undefined && k !== null ? `${String(k)}::${index}` : String(index)
  }
  return (
    <div className={cn('overflow-hidden rounded-lg border border-border/70 bg-card', !flat && 'shadow-raised')}>
      {(header || headerActions) && (
        <div className="flex min-w-0 items-center justify-between gap-3 px-4 py-2.5">
          {header}
          {headerActions}
        </div>
      )}
      {showPlaceholder ? (
        <div className="flex items-center justify-center py-12">
          <p className="font-mono text-sm text-muted-foreground">…</p>
        </div>
      ) : (
        <>
          <table className={cn('w-full caption-bottom text-sm tabular-nums', fixedLayout && 'table-fixed')}>
            {!hideHeader && (
              <thead className="sticky top-0 z-10 bg-card">
                <tr className="border-b border-border/70 bg-muted/20">
                  {columns.map((c) => (
                    <th
                      key={c.key}
                      className={cn(
                        'h-9 px-2 align-middle text-2xs font-semibold text-muted-foreground',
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
            )}
            <tbody>
              {!hasRows ? (
                <tr>
                  <td colSpan={columns.length} className="py-12">
                    <div className="flex flex-col items-center gap-2.5 motion-safe:animate-in motion-safe:fade-in-0 motion-safe:slide-in-from-bottom-1 duration-base ease-emphasized">
                      {EmptyIcon ? (
                        <span className="flex size-10 items-center justify-center rounded-lg bg-muted text-muted-foreground">
                          <EmptyIcon className="size-5" aria-hidden />
                        </span>
                      ) : null}
                      <span className="text-sm text-muted-foreground">{emptyMessage ?? t('common.noData')}</span>
                    </div>
                  </td>
                </tr>
              ) : (
                rows.map((row, index) => (
                  <tr
                    key={keyFor(row, index)}
                    tabIndex={rowClickable ? 0 : undefined}
                    onClick={rowClickable ? () => onRowClick?.(row, index) : undefined}
                    onKeyDown={rowClickable ? (event) => {
                      if (event.target !== event.currentTarget) return
                      if (event.key !== 'Enter' && event.key !== ' ') return
                      event.preventDefault()
                      onRowClick?.(row, index)
                    } : undefined}
                    style={staggerStyle(index * STAGGER_STEP_MS)}
                    className={cn(
                      'group border-b border-border/50 transition-colors duration-fast ease-standard last:border-b-0 hover:bg-muted/30',
                      'motion-safe:animate-in motion-safe:fade-in-0',
                      rowClickable && 'focus-ring cursor-pointer focus-visible:bg-muted/40',
                      rowClass?.(row, index),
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
                        {c.render ? c.render(row, index) : (((row as Record<string, unknown>)[c.key] as ReactNode) ?? t('common.notAvailable'))}
                      </td>
                    ))}
                  </tr>
                ))
              )}
            </tbody>
          </table>
          {showPagination && (
            <PaginationBar pagination={pagination} onPageChange={onPageChange} />
          )}
        </>
      )}
    </div>
  )
}