/**
 * Pointer and keyboard drag and drop on the board (§5.3). Each drop maps to
 * the one transition the card's status gives it (lifecycle.ts `dropIntent`):
 * a reorder, Run now, Run again, Unschedule or back to the Backlog.
 * Agent-owned columns refuse with an explanation, announced to screen
 * readers.
 *
 * Shell difference, honest: the plan/credit gate is never blocking here — the
 * desktop app has no billing, so `gate()` always answers free. A drop that
 * asks to run a task without a brief cannot open a brief editor (the editor
 * is not ported yet), so the card says what it needs instead.
 */

import { useCallback, useRef, useState, type DragEvent, type KeyboardEvent } from 'react'
import { useTranslation, type TranslationKey } from '@vinkius/ui'
import type { BoardTaskCard, BoardTaskStatus, BoardTaskVerbResult } from '../contracts'
import { useBoardViewStore, type ColumnKey, type ColumnState } from '../store/column-store'
import { taskActions, type ActionResult } from '../store/task-actions'
import { dropIntent, dropNeedsCredits, provisionalSortOrder, reorderNeighbours, type DropIntent, type DropVerb } from '../lib/lifecycle'

export interface DropTarget {
  column: ColumnKey
  index: number
}

/** Keyboard drag: Space lifts a card, arrows choose the column and slot, Space/Enter drops, Escape cancels. */
interface LiftState extends DropTarget {
  taskId: string
  from: ColumnKey
  /** The lifted card's status: a drop's meaning depends on it, not on the column it left. */
  status: BoardTaskStatus
}

/** The engine verb each drop runs. */
const DROP_VERBS: Record<DropVerb, (taskId: string, version?: number) => Promise<ActionResult<BoardTaskVerbResult>>> = {
  start: (taskId) => taskActions.start(taskId),
  unschedule: (taskId) => taskActions.unschedule(taskId),
  rerun: (taskId) => taskActions.rerun(taskId),
  backlog: (taskId) => taskActions.backlog(taskId),
}

/**
 * After a verb moved a card, put it in the slot it was dropped on, when the
 * engine's answer left it in that column. Null when there is nothing to do.
 */
async function placeAtDrop(taskId: string, to: DropTarget): Promise<ActionResult<BoardTaskCard> | null> {
  const column = useBoardViewStore.getState().columns[to.column].cards
  const card = column.find((candidate) => candidate.id === taskId)
  if (!card) return null
  const neighbours = reorderNeighbours(column, taskId, to.index)
  const current = { beforeId: column[column.indexOf(card) - 1]?.id ?? null, afterId: column[column.indexOf(card) + 1]?.id ?? null }
  if ((neighbours.beforeId === null && neighbours.afterId === null)
    || (neighbours.beforeId === current.beforeId && neighbours.afterId === current.afterId)) return null
  return taskActions.move(card.id, neighbours, provisionalSortOrder(column, neighbours))
}

export function refusalKey(intent: DropIntent): TranslationKey | null {
  if (intent.kind !== 'refused') return null
  return intent.reason === 'agentOwned' ? 'boards.dnd.agentOwned' : 'boards.dnd.notAllowed'
}

