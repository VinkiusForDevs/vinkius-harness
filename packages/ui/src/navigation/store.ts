import { create } from 'zustand'
import { getDefaultViewId, getView } from './registry'

export type AppView = string

interface NavigationState {
  activeView: AppView
  reselectEpoch: number
  setView: (view: AppView) => void
  reset: () => void
}

export const useNavigationStore = create<NavigationState>((set, get) => ({
  activeView: '',
  reselectEpoch: 0,
  setView: (activeView) => {
    if (activeView === get().activeView) {
      set({ activeView, reselectEpoch: get().reselectEpoch + 1 })
      return
    }
    set({ activeView })
  },
  reset: () => set({ activeView: '', reselectEpoch: 0 }),
}))
export function useActiveView(): AppView {
  const activeView = useNavigationStore((state) => state.activeView)
  return getView(activeView) ? activeView : getDefaultViewId()
}

