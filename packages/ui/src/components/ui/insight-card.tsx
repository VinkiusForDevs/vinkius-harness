import * as React from 'react'
import type { Hue } from '@/lib/hue'
import { cn } from '@/lib/utils'

function InsightCard({
  className,
  icon,
  title,
  description,
  action,
  size = 'md',
  hue,
  children,
  ...props
}: Omit<React.ComponentProps<'section'>, 'title' | 'description'> & {
  icon?: React.ReactNode
  title?: React.ReactNode
  description?: React.ReactNode
  action?: React.ReactNode
  size?: 'md' | 'sm'
  /** Pastel hue; omit it to take the one a `hue-cycle` parent hands out. */
  hue?: Hue
}) {
  const hasHeader = Boolean(title || description || action || icon)
  return (
    <section
      data-slot="insight-card"
      data-hue={hue}
      className={cn(
        'flex min-w-0 flex-col gap-2.5 rounded-lg border border-hue-line bg-hue-wash',
        size === 'sm' ? 'p-3' : 'p-4',
        className,
      )}
      {...props}
    >
      {hasHeader ? (
        <div
          data-slot="insight-card-header"
          className="flex min-w-0 items-start justify-between gap-3"
        >
          <div className="flex min-w-0 items-start gap-2">
            {icon ? (
              <span
                data-slot="insight-card-icon"
                className="flex size-5 shrink-0 items-center justify-center text-hue-ink [&_svg]:size-3.5"
              >
                {icon}
              </span>
            ) : null}
            <div className="min-w-0">
              {title ? (
                <h3
                  data-slot="insight-card-title"
                  className="truncate text-sm font-semibold leading-5 tracking-tight text-foreground"
                >
                  {title}
                </h3>
              ) : null}
              {description ? (
                <span
                  data-slot="insight-card-description"
                  className="block truncate text-xs leading-4 text-muted-foreground"
                >
                  {description}
                </span>
              ) : null}
            </div>
          </div>
          {action ? (
            <span data-slot="insight-card-action" className="flex shrink-0 items-center gap-1">
              {action}
            </span>
          ) : null}
        </div>
      ) : null}
      {children ? <div data-slot="insight-card-body">{children}</div> : null}
    </section>
  )
}

export { InsightCard }
