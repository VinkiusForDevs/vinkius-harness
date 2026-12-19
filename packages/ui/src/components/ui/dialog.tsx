import { createContext, useCallback, useContext, useRef, useState } from 'react'
import { Dialog as DialogPrimitive } from '@base-ui/react/dialog'
import { cn } from '@/lib/utils'
import { surfaceCloseButtonClassName } from './button-variants'
import { surfacePosition, useCloseOnNavigation, useMainSurface } from './main-surface'
import { SURFACE_PANEL, SURFACE_SCRIM } from './surface-toolbar'

/** Closes the dialog the content belongs to (its backdrop click). */
const DialogCloseContext = createContext<() => void>(() => {})

/**
 * Every dialog of the app, on one behaviour: it opens inside the main
 * container over the dark, blurred surface scrim (SURFACE_SCRIM), and leaves
 * the rest of the app usable (the sidebar can be opened or closed, the
 * header used) without closing it. A click on the scrim, Escape and its
 * close button close it, and going to another page closes it.
 */
function Dialog({
  modal = false,
  disablePointerDismissal = true,
  actionsRef,
  onOpenChange,
  staysWithin,
  unclosable = false,
  ...props
}: DialogPrimitive.Root.Props & {
  /** When the destination stays inside this predicate, navigation does not close the dialog (a gated surface survives its own nav). */
  staysWithin?: (fromPath: string, toPath: string) => boolean
  /** A wall: only the driven navigation (going through it, not to it) may close it; Escape, focus loss and the scrim never do. */
  unclosable?: boolean
}) {
  const ownActions = useRef<DialogPrimitive.Root.Actions | null>(null)
  const actions = actionsRef ?? ownActions
  // Followed for an uncontrolled dialog too (a DialogTrigger), so going to another page closes it.
  const [openNow, setOpenNow] = useState(props.open ?? props.defaultOpen ?? false)
  const open = props.open ?? openNow
  const close = useCallback(() => actions.current?.close(), [actions])
  useCloseOnNavigation(open === true, close, staysWithin)
  return (
    <DialogCloseContext.Provider value={close}>
      <DialogPrimitive.Root
        data-slot="dialog"
        modal={modal}
        disablePointerDismissal={disablePointerDismissal}
        actionsRef={actions}
        onOpenChange={(next, details) => {
          // A wall does not yield to anything the person can press inside it:
          // Escape, focus loss and pointer dismissal are refused. Only the
          // imperative close (the router taking the person past the gate) goes through.
          if (unclosable && !next && details.reason !== 'imperative-action') {
            details.cancel()
            return
          }
          setOpenNow(next)
          onOpenChange?.(next, details)
        }}
        {...props}
      />
    </DialogCloseContext.Provider>
  )
}

/** The surface scrim behind a dialog (SURFACE_SCRIM); a click on it closes the dialog, unless `interactive` is false (a wall does not yield). */
function DialogBackdrop({ position, interactive = true }: { position: 'absolute' | 'fixed'; interactive?: boolean }) {
  const close = useContext(DialogCloseContext)
  return <DialogPrimitive.Backdrop data-slot="dialog-backdrop" onClick={interactive ? close : undefined} className={cn('dialog-scrim z-50', SURFACE_SCRIM, position)} />
}

/**
 * How much of the main container the dialog takes: `default` is a centered
 * card sized by its content; `surface` fills the container inset from its
 * edges (a document viewer, a split brand modal), the agent browser's
 * maximized footprint.
 */
type DialogSize = 'default' | 'surface'

