import { getSetting, setSetting } from '@/core/platform/storage'


const STORAGE_KEY = 'sidebar-sections'

export type SidebarSectionsSnapshot = Record<string, Record<string, boolean>>

function parseSidebarSectionsSnapshot(raw: string | null): SidebarSectionsSnapshot {
  if (!raw) return {}
  try {
    const parsed: unknown = JSON.parse(raw)
    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) return {}

    const snapshot: SidebarSectionsSnapshot = {}
    for (const [scope, sections] of Object.entries(parsed as Record<string, unknown>)) {
      if (!sections || typeof sections !== 'object' || Array.isArray(sections)) continue
      const clean: Record<string, boolean> = {}
      for (const [sectionId, value] of Object.entries(sections as Record<string, unknown>)) {
        if (typeof value === 'boolean') clean[sectionId] = value
      }
      snapshot[scope] = clean
    }
    return snapshot
  } catch {
    return {}
  }
}

export function loadSidebarSections(): Promise<SidebarSectionsSnapshot> {
  return getSetting(STORAGE_KEY)
    .then(parseSidebarSectionsSnapshot)
    .catch(() => ({}))
}

export function saveSidebarSections(snapshot: SidebarSectionsSnapshot): Promise<void> {
  return setSetting(STORAGE_KEY, JSON.stringify(snapshot))
}
