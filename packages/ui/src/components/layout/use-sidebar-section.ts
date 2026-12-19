import { useEffect } from 'react'
import { useSidebarSectionsStore } from './sidebar-sections-store'

export function useSidebarSection(
  scope: string,
  sectionId: string,
  defaultExpanded = true,
): {
  expanded: boolean
  toggle: () => void
  setExpanded: (expanded: boolean) => void
} {
  const expanded = useSidebarSectionsStore(
    (state) => state.snapshot[scope]?.[sectionId] ?? defaultExpanded,
  )
  const setSection = useSidebarSectionsStore((state) => state.setSection)
  const toggleSection = useSidebarSectionsStore((state) => state.toggleSection)

  useEffect(() => {
    void useSidebarSectionsStore.getState().hydrate()
  }, [])

  return {
    expanded,
    setExpanded: (next: boolean) => setSection(scope, sectionId, next),
    toggle: () => toggleSection(scope, sectionId, defaultExpanded),
  }
}
