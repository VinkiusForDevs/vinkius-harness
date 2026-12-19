import { create } from 'zustand'
import {
  loadSidebarSections,
  saveSidebarSections,
  type SidebarSectionsSnapshot,
} from './sidebar-sections-storage'


const PERSIST_DEBOUNCE_MS = 250

interface SidebarSectionsState {
  hydrated: boolean
  snapshot: SidebarSectionsSnapshot
  hydrate: () => Promise<void>
  setSection: (scope: string, sectionId: string, expanded: boolean) => void
  toggleSection: (scope: string, sectionId: string, defaultExpanded: boolean) => void
}

let pendingLocalEdits: SidebarSectionsSnapshot = {}
let persistTimer: ReturnType<typeof setTimeout> | null = null
let hydrationPromise: Promise<void> | null = null

function mergeSnapshots(
  loaded: SidebarSectionsSnapshot,
  local: SidebarSectionsSnapshot,
): SidebarSectionsSnapshot {
  const merged: SidebarSectionsSnapshot = {}
  for (const scope of new Set([...Object.keys(loaded), ...Object.keys(local)])) {
    merged[scope] = { ...loaded[scope], ...local[scope] }
  }
  return merged
}

function rememberLocalEdit(
  scope: string,
  sectionId: string,
  expanded: boolean,
): void {
  pendingLocalEdits = {
    ...pendingLocalEdits,
    [scope]: { ...pendingLocalEdits[scope], [sectionId]: expanded },
  }
}

export const useSidebarSectionsStore = create<SidebarSectionsState>()((set, get) => ({
  hydrated: false,
  snapshot: {},
  hydrate: async () => {
    if (get().hydrated) {
      await hydrationPromise
      return
    }
    if (hydrationPromise) {
      await hydrationPromise
      return
    }
    set({ hydrated: true })
    hydrationPromise = (async () => {
      const loaded = await loadSidebarSections()
      set({ snapshot: mergeSnapshots(loaded, pendingLocalEdits) })
      pendingLocalEdits = {}
    })()
    await hydrationPromise
    hydrationPromise = null
  },
  setSection: (scope, sectionId, expanded) => {
    if (get().snapshot[scope]?.[sectionId] === expanded) return
    rememberLocalEdit(scope, sectionId, expanded)
    set((state) => ({
      snapshot: {
        ...state.snapshot,
        [scope]: { ...state.snapshot[scope], [sectionId]: expanded },
      },
    }))
    schedulePersist(get)
  },
  toggleSection: (scope, sectionId, defaultExpanded) => {
    const current = get().snapshot[scope]?.[sectionId] ?? defaultExpanded
    get().setSection(scope, sectionId, !current)
  },
}))
function schedulePersist(get: () => SidebarSectionsState): void {
  if (persistTimer) clearTimeout(persistTimer)
  persistTimer = setTimeout(() => {
    persistTimer = null
    void saveSidebarSections(get().snapshot).catch(() => {
    })
  }, PERSIST_DEBOUNCE_MS)
}

function flushSidebarSectionsPersist(): void {
  if (!persistTimer) return
  clearTimeout(persistTimer)
  persistTimer = null
  void saveSidebarSections(useSidebarSectionsStore.getState().snapshot).catch(() => {})
}

if (typeof window !== 'undefined') {
  window.addEventListener('pagehide', flushSidebarSectionsPersist)
}
