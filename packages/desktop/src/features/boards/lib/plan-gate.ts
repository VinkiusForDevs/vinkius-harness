import type { TranslationKey } from '@vinkius/ui'

/**
 * Whether the caller can spend model credits on a board run (§6.9). STUB
 * awaiting the plan-door port: the real gate reads the usage-plan standing,
 * which the shell does not hold yet, so nothing blocks and the gate carries a
 * `status` flag naming the mock. The engine's `402 plan_blocked` remains the
 * real enforcement; this module is the UX step only.
 */

/** What unblocks the run: a paid plan, extra credits, or a working payment method. */
export type BoardRunRemedy = 'upgrade' | 'credits' | 'payment'

export interface BoardRunGate {
  blocked: boolean
  /** The copy that says why, null when nothing blocks. */
  messageKey: TranslationKey | null
  remedy: BoardRunRemedy | null
  /** Stub status flag: 'mock' until the plan-door port lands with a real usage plan. */
  status: 'mock'
}

/** Nothing blocks the run until the usage plan joins the shell. */
const OPEN: BoardRunGate = { blocked: false, messageKey: null, remedy: null, status: 'mock' }

export function useBoardRunGate(): BoardRunGate {
  return OPEN
}