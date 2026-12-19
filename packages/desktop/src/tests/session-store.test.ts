import { beforeEach, describe, expect, it } from 'vitest'
import { useSessionStore } from '../features/session/session-store'
import { SESSIONS, SPACES } from '../mocks/seed'

describe('session store', () => {
  beforeEach(() => {
    useSessionStore.setState({ sessions: [...SESSIONS], activeSessionId: null })
  })

  it('seeds from the mock catalog without a backend', () => {
    const state = useSessionStore.getState()
    expect(state.spaces).toBe(SPACES)
    expect(state.sessions).toHaveLength(SESSIONS.length)
    expect(state.activeSpaceId).toBe(SPACES[0]?.id)
  })

  it('creates a session id from crypto.randomUUID', () => {
    const id = useSessionStore.getState().startSession('space-shell')
    expect(id).toMatch(/^sess-[0-9a-f]{8}$/)
    expect(useSessionStore.getState().activeSessionId).toBe(id)
    expect(useSessionStore.getState().sessions[0]?.title).toBe('New session')
  })

  it('prepends new sessions and keeps the seeded ones', () => {
    const before = useSessionStore.getState().sessions.length
    const id = useSessionStore.getState().startSession('space-lab')
    const state = useSessionStore.getState()
    expect(state.sessions).toHaveLength(before + 1)
    expect(state.activeSessionId).toBe(id)
    expect(state.sessions[0]?.id).toBe(id)
  })

  it('renames only the target session', () => {
    const first = SESSIONS[0]
    expect(first, 'seed must carry sess-001').toBeDefined()
    if (!first) return
    useSessionStore.getState().renameSession(first.id, 'Renomeada')
    const renamed = useSessionStore.getState().sessions.find((s) => s.id === first.id)
    expect(renamed?.title).toBe('Renomeada')
    for (const session of SESSIONS.slice(1)) {
      const untouched = useSessionStore.getState().sessions.find((s) => s.id === session.id)
      expect(untouched?.title, session.title).toBe(session.title)
    }
  })
})