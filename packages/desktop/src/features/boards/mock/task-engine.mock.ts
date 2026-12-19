/**
 * The shell's mock engine: the verbs the board's run service exposes
 * (`start`, `unschedule`, `retry`, `rerun`, `backlog`, `accept`, `schedule`,
 * `move`), with the same contract answers (`BoardTaskVerbResult`) and the
 * same error codes the UI maps to notices. The engine is the authority on
 * each transition; the UI never decides one.
 */

import type { BoardTaskCard, BoardTaskVerbResult } from '../contracts'
import { nowMs, snapshotTask, tableTasks, updateTask } from './board-table'

/** The engine's error contract (C.4): a code the UI maps to copy. */
export class EngineError extends Error {
  readonly code: string
  constructor(code: string) {
    super(code)
    this.code = code
  }
}

function requireTask(id: string): BoardTaskCard {
  const task = tableTasks().find((candidate) => candidate.id === id)
  if (!task) throw new EngineError('not_found')
  return task
}

function requireVersion(task: BoardTaskCard, expected: number | undefined): void {
  if (expected !== undefined && expected !== task.version) throw new EngineError('version_conflict')
}

function liveExecutionId(task: BoardTaskCard): string | null {
  return task.live?.runId ?? null
}

/** `POST /board-tasks/{id}/start`: the task runs now (a prepared task). */
export function start(id: string, version?: number): BoardTaskVerbResult {
  const task = requireTask(id)
  requireVersion(task, version)
  if (task.locked) throw new EngineError('task_locked')
  if (!task.briefReady) throw new EngineError('brief_incomplete')
  if (task.status !== 'todo' && task.status !== 'draft') throw new EngineError('invalid_transition')
  updateTask(id, (draft) => {
    draft.status = 'in_progress'
    draft.statusReason = null
    draft.pendingRequestTitle = null
    draft.locked = true
    draft.workLocked = true
    draft.workLockReason = 'running'
    draft.live = { phase: 'running', runId: `run-${id}-${nowMs().toString(36)}`, startedAtMs: nowMs(), runningSessions: 1, waitingSessions: 0 }
    draft.progress = null
    draft.resultPreview = null
    draft.ownerDecision = null
    draft.statusChangedAtMs = nowMs()
  })
  const current = tableTasks().find((candidate) => candidate.id === id)
  return { taskId: id, status: current?.status ?? 'in_progress', statusReason: null, currentExecutionId: liveExecutionId(current ?? task) }
}

/** `POST /board-tasks/{id}/unschedule`: the task leaves its scheduled slot. */
export function unschedule(id: string, version?: number): BoardTaskVerbResult {
  const task = requireTask(id)
  requireVersion(task, version)
  if (task.status !== 'scheduled') throw new EngineError('invalid_transition')
  updateTask(id, (draft) => {
    draft.status = 'todo'
    draft.statusReason = null
    draft.scheduledForMs = null
    draft.statusChangedAtMs = nowMs()
  })
  return { taskId: id, status: 'todo', statusReason: null, currentExecutionId: null }
}

/** `POST /board-tasks/{id}/schedule`: the task waits for its hour. */
export function schedule(id: string, scheduledForMs: number, version?: number): BoardTaskVerbResult {
  const task = requireTask(id)
  requireVersion(task, version)
  if (task.status !== 'todo') throw new EngineError('invalid_transition')
  updateTask(id, (draft) => {
    draft.status = 'scheduled'
    draft.statusReason = null
    draft.scheduledForMs = scheduledForMs
    draft.statusChangedAtMs = nowMs()
  })
  return { taskId: id, status: 'scheduled', statusReason: null, currentExecutionId: null }
}

