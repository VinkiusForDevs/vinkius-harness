/**
 * One board column: its header (the server count), its cards (one keyset
 * page stream that loads the next page as the user nears its end) and the
 * drop feedback.
 */

import { useEffect, useRef, useState, type DragEvent, type KeyboardEvent, type RefObject } from 'react'
import { Ban, ChevronsLeft, ChevronsRight, CornerDownLeft, Plus, RotateCw } from 'lucide-react'
import { useTranslation, type TranslationKey, cn, Skeleton, Button } from '@vinkius/ui'
import type { BoardTaskCard } from '../contracts'
import { AGENT_OWNED_COLUMNS, COLUMN_EMPTY_KEYS, COLUMN_HUE, type BoardColumnKey } from '../lib/lifecycle'
import { useBoardViewStore, type ColumnState } from '../store/column-store'
import type { DropTarget } from './use-board-dnd'
import { BoardTaskCardView } from './board-task-card-view'
import { RollingCount } from './live-parts'

/** How far before the end of a scroll area the next page starts loading. */
const LOAD_AHEAD_PX = 600

/** One keyset page of cards. */
const COLUMN_PAGE_SIZE = 25

/** Loads the next page when the footer sentinel scrolls into view (the column's end). */
function useLoadMoreSentinel(target: RefObject<HTMLElement | null>, enabled: boolean, onLoadMore: () => void, count: number) {
  const ref = useRef<HTMLDivElement | null>(null)
  useEffect(() => {
    const node = ref.current
    const root = target.current
    if (!node || !enabled || !root) return
    const observer = new IntersectionObserver((entries) => {
      if (entries.some((entry) => entry.isIntersecting)) onLoadMore()
    }, { root, rootMargin: `0px 0px ${LOAD_AHEAD_PX}px 0px` })
    observer.observe(node)
    return () => observer.disconnect()
  }, [enabled, onLoadMore, count, target])
  return ref
}

/** A column read failed: say so in the column and offer one retry (never a stack of notices). */
function ColumnRetry({ onRetry }: { onRetry: () => void }) {
  const { t } = useTranslation()
  return (
    <div data-slot="column-retry" role="alert" className="mx-1 flex flex-col items-center gap-1.5 rounded-lg border border-dashed border-hue-mark/60 px-3 py-3 text-center">
      <p className="text-2xs leading-4 text-muted-foreground">{t('boards.column.loadFailed')}</p>
      <button
        type="button"
        onClick={onRetry}
        className="focus-ring inline-flex h-6 items-center gap-1 rounded-md px-2 text-2xs font-medium text-foreground transition-colors duration-fast ease-standard hover:bg-hue-soft"
      >
        <RotateCw className="size-3" aria-hidden />
        {t('boards.column.retry')}
      </button>
    </div>
  )
}

export interface BoardColumnViewProps {
  column: BoardColumnKey
  label: string
  /** The column's server count. */
  count: number
  state: ColumnState
  /** The Cancelled column folded to a narrow rail (remembered per board). */
  rail?: boolean
  onToggleRail?: () => void
  /** The column the active drag points at refuses it. */
  refused: boolean
  /** The active drag's slot when it points at this column. */
  target: DropTarget | null
  movingId: string | null
  liftedId: string | null
  draggingId: string | null
  cardRefs: RefObject<Map<string, HTMLDivElement>>
  /** The board the Backlog's quick add creates on. */
  boardId: string
  onOpen: (card: BoardTaskCard) => void
  /** Append the next page (the sentinel near the column's end, or the retry after a failed page). */
  onLoadMore: () => void
  /** Read the head page again after it failed. */
  onRetry: () => void
  onDragStart: (event: DragEvent<HTMLElement>, card: BoardTaskCard) => void
  onDragEnd: () => void
  onDragOverCard: (event: DragEvent<HTMLElement>, card: BoardTaskCard) => void
  onDragOverColumn: (event: DragEvent<HTMLElement>) => void
  onDrop: (event: DragEvent<HTMLElement>) => void
  onCardKeyDown: (event: KeyboardEvent<HTMLElement>, card: BoardTaskCard, index: number) => void
}

