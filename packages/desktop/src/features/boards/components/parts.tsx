/**
 * Visual parts of the board: the status pill wears its column's hue, the
 * priority icon the tone of its level, the board key its hue derived from
 * its letters.
 */

import { motion, useReducedMotion } from 'motion/react'
import {
  Bot,
  ChevronsUp,
  CircleAlert,
  CircleCheck,
  CreditCard,
  KeyRound,
  ListChecks,
  MessageCircleQuestion,
  Plug,
  ShieldCheck,
  SignalHigh,
  SignalLow,
  SignalMedium,
  Timer,
} from 'lucide-react'
import type { LucideIcon } from 'lucide-react'
import {
  useTranslation,
  type TranslationKey,
  hueFor,
  cn,
  TONE,
  type Tone,
  LAYOUT,
  SPRING_POP,
  transition,
  StatusDot,
  formatRelativeTime,
  useNow,
} from '@vinkius/ui'
import type { BoardTaskPriority, BoardTaskProgress, BoardTaskStatus, BoardTaskStatusReason } from '../contracts'
import { COLUMN_HUE, columnOf, PRIORITY_LABEL_KEYS, REASON_TONES, reasonLabel, STATUS_LABEL_KEYS, STATUS_TONES } from '../lib/lifecycle'
import { formatBoardDate } from '../lib/format'

export function StatusPill({ status, className }: { status: BoardTaskStatus; className?: string }) {
  const { t } = useTranslation()
  const tone = STATUS_TONES[status]
  // The pill wears its column's hue, so a status reads the same colour as its lane.
  return (
    <span
      data-slot="status-pill"
      data-hue={COLUMN_HUE[columnOf(status)]}
      className={cn('inline-flex h-6 items-center gap-1.5 rounded-full bg-hue-soft px-2.5 text-2xs font-medium text-hue-ink', className)}
    >
      <StatusDot tone={tone} size="sm" live={status === 'in_progress'} />
      {t(STATUS_LABEL_KEYS[status] as TranslationKey)}
    </span>
  )
}

const REASON_ICONS: Record<BoardTaskStatusReason, LucideIcon> = {
  plan_approval: ListChecks,
  input_requested: MessageCircleQuestion,
  connector_auth: Plug,
  approval_required: ShieldCheck,
  credits_exhausted: CreditCard,
  needs_decision: CircleAlert,
  queued_capacity: Timer,
  queued_dependencies: KeyRound,
}

/**
 * Why a task waits (Waiting for you) or queues (To do), as an actionable chip.
 * `request` is the title of what a Session waits on: the chip then names it.
 */
export function ReasonChip({ reason, request, className }: { reason: BoardTaskStatusReason; request?: string | null; className?: string }) {
  const { t } = useTranslation()
  const Icon = REASON_ICONS[reason]
  const label = reasonLabel(t, reason, request)
  return (
    <span
      title={label}
      className={cn('inline-flex h-5 max-w-full items-center gap-1 rounded-md px-1.5 text-2xs font-medium', TONE[REASON_TONES[reason]].chip, className)}
    >
      <Icon className="size-3 shrink-0" strokeWidth={2} aria-hidden />
      <span className="truncate">{label}</span>
    </span>
  )
}

const PRIORITY_ICONS: Record<BoardTaskPriority, LucideIcon> = {
  critical: ChevronsUp,
  high: SignalHigh,
  normal: SignalMedium,
  low: SignalLow,
}

export function PriorityIcon({ priority, className }: { priority: BoardTaskPriority; className?: string }) {
  const { t } = useTranslation()
  const Icon = PRIORITY_ICONS[priority]
  const label = t(PRIORITY_LABEL_KEYS[priority] as TranslationKey)
  return (
    <span
      role="img"
      aria-label={label}
      title={label}
      className={cn(
        'inline-flex size-4 shrink-0 items-center justify-center',
        priority === 'critical' ? 'text-destructive' : priority === 'high' ? 'text-warning' : 'text-muted-foreground/70',
        className,
      )}
    >
      <Icon className="size-3.5" strokeWidth={2.2} aria-hidden />
    </span>
  )
}

/**
 * Attached agents' avatars. Renders nothing when no agent is attached (agents
 * are optional). Seam: the contract carries only the ids, so each tile wears
 * the generic-agent form and names the id in its title.
 */
