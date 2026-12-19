import { AnimatePresence, motion, useReducedMotion } from 'motion/react'
import { CalendarClock, LoaderCircle } from 'lucide-react'
import {
  useTranslation,
  type TranslationKey,
  TONE,
  type Tone,
  cn,
  useNow,
  DURATION_SWEEP,
  EASE_LOOP,
  EASE_STANDARD,
  SPRING_TICK,
  transition,
} from '@vinkius/ui'
import type { BoardTaskLive } from '../contracts'
import { formatBoardDate, scheduleCountdown } from '../lib/format'
import { formatElapsed, livePhaseLabel, useSecondClock } from '../lib/live-state'

/**
 * The live building blocks a card, a list row and the task page share
 * (live contract §2, §5).
 * Each animation has a static reduced-motion form.
 */

/** A thin indeterminate bar along a surface's top edge while Vinkius works; a static hairline with reduced motion. */
export function WorkingShimmer({ className }: { className?: string }) {
  const reduceMotion = useReducedMotion()
  return (
    <span
      aria-hidden
      data-slot="working-shimmer"
      className={cn('pointer-events-none absolute inset-x-0 top-0 h-0.5 overflow-hidden rounded-t-[inherit] bg-primary/15', className)}
    >
      {reduceMotion ? null : (
        <motion.span
          className="absolute inset-y-0 left-0 w-2/5 rounded-full bg-gradient-to-r from-transparent via-primary to-transparent"
          initial={{ x: '-100%' }}
          animate={{ x: '250%' }}
          transition={{ duration: DURATION_SWEEP, ease: EASE_LOOP, repeat: Infinity }}
        />
      )}
    </span>
  )
}

/** A live elapsed time ("3m 12s", "1h 04m") ticking second by second. */
export function ElapsedTime({ sinceMs, className }: { sinceMs: number; className?: string }) {
  const { t } = useTranslation()
  const now = useSecondClock()
  if (!sinceMs) return null
  const text = formatElapsed(t, now - sinceMs)
  return (
    <span
      data-slot="live-elapsed"
      className={cn('font-mono text-2xs tabular-nums text-muted-foreground', className)}
      title={t('boards.live.elapsed' as TranslationKey, { duration: text })}
    >
      {text}
    </span>
  )
}

/** The working phase line: a spinner, the phase ("Working · 2 Sessions") and the elapsed time. */
export function LivePhaseLine({ live, className }: { live: BoardTaskLive; className?: string }) {
  const { t } = useTranslation()
  const reduceMotion = useReducedMotion()
  const label = livePhaseLabel(t, live)
  if (!label) return null
  return (
    <span data-slot="live-phase" className={cn('flex min-w-0 items-center gap-1.5 text-2xs font-medium text-primary', className)}>
      <LoaderCircle className={cn('size-3 shrink-0', !reduceMotion && 'animate-spin')} strokeWidth={2.2} aria-hidden />
      <AnimatePresence mode="wait" initial={false}>
        <motion.span
          key={label}
          className="min-w-0 truncate"
          initial={reduceMotion ? false : { opacity: 0, y: 3 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -3 }}
          transition={transition(reduceMotion, { duration: 0.18, ease: EASE_STANDARD })}
        >
          {label}
        </motion.span>
      </AnimatePresence>
      <ElapsedTime sinceMs={live.startedAtMs} className="ml-auto shrink-0 pl-1" />
    </span>
  )
}

/** A dot that breathes slowly (queued, waiting): calm, never a ping. Static with reduced motion. */
export function BreathingDot({ tone, className }: { tone: Tone; className?: string }) {
  const reduceMotion = useReducedMotion()
  return (
    <span aria-hidden data-slot="breathing-dot" className={cn('relative inline-flex size-1.5 shrink-0', className)}>
      {reduceMotion ? null : (
        <motion.span
          className={cn('absolute inset-0 rounded-full', TONE[tone].dot)}
          initial={{ opacity: 0.5, scale: 1 }}
          animate={{ opacity: [0.5, 0, 0.5], scale: [1, 2.4, 1] }}
          transition={{ duration: 2.4, ease: EASE_LOOP, repeat: Infinity }}
        />
      )}
      <span className={cn('relative inline-flex size-full rounded-full', TONE[tone].dot)} />
    </span>
  )
}

