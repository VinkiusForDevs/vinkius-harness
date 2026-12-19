/**
 * Boards wire contract (spec Appendix C.1/C.2): the camelCase JSON shapes,
 * epoch-ms timestamps and closed lists the board views read from the API.
 * Only the run/plan/subtask projections the shell's read path does not read
 * yet are left out.
 */

export const BOARD_TASK_STATUSES = [
  'draft',
  'scheduled',
  'todo',
  'in_progress',
  'waiting_for_you',
  'done',
  'cancelled',
] as const
export type BoardTaskStatus = (typeof BOARD_TASK_STATUSES)[number]

export const BOARD_TASK_STATUS_REASONS = [
  'plan_approval',
  'input_requested',
  'connector_auth',
  'approval_required',
  'credits_exhausted',
  'needs_decision',
  'queued_capacity',
  'queued_dependencies',
] as const
export type BoardTaskStatusReason = (typeof BOARD_TASK_STATUS_REASONS)[number]

export const BOARD_TASK_PRIORITIES = ['critical', 'high', 'normal', 'low'] as const
export type BoardTaskPriority = (typeof BOARD_TASK_PRIORITIES)[number]

/** A manual transition the task offers (spec §5.3); the run service stays the authority on each verb. */
export const BOARD_TASK_ACTIONS = ['start', 'schedule', 'unschedule', 'approvePlan', 'retry', 'cancel', 'rerun', 'reopen', 'backlog', 'accept', 'edit', 'duplicate', 'delete'] as const
export type BoardTaskAction = (typeof BOARD_TASK_ACTIONS)[number]

/**
 * The board's columns: a view over task statuses (flow contract §1). Statuses
 * never change; `backlog` lists drafts and `todo` lists ready and scheduled tasks.
 */
export const BOARD_COLUMNS = ['backlog', 'todo', 'in_progress', 'waiting_for_you', 'done'] as const
export type BoardColumn = (typeof BOARD_COLUMNS)[number]

/** The statuses each column (and the Cancelled column, always last) lists: the one column/status mapping. */
export const BOARD_COLUMN_STATUSES: Record<BoardColumn | 'cancelled', readonly BoardTaskStatus[]> = {
  backlog: ['draft'],
  todo: ['todo', 'scheduled'],
  in_progress: ['in_progress'],
  waiting_for_you: ['waiting_for_you'],
  done: ['done'],
  cancelled: ['cancelled'],
}

export interface AcceptanceCriterion {
  id: string
  statement: string
}

export const OWNER_DECISION_KINDS = ['accepted', 'rejected'] as const
export type OwnerDecisionKind = (typeof OWNER_DECISION_KINDS)[number]

export interface BoardTaskOwnerDecision {
  kind: OwnerDecisionKind
  atMs: number
  /** The owner's own words: the note they accepted with, or the reason they sent it back (null when none). */
  note: string | null
}

export interface BoardCounts {
  draft: number
  scheduled: number
  todo: number
  inProgress: number
  waitingForYou: number
  done: number
  cancelled: number
}

export interface BoardRecord {
  id: string
  spaceId: string
  key: string
  name: string
  description: string
  sortOrder: number
  archivedAtMs: number | null
  pinned: boolean
  counts: BoardCounts
  lastActivityAtMs: number | null
  createdAtMs: number
  updatedAtMs: number
}

export interface CreateBoardInput {
  name: string
  key: string
  spaceId: string
  description?: string
}

export interface UpdateBoardInput {
  name?: string
  description?: string
  sortOrder?: number
}

export interface BoardTaskProgress {
  done: number
  total: number
}

/** What a task is doing right now (live contract §1); null when nothing is live. */
export interface BoardTaskLive {
  phase: 'planning' | 'awaiting_approval' | 'scheduled' | 'queued' | 'running' | 'verifying' | 'cancelling'
  runId: string | null
  startedAtMs: number
  runningSessions: number
  waitingSessions: number
}

export interface BoardTaskCard {
  id: string
  boardId: string
  number: number
  /** `${board.key}-${number}` */
  identifier: string
  title: string
  status: BoardTaskStatus
  statusReason: BoardTaskStatusReason | null
  /** The title of the oldest request a Session of the task is waiting on ("Connect Crunchbase"); null when none waits. */
  pendingRequestTitle: string | null
  priority: BoardTaskPriority
  sortOrder: number
  dueAtMs: number | null
  scheduledForMs: number | null
  /** [] by default: agents are optional. */
  agentIds: string[]
  /** null when the current execution has no subtasks. */
  progress: BoardTaskProgress | null
  /** The primary accepted root deliverable's one-liner; Done only. */
  resultPreview: string | null
  /** The owner's latest verdict on this task's delivery; null when none (§9.6). */
  ownerDecision: BoardTaskOwnerDecision | null
  /** The live current execution; null when Vinkius is not working on the task. */
  live: BoardTaskLive | null
  /** Vinkius is working on the task: only priority and due date may change (live contract §1). */
  locked: boolean
  /** The task's WORK can no longer change: it is running, or it has run once (editor contract §1). */
  workLocked: boolean
  /** Why the work is locked; null while it is not. */
  workLockReason: 'running' | 'ran' | null
  /** Until the brief is ready the engine offers no run, and the board asks for the brief instead. */
  briefReady: boolean
  statusChangedAtMs: number
  createdAtMs: number
  updatedAtMs: number
  version: number
}

/** The task's detail: the card plus the work it describes (read projection). */
export interface BoardTaskDetail extends BoardTaskCard {
  description: string
  acceptanceCriteria: AcceptanceCriterion[]
  board: { id: string; key: string; name: string; spaceId: string }
}

export interface CursorPage<T> {
  data: T[]
  nextCursor: string | null
  prevCursor: string | null
}

/* Request bodies (Appendix C.3 / C.4) */

export interface CreateBoardTaskInput {
  title: string
  description?: string
  priority?: BoardTaskPriority
  dueAtMs?: number | null
  acceptanceCriteria?: AcceptanceCriterion[]
  agentIds?: string[]
}

export interface BoardTaskPositionInput {
  beforeId?: string | null
  afterId?: string | null
}

/** Each run verb's answer (C.4). Verbs never return the read projection: the client re-reads the task. */
export interface BoardTaskVerbResult {
  taskId: string
  status: BoardTaskStatus
  statusReason: BoardTaskStatusReason | null
  /** The id of the execution the verb started, when one. */
  currentExecutionId: string | null
}

/* Shell-counted statusReason queue copy */

export type BoardColumnStateStatus = 'idle' | 'loading' | 'ready' | 'error'

/**
 * The field bounds of a board plan: the API's own for a task's definition;
 * the goal bounds are the composer's field checks.
 */
export const BOARD_PLAN_LIMITS = {
  /** The goal: the owner's own words, as long as a task's brief. */
  goalMin: 20,
  goalMax: 8_000,
  titleMin: 3,
  titleMax: 160,
  briefMin: 20,
  briefMax: 8_000,
  summaryMax: 2_000,
} as const