/**
 * ADD TO BACKLOG IN ONE LINE, at the top of the Backlog column: type a title,
 * press Enter, and the idea is a draft on the board. The field stays open and
 * empty for the next one, the way a list is captured. Escape (or leaving it
 * empty) closes it.
 *
 * The full app validates the title through a brief contract over an active
 * model and offers an "Add details" door into the task editor; the shell has
 * neither the model store nor the task editor, so the draft is created
 * through the mock transport and the two blocked affordances do not appear
 * (no dead doors).
 */
function BacklogQuickAdd({ boardId, onClose }: { boardId: string; onClose: () => void }) {
  const { t } = useTranslation()
  const [title, setTitle] = useState('')
  const [busy, setBusy] = useState(false)
  const inputRef = useRef<HTMLInputElement>(null)
  const create = useBoardViewCreate(boardId)
  const add = async () => {
    if (busy) return
    const text = title.trim()
    if (!text) return
    setBusy(true)
    const ok = await create(text)
    setBusy(false)
    if (!ok) return
    // Ready for the next idea: the card that was just added is already at the top of Backlog.
    setTitle('')
    requestAnimationFrame(() => inputRef.current?.focus())
  }
  const onKeyDown = (event: KeyboardEvent<HTMLInputElement>) => {
    if (event.key === 'Enter' && !event.nativeEvent.isComposing) {
      event.preventDefault()
      void add()
    } else if (event.key === 'Escape') {
      event.preventDefault()
      event.stopPropagation()
      onClose()
    }
  }
  return (
    <div
      data-slot="backlog-quick-add"
      className="flex shrink-0 flex-col gap-2 rounded-lg border border-ring/40 bg-background p-2.5 shadow-sm"
      onBlur={(event) => {
        // Leaving the box with nothing typed closes it; a typed title is never dropped silently.
        if (!event.currentTarget.contains(event.relatedTarget as Node | null) && title.trim() === '' && !busy) onClose()
      }}
    >
      <label htmlFor="backlog-quick-add" className="sr-only">{t('boards.quickAdd.label' as TranslationKey)}</label>
      <input
        id="backlog-quick-add"
        ref={inputRef}
        autoFocus
        value={title}
        // Read-only while saving, never disabled: a disabled field drops focus, and the next idea is typed right after.
        readOnly={busy}
        aria-busy={busy || undefined}
        placeholder={t('boards.quickAdd.placeholder' as TranslationKey)}
        onChange={(event) => setTitle(event.currentTarget.value)}
        onKeyDown={onKeyDown}
        className="w-full bg-transparent text-sm leading-5 text-foreground outline-none placeholder:text-muted-foreground/70 read-only:opacity-60"
      />
      <div className="flex items-center justify-end gap-2">
        <Button type="button" size="xs" disabled={busy} onClick={() => void add()} data-slot="backlog-quick-add-submit">
          <CornerDownLeft className={cn('size-3', busy && 'motion-safe:animate-pulse')} aria-hidden />
          {t('boards.quickAdd.add' as TranslationKey)}
        </Button>
      </div>
    </div>
  )
}

/** The quick add's single verb: create a draft, then reload the board's columns. */
function useBoardViewCreate(boardId: string) {
  const createTask = useBoardTaskCreate()
  const reload = useBoardViewReload()
  return async (title: string): Promise<boolean> => {
    const ok = await createTask(boardId, title)
    if (ok) await reload(boardId)
    return ok
  }
}

/** Creates the draft through the mock API; reports failure as the store does. */
function useBoardTaskCreate() {
  return async (boardId: string, title: string): Promise<boolean> => {
    const { createBoardTask } = await import('../mock/boards-api.mock')
    try {
      await createBoardTask(boardId, title)
      return true
    } catch {
      return false
    }
  }
}

function useBoardViewReload() {
  return (boardId: string) => useBoardViewStore.getState().load(boardId)
}

