import {
  useCallback,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  type PointerEvent as ReactPointerEvent,
  type ReactNode,
} from 'react'
import { cn } from '@/lib/utils'
import { motion, AnimatePresence, useReducedMotion } from 'motion/react'
import { ENTER, EXIT, NO_MOTION, SPRING_SIDEBAR, transition as resolveTransition } from '@/lib/motion'
import { useIsMobile } from '@/lib/use-mobile'
import { useTranslation } from '@/core'
import { getSetting, setSetting } from '@/core/platform/storage'
import { useActiveView } from '@/navigation'
import { Header } from './Header'
import { useLeftSidebarPolicy } from './use-left-sidebar-policy'

interface MainLayoutProps {
  children: React.ReactNode
  primarySidebar?: React.ReactNode
  forceLeftSidebarCollapsed?: boolean
  secondarySidebar?: React.ReactNode
  secondarySidebarActive?: boolean
  userArea?: ReactNode
  /** Trailing edge of the titlebar (window controls, app actions), passed through to the Header. */
  titlebarTrailing?: ReactNode
}

const MIN_SIDEBAR_WIDTH = 200
const MAX_SIDEBAR_WIDTH = 480
const DEFAULT_SIDEBAR_WIDTH = 246
const DEFAULT_RIGHT_SIDEBAR_WIDTH = 380
const MIN_CENTER_WIDTH = 460
const SIDEBAR_SETTLE_FALLBACK_MS = 450
const LAYOUT_CHROME_WIDTH = 18
const SIDEBAR_HANDLE_WIDTH = 6

type SidebarSide = 'left' | 'right'

const SIDEBAR_WIDTHS_KEY = 'sidebar-widths'

function clampWidth(value: unknown, min: number, fallback: number) {
  return typeof value === 'number' && Number.isFinite(value)
    ? Math.min(MAX_SIDEBAR_WIDTH, Math.max(min, value))
    : fallback
}

function useSidebarWidths() {
  const [widths, setWidths] = useState({
    left: DEFAULT_SIDEBAR_WIDTH,
    right: DEFAULT_RIGHT_SIDEBAR_WIDTH,
  })
  const widthsRef = useRef(widths)
  widthsRef.current = widths

  useEffect(() => {
    let active = true
    getSetting(SIDEBAR_WIDTHS_KEY)
      .then((raw) => {
        if (!active || !raw) return
        try {
          const parsed = JSON.parse(raw)
          setWidths((current) => {
            if (parsed && typeof parsed === 'object') {
              const stored = parsed as { left?: unknown; right?: unknown }
              return {
                left: clampWidth(stored.left, MIN_SIDEBAR_WIDTH, current.left),
                right: clampWidth(stored.right, MIN_SIDEBAR_WIDTH, current.right),
              }
            }
            return {
              left: clampWidth(parsed, MIN_SIDEBAR_WIDTH, current.left),
              right: current.right,
            }
          })
        } catch {
        }
      })
      .catch(() => {
      })
    return () => {
      active = false
    }
  }, [])

  const persist = useCallback(() => {
    void setSetting(SIDEBAR_WIDTHS_KEY, JSON.stringify(widthsRef.current))
  }, [])

  return { widths, setWidths, persist }
}

function useSidebarTransition(initiallyCollapsed = false) {
  const [isCollapsed, setIsCollapsed] = useState(initiallyCollapsed)
  const [isTransitioning, setIsTransitioning] = useState(false)
  const [gestureId, setGestureId] = useState(0)
  const collapsedRef = useRef(initiallyCollapsed)

  const settle = useCallback(() => setIsTransitioning(false), [])

  const setCollapsed = useCallback((next: boolean) => {
    if (collapsedRef.current === next) return
    collapsedRef.current = next
    setIsTransitioning(true)
    setGestureId((id) => id + 1)
    setIsCollapsed(next)
  }, [])

  const toggle = useCallback(() => setCollapsed(!collapsedRef.current), [setCollapsed])
  const open = useCallback(() => setCollapsed(false), [setCollapsed])
  const close = useCallback(() => setCollapsed(true), [setCollapsed])

  useEffect(() => {
    if (!isTransitioning) return
    const timer = window.setTimeout(settle, SIDEBAR_SETTLE_FALLBACK_MS)
    return () => window.clearTimeout(timer)
  }, [isTransitioning, gestureId, settle])

  return {
    isCollapsed,
    isPanelCollapsed: isCollapsed,
    isContentVisible: !isCollapsed,
    isTransitioning,
    toggle,
    open,
    close,
    handlePanelSettled: settle,
  }
}