export function useBoardDnd({
  columns,
  visibleColumns,
  columnLabel,
  onNotice,
  onOpenTask,
}: {
  columns: Record<ColumnKey, ColumnState>
  visibleColumns: readonly ColumnKey[]
  columnLabel: (column: ColumnKey) => string
  onNotice: (notice: { messageKey: TranslationKey; tone: 'neutral' | 'danger' }) => void
  onOpenTask: (taskId: string) => void
}) {
  const { t } = useTranslation()
  const [drag, setDrag] = useState<{ taskId: string; from: ColumnKey; status: BoardTaskStatus } | null>(null)
  const [target, setTarget] = useState<DropTarget | null>(null)
  const [lift, setLift] = useState<LiftState | null>(null)
  const [announcement, setAnnouncement] = useState('')
  const cardRefs = useRef(new Map<string, HTMLDivElement>())

  const findCard = useCallback(
    (taskId: string): BoardTaskCard | undefined => {
      for (const column of visibleColumns) {
        const card = columns[column].cards.find((candidate) => candidate.id === taskId)
        if (card) return card
      }
      return undefined
    },
    [columns, visibleColumns],
  )

  const commitDrop = useCallback(
    async (taskId: string, to: DropTarget) => {
      const card = findCard(taskId)
      if (!card || useBoardViewStore.getState().pending[taskId]) return
      const intent = dropIntent(card.status, to.column)
      const refusal = refusalKey(intent)
      if (refusal) {
        onNotice({ messageKey: refusal, tone: 'neutral' })
        setAnnouncement(t(refusal))
        return
      }
      const moved = () => setAnnouncement(t('boards.dnd.moved', { identifier: card.identifier, column: columnLabel(to.column) }))
      if (intent.kind === 'reorder') {
        const column = columns[to.column].cards
        // A drop back on its own slot changes nothing.
        if (column.findIndex((candidate) => candidate.id === taskId) === to.index) return
        const neighbours = reorderNeighbours(column, taskId, to.index)
        const result = await taskActions.move(card.id, neighbours, provisionalSortOrder(column, neighbours))
        if (result.ok) moved()
        else onNotice({ messageKey: result.errorKey as TranslationKey, tone: 'danger' })
        return
      }
      if (intent.kind === 'verb' && intent.verb === 'start' && !card.briefReady) {
        // A backlog idea that is only a title: the board says what it needs instead of the brief editor.
        onNotice({ messageKey: 'boards.dnd.needsBrief', tone: 'neutral' })
        setAnnouncement(t('boards.dnd.needsBrief', { identifier: card.identifier }))
        return
      }
      if (intent.kind === 'verb') {
        void dropNeedsCredits(intent) // credits are never blocking in the desktop app
        const result = await DROP_VERBS[intent.verb](taskId)
        if (!result.ok) {
          onNotice({ messageKey: result.errorKey as TranslationKey, tone: 'danger' })
          return
        }
        moved()
        const placed = await placeAtDrop(taskId, to)
        if (placed && !placed.ok) onNotice({ messageKey: placed.errorKey as TranslationKey, tone: 'danger' })
      }
    },
    [columnLabel, columns, findCard, onNotice, t],
  )

  /* Pointer */
  const endDrag = () => {
    setDrag(null)
    setTarget(null)
  }
  const onDragStart = (event: DragEvent<HTMLElement>, card: BoardTaskCard, column: ColumnKey) => {
    event.dataTransfer.effectAllowed = 'move'
    event.dataTransfer.setData('text/plain', card.id)
    setDrag({ taskId: card.id, from: column, status: card.status })
    setLift(null)
  }
  /** Slots count the column's cards without the one being moved (pointer and keyboard alike). */
  const slotCount = (column: ColumnKey, movingId: string) => columns[column].cards.filter((card) => card.id !== movingId).length
  const overCard = (event: DragEvent<HTMLElement>, card: BoardTaskCard, column: ColumnKey) => {
    if (!drag) return
    event.preventDefault()
    event.stopPropagation()
    event.dataTransfer.dropEffect = refusalKey(dropIntent(drag.status, column)) ? 'none' : 'move'
    if (card.id === drag.taskId) return
    const rect = event.currentTarget.getBoundingClientRect()
    const after = event.clientY > rect.top + rect.height / 2
    const slot = columns[column].cards.filter((candidate) => candidate.id !== drag.taskId).findIndex((candidate) => candidate.id === card.id)
    const index = after ? slot + 1 : slot
    if (target?.column !== column || target.index !== index) setTarget({ column, index })
  }
  const overColumn = (event: DragEvent<HTMLElement>, column: ColumnKey) => {
    if (!drag) return
    event.preventDefault()
    event.dataTransfer.dropEffect = refusalKey(dropIntent(drag.status, column)) ? 'none' : 'move'
    if (target?.column !== column) setTarget({ column, index: slotCount(column, drag.taskId) })
  }
  const onDrop = (event: DragEvent<HTMLElement>, column: ColumnKey) => {
    event.preventDefault()
    if (!drag) return
    const current = drag
    const at = target?.column === column ? target : { column, index: slotCount(column, current.taskId) }
    endDrag()
    void commitDrop(current.taskId, at)
  }

  /* Keyboard */
  const focusCard = (taskId: string) =>
    requestAnimationFrame(() => cardRefs.current.get(taskId)?.querySelector<HTMLElement>('[data-board-card]')?.focus())
  const cancelLift = () => {
    if (!lift) return
    setLift(null)
    setAnnouncement(t('boards.dnd.cancelled'))
  }
  const onCardKeyDown = (event: KeyboardEvent<HTMLElement>, card: BoardTaskCard, column: ColumnKey, index: number) => {
    if (!lift) {
      if (event.key === ' ') {
        event.preventDefault()
        // A card whose verb is still in flight is not lifted again (no double submit).
        if (useBoardViewStore.getState().pending[card.id]) return
        setLift({ taskId: card.id, from: column, status: card.status, column, index })
        setAnnouncement(t('boards.dnd.lifted', { identifier: card.identifier, column: columnLabel(column) }))
      } else if (event.key === 'Enter') {
        event.preventDefault()
        onOpenTask(card.id)
      }
      return
    }
    if (lift.taskId !== card.id) return
    const position = visibleColumns.indexOf(lift.column)
    const size = (key: ColumnKey) => columns[key].cards.filter((candidate) => candidate.id !== card.id).length
    if (event.key === 'ArrowRight' || event.key === 'ArrowLeft') {
      event.preventDefault()
      const next = visibleColumns[Math.max(0, Math.min(visibleColumns.length - 1, position + (event.key === 'ArrowRight' ? 1 : -1)))]
      const refusal = refusalKey(dropIntent(lift.status, next))
      setLift({ ...lift, column: next, index: next === lift.from ? lift.index : size(next) })
      setAnnouncement(refusal ? `${columnLabel(next)}. ${t(refusal)}` : columnLabel(next))
    } else if (event.key === 'ArrowUp' || event.key === 'ArrowDown') {
      event.preventDefault()
      const slot = Math.max(0, Math.min(size(lift.column), lift.index + (event.key === 'ArrowDown' ? 1 : -1)))
      setLift({ ...lift, index: slot })
      setAnnouncement(t('boards.dnd.position', { position: slot + 1, total: size(lift.column) + 1 }))
    } else if (event.key === ' ' || event.key === 'Enter') {
      event.preventDefault()
      const current = lift
      setLift(null)
      void commitDrop(current.taskId, { column: current.column, index: current.index }).then(() => focusCard(current.taskId))
    } else if (event.key === 'Escape') {
      event.preventDefault()
      cancelLift()
    } else if (event.key === 'Tab') {
      // Leaving the card drops nothing: the lift is cancelled, never committed elsewhere.
      cancelLift()
    }
  }

  const activeTarget: DropTarget | null = drag ? target : lift ? { column: lift.column, index: lift.index } : null
  const activeStatus = drag?.status ?? lift?.status ?? null
  const movingId = drag?.taskId ?? lift?.taskId ?? null

  return {
    drag,
    lift,
    announcement,
    activeTarget,
    activeStatus,
    movingId,
    cardRefs,
    onDragStart,
    onDragEnd: endDrag,
    overCard,
    overColumn,
    onDrop,
    onCardKeyDown,
    cancelLift,
  }
}