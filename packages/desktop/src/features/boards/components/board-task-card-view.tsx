/**
 * One root task on the board: the card is the drag handle (pointer and
 * keyboard), its `layoutId` makes it glide between columns, and while
 * Vinkius works on it it wears the working shimmer.
 *
 * Removals the shell's contract does not carry yet (documented): the arrival
 * ring (the transport that reports moves is not in the shell, so `DoneCheck`
 * never celebrates here) and the run narration (the live run stream is out
 * of scope, so the peek has no line to tell).
 */

import { forwardRef, useState, type DragEvent, type KeyboardEvent, type MouseEvent } from 'react'
import { motion, useReducedMotion } from 'motion/react'
import { BadgeCheck, Clock, Hand, Lock, PenLine } from 'lucide-react'
import { useTranslation, type TranslationKey, cn, LAYOUT, transition } from '@vinkius/ui'
import type { BoardTaskCard, BoardTaskOwnerDecision } from '../contracts'
import { taskActions } from '../store/task-actions'
import { formatBoardDate } from '../lib/format'
import { isWorkingCard } from '../lib/live-state'
import { AgentAvatars, DoneCheck, PriorityIcon, ProgressMeter, RelativeTime, ReasonChip } from './parts'
import { BreathingDot, CardNarrationPeek, LivePhaseLine, PendingSpinner, ScheduledBadge, WorkingShimmer } from './live-parts'
import { Notice } from './notice'

/**
 * The owner's verdict on a delivered run (Fase 2, §9.6): the card wears the
 * acceptance as its payoff. The note the owner accepted with rides the next
 * run, so the chip is not only a badge: it is the record that this delivery
 * taught Vinkius.
 */
export function OwnerDecisionChip({ decision, celebrate = false }: { decision: BoardTaskOwnerDecision; celebrate?: boolean }) {
  const { t } = useTranslation()
  if (decision.kind !== 'accepted') return null
  const when = formatBoardDate(decision.atMs, 'full')
  return (
    <span
      data-slot="card-owner-accepted"
      title={t('boards.vitrine.acceptedOn' as TranslationKey, { when })}
      data-hue="green"
      className="inline-flex items-center gap-1 self-start rounded-md bg-hue-soft px-1.5 py-0.5 text-2xs font-medium text-hue-ink"
    >
      <DoneCheck celebrate={celebrate} />
      <span aria-hidden>{t('boards.vitrine.accepted' as TranslationKey)}</span>
    </span>
  )
}

/**
 * What a task is doing right now, the same on a card and a list row: the
 * working phase line (with the ticking elapsed time), or the reason it waits
 * or queues with a breathing dot, or its scheduled start. Null when nothing
 * is live.
 */
function TaskLiveStatus({ card, className }: { card: BoardTaskCard; className?: string }) {
  const { t } = useTranslation()
  if (isWorkingCard(card) && card.live) return <LivePhaseLine live={card.live} className={className} />
  if (card.status === 'scheduled' && card.scheduledForMs) return <ScheduledBadge scheduledForMs={card.scheduledForMs} />
  if (card.status === 'draft' && !card.briefReady) {
    // A backlog idea kept as a title: what it needs before Vinkius can run it.
    return (
      <span
        data-slot="card-needs-brief"
        title={t('boards.card.needsBriefHint' as TranslationKey)}
        data-hue="natural"
        className={cn('inline-flex items-center gap-1 self-start rounded-md bg-hue-soft px-1.5 py-0.5 text-2xs font-medium text-hue-ink', className)}
      >
        <PenLine className="size-3" aria-hidden />
        {t('boards.card.needsBrief' as TranslationKey)}
      </span>
    )
  }
  const showReason = card.statusReason !== null && (card.status === 'waiting_for_you' || card.status === 'todo')
  if (!showReason || !card.statusReason) return null
  // Any To do card with a reason waits in the queue: planned already, or not started yet.
  const queued = card.status === 'todo'
  const waiting = card.status === 'waiting_for_you'
  return (
    <span data-slot="live-reason" className={cn('inline-flex min-w-0 items-center gap-1.5 self-start', className)}>
      {waiting ? <BreathingDot tone="warning" /> : queued ? <BreathingDot tone="neutral" /> : null}
      <ReasonChip reason={card.statusReason} request={card.pendingRequestTitle} />
    </span>
  )
}

