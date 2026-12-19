/**
 * Task verbs for the UI: each answer is an `ActionResult`; failures surface
 * as the engine's error code mapped to copy (`boards.error.*`), never as a
 * stack.
 */

import { EngineError, start as engineStart, unschedule as engineUnschedule, schedule as engineSchedule, retry as engineRetry, rerun as engineRerun, backlog as engineBacklog, cancel as engineCancel, accept as engineAccept, move as engineMove } from '../mock/task-engine.mock'
import type { BoardTaskCard, BoardTaskVerbResult } from '../contracts'
import { useBoardViewStore } from './column-store'
import { useBoardsStore } from './boards-store'

/** The verb's answer: the value, or the engine's error keyed for copy. */
export type ActionResult<T> = { ok: true; value: T } | { ok: false; errorKey: string }

const ERROR_KEYS: Record<string, string> = {
  task_locked: 'boards.error.taskLocked',
  invalid_transition: 'boards.error.invalidTransition',
  version_conflict: 'boards.error.versionConflict',
  not_found: 'boards.error.notFound',
  brief_incomplete: 'boards.error.briefIncomplete',
  board_has_active_tasks: 'boards.error.boardHasActiveTasks',
  key_taken: 'boards.error.keyTaken',
  space_mismatch: 'boards.error.spaceMismatch',
  task_not_draft: 'boards.error.taskNotDraft',
  validation_failed: 'boards.error.validationFailed',
  plan_blocked: 'boards.error.planBlocked',
  capacity: 'boards.error.capacity',
  forbidden: 'boards.error.forbidden',
  task_ran: 'boards.error.taskRan',
}

function actionError(error: unknown): ActionResult<never> {
  const code = error instanceof EngineError ? error.code : 'generic'
  return { ok: false, errorKey: ERROR_KEYS[code] ?? 'boards.error.generic' }
}

/** Mark the verb in flight so the card spins and cannot be dragged again. */
function pending(taskId: string, pending: boolean): void {
  useBoardViewStore.getState().setPending(taskId, pending)
}

/** Re-read the board list after a mutation touched a board (counts, activity). */
async function refreshBoards(): Promise<void> {
  await useBoardsStore.getState().load()
}

export const taskActions = {
  start: async (taskId: string, version?: number): Promise<ActionResult<BoardTaskVerbResult>> => {
    pending(taskId, true)
    try {
      const value = engineStart(taskId, version)
      await refreshBoards()
      return { ok: true, value }
    } catch (error) {
      return actionError(error)
    } finally {
      pending(taskId, false)
    }
  },
  unschedule: async (taskId: string, version?: number): Promise<ActionResult<BoardTaskVerbResult>> => {
    pending(taskId, true)
    try {
      const value = engineUnschedule(taskId, version)
      await refreshBoards()
      return { ok: true, value }
    } catch (error) {
      return actionError(error)
    } finally {
      pending(taskId, false)
    }
  },
  schedule: async (taskId: string, scheduledForMs: number, version?: number): Promise<ActionResult<BoardTaskVerbResult>> => {
    pending(taskId, true)
    try {
      const value = engineSchedule(taskId, scheduledForMs, version)
      await refreshBoards()
      return { ok: true, value }
    } catch (error) {
      return actionError(error)
    } finally {
      pending(taskId, false)
    }
  },
  retry: async (taskId: string, version?: number): Promise<ActionResult<BoardTaskVerbResult>> => {
    pending(taskId, true)
    try {
      const value = engineRetry(taskId, version)
      await refreshBoards()
      return { ok: true, value }
    } catch (error) {
      return actionError(error)
    } finally {
      pending(taskId, false)
    }
  },
  rerun: async (taskId: string, version?: number): Promise<ActionResult<BoardTaskVerbResult>> => {
    pending(taskId, true)
    try {
      const value = engineRerun(taskId, version)
      await refreshBoards()
      return { ok: true, value }
    } catch (error) {
      return actionError(error)
    } finally {
      pending(taskId, false)
    }
  },
  backlog: async (taskId: string, version?: number): Promise<ActionResult<BoardTaskVerbResult>> => {
    pending(taskId, true)
    try {
      const value = engineBacklog(taskId, version)
      await refreshBoards()
      return { ok: true, value }
    } catch (error) {
      return actionError(error)
    } finally {
      pending(taskId, false)
    }
  },
  cancel: async (taskId: string, version?: number): Promise<ActionResult<BoardTaskVerbResult>> => {
    pending(taskId, true)
    try {
      const value = engineCancel(taskId, version)
      await refreshBoards()
      return { ok: true, value }
    } catch (error) {
      return actionError(error)
    } finally {
      pending(taskId, false)
    }
  },
  accept: async (taskId: string, note?: string | null, version?: number): Promise<ActionResult<BoardTaskVerbResult>> => {
    pending(taskId, true)
    try {
      const value = engineAccept(taskId, note, version)
      await refreshBoards()
      return { ok: true, value }
    } catch (error) {
      return actionError(error)
    } finally {
      pending(taskId, false)
    }
  },
  move: async (taskId: string, neighbours: { beforeId: string | null; afterId: string | null }, provisionalOrder: number): Promise<ActionResult<BoardTaskCard>> => {
    pending(taskId, true)
    try {
      const value = engineMove(taskId, neighbours.beforeId, neighbours.afterId, provisionalOrder)
      await refreshBoards()
      return { ok: true, value }
    } catch (error) {
      return actionError(error)
    } finally {
      pending(taskId, false)
    }
  },
}

