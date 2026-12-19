/**
 * The task modal (scale contract §B1): the container, its scrim, Escape and
 * focus, plus the bar with previous/next, the scroll body and the sticky
 * header. The task opens over its board, which stays mounted behind the
 * scrim with its state and scroll: the container is the board's full
 * surface — `absolute inset-0 z-30`, inset, rounded, bordered and shadowed
 * from `md` up. Escape, the scrim and the close button close it.
 *
 * The shell's `BoardTaskDetail` carries no executions, Sessions or
 * deliverables, so the work half of the layout is not split in two: the body
 * is one scroll container holding the task's sticky header and its record
 * (a single brief section); tabs and a run switcher follow the data when it
 * joins.
 */

import { useEffect, useMemo, useRef, useState, type ReactNode, type RefObject } from 'react'
import { AnimatePresence, motion, useReducedMotion } from 'motion/react'
import { ChevronDown, ChevronRight, ChevronUp, CircleCheck, FileText, Settings2, Target, X } from 'lucide-react'
import type { LucideIcon } from 'lucide-react'
import {
  Button,
  FadeSwap,
  Skeleton,
  useTranslation,
  type TranslationKey,
  ENTER,
  EXIT,
  NO_MOTION,
  PRESETS,
  transition,
  cn,
} from '@vinkius/ui'
import type { BoardTaskCard, BoardTaskDetail, BoardTaskPriority } from '../contracts'
import { useBoardsStore } from '../store/boards-store'
import { useBoardViewStore } from '../store/column-store'
import { getTask, boardColumn } from '../mock/boards-api.mock'
import { columnCount, columnOf, PRIORITY_LABEL_KEYS, type BoardColumnKey } from '../lib/lifecycle'
import { AgentAvatars, BoardKey, PriorityIcon, ProgressMeter, RelativeTime, StatusPill } from './parts'

/** A tab-focus guard for the modal: focus stays inside while it is open. */
const FOCUSABLE = [
  'a[href]',
  'button:not([disabled])',
  'input:not([disabled]):not([type="hidden"])',
  'select:not([disabled])',
  'textarea:not([disabled])',
  '[tabindex]:not([tabindex="-1"])',
  '[contenteditable="true"]',
].join(',')

function focusables(root: HTMLElement): HTMLElement[] {
  return [...root.querySelectorAll<HTMLElement>(FOCUSABLE)].filter(
    (element) => !element.closest('[inert],[aria-hidden="true"]') && element.getClientRects().length > 0,
  )
}

/**
 * Keep Tab inside the modal surface while it is open, and hand focus back to
 * what had it (the card that opened the task) when it closes.
 */
function useFocusTrap(ref: RefObject<HTMLElement | null>, active: boolean): void {
  useEffect(() => {
    if (!active) return
    const root = ref.current
    if (!root) return
    const previous = document.activeElement instanceof HTMLElement ? document.activeElement : null
    if (!root.contains(document.activeElement)) root.focus({ preventScroll: true })

    const onKeyDown = (event: globalThis.KeyboardEvent) => {
      if (event.key !== 'Tab' || event.defaultPrevented) return
      const activeElement = document.activeElement
      if (activeElement && activeElement !== root && !root.contains(activeElement)) return
      const items = focusables(root)
      if (items.length === 0) {
        event.preventDefault()
        return
      }
      const first = items[0]
      const last = items[items.length - 1]
      if (event.shiftKey && (activeElement === first || activeElement === root)) {
        event.preventDefault()
        last.focus()
      } else if (!event.shiftKey && activeElement === last) {
        event.preventDefault()
        first.focus()
      }
    }
    document.addEventListener('keydown', onKeyDown)
    return () => {
      document.removeEventListener('keydown', onKeyDown)
      // The opener may be gone (the card moved to another column); then focus stays where the page puts it.
      if (previous && previous.isConnected) previous.focus({ preventScroll: true })
    }
  }, [ref, active])
}