function DialogContent({
  className,
  hideClose = false,
  size = 'default',
  unclosable = false,
  ...props
}: DialogPrimitive.Popup.Props & { hideClose?: boolean; size?: DialogSize; unclosable?: boolean }) {
  // Every dialog opens inside the main container, never over the left sidebar or the whole screen.
  const surface = useMainSurface()
  const position = surfacePosition(surface)
  return (
    <DialogPrimitive.Portal container={surface}>
      <DialogBackdrop position={position} interactive={!unclosable} />
      <DialogPrimitive.Viewport
        className={cn(
          'pointer-events-none inset-0 z-50 flex items-center justify-center',
          position,
          size === 'surface' ? 'p-3 sm:p-4' : 'p-4',
        )}
      >
        <DialogPrimitive.Popup
          data-slot="dialog-content"
          data-size={size}
          className={cn(
            'dialog-glass pointer-events-auto relative w-full text-foreground outline-none',
            // A surface is the agent browser's window (SURFACE_PANEL); its close sits in its SurfaceToolbar.
            size === 'surface'
              ? cn(SURFACE_PANEL, 'h-full max-w-none overflow-hidden')
              : 'max-h-full max-w-md overflow-y-auto rounded-xl border border-border/70 bg-background/95 p-6 surface-modal backdrop-blur-xl backdrop-saturate-150',
            className,
          )}
          {...props}
        >
          {size === 'default' ? (
            <span
              aria-hidden="true"
              className="pointer-events-none absolute inset-x-6 top-0 h-px bg-gradient-to-r from-transparent via-vinkius/50 to-transparent"
            />
          ) : null}
          {!hideClose && size === 'default' && (
            <DialogPrimitive.Close className={surfaceCloseButtonClassName}>
              <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M18 6 6 18"/><path d="m6 6 12 12"/></svg>
            </DialogPrimitive.Close>
          )}
          {props.children}
        </DialogPrimitive.Popup>
      </DialogPrimitive.Viewport>
    </DialogPrimitive.Portal>
  )
}

/**
 * A side sheet: the panel slides in at the right edge of the main container,
 * over the surface scrim. The caller sets its width (`sm:w-120`).
 */
function DialogSheetContent({ className, ...props }: DialogPrimitive.Popup.Props) {
  const surface = useMainSurface()
  const position = surfacePosition(surface)
  return (
    <DialogPrimitive.Portal container={surface}>
      <DialogBackdrop position={position} />
      <DialogPrimitive.Viewport className={cn('pointer-events-none inset-0 z-50 flex justify-end', position)}>
        <DialogPrimitive.Popup
          data-slot="dialog-sheet-content"
          className={cn(
            'pointer-events-auto flex h-full w-full max-w-[92%] flex-col overflow-hidden border-l border-border bg-card shadow-modal outline-none transition-[transform,opacity] duration-layout ease-emphasized data-[starting-style]:translate-x-8 data-[starting-style]:opacity-0 data-[ending-style]:translate-x-8 data-[ending-style]:opacity-0 motion-reduce:transition-none',
            className,
          )}
          {...props}
        />
      </DialogPrimitive.Viewport>
    </DialogPrimitive.Portal>
  )
}

function DialogHeader({ className, ...props }: React.ComponentProps<'div'>) {
  return (
    <div
      data-slot="dialog-header"
      className={cn('flex flex-col gap-2', className)}
      {...props}
    />
  )
}

function DialogTitle({ className, ...props }: DialogPrimitive.Title.Props) {
  return (
    <DialogPrimitive.Title
      data-slot="dialog-title"
      className={cn('text-lg font-semibold tracking-tight text-foreground', className)}
      {...props}
    />
  )
}

function DialogDescription({ className, ...props }: DialogPrimitive.Description.Props) {
  return (
    <DialogPrimitive.Description
      data-slot="dialog-description"
      className={cn('text-sm leading-5 text-muted-foreground', className)}
      {...props}
    />
  )
}

function DialogFooter({ className, ...props }: React.ComponentProps<'div'>) {
  return (
    <div
      data-slot="dialog-footer"
      className={cn(
        'mt-6 flex flex-col-reverse gap-2 border-t border-border/40 pt-5 sm:flex-row sm:justify-end',
        className,
      )}
      {...props}
    />
  )
}

export {
  Dialog,
  DialogBackdrop,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogSheetContent,
  DialogTitle,
}
