import type { TranslationKey } from '@vinkius/ui'

/**
 * Board-plan writes (Fase 3, §6.11): STUB awaiting the plan-door port. The
 * paid door and the verbs that compose the board are not in the shell yet,
 * so the verbs that would MUTATE live state refuse with 'plan-door port
 * pending'. Nothing here reads state yet.
 */

export type BoardPlanActionResult =
  | { ok: true; value: { taskId: string; status: string; statusReason: string | null; currentExecutionId: string | null } }
  | { ok: false; errorKey: TranslationKey; planBlocked: boolean }

export const boardPlanActions = {
  /** Shape the board's goal into its tasks; the engine composes, starting them by the owner's trust. */
  compose: (_boardId: string, _goal: string): Promise<BoardPlanActionResult> => {
    throw new Error('plan-door port pending')
  },
  /** Approve the proposal: the tasks left out and the fields each kept task changes. */
  approve: (_boardId: string, _planId: string, _excludedKeys?: string[], _edits?: Record<string, { field: string; value?: string | null }>): Promise<BoardPlanActionResult> => {
    throw new Error('plan-door port pending')
  },
  /** Reject the proposal: the goal is not shaped; the owner composes another. */
  reject: (_boardId: string, _planId: string): Promise<BoardPlanActionResult> => {
    throw new Error('plan-door port pending')
  },
}