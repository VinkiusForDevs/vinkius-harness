import type { TranslationKey } from '@vinkius/ui'

/**
 * Each Boards failure is shown as i18n copy chosen from its classified code
 * (Appendix C.3/C.4). The transport's `message` is never rendered: the screen
 * only ever shows text from the locale files. The shell's transport answers
 * plain errors carrying a `code`, so the axios-only branch stays reachable
 * for the live transport.
 */

const CODE_KEYS: Record<string, TranslationKey> = {
  version_conflict: 'boards.error.versionConflict',
  board_has_active_tasks: 'boards.error.boardHasActiveTasks',
  task_not_draft: 'boards.error.taskNotDraft',
  space_mismatch: 'boards.error.spaceMismatch',
  key_taken: 'boards.error.keyTaken',
  not_found: 'boards.error.notFound',
  validation_failed: 'boards.error.validationFailed',
  task_locked: 'boards.error.taskLocked',
  invalid_transition: 'boards.error.invalidTransition',
  plan_blocked: 'boards.error.planBlocked',
  capacity: 'boards.error.capacity',
  brief_incomplete: 'boards.error.briefIncomplete',
}

const STATUS_KEYS: Record<number, TranslationKey> = {
  402: 'boards.error.planBlocked',
  403: 'boards.error.forbidden',
  404: 'boards.error.notFound',
  409: 'boards.error.invalidTransition',
  422: 'boards.error.validationFailed',
  429: 'boards.error.capacity',
}

interface Classified {
  status: number | null
  code: string | null
  /** The paid-plan middleware's marker (`{ error: 'paid_plan_required' }`, 403). */
  paidPlanRequired: boolean
}

function codeOf(error: unknown): string | null {
  if (error && typeof error === 'object' && 'code' in error) {
    const code = (error as { code?: unknown }).code
    if (typeof code === 'string') return code
  }
  return null
}

export function classifyBoardError(error: unknown): Classified {
  const response = (error as { response?: { status?: unknown; data?: { code?: unknown; error?: unknown } } } | null)?.response
  return {
    status: typeof response?.status === 'number' ? response.status : null,
    code: codeOf(error) ?? (typeof response?.data?.code === 'string' ? response.data.code : null),
    paidPlanRequired: response?.data?.error === 'paid_plan_required',
  }
}

export function boardErrorKey(error: unknown): TranslationKey {
  const { status, code, paidPlanRequired } = classifyBoardError(error)
  if (paidPlanRequired) return 'boards.error.paidPlanRequired'
  if (code && code in CODE_KEYS) return CODE_KEYS[code]
  if (status !== null && status in STATUS_KEYS) return STATUS_KEYS[status]
  return 'boards.error.generic'
}

export function isPlanBlocked(error: unknown): boolean {
  const { status, code, paidPlanRequired } = classifyBoardError(error)
  return code === 'plan_blocked' || status === 402 || paidPlanRequired
}

export function isVersionConflict(error: unknown): boolean {
  return classifyBoardError(error).code === 'version_conflict'
}