interface SidebarSlotProps {
  position?: SidebarSide
  width: number
  isResizing: boolean
  transition: ReturnType<typeof useSidebarTransition>
  children: React.ReactNode
}

function SidebarSlot({ position = 'left', width, isResizing, transition, children }: SidebarSlotProps) {
  const reduceMotion = useReducedMotion()
  const isSecondary = position === 'right'
  const collapsed = transition.isPanelCollapsed
  const gesture = transition.isTransitioning && !isResizing
  const panelMotion = resolveTransition(reduceMotion, gesture ? SPRING_SIDEBAR : NO_MOTION)
  return (
    <motion.div
      initial={false}
      onAnimationComplete={transition.handlePanelSettled}
      animate={{ width: collapsed ? 0 : width }}
      transition={panelMotion}
      className="shrink-0 overflow-hidden"
    >
      <motion.aside
        id={`${position}-sidebar`}
        style={{ width }}
        aria-hidden={!transition.isContentVisible}
        inert={!transition.isContentVisible}
        initial={false}
        animate={{ opacity: collapsed ? 0 : 1 }}
        transition={panelMotion}
        className={cn(
          'h-full w-full overflow-hidden',
          isSecondary && 'border-l border-t border-border bg-workbench-panel',
          !isSecondary && 'bg-workbench-sidebar',
        )}
      >
        <div className="flex h-full w-full flex-col">{children}</div>
      </motion.aside>
    </motion.div>
  )
}

function ResizeHandle({
  side,
  label,
  onPointerDown,
}: {
  side: SidebarSide
  label: string
  onPointerDown: (event: ReactPointerEvent<HTMLDivElement>, side: SidebarSide) => void
}) {
  return (
    <div
      role="separator"
      aria-orientation="vertical"
      aria-label={label}
      onPointerDown={(event) => onPointerDown(event, side)}
      className="group/resize relative w-1.5 shrink-0 cursor-col-resize touch-none"
    >
      <span className="pointer-events-none absolute inset-y-2 left-1/2 w-0.5 -translate-x-1/2 rounded-full bg-transparent transition-colors duration-fast ease-standard group-hover/resize:bg-vinkius group-active/resize:bg-vinkius" />
    </div>
  )
}

