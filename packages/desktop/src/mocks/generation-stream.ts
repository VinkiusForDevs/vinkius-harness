/**
 * Mock gap for live model streaming. Produces deterministic frames from a
 * prompt so the shell exercises the real streaming contract (status → delta
 * chunks → done) without a backend. When the live seam lands, replace this
 * module with the real client exposing the same shape.
 */

export type GenerationFrame =
  | { kind: 'status'; label: string }
  | { kind: 'delta'; text: string }
  | { kind: 'done' }

const CHUNK_CHARS = 4
const TICK_MS = 60

const CANNED: string[] = [
  'Routed. The shell loads the chat surface with the session router: each message enters through the composer, the response emits text chunks available in frames, and the record resolves when the stream ends.',
  'Canvas under inspection — each step (plan, tool, subagent) becomes a line in the activity tracer, with state and duration.',
  'Harness storage: uses the "vinkius:" namespace for workspace preferences, with the persisted theme-store in localStorage.',
  'Board: backlog, in-progress and done columns, with dependencies tracked per task.',
]

export function buildResponseChunks(prompt: string): string[] {
  let hash = 0
  for (let index = 0; index < prompt.length; index += 1) {
    hash = (hash * 31 + prompt.charCodeAt(index)) | 0
  }
  const canned = CANNED[Math.abs(hash) % CANNED.length]
  const chunks: string[] = []
  for (let start = 0; start < canned.length; start += CHUNK_CHARS) {
    chunks.push(canned.slice(start, start + CHUNK_CHARS))
  }
  return chunks
}

export interface GenerationHandle {
  cancel(): void
}

export function generateResponse(
  prompt: string,
  onFrame: (frame: GenerationFrame) => void,
): GenerationHandle {
  const chunks = buildResponseChunks(prompt)
  let cursor = 0
  let cancelled = false

  const timer = setInterval(() => {
    if (cancelled) {
      clearInterval(timer)
      return
    }
    if (cursor === 0) {
      onFrame({ kind: 'status', label: 'Thinking…' })
    }
    if (cursor < chunks.length) {
      onFrame({ kind: 'delta', text: chunks[cursor] })
      cursor += 1
      return
    }
    clearInterval(timer)
    onFrame({ kind: 'status', label: 'Done' })
    onFrame({ kind: 'done' })
  }, TICK_MS)

  return {
    cancel() {
      cancelled = true
      clearInterval(timer)
      onFrame({ kind: 'done' })
    },
  }
}