/**
 * The mock reads (`boards-api.mock.ts`): same shapes the live API answers —
 * pinned-first keyset board list, keyset column pages, task detail projection
 * — served from the in-memory table.
 */

import { describe, expect, it } from 'vitest'
import { boardColumn, createBoardTask, getTask, list, show } from '../features/boards/mock/boards-api.mock'

describe('list', () => {
  it('lists active boards pinned first, with counts recomputed from the table', async () => {
    const page = await list()
    expect(page.data.map((board) => board.id)).toEqual(['board-harness', 'board-lab', 'board-archive'])
    expect(page.nextCursor).toBeNull()
    const harness = page.data[0]
    expect(harness.pinned).toBe(true)
    expect(harness.counts).toMatchObject({ draft: 1, todo: 1, inProgress: 1, waitingForYou: 1, done: 0 })
  })

  it('answers the archived list separately (the seed has none)', async () => {
    expect((await list({ archived: true })).data).toEqual([])
  })
})

describe('show', () => {
  it('finds a board by id and by key', async () => {
    expect((await show('board-harness'))?.key).toBe('HAR')
    expect((await show('LAB'))?.id).toBe('board-lab')
    expect(await show('nope')).toBeNull()
  })
})

describe('boardColumn', () => {
  it('pages one keyset page of a column (Requests before Wait on folder pick)', async () => {
    // The seeded todo column holds one card; the backlog two (drafts) once this file creates one below.
    const todo = await boardColumn('board-harness', 'todo')
    expect(todo.data.map((card) => card.identifier)).toEqual(['HAR-1'])
    expect(todo.nextCursor).toBeNull()
  })

  it('walks the backlog by keyset cursor when the column outgrows one page', async () => {
    const created = await createBoardTask('board-harness', 'Extra draft')
    expect(created.status).toBe('draft')
    const firstPage = await boardColumn('board-harness', 'backlog', null, 1)
    expect(firstPage.data).toHaveLength(1)
    expect(firstPage.nextCursor).toBe('1')
    const secondPage = await boardColumn('board-harness', 'backlog', firstPage.nextCursor!, 1)
    expect(secondPage.data).toHaveLength(1)
    expect(secondPage.nextCursor).toBeNull()
    expect(new Set([...firstPage.data, ...secondPage.data].map((card) => card.id)).size).toBe(2)
  })
})

describe('getTask', () => {
  it('answers the detail projection: description, criteria and the board it rides', async () => {
    const detail = await getTask('HAR-1')
    expect(detail?.title).toBe('Wire the session store')
    expect(detail?.description.length).toBeGreaterThan(0)
    expect(detail?.acceptanceCriteria.length).toBeGreaterThan(0)
    expect(detail?.board).toMatchObject({ id: 'board-harness', key: 'HAR' })
    expect(await getTask('NOPE')).toBeNull()
  })
})

describe('createBoardTask', () => {
  it('opens a draft with the board key as its identifier and refuses an unknown board', async () => {
    const card = await createBoardTask('board-archive', 'Fresh')
    expect(card.identifier).toBe('ARC-2')
    expect(card.status).toBe('draft')
    expect(card.version).toBe(1)
    await expect(createBoardTask('nope', 'x')).rejects.toThrow('board_not_found')
  })
})