import { useEffect } from 'react'
import { TooltipProvider } from '@vinkius/ui'
import { applyAppearance, useThemeStore, useTranslation } from '@vinkius/ui'
import { MainLayout, ViewErrorBoundary } from '@vinkius/ui/layout'
import { getView, useActiveView, useRouteSync } from '@vinkius/ui/navigation'

// Feature side-effect imports register the views this shell owns.
// `@/` belongs to @vinkius/ui; the shell's own folders are relative.
import '../features/session'
import '../features/boards'
import { AuthGate, UserChip } from '../features/auth'
import { WindowControls } from './window-controls'

/** Keeps <html> in sync with the theme store (class, palette, accent, scales). */
function useAppearanceSync(): void {
  const state = useThemeStore()
  const { mode, palette, accent, sidebarVibrancy, interfaceTextSize, chatTextSize } = state
  useEffect(() => {
    applyAppearance({ mode, palette, accent, sidebarVibrancy, interfaceTextSize, chatTextSize })
  }, [mode, palette, accent, sidebarVibrancy, interfaceTextSize, chatTextSize])

  useEffect(() => {
    if (mode !== 'system' || typeof window.matchMedia !== 'function') return
    const media = window.matchMedia('(prefers-color-scheme: dark)')
    const onSchemeChange = () => {
      const current = useThemeStore.getState()
      applyAppearance({
        mode: current.mode,
        palette: current.palette,
        accent: current.accent,
        sidebarVibrancy: current.sidebarVibrancy,
        interfaceTextSize: current.interfaceTextSize,
        chatTextSize: current.chatTextSize,
      })
    }
    media.addEventListener('change', onSchemeChange)
    return () => media.removeEventListener('change', onSchemeChange)
  }, [mode])
}

export default function App() {
  const { t } = useTranslation()
  useAppearanceSync()
  // The URL picks the view: boot and popstate apply the route.
  useRouteSync()
  const activeView = useActiveView()
  const definition = getView(activeView)
  const View = definition?.component ?? null
  const Sidebar = definition?.sidebar ?? null
  return (
    <TooltipProvider>
      <AuthGate>
        <MainLayout
          primarySidebar={Sidebar ? <Sidebar /> : null}
          titlebarTrailing={<WindowControls />}
          userArea={<UserChip />}
        >
          <ViewErrorBoundary
            title={t('layout.viewError.title')}
            body={t('layout.viewError.body')}
            retry={t('layout.viewError.retry')}
          >
            {View ? <View /> : null}
          </ViewErrorBoundary>
        </MainLayout>
      </AuthGate>
    </TooltipProvider>
  )
}