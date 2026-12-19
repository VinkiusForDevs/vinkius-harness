import { ChevronLeft, ChevronRight } from 'lucide-react'
import { translate } from '@/core/i18n'
import { cn } from '@/lib/utils'
import { scrollToTop } from '@/lib/scroll-to-top'

export function visiblePagesFor(last: number, current: number): (number | '...')[] {
  if (last <= 7) return Array.from({ length: last }, (_, i) => i + 1)
  const pages: (number | '...')[] = [1]
  if (current > 4) pages.push('...')
  const start = Math.max(2, current - 1)
  const end = Math.min(last - 1, current + 1)
  for (let i = start; i <= end; i++) pages.push(i)
  if (current < last - 3) pages.push('...')
  if (last > 1) pages.push(last)
  return pages
}

export interface ListPagerProps {
  page: number
  totalPages: number
  onPageChange: (page: number) => void
  summary?: React.ReactNode
  className?: string
}

export function ListPager({ page, totalPages, onPageChange, summary, className }: ListPagerProps) {
  if (totalPages <= 1) return null
  return (
    <div className={cn('flex items-center justify-between gap-3 border-t border-border pt-4', className)}>
      <span className="text-2xs tabular-nums text-muted-foreground">{summary}</span>
      <div className="flex items-center gap-1">
        <button
          type="button"
          disabled={page <= 1}
          onClick={() => { scrollToTop(); onPageChange(page - 1) }}
          aria-label={translate('common.previousPage')}
          className="inline-flex size-7 items-center justify-center rounded-lg text-muted-foreground transition-colors duration-fast ease-standard focus-ring hover:bg-muted hover:text-foreground disabled:pointer-events-none disabled:opacity-40"
        >
          <ChevronLeft className="size-3.5" strokeWidth={2} />
        </button>
        {visiblePagesFor(totalPages, page).map((entry, index) =>
          entry === '...' ? (
            <span key={`ellipsis-${index}`} className="px-1 text-2xs text-muted-foreground/60">
              …
            </span>
          ) : (
            <button
              key={entry}
              type="button"
              aria-current={entry === page ? 'page' : undefined}
              onClick={() => { scrollToTop(); onPageChange(entry) }}
              className={cn(
                'inline-flex size-7 items-center justify-center rounded-lg text-2xs tabular-nums transition-colors duration-fast ease-standard focus-ring',
                entry === page
                  ? 'bg-secondary text-secondary-foreground'
                  : 'text-muted-foreground hover:bg-muted hover:text-foreground',
              )}
            >
              {entry}
            </button>
          ),
        )}
        <button
          type="button"
          disabled={page >= totalPages}
          onClick={() => { scrollToTop(); onPageChange(page + 1) }}
          aria-label={translate('common.nextPage')}
          className="inline-flex size-7 items-center justify-center rounded-lg text-muted-foreground transition-colors duration-fast ease-standard focus-ring hover:bg-muted hover:text-foreground disabled:pointer-events-none disabled:opacity-40"
        >
          <ChevronRight className="size-3.5" strokeWidth={2} />
        </button>
      </div>
    </div>
  )
}