/** `POST /board-tasks/{id}/retry`: the task runs again from its verdict. */
export function retry(id: string, version?: number): BoardTaskVerbResult {
  const task = requireTask(id)
  requireVersion(task, version)
  if (task.status !== 'cancelled' && task.status !== 'done') throw new EngineError('invalid_transition')
  updateTask(id, (draft) => {
    draft.status = 'todo'
    draft.statusReason = null
    draft.ownerDecision = null
    draft.live = null
    draft.progress = null
    draft.resultPreview = null
    draft.workLockReason = null
    draft.workLocked = false
    draft.locked = false
    draft.statusChangedAtMs = nowMs()
  })
  return { taskId: id, status: 'todo', statusReason: null, currentExecutionId: null }
}

/** `POST /board-tasks/{id}/rerun`: the task runs again from its current brief. */
export function rerun(id: string, version?: number): BoardTaskVerbResult {
  return retry(id, version)
}

/** `POST /board-tasks/{id}/backlog`: the task parks (its progress stays). */
export function backlog(id: string, version?: number): BoardTaskVerbResult {
  const task = requireTask(id)
  requireVersion(task, version)
  if (task.status === 'draft') throw new EngineError('invalid_transition')
  updateTask(id, (draft) => {
    draft.status = 'draft'
    draft.statusReason = null
    draft.pendingRequestTitle = null
    draft.locked = false
    draft.workLocked = false
    draft.workLockReason = null
    draft.live = null
    draft.statusChangedAtMs = nowMs()
  })
  return { taskId: id, status: 'draft', statusReason: null, currentExecutionId: null }
}

/** `POST /board-tasks/{id}/cancel`: the task stops where it stands. */
export function cancel(id: string, version?: number): BoardTaskVerbResult {
  const task = requireTask(id)
  requireVersion(task, version)
  if (task.status === 'cancelled') throw new EngineError('invalid_transition')
  updateTask(id, (draft) => {
    draft.status = 'cancelled'
    draft.statusReason = null
    draft.pendingRequestTitle = null
    draft.locked = false
    draft.workLockReason = null
    draft.live = null
    draft.statusChangedAtMs = nowMs()
  })
  return { taskId: id, status: 'cancelled', statusReason: null, currentExecutionId: null }
}

/** `POST /board-tasks/{id}/accept`: the owner's verdict (§9.6) — the note stays as the task's standing direction. */
export function accept(id: string, _note?: string | null, version?: number): BoardTaskVerbResult {
  const task = requireTask(id)
  requireVersion(task, version)
  if (task.status !== 'done') throw new EngineError('invalid_transition')
  updateTask(id, (draft) => {
    draft.ownerDecision = { kind: 'accepted', atMs: nowMs(), note: _note ?? null }
    draft.statusReason = null
  })
  return { taskId: id, status: 'done', statusReason: null, currentExecutionId: liveExecutionId(task) }
}

/** `POST /board-tasks/{id}/position`: the neighbours the drop named become the card's rank. */
export function move(taskId: string, beforeId: string | null, afterId: string | null, provisionalOrder: number): BoardTaskCard {
  const task = requireTask(taskId)
  const column = tableTasks()
    .filter((candidate) => candidate.boardId === task.boardId && candidate.id !== taskId)
    .sort((a, b) => a.sortOrder - b.sortOrder)
  const rest = column.filter((candidate) => candidate.id !== beforeId && candidate.id !== afterId)
  const before = beforeId ? column.find((candidate) => candidate.id === beforeId) : undefined
  const after = afterId ? column.find((candidate) => candidate.id === afterId) : undefined
  let order = provisionalOrder
  if (before && after) order = (before.sortOrder + after.sortOrder) / 2
  else if (before) order = before.sortOrder + 1
  else if (after) order = after.sortOrder - 1
  updateTask(taskId, (draft) => {
    draft.sortOrder = Number.isFinite(order) ? order : 0
    draft.statusChangedAtMs = nowMs()
  })
  void rest
  const current = tableTasks().find((candidate) => candidate.id === taskId)
  return current ? snapshotTask(current) : task
}

