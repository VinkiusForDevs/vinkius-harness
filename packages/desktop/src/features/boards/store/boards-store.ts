/**
 * The caller's boards (All Boards, Pinned, the sidebar's Space groups). One
 * list, keyset-paginated by the API; each write answers the new record and
 * the store applies it at once (§8.4). The transport is the mock table.
 */

import { create } from 'zustand'
import type { TranslationKey } from '@vinkius/ui'
import type { BoardCounts, BoardRecord, CreateBoardInput, UpdateBoardInput } from '../contracts'
import type { LoadStatus } from '../../../lib/load-status'
import * as boardsApi from '../mock/boards-api.mock'
import { boardErrorKey } from '../lib/errors'
import { openBoardPlanDoorOnRefusal } from './plan-door-store'

interface BoardsState {
  status: LoadStatus
  boards: BoardRecord[]
  cursor: string | null
  loadingMore: boolean
  errorKey: TranslationKey | null
  /** The fleet's heartbeat: live totals across the boards (the landing's Pulse). */
  summary: BoardCounts | null
  /** A board mutation runs; the composer's writes disable while it does. */
  mutating: boolean
  load: (force?: boolean) => Promise<void>
  /** Load the fleet's heartbeat (`GET /boards/summary`); a failed read leaves it null. */
  loadSummary: () => Promise<void>
  loadMore: () => Promise<void>
  refresh: () => Promise<void>
  /** Resolve a board by its key, paging through the list until it is found. */
  ensureByKey: (key: string) => Promise<BoardRecord | null>
  upsert: (board: BoardRecord) => void
  create: (input: CreateBoardInput) => Promise<BoardRecord | null>
  update: (id: string, input: UpdateBoardInput) => Promise<BoardRecord | null>
  archive: (id: string) => Promise<BoardRecord | null>
  /** Pin or unpin a board; the list answers optimistically and rolls back on error. */
  setPinned: (id: string, pinned: boolean) => Promise<boolean>
  clearError: () => void
  reset: () => void
}

let loadFlight: Promise<void> | null = null

function sortBoards(boards: BoardRecord[]): BoardRecord[] {
  return [...boards].sort((a, b) => a.sortOrder - b.sortOrder || a.name.localeCompare(b.name))
}

function merge(existing: BoardRecord[], incoming: BoardRecord[]): BoardRecord[] {
  const byId = new Map(existing.map((board) => [board.id, board]))
  for (const board of incoming) byId.set(board.id, board)
  return sortBoards([...byId.values()].filter((board) => board.archivedAtMs === null))
}

export const useBoardsStore = create<BoardsState>((set, get) => ({
  status: 'idle',
  boards: [],
  cursor: null,
  loadingMore: false,
  errorKey: null,
  summary: null,
  mutating: false,
  load: async (force = false) => {
    const { status } = get()
    if (!force && (status === 'ready' || status === 'loading')) return
    if (loadFlight) return loadFlight
    if (status !== 'ready') set({ status: 'loading', errorKey: null })
    loadFlight = (async () => {
      try {
        const page = await boardsApi.list()
        set({ boards: merge([], page.data), cursor: page.nextCursor, status: 'ready', errorKey: null })
      } catch (error) {
        set((state) => ({ status: state.status === 'ready' ? 'ready' : 'error', errorKey: boardErrorKey(error) }))
      } finally {
        loadFlight = null
      }
    })()
    return loadFlight
  },
  loadSummary: async () => {
    // The Pulse is a banner, not a gate: a failed read leaves it null and the
    // landing simply shows nothing, never a stale or invented number.
    try {
      set({ summary: await boardsApi.summary() })
    } catch {
      // keep whatever is shown
    }
  },
  loadMore: async () => {
    const { cursor, loadingMore } = get()
    if (!cursor || loadingMore) return
    set({ loadingMore: true })
    try {
      const page = await boardsApi.list({ cursor })
      set((state) => ({ boards: merge(state.boards, page.data), cursor: page.nextCursor, loadingMore: false }))
    } catch (error) {
      set({ loadingMore: false, errorKey: boardErrorKey(error) })
    }
  },
  refresh: async () => {
    // A background re-read covers the pages already shown, so a live signal
    // never collapses the list back to its first page.
    if (get().status !== 'ready') return get().load(true)
    const shown = get().boards.length
    try {
      let boards: BoardRecord[] = []
      let cursor: string | null = null
      do {
        const page = await boardsApi.list({ cursor })
        boards = [...boards, ...page.data]
        cursor = page.nextCursor
      } while (cursor && boards.length < shown)
      set((state) => ({ boards: merge(cursor ? state.boards : [], boards), cursor }))
    } catch {
      // A failed background re-read keeps what is on screen.
    }
  },
  ensureByKey: async (key) => {
    const find = () => get().boards.find((board) => board.key.toUpperCase() === key.toUpperCase()) ?? null
    const loaded = find()
    if (loaded) return loaded
    // `GET /boards/{idOrKey}` resolves a key directly, so a deep link never pages the list.
    try {
      const board = await boardsApi.show(key)
      if (board === null || board.archivedAtMs !== null) return null
      get().upsert(board)
      return find() ?? board
    } catch {
      return null
    }
  },
  upsert: (board) => set((state) => ({ boards: merge(state.boards.filter((b) => b.id !== board.id), [board]) })),
  create: async (input) => {
    set({ mutating: true, errorKey: null })
    try {
      const board = await boardsApi.create(input)
      get().upsert(board)
      set({ mutating: false })
      return board
    } catch (error) {
      set({ mutating: false, errorKey: boardErrorKey(error) })
      openBoardPlanDoorOnRefusal(error, 'board_create')
      return null
    }
  },
  update: async (id, input) => {
    set({ mutating: true, errorKey: null })
    try {
      const board = await boardsApi.update(id, input)
      get().upsert(board)
      set({ mutating: false })
      return board
    } catch (error) {
      set({ mutating: false, errorKey: boardErrorKey(error) })
      return null
    }
  },
  archive: async (id) => {
    set({ mutating: true, errorKey: null })
    try {
      const board = await boardsApi.archive(id)
      set((state) => ({ boards: state.boards.filter((candidate) => candidate.id !== id), mutating: false }))
      return board
    } catch (error) {
      set({ mutating: false, errorKey: boardErrorKey(error) })
      return null
    }
  },
  setPinned: async (id, pinned) => {
    const previous = get().boards.find((board) => board.id === id)
    if (previous) get().upsert({ ...previous, pinned })
    try {
      get().upsert(await boardsApi.setPinned(id, pinned))
      return true
    } catch (error) {
      if (previous) get().upsert(previous)
      set({ errorKey: boardErrorKey(error) })
      return false
    }
  },
  clearError: () => set({ errorKey: null }),
  reset: () => {
    loadFlight = null
    set({ status: 'idle', boards: [], cursor: null, loadingMore: false, errorKey: null, summary: null, mutating: false })
  },
}))