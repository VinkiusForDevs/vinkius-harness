import * as React from 'react'
import { AnimatedNumber } from '@/components/motion'
import type { Hue } from '@/lib/hue'
import { cn } from '@/lib/utils'

const METRIC_TEXT_MAX = 64

function isMetricValue(value: React.ReactNode): boolean {
  if (typeof value !== 'string' && typeof value !== 'number') return true
  return String(value).trim().length <= METRIC_TEXT_MAX
}

function KpiTile({
  className,
  label,
  value,
  hint,
  hintClassName,
  action,
  hue,
  children,
  ...props
}: React.ComponentProps<'article'> & {
  label?: React.ReactNode
  value?: React.ReactNode
  hint?: React.ReactNode
  hintClassName?: string
  action?: React.ReactNode
  /** Pastel hue; omit it to take the one a `hue-cycle` grid hands out. */
  hue?: Hue
}) {
  return (
    <article
      data-slot="kpi-tile"
      data-hue={hue}
      className={cn(
        'group relative flex min-w-0 flex-col overflow-hidden rounded-lg border border-hue-line bg-hue-wash p-4 transition-[border-color] duration-base ease-emphasized hover:border-hue-mark',
        className,
      )}
      {...props}
    >
      <div className="relative z-10 flex min-w-0 flex-col">
        <div className="flex min-w-0 items-center justify-between gap-2">
          {label ? (
            <span className="truncate text-2xs font-semibold tracking-tight text-hue-ink">{label}</span>
          ) : null}
          {action ? <span className="flex shrink-0 items-center gap-1">{action}</span> : null}
        </div>
        {value ? (
          <div
            className={cn(
              'mt-2 text-foreground',
              isMetricValue(value)
                ? 'text-kpi font-semibold leading-8 tabular-nums tracking-[-0.01em]'
                : 'text-sm font-medium leading-snug text-foreground/90',
            )}
          >
            {typeof value === 'number' ? <AnimatedNumber value={value} /> : value}
          </div>
        ) : null}
        {hint ? (
          <span className={cn('mt-1.5 block text-2xs leading-4 text-muted-foreground', hintClassName)}>
            {hint}
          </span>
        ) : null}
      </div>
      {children}
    </article>
  )
}

export { KpiTile }
