import { create } from 'zustand'
import { SESSIONS, SPACES, type SessionMeta, type Space } from '../../mocks/seed'

interface SessionStoreState {
  spaces: Space[]
  sessions: SessionMeta[]
  activeSpaceId: string | null
  activeSessionId: string | null
  selectSpace: (spaceId: string | null) => void
  selectSession: (sessionId: string | null) => void
  startSession: (spaceId: string) => string
  renameSession: (sessionId: string, title: string) => void
}

export const useSessionStore = create<SessionStoreState>((set) => ({
  spaces: SPACES,
  sessions: SESSIONS,
  activeSpaceId: SPACES[0]?.id ?? null,
  activeSessionId: null,
  selectSpace: (activeSpaceId) => set({ activeSpaceId }),
  selectSession: (activeSessionId) => set({ activeSessionId }),
  startSession: (spaceId) => {
    const id = `sess-${crypto.randomUUID().slice(0, 8)}`
    const meta: SessionMeta = {
      id,
      title: 'New session',
      spaceId,
      status: 'idle',
      createdAt: new Date().toISOString(),
    }
    set((state) => ({ sessions: [meta, ...state.sessions], activeSessionId: id }))
    return id
  },
  renameSession: (sessionId, title) =>
    set((state) => ({
      sessions: state.sessions.map((session) =>
        session.id === sessionId ? { ...session, title } : session,
      ),
    })),
}))