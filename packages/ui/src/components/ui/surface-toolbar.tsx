import type { ReactNode } from 'react'
import { motion, useReducedMotion } from 'motion/react'
import { X } from 'lucide-react'
import { NO_MOTION, PRESETS } from '@/lib/motion'
import { cn } from '@/lib/utils'

/**
 * THE SURFACE PANEL: the window every large overlay of the main container is
 * drawn in, the agent browser's maximized panel (ChatSurfaceOverlay). One
 * set of tokens, so the browser, a document, the upload window and every
 * other surface modal read as the same kind of window.
 */
export const SURFACE_PANEL = 'rounded-lg border border-border bg-card surface-elevated'

/**
 * THE SURFACE SCRIM: the dark, blurred veil behind every modal of the app,
 * over the main container it opens in (the rest of the app stays usable).
 * The caller adds its position (absolute in the main container, fixed on a phone).
 */
export const SURFACE_SCRIM = 'inset-0 bg-scrim backdrop-blur-sm'

/** The scrim of an overlay drawn with motion (not a Dialog): it fades with the panel, and a click on it closes. */
export function SurfaceScrim({ onClose, position = 'absolute', className }: {
  onClose: () => void
  position?: 'absolute' | 'fixed'
  className?: string
}) {
  const reduceMotion = useReducedMotion() ?? false
  return (
    <motion.div
      key="surface-scrim"
      aria-hidden
      data-slot="surface-scrim"
      initial={reduceMotion ? false : PRESETS.fade.initial}
      animate={PRESETS.fade.animate}
      exit={reduceMotion ? { opacity: 0, transition: NO_MOTION } : PRESETS.fade.exit}
      onClick={onClose}
      className={cn(position, 'pointer-events-auto z-30', SURFACE_SCRIM, className)}
    />
  )
}

/** The title of a surface's toolbar (put on its DialogTitle): one size for every window. */
export const SURFACE_TITLE = 'min-w-0 truncate text-sm font-semibold tracking-tight text-foreground'

/** A button of a surface's toolbar: the agent browser's (a 28 px icon button). */
export function SurfaceToolbarButton({ label, onClick, disabled, active, children, className }: {
  label: string
  onClick: () => void
  disabled?: boolean
  active?: boolean
  children: ReactNode
  className?: string
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      aria-label={label}
      title={label}
      aria-pressed={active || undefined}
      className={cn(
        'focus-ring flex size-7 shrink-0 items-center justify-center rounded-lg transition-colors duration-fast ease-standard',
        active ? 'bg-workbench-hover text-foreground' : 'text-muted-foreground',
        disabled
          ? 'cursor-not-allowed opacity-40 hover:bg-transparent hover:text-muted-foreground'
          : !active && 'hover:bg-workbench-hover hover:text-foreground',
        className,
      )}
    >
      {children}
    </button>
  )
}

/**
 * The top bar of a surface panel, the agent browser's: one slim row under a
 * hairline, what the window shows on the left, its actions as icon buttons
 * on the right, and the close button last.
 */
export function SurfaceToolbar({
  title,
  actions,
  onClose,
  closeLabel,
  className,
}: {
  /** What the window shows (rendered as given: a DialogTitle, a label). */
  title?: ReactNode
  actions?: ReactNode
  onClose?: () => void
  closeLabel?: string
  className?: string
}) {
  return (
    <header className={cn('flex h-10 shrink-0 items-center gap-0.5 border-b border-border/50 px-2 sm:gap-1', className)}>
      <div className="flex min-w-0 flex-1 items-center gap-2 px-1.5 text-xs font-medium text-foreground">{title}</div>
      {actions}
      {onClose ? (
        <SurfaceToolbarButton label={closeLabel ?? ''} onClick={onClose}>
          <X className="size-3.5" strokeWidth={1.8} aria-hidden="true" />
        </SurfaceToolbarButton>
      ) : null}
    </header>
  )
}