export function AgentAvatars({ ids, size = 18, max = 3 }: { ids: readonly string[]; size?: number; max?: number }) {
  if (ids.length === 0) return null
  const shown = ids.slice(0, max)
  const extra = ids.length - shown.length
  return (
    <span className="flex items-center -space-x-1.5" aria-label={ids.join(', ')}>
      {shown.map((id) => (
        <span key={id} className="rounded-full ring-2 ring-card" title={id}>
          <span
            className="relative inline-flex shrink-0 items-center justify-center rounded-full bg-muted/60 text-muted-foreground ring-1 ring-inset ring-border/60"
            style={{ width: size, height: size }}
          >
            <Bot style={{ width: size * 0.58, height: size * 0.58 }} strokeWidth={1.8} aria-hidden />
          </span>
        </span>
      ))}
      {extra > 0 ? (
        <span className="flex h-4.5 min-w-4.5 items-center justify-center rounded-full bg-muted px-1 text-3xs font-medium text-muted-foreground ring-2 ring-card">
          +{extra}
        </span>
      ) : null}
    </span>
  )
}

/** Subtask progress ("3/5") with a bar that grows as subtasks are verified. */
export function ProgressMeter({ progress, className }: { progress: BoardTaskProgress; className?: string }) {
  const { t } = useTranslation()
  const reduceMotion = useReducedMotion()
  const ratio = progress.total > 0 ? progress.done / progress.total : 0
  const label = t('boards.card.progress' as TranslationKey, { done: progress.done, total: progress.total })
  return (
    <span className={cn('inline-flex items-center gap-1.5', className)} role="img" aria-label={label} title={label}>
      <span className="relative h-1 w-10 overflow-hidden rounded-full bg-muted">
        <motion.span
          className={cn('absolute inset-y-0 left-0 rounded-full', ratio >= 1 ? 'bg-success' : 'bg-primary')}
          initial={false}
          animate={{ width: `${Math.round(ratio * 100)}%` }}
          transition={transition(reduceMotion, LAYOUT)}
        />
      </span>
      <span className="font-mono text-2xs tabular-nums text-muted-foreground">
        {progress.done}/{progress.total}
      </span>
    </span>
  )
}

/**
 * The Done result's check: it pops once when the card just arrived in Done
 * through a live update. The shell has no arrival transport, so the
 * celebration never fires here; the pop stays ready for it.
 */
export function DoneCheck({ celebrate }: { celebrate: boolean }) {
  const reduceMotion = useReducedMotion()
  return (
    <motion.span
      className="inline-flex shrink-0"
      initial={celebrate && !reduceMotion ? { scale: 0.4, opacity: 0, rotate: -30 } : false}
      animate={{ scale: 1, opacity: 1, rotate: 0 }}
      transition={SPRING_POP}
    >
      <CircleCheck className="size-3 text-success" aria-hidden />
    </motion.span>
  )
}

export function RelativeTime({ ms, className }: { ms: number | null; className?: string }) {
  const now = useNow()
  if (!ms) return null
  const iso = new Date(ms).toISOString()
  return (
    <time dateTime={iso} title={formatBoardDate(ms, 'full')} className={cn('tabular-nums', className)}>
      {formatRelativeTime(iso, now)}
    </time>
  )
}

const BOARD_KEY_SIZE = {
  sm: 'h-5 rounded px-1.5 text-3xs',
  md: 'size-9 rounded-lg text-2xs',
  lg: 'size-10 rounded-lg text-xs',
} as const

/**
 * A board's key ("OPS") on its own pastel hue. The hue is derived from the
 * key, so a board wears the same colour in the boards list, its header and
 * the task page.
 */
export function BoardKey({ boardKey, size = 'sm', className }: { boardKey: string; size?: keyof typeof BOARD_KEY_SIZE; className?: string }) {
  return (
    <span
      data-slot="board-key"
      data-hue={hueFor(boardKey)}
      className={cn(
        'inline-flex shrink-0 items-center justify-center bg-hue-soft font-mono font-semibold tracking-wide text-hue-ink',
        BOARD_KEY_SIZE[size],
        className,
      )}
    >
      {boardKey}
    </span>
  )
}

export type { Tone }