import type { TranslationKey } from '@vinkius/ui'
import type { Hue, Tone } from '@vinkius/ui/lib'
import {
  BOARD_COLUMNS,
  BOARD_COLUMN_STATUSES,
  type BoardColumn,
  type BoardCounts,
  type BoardTaskCard,
  type BoardTaskPriority,
  type BoardTaskStatusReason as Reason,
} from '../contracts'

/**
 * Board lifecycle as the UI sees it (spec §5). The run service derives each
 * status; this module only maps statuses to columns, copy and the user
 * actions §5.3 allows. It never decides a transition itself.
 */

/** A board column, or the `cancelled` column the board always shows last. */
export type BoardColumnKey = BoardColumn | 'cancelled'

/** Each column the board and the list show, in order: Cancelled is always there, always last. */
export const BOARD_VIEW_COLUMNS: readonly BoardColumnKey[] = [...BOARD_COLUMNS, 'cancelled']

/** Columns whose cards only agents move: a drop there is refused with an explanation. */
export const AGENT_OWNED_COLUMNS: ReadonlySet<BoardColumnKey> = new Set(['in_progress', 'waiting_for_you', 'done'])

/** Each lane wears one Vinking hue (board columns and list groups alike). */
export const COLUMN_HUE: Record<BoardColumnKey, Hue> = {
  backlog: 'natural',
  todo: 'blue',
  in_progress: 'purple',
  waiting_for_you: 'yellow',
  done: 'green',
  cancelled: 'red',
}

export const COLUMN_LABEL_KEYS: Record<BoardColumnKey, string> = {
  backlog: 'boards.column.backlog',
  todo: 'boards.column.todo',
  in_progress: 'boards.column.inProgress',
  waiting_for_you: 'boards.column.waitingForYou',
  done: 'boards.column.done',
  cancelled: 'boards.status.cancelled',
}

/** What an empty column says: its purpose, so an empty board still explains the flow. */
export const COLUMN_EMPTY_KEYS: Record<BoardColumnKey, string> = {
  backlog: 'boards.column.emptyBacklog',
  todo: 'boards.column.emptyTodo',
  in_progress: 'boards.column.emptyInProgress',
  waiting_for_you: 'boards.column.emptyWaiting',
  done: 'boards.column.emptyDone',
  cancelled: 'boards.column.emptyCancelled',
}

const STATUS_COLUMN = new Map<string, BoardColumnKey>(
  (Object.entries(BOARD_COLUMN_STATUSES) as [BoardColumnKey, readonly string[]][]).flatMap(
    ([column, statuses]) => statuses.map((status) => [status, column] as const),
  ),
)

/** The column a task status is listed in (a `scheduled` task lives in To do, a draft in Backlog). */
export function columnOf(status: string): BoardColumnKey {
  return STATUS_COLUMN.get(status) ?? 'backlog'
}

/** The per-status counts each column sums (To do lists ready and scheduled tasks). */
const COUNT_FIELDS: Record<BoardColumnKey, readonly (keyof BoardCounts)[]> = {
  backlog: ['draft'],
  todo: ['todo', 'scheduled'],
  in_progress: ['inProgress'],
  waiting_for_you: ['waitingForYou'],
  done: ['done'],
  cancelled: ['cancelled'],
}

/** A column's server count: the board's counts stay per status, a column sums its statuses. */
export function columnCount(counts: BoardCounts, column: BoardColumnKey): number {
  return COUNT_FIELDS[column].reduce((sum, field) => sum + counts[field], 0)
}

/** A draft reads "Backlog" everywhere; a scheduled task's pill reads "Scheduled". */
export const STATUS_LABEL_KEYS: Record<string, string> = {
  draft: 'boards.column.backlog',
  scheduled: 'boards.status.scheduled',
  todo: 'boards.column.todo',
  in_progress: 'boards.column.inProgress',
  waiting_for_you: 'boards.column.waitingForYou',
  done: 'boards.column.done',
  cancelled: 'boards.status.cancelled',
}

export const STATUS_TONES: Record<string, Tone> = {
  draft: 'neutral',
  scheduled: 'info',
  todo: 'neutral',
  in_progress: 'accent',
  waiting_for_you: 'warning',
  done: 'success',
  cancelled: 'neutral',
}

export const PRIORITY_LABEL_KEYS: Record<BoardTaskPriority, string> = {
  critical: 'boards.priority.critical',
  high: 'boards.priority.high',
  normal: 'boards.priority.normal',
  low: 'boards.priority.low',
}

export const REASON_TONES: Record<Reason, Tone> = {
  plan_approval: 'info',
  input_requested: 'warning',
  connector_auth: 'warning',
  approval_required: 'warning',
  credits_exhausted: 'danger',
  needs_decision: 'danger',
  queued_capacity: 'neutral',
  queued_dependencies: 'neutral',
}

const REASON_LABEL_KEYS: Record<Reason, string> = {
  plan_approval: 'boards.reason.planApproval',
  input_requested: 'boards.reason.inputRequested',
  connector_auth: 'boards.reason.connectorAuth',
  approval_required: 'boards.reason.approvalRequired',
  credits_exhausted: 'boards.reason.creditsExhausted',
  needs_decision: 'boards.reason.needsDecision',
  queued_capacity: 'boards.reason.queuedCapacity',
  queued_dependencies: 'boards.reason.queuedDependencies',
}

