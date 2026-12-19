import { create } from 'zustand'
import type { BoardColumnKey } from '../lib/lifecycle'

/**
 * How the user likes each board shown, remembered per board in
 * localStorage: Board or List, whether the Cancelled column is folded to a
 * rail, which list groups are collapsed (Cancelled starts collapsed) and each
 * list group's page size.
 *
 * The key scheme (`vinkius.boards.view.<boardId>`) and the persisted shape
 * are fixed, so a board's preference survives between app loads. The shell
 * shows the layout control (list layout) and the list-group controls later;
 * the fields ride along now so the per-board contract is whole from the
 * first write.
 */

/** The board's layout: the column grid or the stacked list. */
type BoardLayout = 'board' | 'list'

/** The page sizes a list group offers. */
export const LIST_PAGE_SIZES = [25, 50, 100] as const
export type ListPageSize = (typeof LIST_PAGE_SIZES)[number]
export const DEFAULT_LIST_PAGE_SIZE: ListPageSize = 25

export function isListPageSize(value: unknown): value is ListPageSize {
  return (LIST_PAGE_SIZES as readonly unknown[]).includes(value)
}

export interface BoardViewPrefs {
  layout: BoardLayout
  cancelledRail: boolean
  collapsedGroups: BoardColumnKey[]
  /** A list group's page size, when the user changed it from the default. */
  listPageSizes: Partial<Record<BoardColumnKey, ListPageSize>>
}

export const DEFAULT_VIEW_PREFS: BoardViewPrefs = {
  layout: 'board',
  cancelledRail: false,
  collapsedGroups: ['cancelled'],
  listPageSizes: {},
}

const STORAGE_PREFIX = 'vinkius.boards.view.'

function readPageSizes(value: unknown): Partial<Record<BoardColumnKey, ListPageSize>> {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return {}
  const sizes: Partial<Record<BoardColumnKey, ListPageSize>> = {}
  for (const [key, size] of Object.entries(value as Record<string, unknown>)) {
    if (isListPageSize(size)) sizes[key as BoardColumnKey] = size
  }
  return sizes
}

function read(boardId: string): BoardViewPrefs {
  try {
    const raw = window.localStorage.getItem(STORAGE_PREFIX + boardId)
    if (!raw) return DEFAULT_VIEW_PREFS
    const parsed = JSON.parse(raw) as Partial<BoardViewPrefs>
    return {
      layout: parsed.layout === 'list' ? 'list' : 'board',
      cancelledRail: parsed.cancelledRail === true,
      collapsedGroups: Array.isArray(parsed.collapsedGroups)
        ? parsed.collapsedGroups.filter((key): key is BoardColumnKey => typeof key === 'string')
        : DEFAULT_VIEW_PREFS.collapsedGroups,
      listPageSizes: readPageSizes(parsed.listPageSizes),
    }
  } catch {
    return DEFAULT_VIEW_PREFS
  }
}

function write(boardId: string, prefs: BoardViewPrefs): void {
  try {
    window.localStorage.setItem(STORAGE_PREFIX + boardId, JSON.stringify(prefs))
  } catch {
    // Private mode or a full quota: the preference lasts for this page only.
  }
}

interface ViewPrefsState {
  byBoard: Record<string, BoardViewPrefs>
  prefs: (boardId: string) => BoardViewPrefs
  update: (boardId: string, patch: Partial<BoardViewPrefs>) => void
  toggleGroup: (boardId: string, column: BoardColumnKey) => void
  setListPageSize: (boardId: string, column: BoardColumnKey, size: ListPageSize) => void
}

export const useBoardViewPrefs = create<ViewPrefsState>((set, get) => ({
  byBoard: {},
  prefs: (boardId) => get().byBoard[boardId] ?? read(boardId),
  update: (boardId, patch) => {
    const next = { ...get().prefs(boardId), ...patch }
    write(boardId, next)
    set((state) => ({ byBoard: { ...state.byBoard, [boardId]: next } }))
  },
  toggleGroup: (boardId, column) => {
    const current = get().prefs(boardId).collapsedGroups
    const collapsedGroups = current.includes(column) ? current.filter((key) => key !== column) : [...current, column]
    get().update(boardId, { collapsedGroups })
  },
  setListPageSize: (boardId, column, size) => {
    get().update(boardId, { listPageSizes: { ...get().prefs(boardId).listPageSizes, [column]: size } })
  },
}))

/** One board's preferences, re-rendering when they change. */
export function useViewPrefs(boardId: string): BoardViewPrefs {
  return useBoardViewPrefs((state) => state.byBoard[boardId]) ?? useBoardViewPrefs.getState().prefs(boardId)
}

/** A list group's page size: the remembered one, else the default. */
export function listPageSizeOf(prefs: BoardViewPrefs, column: BoardColumnKey): ListPageSize {
  return prefs.listPageSizes?.[column] ?? DEFAULT_LIST_PAGE_SIZE
}