/**
 * The board view store: one `ColumnState` per column, keyset pages,
 * provisional placements and the pending-verb flags the card reads.
 */

import { create } from 'zustand'
import type { BoardColumnKey } from '../lib/lifecycle'
import { BOARD_VIEW_COLUMNS } from '../lib/lifecycle'
import type { BoardTaskCard } from '../contracts'
import { boardColumn } from '../mock/boards-api.mock'

/** A board column (the `cancelled` rail included): the store's cell key. */
export type ColumnKey = BoardColumnKey

export interface ColumnState {
  cards: BoardTaskCard[]
  cursor: string | null
  status: 'idle' | 'loading' | 'ready' | 'error'
  loadingMore: boolean
  loadMoreFailed?: boolean
}

interface BoardViewState {
  /** The board the columns belong to; null before the first load. */
  boardId: string | null
  columns: Record<BoardColumnKey, ColumnState>
  /** Verb in flight per card: the card spins and cannot be dragged again. */
  pending: Record<string, boolean>
  load: (boardId: string) => Promise<void>
  loadColumn: (boardId: string, column: BoardColumnKey) => Promise<void>
  loadMore: (boardId: string, column: BoardColumnKey) => Promise<void>
  setPending: (taskId: string, pending: boolean) => void
  reset: () => void
}

const emptyColumn = (): ColumnState => ({
  cards: [],
  cursor: null,
  status: 'idle',
  loadingMore: false,
  loadMoreFailed: false,
})

function emptyColumns(): Record<BoardColumnKey, ColumnState> {
  return Object.fromEntries(BOARD_VIEW_COLUMNS.map((column) => [column, emptyColumn()])) as Record<BoardColumnKey, ColumnState>
}

export const useBoardViewStore = create<BoardViewState>((set, get) => ({
  boardId: null,
  columns: emptyColumns(),
  pending: {},
  load: async (boardId) => {
    const wasSame = get().boardId === boardId && get().columns.todo !== undefined && get().columns.todo.status === 'ready'
    if (wasSame) return
    set({ boardId, columns: emptyColumns() })
    await Promise.all(BOARD_VIEW_COLUMNS.map((column) => get().loadColumn(boardId, column)))
  },
  loadColumn: async (boardId, column) => {
    set((state) => ({ columns: { ...state.columns, [column]: { ...state.columns[column], status: 'loading' } } }))
    try {
      const page = await boardColumn(boardId, column)
      set((state) => ({
        columns: {
          ...state.columns,
          [column]: { cards: page.data, cursor: page.nextCursor, status: 'ready', loadingMore: false, loadMoreFailed: false },
        },
      }))
    } catch {
      set((state) => ({
        columns: { ...state.columns, [column]: { ...state.columns[column], status: 'error', loadingMore: false, loadMoreFailed: true } },
      }))
    }
  },
  loadMore: async (boardId, column) => {
    const current = get().columns[column]
    if (!current.cursor || current.loadingMore) return
    set((state) => ({ columns: { ...state.columns, [column]: { ...state.columns[column], loadingMore: true, loadMoreFailed: false } } }))
    try {
      const page = await boardColumn(boardId, column, current.cursor)
      set((state) => ({
        columns: {
          ...state.columns,
          [column]: { ...state.columns[column], cards: [...state.columns[column].cards, ...page.data], cursor: page.nextCursor, loadingMore: false },
        },
      }))
    } catch {
      set((state) => ({ columns: { ...state.columns, [column]: { ...state.columns[column], loadingMore: false, loadMoreFailed: true } } }))
    }
  },
  setPending: (taskId, pending) =>
    set((state) => ({ pending: { ...state.pending, [taskId]: pending } })),
  reset: () => set({ boardId: null, columns: emptyColumns(), pending: {} }),
}))