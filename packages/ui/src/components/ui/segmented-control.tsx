import { useId, type ReactNode } from 'react'
import { motion, useReducedMotion } from 'motion/react'
import { SPRING_PILL, transition } from '@/lib/motion'
import { cn } from '@/lib/utils'

/**
 * THE SEGMENTED CONTROL of the app (the Boards board/list switch): a quiet
 * track, the chosen segment on a raised pill that slides between segments.
 * One set of tokens for every place that picks one of a few views.
 */
export function SegmentedControl<T extends string>({
  value,
  options,
  onChange,
  label,
  role = 'group',
  className,
}: {
  value: T
  options: readonly { value: T; label: ReactNode; icon?: ReactNode; ariaLabel?: string }[]
  onChange: (value: T) => void
  /** The accessible name of the whole control. */
  label: string
  /** `tablist` when the segments switch what a panel shows. */
  role?: 'group' | 'tablist'
  className?: string
}) {
  const reduceMotion = useReducedMotion()
  const pillId = `segmented-${useId()}`
  return (
    <div role={role} aria-label={label} className={cn('relative inline-flex h-8 shrink-0 items-center rounded-lg bg-secondary p-0.5', className)}>
      {options.map((option) => {
        const active = option.value === value
        return (
          <button
            key={option.value}
            type="button"
            role={role === 'tablist' ? 'tab' : undefined}
            aria-selected={role === 'tablist' ? active : undefined}
            aria-pressed={role === 'group' ? active : undefined}
            aria-label={option.ariaLabel}
            title={option.ariaLabel}
            onClick={() => {
              if (!active) onChange(option.value)
            }}
            className={cn(
              'focus-ring relative inline-flex h-full items-center gap-1.5 rounded-md text-xs font-medium transition-colors duration-fast ease-standard',
              option.label ? 'px-2.5' : 'w-8 justify-center',
              active ? 'text-foreground' : 'text-muted-foreground hover:text-foreground',
            )}
          >
            {active ? (
              <motion.span
                aria-hidden
                layoutId={reduceMotion ? undefined : pillId}
                transition={transition(reduceMotion, SPRING_PILL)}
                className="absolute inset-0 rounded-md bg-card ring-1 ring-border/60"
              />
            ) : null}
            {option.icon ? <span className="relative flex [&_svg]:size-3.5">{option.icon}</span> : null}
            {option.label ? <span className="relative">{option.label}</span> : null}
          </button>
        )
      })}
    </div>
  )
}