/**
 * A scheduled task waits in To do with this badge: the time left, counted
 * down live, and the full date and time in its tooltip and accessible name.
 * The shell keeps it with its live parts.
 */
export function ScheduledBadge({ scheduledForMs }: { scheduledForMs: number }) {
  const { t } = useTranslation()
  const now = useNow()
  const countdown = scheduleCountdown(scheduledForMs, now)
  const text = countdown.kind === 'in'
    ? t('boards.card.scheduledIn' as TranslationKey, { duration: countdown.duration })
    : t(countdown.kind === 'now' ? 'boards.card.startingNow' : 'boards.card.starting' as TranslationKey)
  const full = t('boards.card.scheduledFor' as TranslationKey, { when: formatBoardDate(scheduledForMs, 'full') })
  return (
    <span
      data-slot="card-scheduled"
      role="img"
      aria-label={full}
      title={full}
      data-hue="blue"
      className="inline-flex items-center gap-1 self-start rounded-md bg-hue-soft px-1.5 py-0.5 text-2xs font-medium text-hue-ink"
    >
      <CalendarClock className="size-3" aria-hidden />
      <span aria-hidden>{text}</span>
    </span>
  )
}

/** A pending user verb on a card or row: a small spinner. */
export function PendingSpinner({ className }: { className?: string }) {
  const { t } = useTranslation()
  const reduceMotion = useReducedMotion()
  return (
    <span role="status" aria-label={t('boards.card.pending' as TranslationKey)} title={t('boards.card.pending' as TranslationKey)} className={cn('inline-flex', className)}>
      <LoaderCircle className={cn('size-3.5 text-primary', !reduceMotion && 'animate-spin')} aria-hidden />
    </span>
  )
}

/**
 * The working card's peek: the run's newest narration line in the grid, the
 * same the Session row shows, so the board reads "the agent is thinking now"
 * without opening the task. One line, swapped in place; nothing while there
 * is no line to tell. Visual only: the live line is announced in the task
 * pane, never once per grid card (a board would announce for each agent at
 * once).
 *
 * Seam: the live transport supplies this line; it is passed in, and null
 * renders nothing.
 */
export function CardNarrationPeek({ line }: { line: string | null }) {
  const reduceMotion = useReducedMotion()
  if (!line) return null
  return (
    <div className="relative min-h-4 overflow-hidden">
      <AnimatePresence mode="wait" initial={false}>
        <motion.p
          key={line}
          data-slot="card-narration"
          title={line}
          className="line-clamp-1 text-2xs leading-4 text-muted-foreground"
          initial={reduceMotion ? false : { opacity: 0, y: 3 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -3 }}
          transition={transition(reduceMotion, { duration: 0.18, ease: EASE_STANDARD })}
        >
          {line}
        </motion.p>
      </AnimatePresence>
    </div>
  )
}

/** A count that rolls to its new value (up or down); a plain number with reduced motion. */
export function RollingCount({ value, className }: { value: number; className?: string }) {
  const reduceMotion = useReducedMotion()
  if (reduceMotion) return <span className={cn('tabular-nums', className)}>{value}</span>
  return (
    <span className={cn('relative inline-flex overflow-hidden tabular-nums', className)}>
      <AnimatePresence mode="popLayout" initial={false}>
        <motion.span
          key={value}
          initial={{ y: '-90%', opacity: 0 }}
          animate={{ y: '0%', opacity: 1 }}
          exit={{ y: '90%', opacity: 0 }}
          transition={SPRING_TICK}
        >
          {value}
        </motion.span>
      </AnimatePresence>
    </span>
  )
}

