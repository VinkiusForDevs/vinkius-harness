/**
 * One-line feedback for a Boards action, with the app's own remedy when a plan
 * or payment blocks it. The billing remedies are left out: the desktop app
 * has no plans or payments, so no remedy renders (the notice itself is
 * identical).
 */

import { X } from 'lucide-react'
import { useTranslation, TONE, cn, StatusDot, type TranslationKey } from '@vinkius/ui'
import type { Tone } from '@vinkius/ui/lib'

export interface BoardNoticeState {
  messageKey: TranslationKey
  tone: Tone
  remedy?: 'upgrade' | 'credits' | 'payment'
}

export function Notice({ state, onDismiss, className }: { state: BoardNoticeState; onDismiss?: () => void; className?: string }) {
  const { t } = useTranslation()
  return (
    <div role="status" className={cn('flex items-center gap-3 rounded-lg px-3 py-2', TONE[state.tone].notice, className)}>
      <StatusDot tone={state.tone} />
      <p className="min-w-0 flex-1 text-xs leading-4 text-foreground">{t(state.messageKey)}</p>
      {onDismiss ? (
        <button
          type="button"
          onClick={onDismiss}
          aria-label={t('boards.action.dismiss')}
          className="focus-ring inline-flex size-6 items-center justify-center rounded-md text-muted-foreground transition-colors duration-fast ease-standard hover:bg-workbench-hover hover:text-foreground"
        >
          <X className="size-3.5" />
        </button>
      ) : null}
    </div>
  )
}