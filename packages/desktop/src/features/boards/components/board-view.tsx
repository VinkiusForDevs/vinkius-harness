/**
 * The columnar view of ONE board (board surface): the header, the notice
 * strip, the BOARD_VIEW_COLUMNS with the full drag and drop wiring
 * (`use-board-dnd.ts`) and the gesture that opens the task detail modal.
 * The mobile list layout, the ops bar, the plan banner and the
 * "Delivered for you" band are not ported (the desktop app does not own
 * those read paths yet).
 */

import { useCallback, useEffect, useState } from 'react'
import { AnimatePresence, LayoutGroup, motion, useReducedMotion } from 'motion/react'
import { Archive, Folder, Hand, Pencil, Pin, PinOff, SquareKanban } from 'lucide-react'
import { Button, Skeleton, ENTER, EXIT, transition, useTranslation, type TranslationKey } from '@vinkius/ui'
import type { BoardRecord, BoardTaskCard } from '../contracts'
import { useBoardsStore } from '../store/boards-store'
import { useBoardsUiStore } from '../store/ui-store'
import { useBoardSelection } from '../store/board-selection'
import { useBoardViewStore, type ColumnKey } from '../store/column-store'
import { useBoardViewPrefs, useViewPrefs } from '../store/view-prefs'
import { resolveSpaceColor } from '../../../lib/space-colors'
import { SPACES } from '../../../mocks/seed'
import { BOARD_VIEW_COLUMNS, COLUMN_LABEL_KEYS, columnCount, dropIntent } from '../lib/lifecycle'
import { BoardColumnView } from './board-column-view'
import { BoardDetailModal } from './board-detail-modal'
import { Notice, type BoardNoticeState } from './notice'
import { BoardKey } from './parts'
import { refusalKey, useBoardDnd } from './use-board-dnd'

export interface BoardViewProps {
  /** The board's id or key: `useBoardsStore.ensureByKey` accepts both. */
  boardId: string
}

/** Board not found: a quiet state with a way back through the selection store. */
function BoardMissing() {
  const { t } = useTranslation()
  const closeBoard = useBoardSelection((state) => state.closeBoard)
  return (
    <div className="flex h-full flex-col items-center justify-center gap-3 bg-workbench-editor p-6 text-center">
      <SquareKanban className="size-8 text-muted-foreground" strokeWidth={1.6} aria-hidden />
      <p className="text-sm text-muted-foreground">{t('boards.error.notFound' as TranslationKey)}</p>
      <Button type="button" size="sm" variant="outline" onClick={closeBoard}>
        {t('boards.all.title' as TranslationKey)}
      </Button>
    </div>
  )
}

/**
 * The board's header: the flex-wrap wrapper, the key + name + folder/space
 * description line, the toolbar group and the flow hint. The toolbar carries
 * the verbs the shell owns: pin (`useBoardsStore.setPinned`, the mock
 * transport answers it), the edit dialog and the archive dialog (both open
 * through the ui store). The view toggle, the goal composer and the task
 * create button are not ported yet (the shell has no list layout, no
 * model-gated composer door and no task editor; those buttons do not appear
 * — no dead affordance).
 */
