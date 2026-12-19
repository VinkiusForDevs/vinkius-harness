import { useEffect, useRef, type ReactNode } from 'react'
import { SURFACE_PANEL, SurfaceScrim } from './surface-toolbar'
import { useCloseOnNavigation } from './main-surface'
import { createPortal } from 'react-dom'
import { AnimatePresence, motion, useReducedMotion } from 'motion/react'
import { cn } from '@/lib/utils'
import { ENTER, EXIT } from '@/lib/motion'

/** The chat column every maximized view fills: the right-hand container beside the sidebar. */
export const CHAT_SURFACE_SELECTOR = '[data-chat-surface]'

/** Popups that own their own Escape (a popover, a select list, a menu) inside or over the overlay. */
const OWN_ESCAPE = '[role="dialog"],[role="alertdialog"],[role="listbox"],[role="menu"]'

/**
 * A view maximized over the chat surface: a scrim over the whole column and
 * a panel inset from its edges, the pattern the agent browser set. Escape and
 * a click on the scrim restore it; focus moves into the panel while open and
 * goes back where it was on close.
 *
 * `container` portals the overlay into that element (an answer deep in the
 * transcript passes its chat surface); without it the overlay renders in
 * place, inside a positioned parent. `null` (no chat surface on this page)
 * falls back to the viewport.
 */
export function ChatSurfaceOverlay({
  open,
  onClose,
  label,
  container,
  className,
  children,
}: {
  open: boolean
  onClose: () => void
  label: string
  container?: Element | null
  className?: string
  children: ReactNode
}) {
  const reduceMotion = useReducedMotion()
  // Going to another page closes it; the rest of the app stays usable while it is open.
  useCloseOnNavigation(open, onClose)
  const panelRef = useRef<HTMLDivElement>(null)
  const onCloseRef = useRef(onClose)
  useEffect(() => {
    onCloseRef.current = onClose
  }, [onClose])

  useEffect(() => {
    if (!open) return
    const previous = document.activeElement instanceof HTMLElement ? document.activeElement : null
    panelRef.current?.focus({ preventScroll: true })
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key !== 'Escape' || event.defaultPrevented) return
      // An Escape from inside an open popup closes that popup; the overlay
      // restores on the next one.
      const popup = event.target instanceof Element ? event.target.closest(OWN_ESCAPE) : null
      if (popup && popup !== panelRef.current) return
      event.preventDefault()
      onCloseRef.current()
    }
    window.addEventListener('keydown', onKeyDown)
    return () => {
      window.removeEventListener('keydown', onKeyDown)
      if (previous?.isConnected) previous.focus({ preventScroll: true })
    }
  }, [open])

  const position = container === null ? 'fixed' : 'absolute'
  const overlay = (
    <AnimatePresence>
      {open ? <SurfaceScrim key="scrim" onClose={onClose} position={position} /> : null}
      {open ? (
        <motion.div
          key="chat-surface-overlay-panel"
          ref={panelRef}
          role="dialog"
          aria-modal="true"
          aria-label={label}
          tabIndex={-1}
          initial={reduceMotion ? false : { opacity: 0, y: 12, scale: 0.98 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          exit={reduceMotion ? { opacity: 0 } : { opacity: 0, y: 12, scale: 0.98, transition: EXIT }}
          transition={ENTER}
          style={{ transformOrigin: 'top center' }}
          className={cn(
            position,
            // On a phone a bottom navigation (h-16 plus the safe area) stays on top:
            // the panel ends above it, so its footer actions are never covered.
            'pointer-events-auto inset-3 z-30 flex min-h-0 max-md:bottom-[calc(4rem+env(safe-area-inset-bottom)+0.75rem)] sm:max-md:bottom-[calc(4rem+env(safe-area-inset-bottom)+1rem)] flex-col overflow-hidden outline-none sm:inset-4',
            SURFACE_PANEL,
            className,
          )}
        >
          {children}
        </motion.div>
      ) : null}
    </AnimatePresence>
  )
  if (container === undefined) return overlay
  if (typeof document === 'undefined') return null
  return createPortal(overlay, container ?? document.body)
}
