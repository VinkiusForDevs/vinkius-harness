import { describe, expect, it } from 'vitest'
import { getHeaderViews, getView, registerView } from '@vinkius/ui/navigation'
import { useNavigationStore } from '@vinkius/ui/navigation/store'

describe('view registry', () => {
  it('registers a view and returns it by id', () => {
    registerView({
      id: 'test-view',
      labelKey: 'nav.sessions',
      component: () => null,
      leftSidebar: 'open',
    })
    expect(getView('test-view')).toBeDefined()
    expect(getHeaderViews().some((view) => view.id === 'test-view')).toBe(true)
  })

  it('switches the active view through the store', () => {
    useNavigationStore.getState().setView('test-view')
    expect(useNavigationStore.getState().activeView).toBe('test-view')
  })
})