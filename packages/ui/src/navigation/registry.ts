import type { ComponentType, LazyExoticComponent } from 'react'
import type { TranslationKey } from '@/core'
import type { AppView } from './store'

type ViewComponent = ComponentType | LazyExoticComponent<ComponentType>

type LeftSidebarPolicy = 'open' | 'collapsed'

export interface ViewDefinition {
  id: AppView
  labelKey: TranslationKey
  component: ViewComponent
  sidebar?: ViewComponent
  order?: number
  headerRail?: boolean
  leftSidebar: LeftSidebarPolicy
  /**
   * Organization permission the view needs. Without it the view is left out
   * of the navigation and opening its address shows "no access" (the API
   * refuses its data the same way).
   */
  permission?: string
}

const registry = new Map<AppView, ViewDefinition>()
const insertionOrder: AppView[] = []

let defaultViewId: AppView | null = null

export function registerView(definition: ViewDefinition): void {
  if (!registry.has(definition.id)) {
    insertionOrder.push(definition.id)
    if (defaultViewId === null) defaultViewId = definition.id
  }
  registry.set(definition.id, definition)
}

export function registerViews(definitions: ViewDefinition[]): void {
  definitions.forEach(registerView)
}

export function getView(id: AppView): ViewDefinition | undefined {
  return registry.get(id)
}

export function getHeaderViews(): ViewDefinition[] {
  return insertionOrder
    .map((id, index) => ({ view: registry.get(id)!, index }))
    .filter(({ view }) => view.headerRail ?? true)
    .sort((a, b) => (a.view.order ?? a.index) - (b.view.order ?? b.index))
    .map(({ view }) => view)
}

export function getDefaultViewId(): AppView {
  if (defaultViewId !== null) return defaultViewId
  if (import.meta.env.DEV) {
    console.warn('[view-registry] no views registered; did you import your features in src/app?')
  }
  return ''
}

export function setDefaultView(id: AppView): void {
  if (!registry.has(id)) {
    throw new Error(`[view-registry] cannot set unknown default view: ${id}`)
  }
  defaultViewId = id
}
