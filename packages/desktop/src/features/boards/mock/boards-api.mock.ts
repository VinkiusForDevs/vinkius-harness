/**
 * The shell's mock reads and writes: list/show/create/update/archive/
 * setPinned/summary, keyset page, task detail, served from the in-memory
 * table. When the live backend lands the store layer does not change: only
 * this module and `board-table.ts` go away.
 */

import type { BoardCounts, BoardRecord, BoardTaskCard, BoardTaskDetail, BoardTaskPriority, CreateBoardInput, CursorPage, UpdateBoardInput } from '../contracts'
import { columnOf } from '../lib/lifecycle'
import { addBoard, addTask, nowMs, snapshotBoard, snapshotTask, tableBoards, tableTasks, updateBoard } from './board-table'
import { boardCountsOf } from '../../../mocks/board-seed'
import { SPACES } from '../../../mocks/seed'

export const BOARD_PAGE_SIZE = 25

/** Per-task detail copy the table does not carry until the live API joins it. */
const TASK_DETAILS: Record<string, { description: string; acceptanceCriteria: { id: string; statement: string }[] }> = {
  'task-har-1': {
    description: 'Sessions live in a zustand store fed by the mock transport.',
    acceptanceCriteria: [
      { id: 'ac-1', statement: 'The session list renders from the store.' },
      { id: 'ac-2', statement: 'Creating a session updates the sidebar.' },
    ],
  },
  'task-har-2': {
    description: 'Draw tasks into their columns; the backlog waits for its bumps.',
    acceptanceCriteria: [
      { id: 'ac-1', statement: 'Each task lands in the right column.' },
      { id: 'ac-2', statement: 'Reordering persists in the table.' },
    ],
  },
  'task-har-3': {
    description: 'Watch the workspace directory in the sidebar.',
    acceptanceCriteria: [{ id: 'ac-1', statement: 'Folders refresh on workspace switch.' }],
  },
  'task-har-4': {
    description: 'Group spaces in the sidebar with folders.',
    acceptanceCriteria: [{ id: 'ac-1', statement: 'Folders expand and collapse.' }],
  },
  'task-lab-1': {
    description: 'Ping the connectors once a minute.',
    acceptanceCriteria: [{ id: 'ac-1', statement: 'The probe runs on an interval.' }],
  },
  'task-lab-2': {
    description: 'Aggregate each board as one heartbeat.',
    acceptanceCriteria: [{ id: 'ac-1', statement: 'The pulse answers with the four counters.' }],
  },
  'task-arc-1': {
    description: 'Take out the titlebar version label.',
    acceptanceCriteria: [{ id: 'ac-1', statement: 'The label is gone.' }],
  },
}

/** The error the transport answers with: the code the store classifies into copy. */
export class BoardApiError extends Error {
  readonly code: string
  constructor(code: string) {
    super(code)
    this.code = code
  }
}

function snapshotList(): BoardRecord[] {
  return tableBoards()
    .map((board) => {
      const copy = snapshotBoard(board)
      copy.counts = boardCountsOf(tableTasks(), board.id)
      return copy
    })
    .sort((a, b) => (b.pinned ? 1 : 0) - (a.pinned ? 1 : 0) || a.sortOrder - b.sortOrder)
}

/** `GET /boards`: a keyset page of the active boards (the one the sidebar and All Boards read). */
export function list(input: { spaceId?: string | null; archived?: boolean; cursor?: string | null } = {}): Promise<CursorPage<BoardRecord>> {
  const all = snapshotList().filter((board) => (input.archived === true ? board.archivedAtMs !== null : board.archivedAtMs === null)).filter((board) => input.spaceId === undefined || input.spaceId === null || board.spaceId === input.spaceId)
  const start = input.cursor ? Math.max(0, Number.parseInt(input.cursor, 10) || 0) : 0
  const data = all.slice(start, start + BOARD_PAGE_SIZE)
  const next = start + BOARD_PAGE_SIZE < all.length ? String(start + BOARD_PAGE_SIZE) : null
  return Promise.resolve({ data, nextCursor: next, prevCursor: start > 0 ? String(Math.max(0, start - BOARD_PAGE_SIZE)) : null })
}

/** `GET /boards/{idOrKey}`: one board by id or key, active or archived. */
export function show(idOrKey: string): Promise<BoardRecord | null> {
  const board = snapshotList().find((candidate) => candidate.id === idOrKey || candidate.key.toUpperCase() === idOrKey.toUpperCase())
  return Promise.resolve(board ?? null)
}

/** `POST /boards`: the board is born in its Space; a taken key the engine refuses (`key_taken`). */
export function create(input: CreateBoardInput): Promise<BoardRecord> {
  const name = input.name.trim()
  const key = input.key.trim()
  if (!name || !key) return Promise.reject(new BoardApiError('validation_failed'))
  if (tableBoards().some((board) => board.key.toUpperCase() === key.toUpperCase())) return Promise.reject(new BoardApiError('key_taken'))
  if (!SPACES.some((space) => space.id === input.spaceId)) return Promise.reject(new BoardApiError('space_mismatch'))
  const record: BoardRecord = {
    id: `board-${key.toLowerCase()}-${Date.now().toString(36)}`,
    spaceId: input.spaceId,
    key,
    name,
    description: input.description ?? '',
    sortOrder: tableBoards().reduce((max, board) => Math.max(max, board.sortOrder), 0) + 1,
    archivedAtMs: null,
    pinned: false,
    counts: { draft: 0, scheduled: 0, todo: 0, inProgress: 0, waitingForYou: 0, done: 0, cancelled: 0 },
    lastActivityAtMs: null,
    createdAtMs: nowMs(),
    updatedAtMs: nowMs(),
  }
  addBoard(record)
  return Promise.resolve(snapshotList().find((candidate) => candidate.id === record.id) ?? snapshotBoard(record))
}

