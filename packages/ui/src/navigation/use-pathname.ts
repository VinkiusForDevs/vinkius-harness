import { useSyncExternalStore } from 'react'


function subscribe(callback: () => void): () => void {
  window.addEventListener('popstate', callback)
  return () => window.removeEventListener('popstate', callback)
}

export function usePathname(): string {
  return useSyncExternalStore(subscribe, () => window.location.pathname, () => window.location.pathname)
}

export function useSearch(): string {
  return useSyncExternalStore(subscribe, () => window.location.search, () => window.location.search)
}
