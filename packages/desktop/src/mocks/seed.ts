/**
 * Deterministic demo seed for the shell (mock-first, no backend).
 * Stable ids make history replay reproducible; when live transport
 * lands, this module is replaced by the real clients.
 */

export interface Space {
  id: string
  name: string
  color: string
}

export type SessionStatus = 'idle' | 'running' | 'done'

export interface SessionMeta {
  id: string
  title: string
  spaceId: string
  status: SessionStatus
  createdAt: string
}

export interface SeedMessage {
  id: string
  role: 'user' | 'assistant'
  text: string
}

/* The colors follow the shared space palette (`lib/space-colors`): the
   header's folder and the sidebar dots resolve through `resolveSpaceColor`
   — a color outside the palette resolves to no color. */
export const SPACES: Space[] = [
  { id: 'space-shell', name: 'Shell', color: '#3b82f6' },
  { id: 'space-lab', name: 'Lab', color: '#22c55e' },
  { id: 'space-archive', name: 'Archive', color: '#f59e0b' },
]

export const SESSIONS: SessionMeta[] = [
  { id: 'sess-001', title: 'Review the app router', spaceId: 'space-shell', status: 'done', createdAt: '2026-12-15T09:12:00Z' },
  { id: 'sess-002', title: 'Canvas: the activity tracer', spaceId: 'space-shell', status: 'idle', createdAt: '2026-12-16T14:03:00Z' },
  { id: 'sess-003', title: 'Shell storage tests', spaceId: 'space-shell', status: 'done', createdAt: '2026-12-17T11:45:00Z' },
  { id: 'sess-004', title: 'Boards: the dependency map', spaceId: 'space-lab', status: 'running', createdAt: '2026-12-17T16:20:00Z' },
  { id: 'sess-005', title: 'Onboarding draft', spaceId: 'space-lab', status: 'idle', createdAt: '2026-12-18T08:30:00Z' },
  { id: 'sess-006', title: 'Archive old sessions', spaceId: 'space-archive', status: 'done', createdAt: '2026-12-10T18:15:00Z' },
]

export const HISTORY: Record<string, SeedMessage[]> = {
  'sess-001': [
    { id: 'm-1', role: 'user', text: 'Did you review the app router? I need a summary of the routes.' },
    { id: 'm-2', role: 'assistant', text: 'Reviewed. The router covers five routes: /sessions, /boards, /tasks, /settings and /files. Each route resolves against the view registry before rendering.' },
  ],
  'sess-002': [
    { id: 'm-3', role: 'user', text: 'Show me the activity tracer of the canvas.' },
    { id: 'm-4', role: 'assistant', text: 'The panel sits to the right of the chat: each step (plan, tool, subagent) becomes a collapsible line with status, duration and result.' },
  ],
  'sess-004': [
    { id: 'm-5', role: 'user', text: 'Is the board dependency map ready?' },
    { id: 'm-6', role: 'assistant', text: 'Yes — the map renders dependencies between tasks as a graph with the critical paths highlighted.' },
  ],
}

export function sessionsOf(spaceId: string): SessionMeta[] {
  return SESSIONS.filter((session) => session.spaceId === spaceId)
}