/**
 * Task verbs for the UI: every answer is an ActionResult, failures surface as
 * the engine's error code mapped to copy, and the pending flag returns to
 * false even when the verb failed (the card stops spinning either way).
 */

import { describe, expect, it, beforeEach } from 'vitest'
import { taskActions } from '../features/boards/store/task-actions'
import { useBoardViewStore } from '../features/boards/store/column-store'

describe('taskActions', () => {
  beforeEach(() => {
    useBoardViewStore.setState({ pending: {} })
  })

  it('runs the engine and clears pending when it lands', async () => {
    const result = await taskActions.start('task-har-1')
    expect(result.ok).toBe(true)
    expect(useBoardViewStore.getState().pending['task-har-1']).toBe(false)
  })

  it('maps the engine error code to copy and still clears pending', async () => {
    // HAR-1 is in_progress after the first test: accepting it is not allowed.
    const result = await taskActions.accept('task-har-1')
    expect(result.ok).toBe(false)
    expect(result.ok === false && result.errorKey).toBe('boards.error.invalidTransition')
    expect(useBoardViewStore.getState().pending['task-har-1']).toBe(false)
  })

  it('maps the error for a card that does not exist', async () => {
    const result = await taskActions.start('task-nope')
    expect(result.ok).toBe(false)
    expect(result.ok === false && result.errorKey).toBe('boards.error.notFound')
  })
})