/** A layer opened above the modal (a select's or a dialog's portal) owns Escape first. */
function anotherLayerOpen(panel: HTMLElement | null): boolean {
  const layers = document.querySelectorAll<HTMLElement>(
    '[role="dialog"][data-state="open"], [role="alertdialog"][data-state="open"]',
  )
  return [...layers].some((layer) => layer !== panel && !panel?.contains(layer))
}

/** Whether a key is typed, not pressed: the `[` and `]` steps never fire on a text field. */
function isTyping(target: EventTarget | null): boolean {
  if (!(target instanceof HTMLElement)) return false
  return target.isContentEditable || ['INPUT', 'TEXTAREA', 'SELECT'].includes(target.tagName)
    || target.closest('[role="dialog"][data-state="open"]') !== null
}

/** The task's neighbours in its board's column. */
interface TaskNeighbours {
  column: BoardColumnKey
  /** 0-based position of the task among the column's loaded cards. */
  index: number
  previous: BoardTaskCard | null
  next: BoardTaskCard | null
}

/** The task's neighbours in the board columns already loaded (the board behind is the primary source). */
function neighboursOf(columns: Readonly<Record<BoardColumnKey, { cards: readonly BoardTaskCard[] }>>, taskId: string): TaskNeighbours | null {
  for (const column of Object.keys(columns) as BoardColumnKey[]) {
    const cards = columns[column].cards
    const index = cards.findIndex((candidate) => candidate.id === taskId)
    if (index >= 0) {
      return { column, index, previous: cards[index - 1] ?? null, next: cards[index + 1] ?? null }
    }
  }
  return null
}

/** Read the task's column from the API and locate it, paging until it is found (the fallback for a card outside the loaded window). */
async function fetchNeighbours(card: Pick<BoardTaskCard, 'id' | 'boardId' | 'status'>): Promise<TaskNeighbours | null> {
  const column = columnOf(card.status)
  const collected: BoardTaskCard[] = []
  let cursor: string | null = null
  for (;;) {
    const page = await boardColumn(card.boardId, column, cursor)
    collected.push(...page.data)
    const index = collected.findIndex((candidate) => candidate.id === card.id)
    if (index >= 0) {
      return { column, index, previous: collected[index - 1] ?? null, next: collected[index + 1] ?? null }
    }
    if (!page.nextCursor) return null
    cursor = page.nextCursor
  }
}

/** The priority beside the status, in words. */
function PriorityLabel({ priority }: { priority: BoardTaskPriority }) {
  const { t } = useTranslation()
  return (
    <span data-slot="task-priority" data-hue="natural" className="inline-flex h-6 items-center gap-1 rounded-full bg-hue-soft pl-1.5 pr-2.5 text-2xs font-medium text-hue-ink">
      <PriorityIcon priority={priority} />
      {t(PRIORITY_LABEL_KEYS[priority] as TranslationKey)}
    </span>
  )
}

/** One labelled row of the task's record. */
function DetailRow({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="flex min-h-10 items-center justify-between gap-3 py-2 text-xs">
      <span className="text-muted-foreground">{label}</span>
      <span className="min-w-0 truncate text-right text-foreground">{children}</span>
    </div>
  )
}

/** A titled section with its hint. */
function DetailSection({
  title,
  icon: Icon,
  description,
  trailing,
  children,
}: {
  title: string
  icon?: LucideIcon
  description?: string
  trailing?: ReactNode
  children: ReactNode
}) {
  return (
    <section className="flex flex-col gap-3" aria-label={title}>
      <div className="flex flex-col gap-0.5">
        <div className="flex min-h-6 items-center gap-2">
          {Icon ? (
            <span aria-hidden className="flex size-6 shrink-0 items-center justify-center rounded-md bg-hue-soft text-hue-ink">
              <Icon className="size-3.5" strokeWidth={1.9} />
            </span>
          ) : null}
          <h2 className="text-base font-semibold tracking-tight text-foreground">{title}</h2>
          {trailing ? <span className="ml-auto flex shrink-0 items-center">{trailing}</span> : null}
        </div>
        {description ? <p className="pl-8 text-xs leading-5 text-muted-foreground">{description}</p> : null}
      </div>
      {children}
    </section>
  )
}