/** The reasons a Session's request causes, phrased with what the request names ("Connect {name}"). */
const REASON_REQUEST_KEYS: Partial<Record<Reason, string>> = {
  connector_auth: 'boards.reason.connectorAuthNamed',
  input_requested: 'boards.reason.inputRequestedNamed',
  approval_required: 'boards.reason.approvalRequiredNamed',
}

/** The shell's translator shape: `t` from `useTranslation` (keyed by the locale union) is assignable to it. */
export type Translator = (key: TranslationKey, params?: Record<string, string | number>) => string

/** The reason's copy, naming the request's title when the reason comes from one. */
export function reasonLabel(t: Translator, reason: Reason, request?: string | null): string {
  const named = request?.trim() ? REASON_REQUEST_KEYS[reason] : undefined
  return named
    ? t(named as TranslationKey, { name: request!.trim() })
    : t(REASON_LABEL_KEYS[reason] as TranslationKey)
}

export const PRIORITY_TONES: Record<BoardTaskPriority, Tone> = {
  critical: 'danger',
  high: 'warning',
  normal: 'neutral',
  low: 'neutral',
}

/**
 * Actions that spend model credits: the UI disables them on plans without
 * credits (§6.9). The list of offered actions itself is computed server-side
 * (`BoardTaskDetail.actions`); this set only overlays the credit gate on them.
 */
export const CREDIT_GATED_ACTIONS: ReadonlySet<string> = new Set(['start', 'schedule', 'retry', 'rerun', 'reopen'])

export type DropVerb = 'start' | 'unschedule' | 'rerun' | 'backlog'

export type DropIntent =
  | { kind: 'reorder' }
  | { kind: 'verb'; verb: DropVerb }
  | { kind: 'refused'; reason: 'agentOwned' | 'notAllowed' }

/** The finished statuses: their cards go back to To do (Run again) or to the Backlog. */
const FINISHED: ReadonlySet<string> = new Set(['done', 'cancelled'])

/**
 * What dropping a card on a column means (flow contract §1), decided by the
 * CARD'S STATUS, since To do lists both ready and scheduled tasks. Inside its
 * own column a drop only reorders. To do is the queue: a draft dropped there
 * is Run now, a finished task is Run again, and each waits its turn there.
 * Backlog takes a task back. Columns that agents own refuse drops, so a
 * running task is never marked done by hand.
 */
export function dropIntent(status: string, to: BoardColumnKey): DropIntent {
  if (columnOf(status) === to) return { kind: 'reorder' }
  if (AGENT_OWNED_COLUMNS.has(to)) return { kind: 'refused', reason: 'agentOwned' }
  if (to === 'todo' && status === 'draft') return { kind: 'verb', verb: 'start' }
  if (to === 'todo' && FINISHED.has(status)) return { kind: 'verb', verb: 'rerun' }
  if (to === 'backlog' && status === 'scheduled') return { kind: 'verb', verb: 'unschedule' }
  if (to === 'backlog' && (status === 'in_progress' || status === 'todo' || status === 'waiting_for_you' || FINISHED.has(status))) return { kind: 'verb', verb: 'backlog' }
  return { kind: 'refused', reason: 'notAllowed' }
}

/** Whether a drop is a verb that spends credits (Run now, Run again). */
export function dropNeedsCredits(intent: DropIntent): boolean {
  return intent.kind === 'verb' && (intent.verb === 'start' || intent.verb === 'rerun')
}

/**
 * The neighbours a reorder sends (`PATCH /board-tasks/{id}/position`):
 * `beforeId` is the card that ends up right above the moved one, `afterId`
 * the card right below it. `index` is the target slot in the column without
 * the moved card.
 */
export function reorderNeighbours(
  column: readonly Pick<BoardTaskCard, 'id'>[],
  movedId: string,
  index: number,
): { beforeId: string | null; afterId: string | null } {
  const rest = column.filter((card) => card.id !== movedId)
  const slot = Math.max(0, Math.min(rest.length, index))
  return { beforeId: rest[slot - 1]?.id ?? null, afterId: rest[slot]?.id ?? null }
}

/** The local rank a reordered card takes until the server's answer lands. */
export function provisionalSortOrder(
  column: readonly Pick<BoardTaskCard, 'id' | 'sortOrder'>[],
  neighbours: { beforeId: string | null; afterId: string | null },
): number {
  const before = column.find((card) => card.id === neighbours.beforeId)?.sortOrder
  const after = column.find((card) => card.id === neighbours.afterId)?.sortOrder
  if (before !== undefined && after !== undefined) return (before + after) / 2
  if (before !== undefined) return before + 1
  if (after !== undefined) return after - 1
  return 0
}

/** The key a board suggests from its name: uppercase, 2 to 6 characters, a letter first. */
export function suggestBoardKey(name: string): string {
  const words = name
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toUpperCase()
    .split(/[^A-Z0-9]+/)
    .filter(Boolean)
  let key = words.length > 1 ? words.map((word) => word[0]).join('') : (words[0] ?? '').slice(0, 3)
  key = key.replace(/^[0-9]+/, '').slice(0, 6)
  if (key.length < 2) key = (words.join('').replace(/^[0-9]+/, '') + 'XX').slice(0, 2)
  return key
}

export const BOARD_KEY_PATTERN = /^[A-Z][A-Z0-9]{1,5}$/