function BoardHeader({ board }: { board: BoardRecord }) {
  const { t } = useTranslation()
  const setPinned = useBoardsStore((state) => state.setPinned)
  const openBoardDialog = useBoardsUiStore((state) => state.openBoardDialog)
  const openArchive = useBoardsUiStore((state) => state.openArchive)
  const space = SPACES.find((candidate) => candidate.id === board.spaceId)
  const spaceColor = resolveSpaceColor(space?.color)
  const pinLabel = t(board.pinned ? 'boards.action.unpin' : 'boards.action.pin')
  return (
    <header className="shrink-0 border-b border-border/50 px-6 pb-3 pt-5">
      <div className="flex flex-wrap items-start gap-4">
        <div className="flex min-w-0 items-center gap-3">
          <BoardKey boardKey={board.key} size="lg" />
          <div className="min-w-0">
            <div className="flex min-w-0 items-center gap-2">
              <h1 className="truncate text-lg font-semibold tracking-tight text-foreground">{board.name}</h1>
            </div>
            <p className="mt-0.5 flex items-center gap-1.5 text-xs text-muted-foreground">
              <Folder className="size-3.5" strokeWidth={1.8} aria-hidden style={spaceColor ? { color: spaceColor } : undefined} />
              <span className="truncate">{space?.name ?? t('boards.sidebar.space')}</span>
              {board.description ? <span className="truncate">· {board.description}</span> : null}
            </p>
          </div>
        </div>
        <div className="ml-auto flex shrink-0 flex-wrap items-center gap-1.5">
          <Button type="button" variant="ghost" size="icon-sm" aria-label={pinLabel} title={pinLabel} onClick={() => void setPinned(board.id, !board.pinned)}>
            {board.pinned ? <PinOff className="size-4" strokeWidth={1.8} /> : <Pin className="size-4" strokeWidth={1.8} />}
          </Button>
          <Button type="button" variant="ghost" size="icon-sm" aria-label={t('boards.action.editBoard' as TranslationKey)} title={t('boards.action.editBoard' as TranslationKey)} onClick={() => openBoardDialog({ mode: 'edit', boardId: board.id })}>
            <Pencil className="size-4" strokeWidth={1.8} />
          </Button>
          <Button type="button" variant="ghost" size="icon-sm" aria-label={t('boards.action.archive' as TranslationKey)} title={t('boards.action.archive' as TranslationKey)} onClick={() => openArchive(board.id)}>
            <Archive className="size-4" strokeWidth={1.8} />
          </Button>
        </div>
      </div>
      <p className="mt-3 flex items-center gap-1.5 text-2xs text-muted-foreground">
        <Hand className="size-3" aria-hidden />
        {t('boards.header.hint' as TranslationKey)}
      </p>
    </header>
  )
}

/** The columns with their drag and drop wiring. */
function BoardColumns({
  board,
  setNotice,
  onOpen,
  onOpenTaskId,
}: {
  board: BoardRecord
  setNotice: (notice: BoardNoticeState) => void
  onOpen: (card: BoardTaskCard) => void
  onOpenTaskId: (taskId: string) => void
}) {
  const { t } = useTranslation()
  const columns = useBoardViewStore((state) => state.columns)
  const loadMore = useBoardViewStore((state) => state.loadMore)
  const loadColumn = useBoardViewStore((state) => state.loadColumn)
  const prefs = useViewPrefs(board.id)
  const columnLabel = useCallback((column: ColumnKey) => t(COLUMN_LABEL_KEYS[column] as TranslationKey), [t])
  // A folded Cancelled rail takes no drops and no keyboard lift target.
  const visibleColumns = prefs.cancelledRail ? BOARD_VIEW_COLUMNS.filter((column) => column !== 'cancelled') : BOARD_VIEW_COLUMNS
  const dnd = useBoardDnd({
    columns,
    visibleColumns,
    columnLabel,
    onNotice: setNotice,
    onOpenTask: onOpenTaskId,
  })

  return (
    <>
      <div className="sr-only" aria-live="assertive">{dnd.announcement}</div>
      <LayoutGroup id={`board-${board.id}`}>
        <div
          data-board-columns={board.id}
          className="flex min-h-0 flex-1 gap-3 overflow-x-auto overscroll-x-contain px-6 py-4"
          role="list"
          aria-label={board.name}
        >
          {BOARD_VIEW_COLUMNS.map((column) => {
            const state = columns[column]
            const target = dnd.activeTarget?.column === column ? dnd.activeTarget : null
            return (
              <BoardColumnView
                key={column}
                column={column}
                label={columnLabel(column)}
                count={columnCount(board.counts, column)}
                state={state}
                rail={column === 'cancelled' && prefs.cancelledRail}
                onToggleRail={column === 'cancelled'
                  ? () => useBoardViewPrefs.getState().update(board.id, { cancelledRail: !prefs.cancelledRail })
                  : undefined}
                refused={dnd.activeStatus !== null && refusalKey(dropIntent(dnd.activeStatus, column)) !== null}
                target={target}
                movingId={dnd.movingId}
                liftedId={dnd.lift?.taskId ?? null}
                draggingId={dnd.drag?.taskId ?? null}
                cardRefs={dnd.cardRefs}
                boardId={board.id}
                onOpen={onOpen}
                onLoadMore={() => void loadMore(board.id, column)}
                onRetry={() => void loadColumn(board.id, column)}
                onDragStart={(event, card) => dnd.onDragStart(event, card, column)}
                onDragEnd={dnd.onDragEnd}
                onDragOverCard={(event, card) => dnd.overCard(event, card, column)}
                onDragOverColumn={(event) => dnd.overColumn(event, column)}
                onDrop={(event) => dnd.onDrop(event, column)}
                onCardKeyDown={(event, card, index) => dnd.onCardKeyDown(event, card, column, index)}
              />
            )
          })}
        </div>
      </LayoutGroup>
    </>
  )
}