/**
 * The slim bar above the task: the board key and name close it, then the
 * identifier, then the position, the previous and next task of the column
 * and the close.
 */
function TaskModalBar({
  detail,
  card,
  neighbours,
  total,
  onStep,
  onClose,
}: {
  detail: BoardTaskDetail | null
  card: BoardTaskCard | null
  neighbours: TaskNeighbours | null
  total: number | null
  onStep: (taskId: string) => void
  onClose: () => void
}) {
  const { t } = useTranslation()
  const boards = useBoardsStore((state) => state.boards)
  const board = useMemo(() => {
    if (detail) return boards.find((candidate) => candidate.id === detail.boardId || candidate.key === detail.board.key) ?? null
    if (!card) return null
    return boards.find((candidate) => candidate.id === card.boardId) ?? null
  }, [boards, detail, card])
  return (
    <div className="flex h-12 shrink-0 items-center gap-2 border-b border-border/60 pl-4 pr-2.5">
      {board ? (
        <button
          type="button"
          onClick={onClose}
          title={t('boards.modal.backToBoard' as TranslationKey)}
          className="focus-ring group flex min-w-0 items-center gap-2 rounded-md px-1 py-0.5 text-xs text-muted-foreground transition-colors duration-fast ease-standard hover:text-foreground"
        >
          <BoardKey boardKey={board.key} />
          <span className="truncate">{board.name}</span>
        </button>
      ) : (
        <Skeleton className="h-6 w-40" />
      )}
      {card ? (
        <>
          <ChevronRight className="size-3.5 shrink-0 text-muted-foreground/60" aria-hidden />
          <span className="shrink-0 font-mono text-xs font-medium tabular-nums text-foreground">{card.identifier}</span>
        </>
      ) : (
        <Skeleton className="h-5 w-16" />
      )}
      <div className="ml-auto flex shrink-0 items-center gap-0.5">
        {neighbours ? (
          <>
            {total ? (
              <span data-slot="task-position" className="mr-1.5 hidden font-mono text-2xs tabular-nums text-muted-foreground sm:inline">
                {t('boards.modal.position' as TranslationKey, { index: neighbours.index + 1, total })}
              </span>
            ) : null}
            <Button
              type="button"
              variant="ghost"
              size="icon-sm"
              disabled={!neighbours.previous}
              aria-label={t('boards.modal.previous' as TranslationKey)}
              title={t('boards.modal.previousHint' as TranslationKey)}
              onClick={() => neighbours.previous && onStep(neighbours.previous.id)}
            >
              <ChevronUp className="size-4" />
            </Button>
            <Button
              type="button"
              variant="ghost"
              size="icon-sm"
              disabled={!neighbours.next}
              aria-label={t('boards.modal.next' as TranslationKey)}
              title={t('boards.modal.nextHint' as TranslationKey)}
              onClick={() => neighbours.next && onStep(neighbours.next.id)}
            >
              <ChevronDown className="size-4" />
            </Button>
            <span className="mx-1.5 h-4 w-px bg-border" aria-hidden />
          </>
        ) : null}
        <Button type="button" variant="ghost" size="icon-sm" aria-label={t('boards.modal.close' as TranslationKey)} title={t('boards.modal.close' as TranslationKey)} onClick={onClose}>
          <X className="size-4" />
        </Button>
      </div>
    </div>
  )
}

/**
 * Whether a sticky block is stuck: the marker just above it has scrolled past
 * its top. It reads positions on any scroll, so it needs no scroll root.
 */