/** `PATCH /boards/{id}`: the identity the owner edits (name, description; the key stays). */
export function update(id: string, input: UpdateBoardInput): Promise<BoardRecord> {
  const board = tableBoards().find((candidate) => candidate.id === id)
  if (!board) return Promise.reject(new BoardApiError('not_found'))
  const updated = updateBoard(id, (draft) => {
    if (input.name !== undefined) draft.name = input.name
    if (input.description !== undefined) draft.description = input.description
    if (input.sortOrder !== undefined) draft.sortOrder = input.sortOrder
  })
  return Promise.resolve(updated ? snapshotList().find((candidate) => candidate.id === id) ?? snapshotBoard(updated) : snapshotBoard(board))
}

/** `POST /boards/{id}/archive`: the board leaves the active list (`archivedAtMs` stamped). */
export function archive(id: string): Promise<BoardRecord> {
  const board = tableBoards().find((candidate) => candidate.id === id)
  if (!board) return Promise.reject(new BoardApiError('not_found'))
  const updated = updateBoard(id, (draft) => {
    draft.archivedAtMs = nowMs()
  })
  return Promise.resolve(updated ? snapshotBoard(updated) : snapshotBoard(board))
}

/** `PUT /boards/{id}/pin` · `DELETE /boards/{id}/pin`: the board answers pinned, with the counts the table recomputes. */
export function setPinned(id: string, pinned: boolean): Promise<BoardRecord> {
  const updated = updateBoard(id, (draft) => {
    draft.pinned = pinned
  })
  if (!updated) return Promise.reject(new BoardApiError('board_not_found'))
  return Promise.resolve(snapshotList().find((candidate) => candidate.id === id) ?? snapshotBoard(updated))
}

/** `GET /boards/summary`: the fleet's heartbeat — the totals across the active boards (the landing's Pulse). */
export function summary(): Promise<BoardCounts> {
  const totals: BoardCounts = { draft: 0, scheduled: 0, todo: 0, inProgress: 0, waitingForYou: 0, done: 0, cancelled: 0 }
  for (const board of snapshotList()) {
    if (board.archivedAtMs !== null) continue
    totals.draft += board.counts.draft
    totals.scheduled += board.counts.scheduled
    totals.todo += board.counts.todo
    totals.inProgress += board.counts.inProgress
    totals.waitingForYou += board.counts.waitingForYou
    totals.done += board.counts.done
    totals.cancelled += board.counts.cancelled
  }
  return Promise.resolve(totals)
}

/** `GET /boards/{id}/columns/{column}`: one keyset page of the column's cards. */
export function boardColumn(boardId: string, column: string, cursor: string | null = null, perPage: number = BOARD_PAGE_SIZE): Promise<CursorPage<BoardTaskCard>> {
  const all = tableTasks()
    .filter((task) => task.boardId === boardId && columnOf(task.status) === column)
    .sort((a, b) => a.sortOrder - b.sortOrder || a.id.localeCompare(b.id))
  const start = cursor ? Math.max(0, Number.parseInt(cursor, 10) || 0) : 0
  const page = all.slice(start, start + perPage)
  const next = start + perPage < all.length ? String(start + perPage) : null
  return Promise.resolve({ data: page.map(snapshotTask), nextCursor: next, prevCursor: start > 0 ? String(Math.max(0, start - perPage)) : null })
}

/** `GET /board-tasks/{idOrIdentifier}`: the task detail (read projection). */
export function getTask(idOrIdentifier: string): Promise<BoardTaskDetail | null> {
  const task = tableTasks().find((candidate) => candidate.id === idOrIdentifier || candidate.identifier === idOrIdentifier)
  if (!task) return Promise.resolve(null)
  const board = tableBoards().find((candidate) => candidate.id === task.boardId)
  const extra = TASK_DETAILS[task.id] ?? { description: task.title, acceptanceCriteria: [] }
  return Promise.resolve({
    ...snapshotTask(task),
    description: extra.description,
    acceptanceCriteria: extra.acceptanceCriteria,
    board: board ? { id: board.id, key: board.key, name: board.name, spaceId: board.spaceId } : { id: task.boardId, key: '', name: '', spaceId: '' },
  })
}

/** `POST /board-tasks`: a new draft in the board (identifier = `${key}-${number}`). */
export function createBoardTask(boardId: string, title: string, description?: string, priority: BoardTaskPriority = 'normal'): Promise<BoardTaskCard> {
  const board = tableBoards().find((candidate) => candidate.id === boardId)
  if (!board) return Promise.reject(new BoardApiError('board_not_found'))
  const number = tableTasks().filter((task) => task.boardId === boardId).length + 1
  const id = `task-${boardId}-${number}-${Date.now().toString(36)}`
  const task: BoardTaskCard = {
    id,
    boardId,
    number,
    identifier: `${board.key}-${number}`,
    title,
    status: 'draft',
    statusReason: null,
    pendingRequestTitle: null,
    priority,
    sortOrder: 0,
    dueAtMs: null,
    scheduledForMs: null,
    agentIds: [],
    progress: null,
    resultPreview: null,
    ownerDecision: null,
    live: null,
    locked: false,
    workLocked: false,
    workLockReason: null,
    briefReady: true,
    statusChangedAtMs: 0,
    createdAtMs: 0,
    updatedAtMs: 0,
    version: 1,
  }
  addTask(task)
  TASK_DETAILS[id] = {
    description: description ?? '',
    acceptanceCriteria: description ? [{ id: `ac-${id}`, statement: description }] : [],
  }
  return Promise.resolve(snapshotTask(task))
}