/** The card's render budget: the browser skips layout and paint off the viewport. */
const CARD_RENDER_STYLE = {
  contentVisibility: 'auto',
  containIntrinsicSize: 'auto 112px',
  overflowClipMargin: '16px',
} as const

export interface BoardTaskCardViewProps {
  card: BoardTaskCard
  lifted?: boolean
  dragging?: boolean
  dropBefore?: boolean
  /** A user verb on this card is in flight: it spins and cannot be dragged. */
  pending?: boolean
  onOpen: () => void
  onDragStart: (event: DragEvent<HTMLElement>) => void
  onDragEnd: () => void
  onDragOver: (event: DragEvent<HTMLElement>) => void
  onKeyDown: (event: KeyboardEvent<HTMLElement>) => void
}

/**
 * One root task on the board. The card is the drag handle (pointer and
 * keyboard), and its `layoutId` makes it glide to its new column when the
 * engine moves it. While Vinkius works on it the card shows a working
 * shimmer, its phase and the elapsed time.
 */
export const BoardTaskCardView = forwardRef<HTMLDivElement, BoardTaskCardViewProps>(function BoardTaskCardView({
  card,
  lifted = false,
  dragging = false,
  dropBefore = false,
  pending = false,
  onOpen,
  onDragStart,
  onDragEnd,
  onDragOver,
  onKeyDown,
}, ref) {
  const { t } = useTranslation()
  const reduceMotion = useReducedMotion()
  // The primary accepted deliverable's one-liner, shown once the task is Done (§14.7).
  const result = card.status === 'done' ? card.resultPreview : null
  const working = isWorkingCard(card)
  const baseLabel = result
    ? t('boards.card.labelWithResult' as TranslationKey, { identifier: card.identifier, title: card.title, result })
    : t('boards.card.label' as TranslationKey, { identifier: card.identifier, title: card.title })
  const lockLabel = t('boards.card.locked' as TranslationKey)
  // The card is the drag handle: a gesture on the card keeps its keys away from the card's lift handler.
  const stopKeys = (event: KeyboardEvent) => event.stopPropagation()
  const [noticeKey, setNoticeKey] = useState<TranslationKey | null>(null)

  /** Accepting from the card is the delivery's gesture: it spends nothing and the note stays empty unless asked for. */
  const accept = async (event: MouseEvent) => {
    event.stopPropagation()
    setNoticeKey(null)
    const outcome = await taskActions.accept(card.id, null, card.version)
    if (!outcome.ok) setNoticeKey(outcome.errorKey as TranslationKey)
  }
  return (
    <motion.div
      ref={ref}
      layout={reduceMotion ? false : 'position'}
      layoutId={reduceMotion ? undefined : `board-card-${card.id}`}
      transition={transition(reduceMotion, LAYOUT)}
      style={CARD_RENDER_STYLE}
      className={cn(
        'relative',
        dropBefore && 'before:absolute before:inset-x-1 before:-top-1 before:h-0.5 before:rounded-full before:bg-hue-ink',
      )}
    >
      <div
        role="group"
        tabIndex={0}
        draggable={!pending}
        aria-roledescription={t('boards.dnd.roleDescription' as TranslationKey)}
        aria-busy={pending || working || undefined}
        aria-label={card.locked ? `${baseLabel}. ${lockLabel}` : baseLabel}
        data-ga="task_open_click"
        data-ga-task_id={card.id}
        data-ga-board_id={card.boardId}
        onClick={onOpen}
        onKeyDown={onKeyDown}
        onDragStart={(event) => {
          if (pending) {
            event.preventDefault()
            return
          }
          onDragStart(event)
        }}
        onDragEnd={onDragEnd}
        onDragOver={onDragOver}
        data-board-card={card.id}
        data-live={working ? 'working' : card.live?.phase ?? undefined}
        className={cn(
          'group/card relative flex flex-col gap-2 rounded-lg border border-hue-line bg-card p-3 text-left outline-none transition-[border-color,box-shadow,opacity,transform] duration-fast ease-standard',
          pending ? 'cursor-progress' : 'cursor-grab active:cursor-grabbing',
          'hover:border-hue-mark motion-safe:hover:-translate-y-px focus-visible:ring-2 focus-visible:ring-ring',
          working && 'border-hue-ink/35',
          lifted && 'scale-[1.02] border-hue-ink/50 shadow-float ring-2 ring-hue-ink/30',
          dragging && 'opacity-40',
        )}
      >
        {working ? <WorkingShimmer /> : null}
        <div className="flex items-center gap-1.5">
          <PriorityIcon priority={card.priority} />
          <span className="font-mono text-2xs font-medium tabular-nums text-muted-foreground">{card.identifier}</span>
          {card.locked ? (
            <span
              data-slot="card-lock"
              title={lockLabel}
              className="inline-flex text-muted-foreground/70 opacity-0 transition-opacity duration-fast ease-standard group-hover/card:opacity-100 group-focus-visible/card:opacity-100"
            >
              <Lock className="size-3" aria-hidden />
            </span>
          ) : null}
          <span className="ml-auto flex items-center gap-1.5">
            {pending ? <PendingSpinner /> : null}
            <AgentAvatars ids={card.agentIds} size={18} />
          </span>
        </div>
        <button
          type="button"
          data-slot="card-title"
          onClick={(event) => {
            event.stopPropagation()
            onOpen()
          }}
          className="focus-ring line-clamp-3 rounded-sm text-left text-sm font-medium leading-5 tracking-tight text-foreground"
        >
          {card.title}
        </button>
        {/* Seam: the shell ships no live run stream, so the narration the peek
            reads is not here; the line arrives with the transport, null until
            then. */}
        {working && card.live ? <CardNarrationPeek line={null} /> : null}
        {result ? (
          <p
            data-slot="card-result"
            title={result}
            className="flex min-w-0 items-center gap-1.5 rounded-md bg-success/5 px-2 py-1 text-xs text-foreground"
          >
            {/* Seam: no arrival transport in the shell, so there is no fresh move to celebrate. */}
            <DoneCheck celebrate={false} />
            <span className="min-w-0 truncate">{result}</span>
          </p>
        ) : null}
        {card.status === 'done' && card.ownerDecision ? (
          <OwnerDecisionChip decision={card.ownerDecision} />
        ) : null}
        <TaskLiveStatus card={card} />
        {card.status === 'waiting_for_you' ? (
          <button
            type="button"
            data-slot="card-cta"
            onClick={(event) => {
              event.stopPropagation()
              onOpen()
            }}
            onKeyDown={stopKeys}
            className="focus-ring inline-flex h-7 w-fit items-center gap-1.5 self-start rounded-md bg-hue-soft px-2 text-2xs font-medium text-hue-ink transition-[filter] duration-fast ease-standard hover:brightness-95"
          >
            <Hand className="size-3" aria-hidden />
            {t('boards.card.respondCta' as TranslationKey)}
          </button>
        ) : null}
        {card.status === 'done' && !card.ownerDecision ? (
          <button
            type="button"
            data-slot="card-accept"
            data-ga="task_accept_click"
            data-ga-task_id={card.id}
            disabled={pending}
            onClick={(event) => void accept(event)}
            onKeyDown={stopKeys}
            className="focus-ring inline-flex h-7 w-fit items-center gap-1.5 self-start rounded-md bg-success/10 px-2 text-2xs font-medium text-success transition-[filter] duration-fast ease-standard hover:brightness-95 disabled:opacity-50"
          >
            <BadgeCheck className="size-3.5" aria-hidden />
            {t('boards.action.accept' as TranslationKey)}
          </button>
        ) : null}
        {noticeKey ? <Notice state={{ messageKey: noticeKey, tone: 'danger' }} onDismiss={() => setNoticeKey(null)} /> : null}
        <div className="flex items-center gap-2 text-2xs text-muted-foreground">
          {card.progress ? <ProgressMeter progress={card.progress} /> : null}
          <span className="ml-auto inline-flex items-center gap-1" title={t('boards.card.inColumnSince' as TranslationKey)}>
            <Clock className="size-3" aria-hidden />
            <RelativeTime ms={card.statusChangedAtMs} />
          </span>
        </div>
      </div>
    </motion.div>
  )
})