function useStuck(): { markerRef: RefObject<HTMLDivElement | null>; stickyRef: RefObject<HTMLDivElement | null>; stuck: boolean } {
  const markerRef = useRef<HTMLDivElement | null>(null)
  const stickyRef = useRef<HTMLDivElement | null>(null)
  const [stuck, setStuck] = useState(false)
  useEffect(() => {
    let frame = 0
    const measure = () => {
      frame = 0
      const marker = markerRef.current
      const sticky = stickyRef.current
      if (!marker || !sticky) return
      setStuck(marker.getBoundingClientRect().bottom < sticky.getBoundingClientRect().top - 0.5)
    }
    const schedule = () => {
      if (frame === 0) frame = requestAnimationFrame(measure)
    }
    measure()
    document.addEventListener('scroll', schedule, { capture: true, passive: true })
    window.addEventListener('resize', schedule)
    return () => {
      if (frame !== 0) cancelAnimationFrame(frame)
      document.removeEventListener('scroll', schedule, { capture: true })
      window.removeEventListener('resize', schedule)
    }
  }, [])
  return { markerRef, stickyRef, stuck }
}

export interface BoardDetailModalProps {
  /** The task the modal shows; null closes it. */
  taskId: string | null
  onClose: () => void
}

/**
 * The task modal over the board: one panel, one scroll, the bar on top and the
 * sticky title under it. `taskId` names what the board opened; the previous
 * and next buttons step the panel between the neighbours of its column
 * without leaving the modal.
 */
