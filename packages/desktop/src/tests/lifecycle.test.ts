/**
 * Lifecycle rules (spec §5): statuses map to columns, drops map to the one
 * transition a card's status gives it, and the reorder helpers name the
 * neighbours the engine needs. Pure functions — no table, no store.
 */

import { describe, expect, it } from 'vitest'
import {
  AGENT_OWNED_COLUMNS,
  BOARD_VIEW_COLUMNS,
  columnCount,
  columnOf,
  dropIntent,
  dropNeedsCredits,
  provisionalSortOrder,
  reorderNeighbours,
  suggestBoardKey,
} from '../features/boards/lib/lifecycle'

describe('columnOf', () => {
  it('maps a scheduled task to the todo column', () => {
    expect(columnOf('scheduled')).toBe('todo')
    expect(columnOf('todo')).toBe('todo')
  })

  it('maps a draft to the backlog', () => {
    expect(columnOf('draft')).toBe('backlog')
  })

  it('keeps cancelled its own last column', () => {
    expect(columnOf('cancelled')).toBe('cancelled')
    expect(BOARD_VIEW_COLUMNS.at(-1)).toBe('cancelled')
  })
})

describe('columnCount', () => {
  it('sums the statuses a column lists (To do counts ready and scheduled alike)', () => {
    const counts = { draft: 2, scheduled: 1, todo: 3, inProgress: 1, waitingForYou: 1, done: 2, cancelled: 1 }
    expect(columnCount(counts, 'todo')).toBe(4)
    expect(columnCount(counts, 'backlog')).toBe(2)
    expect(columnCount(counts, 'done')).toBe(2)
  })
})

describe('dropIntent', () => {
  it('reorders inside the card\'s own column', () => {
    expect(dropIntent('todo', 'todo')).toEqual({ kind: 'reorder' })
    expect(dropIntent('scheduled', 'todo')).toEqual({ kind: 'reorder' })
  })

  it('refuses agent-owned columns before any verb', () => {
    expect(AGENT_OWNED_COLUMNS.has('in_progress')).toBe(true)
    expect(dropIntent('draft', 'in_progress')).toEqual({ kind: 'refused', reason: 'agentOwned' })
    expect(dropIntent('todo', 'waiting_for_you')).toEqual({ kind: 'refused', reason: 'agentOwned' })
    expect(dropIntent('done', 'done')).toEqual({ kind: 'reorder' })
  })

  it('runs a draft dropped into the queue', () => {
    expect(dropIntent('draft', 'todo')).toEqual({ kind: 'verb', verb: 'start' })
  })

  it('reruns a finished task dropped into the queue', () => {
    expect(dropIntent('done', 'todo')).toEqual({ kind: 'verb', verb: 'rerun' })
    expect(dropIntent('cancelled', 'todo')).toEqual({ kind: 'verb', verb: 'rerun' })
  })

  it('unschedules a scheduled card back to the backlog', () => {
    expect(dropIntent('scheduled', 'backlog')).toEqual({ kind: 'verb', verb: 'unschedule' })
  })

  it('takes in-progress and finished cards back to the backlog', () => {
    expect(dropIntent('in_progress', 'backlog')).toEqual({ kind: 'verb', verb: 'backlog' })
    expect(dropIntent('todo', 'backlog')).toEqual({ kind: 'verb', verb: 'backlog' })
    expect(dropIntent('waiting_for_you', 'backlog')).toEqual({ kind: 'verb', verb: 'backlog' })
  })

  it('refuses the queue into an agent-owned lane before any verb', () => {
    // `done` is agent-owned: the refusal happens before the rerun rule could fire.
    expect(dropIntent('todo', 'done')).toEqual({ kind: 'refused', reason: 'agentOwned' })
    expect(dropIntent('scheduled', 'done')).toEqual({ kind: 'refused', reason: 'agentOwned' })
  })
})

describe('dropNeedsCredits', () => {
  it('marks Run now and Run again as credit spenders', () => {
    expect(dropNeedsCredits({ kind: 'verb', verb: 'start' })).toBe(true)
    expect(dropNeedsCredits({ kind: 'verb', verb: 'rerun' })).toBe(true)
    expect(dropNeedsCredits({ kind: 'verb', verb: 'backlog' })).toBe(false)
    expect(dropNeedsCredits({ kind: 'reorder' })).toBe(false)
  })
})

describe('reorderNeighbours', () => {
  const column = [{ id: 'a' }, { id: 'b' }, { id: 'c' }]

  it('names the cards above and below the moved slot', () => {
    // Rest = the column without the moved card: a moved to slot 1 lands between b and c.
    expect(reorderNeighbours(column, 'a', 1)).toEqual({ beforeId: 'b', afterId: 'c' })
    expect(reorderNeighbours(column, 'b', 0)).toEqual({ beforeId: null, afterId: 'a' })
    expect(reorderNeighbours(column, 'c', 2)).toEqual({ beforeId: 'b', afterId: null })
  })

  it('clamps an out-of-range slot', () => {
    expect(reorderNeighbours(column, 'b', 99)).toEqual({ beforeId: 'c', afterId: null })
    expect(reorderNeighbours(column, 'b', -5)).toEqual({ beforeId: null, afterId: 'a' })
  })
})

describe('provisionalSortOrder', () => {
  const column = [
    { id: 'a', sortOrder: 10 },
    { id: 'b', sortOrder: 20 },
    { id: 'c', sortOrder: 30 },
  ]

  it('takes the midpoint between both neighbours', () => {
    expect(provisionalSortOrder(column, { beforeId: 'b', afterId: 'c' })).toBe(25)
  })

  it('steps past the before neighbour (no after side)', () => {
    expect(provisionalSortOrder(column, { beforeId: 'a', afterId: null })).toBe(11)
  })

  it('falls back to the start or the end when a side is missing', () => {
    expect(provisionalSortOrder(column, { beforeId: 'c', afterId: null })).toBe(31)
    expect(provisionalSortOrder(column, { beforeId: null, afterId: 'a' })).toBe(9)
    expect(provisionalSortOrder(column, { beforeId: null, afterId: null })).toBe(0)
  })
})

describe('suggestBoardKey', () => {
  it('takes the leading letter of a multi-word name', () => {
    expect(suggestBoardKey('Harness Board')).toBe('HB')
  })

  it('keeps the first letters of a single word', () => {
    expect(suggestBoardKey('Lab')).toBe('LAB')
  })

  it('pads a single-letter result so the pattern holds', () => {
    expect(suggestBoardKey('A')).toBe('AX')
  })
})