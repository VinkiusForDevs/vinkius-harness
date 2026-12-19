/**
 * The mock engine: each transition is the engine's answer (BoardTaskVerbResult,
 * EngineError codes). The file mutates one seeded card at a time, so the order
 * below IS the statements: each test says what the card was before it runs.
 */

import { describe, expect, it } from 'vitest'
import { accept, backlog, cancel, move, retry, schedule, start, unschedule } from '../features/boards/mock/task-engine.mock'
import { EngineError } from '../features/boards/mock/task-engine.mock'
import { tableTasks, updateTask } from '../features/boards/mock/board-table'

const task = (id: string) => tableTasks().find((candidate) => candidate.id === id)!

function codeOf(error: unknown): string {
  return error instanceof EngineError ? error.code : String(error)
}

/** Runs a verb that must throw and returns its EngineError code. */
function refusal(fn: () => unknown): string {
  try {
    fn()
    return 'no-throw'
  } catch (error) {
    return codeOf(error)
  }
}

describe('start', () => {
  it('runs a prepared To do task: in_progress, locked, live run, version bumped', () => {
    const before = task('task-har-1').version
    const result = start('task-har-1')
    expect(result.status).toBe('in_progress')
    expect(result.currentExecutionId).toBeTruthy()
    const now = task('task-har-1')
    expect(now.status).toBe('in_progress')
    expect(now.locked).toBe(true)
    expect(now.workLockReason).toBe('running')
    expect(now.live?.phase).toBe('running')
    expect(now.version).toBe(before + 1)
  })

  it('refuses a card another worker locked', () => {
    expect(refusal(() => start('task-har-2'))).toBe('task_locked')
  })

  it('refuses a finished card', () => {
    expect(refusal(() => start('task-lab-2'))).toBe('invalid_transition')
  })

  it('refuses a stale version (the optimistic lock)', () => {
    expect(refusal(() => start('task-lab-1', 999))).toBe('version_conflict')
  })

  it('refuses a brief that is only a title', () => {
    updateTask('task-har-4', (draft) => { draft.briefReady = false })
    expect(refusal(() => start('task-har-4'))).toBe('brief_incomplete')
    updateTask('task-har-4', (draft) => { draft.briefReady = true })
  })
})

describe('schedule and unschedule', () => {
  it('parks a todo card and takes it back', () => {
    // The card is still the seeded todo one: the tests above touched other rows.
    expect(task('task-lab-1').status).toBe('todo')
    const scheduled = schedule('task-lab-1', 1234)
    expect(scheduled.status).toBe('scheduled')
    expect(task('task-lab-1').scheduledForMs).toBe(1234)
    const back = unschedule('task-lab-1')
    expect(back.status).toBe('todo')
    expect(task('task-lab-1').scheduledForMs).toBeNull()
  })

  it('refuses to unschedule what is not scheduled', () => {
    expect(refusal(() => unschedule('task-lab-2'))).toBe('invalid_transition')
  })
})

describe('retry, backlog, cancel, accept', () => {
  it('accepts a done task with the owner verdict', () => {
    const result = accept('task-lab-2')
    expect(result.status).toBe('done')
    expect(task('task-lab-2').ownerDecision).toMatchObject({ kind: 'accepted' })
  })

  it('runs a finished card again', () => {
    retry('task-arc-1')
    expect(task('task-arc-1').status).toBe('todo')
    expect(task('task-arc-1').ownerDecision).toBeNull()
    expect(refusal(() => retry('task-arc-1'))).toBe('invalid_transition')
  })

  it('parks a working card into the backlog', () => {
    backlog('task-har-1')
    expect(task('task-har-1').status).toBe('draft')
    expect(task('task-har-1').live).toBeNull()
    expect(refusal(() => backlog('task-har-4'))).toBe('invalid_transition')
  })

  it('cancels a queue card once', () => {
    cancel('task-har-4')
    expect(task('task-har-4').status).toBe('cancelled')
    expect(refusal(() => cancel('task-har-4'))).toBe('invalid_transition')
  })
})

describe('move', () => {
  it('places the card past its neighbour and bumps its version', () => {
    const before = task('task-lab-2').version
    const placed = move('task-lab-2', 'task-lab-1', null, 99)
    expect(placed.sortOrder).toBe(task('task-lab-1').sortOrder + 1)
    expect(task('task-lab-2').version).toBe(before + 1)
  })

  it('stacks the next card past the moved one', () => {
    const placed = move('task-lab-1', 'task-lab-2', null, 0)
    expect(placed.sortOrder).toBe(task('task-lab-2').sortOrder + 1)
  })
})