export function BoardDetailModal({ taskId, onClose }: BoardDetailModalProps) {
  const { t } = useTranslation()
  const reduceMotion = useReducedMotion() ?? false
  /** The task this modal shows while it is open (previous/next move it, the board does not). */
  const [currentId, setCurrentId] = useState<string | null>(taskId)
  const [detail, setDetail] = useState<BoardTaskDetail | null>(null)
  const panelRef = useRef<HTMLDivElement | null>(null)
  const open = taskId !== null

  useEffect(() => setCurrentId(taskId), [taskId])

  /* Re-read the task each time the modal opens on another one. */
  useEffect(() => {
    if (!currentId) {
      setDetail(null)
      return
    }
    let cancelled = false
    setDetail(null)
    void getTask(currentId).then((task) => {
      if (cancelled) return
      setDetail(task)
    })
    return () => {
      cancelled = true
    }
  }, [currentId])

  useFocusTrap(panelRef, open)

  useEffect(() => {
    if (!open) return
    const onKeyDown = (event: globalThis.KeyboardEvent) => {
      if (event.key !== 'Escape' || event.defaultPrevented || anotherLayerOpen(panelRef.current)) return
      onClose()
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [open, onClose])

  /* The neighbours of the task: the loaded columns first, the API when it sits at their edge. */
  const columns = useBoardViewStore((state) => state.columns)
  const local = useMemo(() => (detail ? neighboursOf(columns, detail.id) : null), [columns, detail])
  const localComplete = local !== null && local.previous !== null && local.next !== null
  const needsFetch = detail !== null && !localComplete
  const [fetched, setFetched] = useState<{ cardId: string; neighbours: TaskNeighbours | null } | null>(null)
  /* The answer changes only with where the card sits (its id, board and column), never with a
     fresh object the detail read may bring: the dependencies are those fields, never the object. */
  useEffect(() => {
    if (!needsFetch || !detail) return
    const card = detail
    let cancelled = false
    void fetchNeighbours(card).then((neighbours) => {
      if (!cancelled) setFetched({ cardId: card.id, neighbours })
    }).catch(() => {
      if (!cancelled) setFetched({ cardId: card.id, neighbours: null })
    })
    return () => {
      cancelled = true
    }
  }, [needsFetch, detail?.id, detail?.boardId, detail?.status])
  const neighbours = fetched && detail && fetched.cardId === detail.id ? fetched.neighbours : local
  const board = useBoardsStore((state) => (detail ? state.boards.find((candidate) => candidate.key === detail.board.key) ?? null : null))
  const total = neighbours && board ? Math.max(columnCount(board.counts, neighbours.column), neighbours.index + 1) : null

  /* `[` and `]` step through the column while the modal is up. */
  useEffect(() => {
    if (!open || !neighbours) return
    const onKeyDown = (event: globalThis.KeyboardEvent) => {
      if (event.defaultPrevented || event.metaKey || event.ctrlKey || event.altKey || isTyping(event.target)) return
      const target = event.key === '[' ? neighbours.previous : event.key === ']' ? neighbours.next : null
      if (!target) return
      event.preventDefault()
      setCurrentId(target.id)
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [open, neighbours])

  /* The card the board already holds for the open task (the bar reads the title and the status
     while the detail is still being fetched, and shows it while the next task swaps in). */
  const card = useMemo<BoardTaskCard | null>(() => {
    if (!currentId) return null
    for (const column of Object.values(columns)) {
      const candidate = column.cards.find((next) => next.id === currentId || next.identifier === currentId)
      if (candidate) return candidate
    }
    return null
  }, [columns, currentId])

  const { markerRef, stickyRef, stuck } = useStuck()

  return (
    <AnimatePresence>
      {open ? (
        <motion.div
          key="scrim"
          aria-hidden
          data-slot="surface-scrim"
          initial={reduceMotion ? false : PRESETS.fade.initial}
          animate={PRESETS.fade.animate}
          exit={reduceMotion ? { opacity: 0, transition: NO_MOTION } : PRESETS.fade.exit}
          onClick={onClose}
          className="absolute inset-0 z-30 bg-scrim backdrop-blur-sm"
        />
      ) : null}
      {open ? (
        <motion.div
          key="task-modal"
          ref={panelRef}
          role="dialog"
          aria-modal="true"
          aria-labelledby={detail ? 'task-modal-title' : undefined}
          aria-label={t('boards.modal.label' as TranslationKey)}
          tabIndex={-1}
          data-slot="task-modal"
          initial={reduceMotion ? false : { opacity: 0, y: 12, scale: 0.985 }}
          animate={{ opacity: 1, y: 0, scale: 1, transition: transition(reduceMotion, ENTER) }}
          exit={reduceMotion ? { opacity: 0, transition: NO_MOTION } : { opacity: 0, y: 12, scale: 0.985, transition: EXIT }}
          style={{ transformOrigin: 'top center' }}
          className="absolute inset-0 z-30 flex min-h-0 flex-col overflow-hidden bg-card outline-none md:inset-3 md:rounded-xl md:border md:border-border md:shadow-modal lg:inset-4"
        >
          <TaskModalBar detail={detail} card={card ?? detail} neighbours={neighbours} total={total} onStep={setCurrentId} onClose={onClose} />
          {detail === null ? (
            <>
              <div aria-busy="true" className="flex min-h-0 flex-1 flex-col gap-3 px-5 pt-5 sm:px-8">
                <Skeleton className="h-6 w-40" />
                <Skeleton className="h-8 w-2/3" />
                <Skeleton className="h-16 w-full rounded-xl" delay={60} />
                <Skeleton className="h-40 w-full rounded-xl" delay={120} />
              </div>
            </>
          ) : (
            <FadeSwap swapKey={detail.id} className="flex min-h-0 flex-1 flex-col">
              <div ref={markerRef} aria-hidden className="h-px shrink-0" />
              <div
                ref={stickyRef}
                data-slot="task-work-sticky"
                data-stuck={stuck || undefined}
                className={cn(
                  'sticky top-0 z-20 -mt-px flex flex-col gap-3 border-b bg-card/95 px-5 pb-4 pt-5 backdrop-blur-sm transition-[border-color] duration-fast ease-standard motion-reduce:transition-none sm:px-8',
                  stuck ? 'border-border/60' : 'border-transparent',
                )}
              >
                <div className="flex flex-wrap items-center gap-2">
                  <StatusPill status={detail.status} />
                  <PriorityLabel priority={detail.priority} />
                  <span className="ml-auto flex shrink-0 items-center gap-2">
                    {detail.progress ? <ProgressMeter progress={detail.progress} /> : null}
                    <AgentAvatars ids={detail.agentIds} size={22} max={5} />
                  </span>
                </div>
                <h2 id="task-modal-title" className="line-clamp-3 text-xl font-semibold leading-7 tracking-tight text-foreground text-balance sm:text-2xl sm:leading-8">
                  {detail.title}
                </h2>
              </div>
              <div data-slot="task-work-sections" className="flex flex-col divide-y divide-border/60 pb-12 [&>*]:px-5 [&>*]:py-7 sm:[&>*]:px-8 [&>*:first-child]:pt-5">
                {/* What was asked: the brief itself, read as it was written. The main app renders it
                    as Markdown, which the desktop app does not have yet. */}
                <DetailSection title={t('boards.brief.asked' as TranslationKey)} icon={FileText} description={t('boards.brief.askedHint' as TranslationKey)}>
                  {detail.description ? (
                    <div data-slot="task-brief-text" data-hue="natural" className="rounded-xl border border-hue-line bg-hue-wash px-4 py-3">
                      <p className="whitespace-pre-wrap text-sm leading-6 text-foreground">{detail.description}</p>
                    </div>
                  ) : (
                    <p className="text-sm text-muted-foreground">{t('boards.detail.noDescription' as TranslationKey)}</p>
                  )}
                </DetailSection>

                {/* What Vinkius must deliver: the acceptance criteria, judged one by one. */}
                <DetailSection
                  title={t('boards.brief.doneWhen' as TranslationKey)}
                  icon={Target}
                  description={t('boards.brief.doneWhenHint' as TranslationKey)}
                  trailing={detail.acceptanceCriteria.length > 0 ? <span className="text-2xs tabular-nums text-muted-foreground">{detail.acceptanceCriteria.length}</span> : undefined}
                >
                  {detail.acceptanceCriteria.length > 0 ? (
                    <ol data-slot="task-criteria" className="flex flex-col divide-y divide-border/50">
                      {detail.acceptanceCriteria.map((criterion, index) => (
                        <li key={criterion.id} className="flex items-start gap-3 py-2.5 text-sm leading-6 text-foreground first:pt-0 last:pb-0">
                          <span className="mt-0.5 flex size-5 shrink-0 items-center justify-center rounded-full bg-primary/10 font-mono text-3xs font-semibold tabular-nums text-primary">{index + 1}</span>
                          <span className="min-w-0 flex-1">{criterion.statement}</span>
                        </li>
                      ))}
                    </ol>
                  ) : (
                    <p className="flex items-start gap-2 text-sm text-muted-foreground">
                      <CircleCheck className="mt-0.5 size-4 shrink-0" strokeWidth={1.8} aria-hidden />
                      {t('boards.detail.noCriteria' as TranslationKey)}
                    </p>
                  )}
                </DetailSection>

                {/* The record: where the task sits and when it was made and last touched. */}
                <DetailSection title={t('boards.detail.details' as TranslationKey)} icon={Settings2} description={t('boards.details.hint' as TranslationKey)}>
                  <div data-slot="task-details" className="flex flex-col">
                    <div className="divide-y divide-border/50 border-y border-border/50">
                      <DetailRow label={t('boards.detail.board' as TranslationKey)}>
                        <span className="inline-flex items-center gap-1.5">
                          <BoardKey boardKey={detail.board.key} className="h-4" />
                          {detail.board.name}
                        </span>
                      </DetailRow>
                      {detail.createdAtMs > 0 ? (
                        <DetailRow label={t('boards.detail.created' as TranslationKey)}>
                          <RelativeTime ms={detail.createdAtMs} />
                        </DetailRow>
                      ) : null}
                      <DetailRow label={t('boards.detail.updated' as TranslationKey)}>
                        <RelativeTime ms={detail.updatedAtMs} />
                      </DetailRow>
                    </div>
                  </div>
                </DetailSection>
              </div>
            </FadeSwap>
          )}
        </motion.div>
      ) : null}
    </AnimatePresence>
  )
}