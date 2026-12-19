import { ChevronLeft, ChevronRight } from 'lucide-react'
import { cn, scrollToTop, useTranslation } from '@vinkius/ui'
import type { PaginationMeta } from './data-table'

function visiblePagesFor(last: number | undefined, cur: number): (number | '...')[] {
  if (!last || last <= 7) return Array.from({ length: last ?? 1 }, (_, i) => i + 1)
  const pages: (number | '...')[] = [1]
  if (cur > 4) pages.push('...')
  const start = Math.max(2, cur - 1)
  const end = Math.min(last - 1, cur + 1)
  for (let i = start; i <= end; i++) pages.push(i)
  if (cur < last - 3) pages.push('...')
  if (last > 1) pages.push(last)
  return pages
}

export function PaginationBar({
  pagination,
  onPageChange,
}: {
  pagination: PaginationMeta
  onPageChange?: (page: number) => void
}) {
  const { t } = useTranslation()
  const cur = pagination.current_page ?? 1
  const approximate = pagination.total_exact === false
  const to = pagination.total !== undefined && !approximate
    ? Math.min(cur * pagination.per_page, pagination.total)
    : cur * pagination.per_page
  return (
    <div className="flex items-center justify-between gap-3 border-t border-border/70 bg-muted/10 px-4 py-2.5">
      {pagination.total !== undefined ? (
        <span className="text-xs tabular-nums text-muted-foreground">
          {t(approximate ? 'common.paginationRangeAbout' : 'common.paginationRange', {
            from: (cur - 1) * pagination.per_page + 1,
            to,
            total: approximate ? Math.max(pagination.total, to) : pagination.total,
          })}
        </span>
      ) : (
        <span className="text-sm text-muted-foreground" />
      )}
      <div className="flex items-center gap-1">
        <button
          type="button"
          disabled={cur <= 1}
          onClick={() => { scrollToTop(); onPageChange?.(cur - 1) }}
          className="focus-ring inline-flex h-8 items-center gap-1 rounded-lg border border-border bg-background px-2.5 text-sm text-foreground shadow-xs transition-colors duration-fast ease-standard hover:bg-muted disabled:pointer-events-none disabled:opacity-50"
        >
          <ChevronLeft className="size-3.5" aria-hidden /> {t('common.previous')}
        </button>
        {visiblePagesFor(pagination.last_page, cur).map((p, idx) =>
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
                'focus-ring inline-flex size-8 items-center justify-center rounded-lg text-sm tabular-nums transition-colors duration-fast ease-standard',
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
          className="focus-ring inline-flex h-8 items-center gap-1 rounded-lg border border-border bg-background px-2.5 text-sm text-foreground shadow-xs transition-colors duration-fast ease-standard hover:bg-muted disabled:pointer-events-none disabled:opacity-50"
        >
          {t('common.next')} <ChevronRight className="size-3.5" aria-hidden />
        </button>
      </div>
    </div>
  )
}