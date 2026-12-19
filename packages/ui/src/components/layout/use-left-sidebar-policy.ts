import { useEffect, useRef } from 'react'
import { getView } from '@/navigation'

export interface LeftSidebarTransition {
  isCollapsed: boolean
  isTransitioning: boolean
  open: () => void
  close: () => void
}

export function useLeftSidebarPolicy(
  activeView: string,
  transition: LeftSidebarTransition,
  forceCollapsed: boolean,
  sectionCollapsed = false,
  /** A surface that owns the sidebar (the task modal) — the view policy stands down while it is open. */
  suppressed = false,
) {
  const lastAppliedView = useRef<string | null>(null)
  const wasSectionCollapsed = useRef(false)
  const policy = getView(activeView)?.leftSidebar
  const { open, close, isCollapsed, isTransitioning } = transition
  useEffect(() => {
    // While a task modal owns the sidebar it drives collapse/restore itself, so
    // the view policy must not re-enforce (it would reopen on the view flip).
    // `lastAppliedView` is left untouched so the policy stays a no-op on the
    // view flip back (it still names the view from before the task opened).
    if (suppressed) return
    if (forceCollapsed) {
      if (!isCollapsed) close()
      return
    }
    if (sectionCollapsed) {
      wasSectionCollapsed.current = true
      if (!isCollapsed) close()
      lastAppliedView.current = activeView
      return
    }
    if (wasSectionCollapsed.current) {
      wasSectionCollapsed.current = false
      lastAppliedView.current = null
    }
    if (lastAppliedView.current === activeView) return
    if (!policy || isTransitioning) return
    lastAppliedView.current = activeView
    if (policy === 'collapsed' && !isCollapsed) close()
    else if (policy === 'open' && isCollapsed) open()
  }, [activeView, policy, isCollapsed, isTransitioning, open, close, forceCollapsed, sectionCollapsed, suppressed])
}