export function MainLayout({
  children,
  primarySidebar,
  forceLeftSidebarCollapsed = false,
  secondarySidebar,
  secondarySidebarActive,
  userArea,
  titlebarTrailing,
}: MainLayoutProps) {
  const { t } = useTranslation()
  const reduceMotion = useReducedMotion()
  const isMobile = useIsMobile()
  const leftSidebar = useSidebarTransition()
  const rightSidebar = useSidebarTransition(true)
  const { widths, setWidths, persist } = useSidebarWidths()
  const [resizing, setResizing] = useState(false)
  const [resizingSide, setResizingSide] = useState<SidebarSide | null>(null)
  const shellRef = useRef<HTMLDivElement>(null)
  const centerRef = useRef<HTMLElement | null>(null)
  const [pathname, setPathname] = useState(() => window.location.pathname)
  useEffect(() => {
    const syncPathname = () => setPathname(window.location.pathname)
    window.addEventListener('popstate', syncPathname)
    return () => window.removeEventListener('popstate', syncPathname)
  }, [])
  useEffect(() => {
    if ('scrollRestoration' in history) history.scrollRestoration = 'manual'
  }, [])
  // A new screen starts at its top. Only scroll containers are touched (not
  // every element: writing scrollTop on thousands of nodes forced layout on
  // each navigation), and a surface that places its own scroll — a Session's
  // conversation opens at its end — is marked `data-scroll-owner` and left alone.
  const resetCenterScroll = useCallback(() => {
    const center = centerRef.current
    if (!center) return
    const scrollers = center.querySelectorAll<HTMLElement>(
      '[class*="overflow-y-auto"], [class*="overflow-auto"], [class*="overflow-y-scroll"], [class*="overflow-scroll"]',
    )
    for (const el of scrollers) {
      if (el.scrollTop === 0 || el.closest('[data-scroll-owner]')) continue
      el.scrollTop = 0
    }
  }, [])
  const activeView = useActiveView()
  useLayoutEffect(() => {
    resetCenterScroll()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pathname, resetCenterScroll])
  useEffect(() => {
    const raf = requestAnimationFrame(() =>
      requestAnimationFrame(resetCenterScroll),
    )
    return () => cancelAnimationFrame(raf)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pathname, resetCenterScroll])
  useLayoutEffect(() => {
    resetCenterScroll()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activeView, resetCenterScroll])
  const leftOpen = !leftSidebar.isPanelCollapsed
  const rightOpen = !rightSidebar.isPanelCollapsed
  const leftSidebarDisabled = !primarySidebar || forceLeftSidebarCollapsed
  useLeftSidebarPolicy(activeView, leftSidebar, forceLeftSidebarCollapsed, false, false)
  const rightControlled = secondarySidebarActive !== undefined
  const rightIsCollapsed = rightSidebar.isCollapsed
  const rightIsTransitioning = rightSidebar.isTransitioning
  const openRightSidebar = rightSidebar.open
  const closeRightSidebar = rightSidebar.close
  useEffect(() => {
    if (!rightControlled || rightIsTransitioning) return
    if (secondarySidebarActive && rightIsCollapsed) openRightSidebar()
    else if (!secondarySidebarActive && !rightIsCollapsed) closeRightSidebar()
  }, [
    rightControlled,
    secondarySidebarActive,
    rightIsCollapsed,
    rightIsTransitioning,
    openRightSidebar,
    closeRightSidebar,
  ])
  const maxWidthForSide = useCallback(
    (side: SidebarSide) => {
      const shellWidth = shellRef.current?.clientWidth ?? window.innerWidth
      const chrome = LAYOUT_CHROME_WIDTH + (rightOpen ? SIDEBAR_HANDLE_WIDTH : 0)
      const otherWidth =
        side === 'left'
          ? rightOpen
            ? widths.right
            : 0
          : leftOpen
            ? widths.left
            : 0
      const available = shellWidth - chrome - MIN_CENTER_WIDTH - otherWidth
      return Math.min(MAX_SIDEBAR_WIDTH, Math.max(MIN_SIDEBAR_WIDTH, available))
    },
    [widths.left, widths.right, leftOpen, rightOpen]
  )
  const startResize = useCallback(
    (event: ReactPointerEvent<HTMLDivElement>, side: SidebarSide) => {
      if (event.button !== 0) return
      event.preventDefault()
      event.currentTarget.setPointerCapture(event.pointerId)
      const startX = event.clientX
      const startWidth = side === 'left' ? widths.left : widths.right
      const maxWidth = () => maxWidthForSide(side)
      setResizing(true)
      setResizingSide(side)
      const handleMove = (moveEvent: PointerEvent) => {
        const delta = side === 'left'
          ? moveEvent.clientX - startX
          : startX - moveEvent.clientX
        const nextWidth = startWidth + delta
        setWidths((current) => ({
          ...current,
          [side]: Math.min(maxWidth(), Math.max(MIN_SIDEBAR_WIDTH, nextWidth)),
        }))
      }
      const handleUp = () => {
        window.removeEventListener('pointermove', handleMove)
        window.removeEventListener('pointerup', handleUp)
        window.removeEventListener('pointercancel', handleUp)
        setResizing(false)
        setResizingSide(null)
        persist()
      }
      window.addEventListener('pointermove', handleMove)
      window.addEventListener('pointerup', handleUp)
      window.addEventListener('pointercancel', handleUp)
    },
    [widths.left, widths.right, maxWidthForSide, setWidths, persist]
  )
  const fitSidebar = useCallback(() => {
    const shell = shellRef.current
    if (!shell) return
    const chrome = LAYOUT_CHROME_WIDTH + (rightOpen ? SIDEBAR_HANDLE_WIDTH : 0)
    const budget = shell.clientWidth - chrome - MIN_CENTER_WIDTH
    setWidths((current) => {
      let next = current
      if (leftOpen && next.left > budget) {
        next = { ...next, left: Math.max(MIN_SIDEBAR_WIDTH, budget) }
      }
      const remaining = budget - (leftOpen ? next.left : 0)
      if (rightOpen && next.right > remaining) {
        next = { ...next, right: Math.max(MIN_SIDEBAR_WIDTH, remaining) }
      }
      return next
    })
  }, [leftOpen, rightOpen, setWidths])
  useEffect(() => {
    fitSidebar()
  }, [fitSidebar])
  useEffect(() => {
    const shell = shellRef.current
    if (!shell) return
    const observer = new ResizeObserver(fitSidebar)
    observer.observe(shell)
    return () => observer.disconnect()
  }, [fitSidebar])
  useEffect(() => {
    if (!isMobile) return
    leftSidebar.close()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pathname, isMobile])
  if (isMobile) {
    return (
      <div
        ref={shellRef}
        className={cn('app-shell flex h-screen min-w-0 flex-col text-foreground')}
      >
        <Header
          leftSidebarCollapsed={leftSidebar.isCollapsed}
          leftSidebarTransitioning={leftSidebar.isTransitioning}
          leftSidebarDisabled={leftSidebarDisabled}
          onToggleLeftSidebar={leftSidebar.toggle}
          userArea={userArea}
          titlebarTrailing={titlebarTrailing}
        />
        <div className="relative flex min-h-0 flex-1 overflow-hidden bg-workbench-editor">
          <main
            ref={centerRef}
            data-center-swap=""
            /* An app with a mobile bottom nav (fixed, h-16 + safe area) reserves
               pb-24 here for that band. This shell has no bottom nav, so the
               padding would be a 96px dead band. */
            className="relative flex flex-1 flex-col overflow-hidden bg-workbench-editor"
          >
            <div className="min-h-0 flex-1 overflow-hidden">
              {children}
            </div>
          </main>
          {primarySidebar ? (
            <motion.button
              type="button"
              aria-label={t('layout.closeSidebar')}
              onClick={leftSidebar.close}
              inert={leftSidebar.isPanelCollapsed}
              initial={{ opacity: 0 }}
              animate={{ opacity: leftSidebar.isPanelCollapsed ? 0 : 1 }}
              transition={resolveTransition(reduceMotion, leftSidebar.isPanelCollapsed ? EXIT : ENTER)}
              className="fixed inset-0 z-40 bg-scrim backdrop-blur-[2px]"
            />
          ) : null}
          <AnimatePresence initial={false}>
            {primarySidebar && !leftSidebar.isPanelCollapsed ? (
              <motion.aside
                key="drawer"
                id="primary-sidebar"
                initial={{ x: '-100%' }}
                animate={{ x: 0 }}
                exit={{ x: '-100%' }}
                transition={resolveTransition(reduceMotion, SPRING_SIDEBAR)}
                className="fixed inset-y-0 left-0 z-50 flex w-[85vw] max-w-80 flex-col overflow-hidden bg-workbench-sidebar shadow-modal"
              >
                <div className="min-h-0 flex-1 overflow-y-auto">{primarySidebar}</div>
              </motion.aside>
            ) : null}
          </AnimatePresence>
        </div>
      </div>
    )
  }
  return (
    <div
      ref={shellRef}
      className={cn(
        'app-shell flex h-screen min-w-0 flex-col text-foreground',
        resizing && 'cursor-col-resize select-none'
      )}
    >
      <Header
        leftSidebarCollapsed={leftSidebar.isCollapsed}
        leftSidebarTransitioning={leftSidebar.isTransitioning}
        leftSidebarDisabled={leftSidebarDisabled}
        onToggleLeftSidebar={leftSidebar.toggle}
        userArea={userArea}
        titlebarTrailing={titlebarTrailing}
      />
      { }
      <div className="flex min-h-0 flex-1 overflow-hidden bg-workbench-titlebar pt-1 pl-0">
        {primarySidebar ? (
          <>
            <SidebarSlot
              width={widths.left}
              isResizing={resizingSide === 'left'}
              transition={leftSidebar}
            >
              {primarySidebar}
            </SidebarSlot>
            {!leftSidebar.isPanelCollapsed ? (
              <ResizeHandle side="left" label={t('layout.resizeLeftSidebar')} onPointerDown={startResize} />
            ) : null}
          </>
        ) : null}
        { }
        <main
          ref={centerRef}
          data-center-swap=""
          style={{ minWidth: MIN_CENTER_WIDTH }}
          className="relative flex flex-1 flex-col overflow-hidden rounded-tl-lg border border-b-0 border-r-0 border-border bg-workbench-editor shadow-raised"
        >
          <div className="min-h-0 flex-1 overflow-hidden">
            {children}
          </div>
        </main>
        { }
        {!rightSidebar.isPanelCollapsed ? (
          <ResizeHandle side="right" label={t('layout.resizeRightSidebar')} onPointerDown={startResize} />
        ) : null}
        <SidebarSlot
          position="right"
          width={widths.right}
          isResizing={resizingSide === 'right'}
          transition={rightSidebar}
        >
          {secondarySidebar ?? (
            <div className="flex h-full w-full flex-col">
              <div className="flex h-[35px] shrink-0 items-center px-3">
                <span className="truncate text-sm font-medium text-foreground/85">
                  {t('layout.details')}
                </span>
              </div>
              <div className="flex-1 border-t border-border/60 px-3 py-3 text-sm leading-5 text-muted-foreground">
                <p>{t('layout.selectItem')}</p>
              </div>
            </div>
          )}
        </SidebarSlot>
      </div>
    </div>
  )
}