export function BoardColumnView({
  column,
  label,
  count,
  state,
  rail = false,
  onToggleRail,
  refused,
  target,
  movingId,
  liftedId,
  draggingId,
  cardRefs,
  boardId,
  onOpen,
  onLoadMore,
  onRetry,
  onDragStart,
  onDragEnd,
  onDragOverCard,
  onDragOverColumn,
  onDrop,
  onCardKeyDown,
}: BoardColumnViewProps) {
  const { t } = useTranslation()
  const pending = useBoardViewStore((store) => store.pending)
  const agentOwned = AGENT_OWNED_COLUMNS.has(column)
  const quiet = column === 'cancelled'
  // A column with work in flight wears its hue brighter: the resting grid
  // reads standby, the working lane reads working.
  const working = column === 'in_progress' && count > 0
  const isTarget = target !== null
  // Slots count the cards without the one being moved.
  const slots = state.cards.filter((card) => card.id !== movingId)
  const dropAtEnd = isTarget && !refused && target.index >= slots.length && slots.length > 0
  const scrollRef = useRef<HTMLDivElement>(null)
  const canPage = state.status === 'ready' && state.cursor !== null && !state.loadMoreFailed
  const fullyLoaded = state.status === 'ready' && state.cursor === null
  const sentinelRef = useLoadMoreSentinel(scrollRef, canPage && !state.loadingMore && !rail, onLoadMore, state.cards.length)
  // The Backlog's one-line add, open from its "+" or its empty state.
  const [adding, setAdding] = useState(false)
  const openAdd = () => {
    setAdding(true)
    scrollRef.current?.scrollTo({ top: 0 })
  }

  if (rail) {
    return (
      <section role="listitem" aria-label={`${label} (${count})`} data-column={column} data-hue={COLUMN_HUE[column]} className="flex w-10 shrink-0 flex-col items-center rounded-xl border border-hue-line bg-hue-wash/60 py-2">
        <button
          type="button"
          onClick={onToggleRail}
          data-ga="column_view_toggle_click"
          data-ga-column={column}
          aria-expanded={false}
          aria-label={t('boards.column.expand', { column: label })}
          title={t('boards.column.expand', { column: label })}
          className="focus-ring flex flex-1 flex-col items-center gap-2 rounded-md px-1 py-1 text-muted-foreground transition-colors duration-fast ease-standard hover:text-foreground"
        >
          <ChevronsLeft className="size-3.5" aria-hidden />
          <span className="font-mono text-2xs tabular-nums">{count}</span>
          <span className="text-xs font-medium [writing-mode:vertical-rl]">{label}</span>
        </button>
      </section>
    )
  }

  return (
    <section
      role="listitem"
      aria-label={`${label} (${count})`}
      data-column={column}
      data-hue={COLUMN_HUE[column]}
      data-work={working ? 'true' : undefined}
      onDragOver={onDragOverColumn}
      onDrop={onDrop}
      className={cn(
        'relative flex w-72 shrink-0 flex-col rounded-xl border transition-[border-color,background-color] duration-fast ease-standard',
        quiet ? 'bg-hue-wash/50' : working ? 'bg-hue-soft/50' : 'bg-hue-wash',
        isTarget && !refused ? 'border-hue-ink/50 bg-hue-soft' : working ? 'border-hue-ink/40' : 'border-hue-line',
        isTarget && refused && 'border-dashed border-hue-mark',
      )}
    >
      <div className="flex h-11 shrink-0 items-center gap-2 px-3">
        <span className={cn('size-2 rounded-full bg-hue-ink', quiet && 'opacity-50', column === 'in_progress' && count > 0 && 'motion-safe:animate-pulse')} aria-hidden />
        <h2 className={cn('truncate text-xs font-semibold tracking-tight', quiet ? 'text-muted-foreground' : 'text-hue-ink')}>{label}</h2>
        <RollingCount value={count} className="inline-flex h-4.5 min-w-4.5 items-center justify-center rounded-full bg-hue-soft px-1.5 text-2xs font-medium tabular-nums text-hue-ink" />
        {agentOwned ? (
          <span className="ml-auto text-3xs text-hue-ink/70" title={t('boards.dnd.agentOwned')}>
            {t('boards.column.agentOwnedTag')}
          </span>
        ) : column === 'backlog' ? (
          <button
            type="button"
            onClick={openAdd}
            aria-expanded={adding}
            aria-label={t('boards.quickAdd.open')}
            title={t('boards.quickAdd.open')}
            data-ga="task_quick_add_click"
            data-ga-board_id={boardId}
            className="focus-ring ml-auto inline-flex size-6 items-center justify-center rounded-md text-muted-foreground transition-colors duration-fast ease-standard hover:bg-hue-soft hover:text-foreground"
          >
            <Plus className="size-3.5" />
          </button>
        ) : quiet && onToggleRail ? (
          <button
            type="button"
            onClick={onToggleRail}
            data-ga="column_view_toggle_click"
            data-ga-column={column}
            aria-expanded
            aria-label={t('boards.column.collapse', { column: label })}
            title={t('boards.column.collapse', { column: label })}
            className="focus-ring ml-auto inline-flex size-6 items-center justify-center rounded-md text-muted-foreground transition-colors duration-fast ease-standard hover:bg-hue-soft hover:text-foreground"
          >
            <ChevronsRight className="size-3.5" aria-hidden />
          </button>
        ) : null}
      </div>
      <div ref={scrollRef} aria-busy={state.loadingMore || undefined} className="relative flex min-h-0 flex-1 flex-col gap-2 overflow-y-auto px-2 pb-2">
        {isTarget && refused ? (
          <div className="pointer-events-none absolute inset-2 z-10 flex items-center justify-center rounded-lg bg-background/80 p-4 text-center text-xs leading-4 text-muted-foreground backdrop-blur-sm" aria-hidden>
            <span className="flex flex-col items-center gap-2">
              <Ban className="size-4" aria-hidden />
              {t(agentOwned ? 'boards.dnd.agentOwned' : 'boards.dnd.notAllowed')}
            </span>
          </div>
        ) : null}
        {adding && column === 'backlog' ? <BacklogQuickAdd boardId={boardId} onClose={() => setAdding(false)} /> : null}
        {state.status === 'loading' && state.cards.length === 0 ? (
          [0, 1].map((index) => <Skeleton key={index} className="h-24 rounded-lg" delay={index * 80} />)
        ) : state.status === 'error' && state.cards.length === 0 ? (
          <ColumnRetry onRetry={onRetry} />
        ) : state.cards.length === 0 && !adding ? (
          <div data-slot="column-empty" className="mx-1 flex flex-col items-center gap-2 rounded-lg border border-dashed border-hue-mark/60 px-3 py-6 text-center text-2xs leading-4 text-hue-ink/80">
            <p>{t(COLUMN_EMPTY_KEYS[column] as TranslationKey)}</p>
            {column === 'backlog' ? (
              <button
                type="button"
                onClick={openAdd}
                aria-label={t('boards.quickAdd.open')}
                data-ga="task_quick_add_click"
                data-ga-board_id={boardId}
                className="focus-ring inline-flex items-center gap-1 rounded-md px-2 py-1 font-medium text-foreground transition-colors duration-fast ease-standard hover:bg-hue-soft"
              >
                <Plus className="size-3" aria-hidden />
                {t('boards.quickAdd.open')}
              </button>
            ) : null}
          </div>
        ) : null}
        {state.cards.map((card, index) => {
          const slot = slots.indexOf(card)
          const dropBefore = isTarget && !refused && card.id !== movingId && target.index === slot
          return (
            <BoardTaskCardView
              key={card.id}
              ref={(node) => {
                if (node) cardRefs.current.set(card.id, node)
                else cardRefs.current.delete(card.id)
              }}
              card={card}
              lifted={liftedId === card.id}
              dragging={draggingId === card.id}
              dropBefore={dropBefore}
              pending={pending[card.id] === true}
              onOpen={() => onOpen(card)}
              onDragStart={(event) => onDragStart(event, card)}
              onDragEnd={onDragEnd}
              onDragOver={(event) => onDragOverCard(event, card)}
              onKeyDown={(event) => onCardKeyDown(event, card, index)}
            />
          )
        })}
        {dropAtEnd ? <div className="mx-1 h-0.5 rounded-full bg-hue-ink" aria-hidden /> : null}
        {state.loadingMore ? (
          <div data-slot="column-loading-more" role="status" aria-label={t('boards.column.loadingMore')} className="flex flex-col gap-2">
            {[0, 1].map((index) => <Skeleton key={index} className="h-24 rounded-lg" delay={index * 80} />)}
          </div>
        ) : null}
        {state.loadMoreFailed ? <ColumnRetry onRetry={onLoadMore} /> : null}
        {canPage ? <div ref={sentinelRef} data-slot="column-sentinel" aria-hidden className="h-px shrink-0" /> : null}
        {fullyLoaded && state.cards.length > COLUMN_PAGE_SIZE ? (
          <p data-slot="column-end" className="py-2 text-center text-3xs text-muted-foreground/70">
            {t('boards.column.end', { count })}
          </p>
        ) : null}
      </div>
    </section>
  )
}