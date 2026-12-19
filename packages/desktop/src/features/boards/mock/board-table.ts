/**
 * The shell's single in-memory board table: the one place boards and tasks
 * live while the transport is mocked. Mutations go through `updateTask` /
 * `updateBoard`, which bump the row's `version` (the optimistic-lock column
 * the real API enforces with `version_conflict`) and stamp `updatedAtMs`.
 */

import type { BoardRecord, BoardTaskCard } from '../contracts'
import { SEED_BOARDS, SEED_TASKS } from '../../../mocks/board-seed'

/** A wall-clock-anchored clock: seeded timestamps stay fixed per session, mutations stamp the real now. */
export function nowMs(): number {
  return Date.now()
}

export interface BoardTable {
  boards: BoardRecord[]
  tasks: BoardTaskCard[]
}

const table: BoardTable = { boards: [...SEED_BOARDS], tasks: [...SEED_TASKS] }

/** Deep-ish clone so a store snapshot never aliases the table rows. */
export function snapshotBoard(board: BoardRecord): BoardRecord {
  return { ...board, counts: { ...board.counts } }
}

export function snapshotTask(task: BoardTaskCard): BoardTaskCard {
  return {
    ...task,
    agentIds: [...task.agentIds],
    progress: task.progress ? { ...task.progress } : null,
    live: task.live ? { ...task.live } : null,
    ownerDecision: task.ownerDecision ? { ...task.ownerDecision } : null,
  }
}

export function tableBoards(): BoardRecord[] {
  return table.boards
}

export function tableTasks(): BoardTaskCard[] {
  return table.tasks
}

/** Mutate a task row, bumping its version and stamping the clock. Returns the row after the change. */
export function updateTask(id: string, mutate: (task: BoardTaskCard) => void): BoardTaskCard | undefined {
  const task = table.tasks.find((candidate) => candidate.id === id)
  if (!task) return undefined
  mutate(task)
  task.version += 1
  task.updatedAtMs = nowMs()
  return task
}

/** Mutate a board row, bumping its version and stamping the clock. */
export function updateBoard(id: string, mutate: (board: BoardRecord) => void): BoardRecord | undefined {
  const board = table.boards.find((candidate) => candidate.id === id)
  if (!board) return undefined
  mutate(board)
  board.updatedAtMs = nowMs()
  return board
}

export function addTask(task: BoardTaskCard): void {
  table.tasks.push(task)
}

export function addBoard(board: BoardRecord): void {
  table.boards.push(board)
}