import { useEffect, useLayoutEffect, useReducer, useRef, type ReactNode } from 'react'
import { usePathname } from '@/navigation/use-pathname'
import { createPortal } from 'react-dom'
import { useIsMobile } from '@/lib/use-mobile'
import { cn } from '@/lib/utils'

/**
 * The main container: the center column to the right of the left sidebar
 * (MainLayout's `<main data-center-swap>`). Every modal, drawer and overlay
 * opens inside it, never over the left sidebar and never over the whole
 * screen. It is positioned and opens no stacking context of its own, so a
 * layer portalled into it stacks above the view by its z-index alone.
 */
export const MAIN_SURFACE_SELECTOR = 'main[data-center-swap]'

function findMainSurface(): HTMLElement | null {
  if (typeof document === 'undefined') return null
  return document.querySelector<HTMLElement>(MAIN_SURFACE_SELECTOR)
}

/**
 * The element a modal layer portals into. `undefined` means the viewport
 * (document.body): on a phone the main container already spans the screen
 * and the sidebar is a drawer above it, and outside the app shell (a public
 * share page) there is no main container.
 */
export function useMainSurface(): HTMLElement | undefined {
  const mobile = useIsMobile()
  const [, rerender] = useReducer((count: number) => count + 1, 0)
  const surface = mobile ? null : findMainSurface()
  // A layer rendered before the shell's first commit looks again once it is in the DOM.
  useLayoutEffect(() => {
    if (!mobile && !surface && findMainSurface()) rerender()
  }, [mobile, surface])
  return surface ?? undefined
}

/** The default: only staying on the same address keeps the layer open. */
const ONLY_CLOSE_ON_DIFFERENT_PATH: (fromPath: string, toPath: string) => boolean = (fromPath, toPath) => fromPath === toPath

/**
 * A layer in the main container leaves the rest of the app usable (the
 * sidebar, the header) and closes when the user goes to another page: any
 * change of the address while it is open closes it. Opening it never counts
 * as a change (the address it opened on is the reference). A caller whose
 * layer is a gated surface instead of a page companion passes `staysWithin`:
 * when the destination is still inside that surface, the layer stays — the
 * navigation is the gate by it, not a way out of it.
 */
export function useCloseOnNavigation(
  open: boolean,
  close: () => void,
  staysWithin: (fromPath: string, toPath: string) => boolean = ONLY_CLOSE_ON_DIFFERENT_PATH,
): void {
  const pathname = usePathname()
  const openedOn = useRef<string | null>(null)
  const closeRef = useRef(close)
  closeRef.current = close
  useEffect(() => {
    if (!open) {
      openedOn.current = null
      return
    }
    if (openedOn.current === null) {
      openedOn.current = pathname
      return
    }
    if (openedOn.current === pathname) return
    if (staysWithin(openedOn.current, pathname)) {
      openedOn.current = pathname
      return
    }
    openedOn.current = null
    closeRef.current()
  }, [open, pathname, staysWithin])
}

/** How a layer's full-cover parts (viewport) are positioned for that container. */
export function surfacePosition(surface: HTMLElement | undefined): 'absolute' | 'fixed' {
  return surface ? 'absolute' : 'fixed'
}

/** Render children into the main container (or the viewport where there is none). */
export function MainSurfacePortal({ children }: { children: ReactNode }) {
  const surface = useMainSurface()
  if (typeof document === 'undefined') return null
  return createPortal(children, surface ?? document.body)
}

/**
 * A layer covering the whole main container, for an overlay that positions
 * its own scrim and panel against its parent (`absolute inset-*`).
 */
export function MainSurfaceLayer({ className, children }: { className?: string; children: ReactNode }) {
  const surface = useMainSurface()
  if (typeof document === 'undefined') return null
  return createPortal(
    <div data-slot="main-surface-layer" className={cn(surfacePosition(surface), 'inset-0 z-50', className)}>
      {children}
    </div>,
    surface ?? document.body,
  )
}
