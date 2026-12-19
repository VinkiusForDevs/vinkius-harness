import { flushSync } from 'react-dom'
import type { AppView } from './store'


export const VIEW_PATHS: Record<string, string> = {
  dashboard: '/connect-catalog',
  capabilities: '/ai-connections',
  governance: '/connectors-governance',
  runs: '/runs',
  models: '/models',
  spaces: '/',
  settings: '/settings',
  'create-connector': '/create-connector',
  memory: '/memories',
  instructions: '/instructions',
  'custom-agents': '/agents',
  'agents-listings': '/agents-listings',
  channels: '/channels',
  boards: '/boards',
  knowledge: '/knowledge',
}

let syntheticPopstatePending = false

export function consumeSyntheticPopstate(): boolean {
  if (!syntheticPopstatePending) return false
  syntheticPopstatePending = false
  return true
}

function withViewTransition(mutate: () => void): void {
  const supportsViewTransition =
    typeof document !== 'undefined' &&
    typeof window.matchMedia === 'function' &&
    !window.matchMedia('(prefers-reduced-motion: reduce)').matches &&
    'startViewTransition' in document
  if (!supportsViewTransition) {
    mutate()
    return
  }
  try {
    document.documentElement.classList.add('view-transitioning')
    const transition = document.startViewTransition(() => {
      try {
        flushSync(mutate)
      } catch {
        mutate()
      }
    })
    const clearFlag = () => document.documentElement.classList.remove('view-transitioning')
    transition.ready?.catch?.(() => {  })
    transition.finished?.then?.(clearFlag, clearFlag)
  } catch {
    document.documentElement.classList.remove('view-transitioning')
    mutate()
  }
}

export function navigate(path: string, options?: { replace?: boolean }): void {
  withViewTransition(() => {
    if (options?.replace) {
      window.history.replaceState({}, '', path)
    } else {
      window.history.pushState({}, '', path)
    }
    syntheticPopstatePending = true
    window.dispatchEvent(new PopStateEvent('popstate'))
  })
}

export function navigateToView(viewId: AppView): void {
  navigate(VIEW_PATHS[viewId] ?? '/')
}

export function navigateExternal(url: string): void {
  window.location.href = url
}
