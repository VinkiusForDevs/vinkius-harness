import type { ReactNode } from 'react'
import { X } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { cn } from '@/lib/utils'

export interface ContextChipProps {
  /** The 20px visual before the name: a connector logo, an agent avatar, an instruction glyph. */
  leading: ReactNode
  label: string
  /** The full name on hover, when the label may truncate. */
  title?: string
  onRemove?: () => void
  removeLabel?: string
  /** Bumped to replay the attention pulse (a connector the run asked for again). */
  pulseToken?: number
  /** Which kind of context this is (`connector-chip`, `agent-chip`, `instruction-chip`). */
  slot: string
}

/**
 * THE PILL A RUN'S CONTEXT IS SHOWN AS: a connector, an agent or an
 * instruction attached to a prompt, a schedule or a board task. The session
 * prompt input, the run configuration and the task page all draw this one
 * shell, so an attached item looks and removes the same everywhere.
 */
export function ContextChip({ leading, label, title, onRemove, removeLabel, pulseToken = 0, slot }: ContextChipProps) {
  return (
    <span
      key={pulseToken}
      data-slot={slot}
      title={title ?? label}
      className={cn(
        'flex max-w-56 items-center gap-1.5 rounded-lg border border-border/70 bg-foreground/10 py-1 pl-1.5 text-sm text-foreground',
        onRemove ? 'pr-1' : 'pr-2',
        pulseToken > 0
          ? 'attention-pulse'
          : onRemove && 'motion-safe:animate-in motion-safe:fade-in-0 motion-safe:zoom-in-95 motion-safe:duration-base motion-safe:ease-emphasized',
      )}
    >
      {leading}
      <span className="truncate">{label}</span>
      {onRemove ? (
        <Button
          type="button"
          variant="ghost"
          size="icon-xs"
          onClick={onRemove}
          className="size-5 shrink-0 rounded-md"
          aria-label={removeLabel}
        >
          <X className="size-2.5" strokeWidth={2} />
        </Button>
      ) : null}
    </span>
  )
}
