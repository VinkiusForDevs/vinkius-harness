import { useLayoutEffect } from 'react'
import { useNavigationStore } from './store'
import { VIEW_PATHS, consumeSyntheticPopstate } from './router'

/** The path each view answers (the reverse of `VIEW_PATHS`). */
const PATH_TO_VIEW = new Map(Object.entries(VIEW_PATHS).map(([view, path]) => [path, view]))

/** The location the URL names, applied to the navigation store. */
function syncRoute(): void {
  const view = PATH_TO_VIEW.get(window.location.pathname)
  if (view) useNavigationStore.getState().setView(view)
}

/**
 * The URL picks the view — this shell's `useRouteSync`: on boot and on every
 * popstate the route applies. Auth paths, listing modals and task overlays do
 * not exist in the shell; a path the shell does not recognize leaves the
 * current view alone (no notfound view is registered).
 */
export function useRouteSync(): void {
  useLayoutEffect(() => {
    syncRoute()
    const onPopState = () => {
      consumeSyntheticPopstate()
      syncRoute()
    }
    window.addEventListener('popstate', onPopState)
    return () => window.removeEventListener('popstate', onPopState)
  }, [])
}