export function BoardView({ boardId }: BoardViewProps) {
  const reduceMotion = useReducedMotion()
  /* The board row lives in the store, so each verb (pin, move, load) re-renders
     the header in place. */
  const board = useBoardsStore((state) => state.boards.find((candidate) => candidate.id === boardId || candidate.key === boardId) ?? null)
  const [loading, setLoading] = useState(true)
  const [missing, setMissing] = useState(false)
  const [notice, setNotice] = useState<BoardNoticeState | null>(null)
  const [openTaskId, setOpenTaskId] = useState<string | null>(null)

  /* Load the board and its columns whenever the route's board changes. */
  useEffect(() => {
    let cancelled = false
    setLoading(true)
    setMissing(false)
    void useBoardsStore.getState().ensureByKey(boardId).then((found) => {
      if (cancelled) return
      if (found) {
        void useBoardViewStore.getState().load(found.id)
      } else {
        setMissing(true)
      }
    }).finally(() => {
      if (!cancelled) setLoading(false)
    })
    return () => {
      cancelled = true
    }
  }, [boardId])

  /** The single way a card opens its task: the detail modal reads it by id. */
  const onOpen = useCallback((card: BoardTaskCard) => setOpenTaskId(card.id), [])

  if (missing) return <BoardMissing />
  if (loading && !board) {
    return (
      <div className="h-full bg-workbench-editor p-6" aria-busy="true">
        <Skeleton className="mb-6 h-8 w-64" />
        <div className="flex gap-3">
          {BOARD_VIEW_COLUMNS.map((column, index) => (
            <Skeleton key={column} className="h-80 w-72 shrink-0 rounded-xl" delay={index * 60} />
          ))}
        </div>
      </div>
    )
  }
  if (!board) return null

  return (
    <div className="relative flex h-full min-h-0 flex-col bg-workbench-editor">
      <BoardHeader board={board} />

      <AnimatePresence>
        {notice ? (
          <motion.div
            key="notice"
            initial={reduceMotion ? false : { opacity: 0, y: -4 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, transition: transition(reduceMotion, EXIT) }}
            transition={transition(reduceMotion, ENTER)}
            className="px-6 pt-3"
          >
            <Notice state={notice} onDismiss={() => setNotice(null)} />
          </motion.div>
        ) : null}
      </AnimatePresence>

      <BoardColumns
        board={board}
        setNotice={setNotice}
        onOpen={onOpen}
        onOpenTaskId={setOpenTaskId}
      />

      <BoardDetailModal taskId={openTaskId} onClose={() => setOpenTaskId(null)} />
    </div>
  )
}