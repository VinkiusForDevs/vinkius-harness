import { useEffect, useState } from 'react'
import { getCurrentWindow } from '@tauri-apps/api/window'
import { Copy, Minus, Square, X } from 'lucide-react'
import { useTranslation } from '@vinkius/ui'

/**
 * Window controls for the frameless desktop app: the Header IS the titlebar
 * (`decorations: false`), so minimize/maximize/restore/close live at its
 * trailing edge. Outside the Tauri runtime (browser, tests) the controls
 * render nothing — the shell keeps working in a plain tab.
 *
 * The drag itself is the native `-webkit-app-region: drag` on the header
 * (`.app-region-drag` in the ui stylesheet); every control here carries
 * `.app-region-no-drag` so WebView2 keeps the clicks.
 */

const isTauriRuntime = typeof window !== 'undefined' && '__TAURI_INTERNALS__' in window

const controlClassName = [
  'app-region-no-drag flex size-8 items-center justify-center rounded-md text-muted-foreground transition-colors duration-fast ease-standard',
  'hover:bg-workbench-hover hover:text-foreground',
  'focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-inset focus-visible:ring-ring',
].join(' ')

export function WindowControls() {
  const { t } = useTranslation()
  const [maximized, setMaximized] = useState(false)

  useEffect(() => {
    if (!isTauriRuntime) return
    let disposed = false
    const appWindow = getCurrentWindow()
    const sync = () => {
      void appWindow.isMaximized().then((value) => {
        if (!disposed) setMaximized(value)
      }).catch(() => undefined)
    }
    sync()
    const unlisten = appWindow.onResized(sync)
    return () => {
      disposed = true
      void unlisten.then((fn) => fn())
    }
  }, [])

  if (!isTauriRuntime) return null

  const appWindow = getCurrentWindow()

  return (
    <div className="app-region-no-drag flex items-center gap-0.5" role="group" aria-label="window controls">
      <button
        type="button"
        className={controlClassName}
        onClick={() => { void appWindow.minimize() }}
        aria-label={t('windowControls.minimize')}
      >
        <Minus className="size-4" strokeWidth={1.75} aria-hidden />
      </button>
      <button
        type="button"
        className={controlClassName}
        onClick={() => { void appWindow.toggleMaximize() }}
        aria-label={maximized ? t('windowControls.restore') : t('windowControls.maximize')}
      >
        {maximized
          ? <Copy className="size-3.5" strokeWidth={1.75} aria-hidden />
          : <Square className="size-3.5" strokeWidth={1.75} aria-hidden />}
      </button>
      <button
        type="button"
        className={controlClassName}
        onClick={() => { void appWindow.close() }}
        aria-label={t('common.close')}
      >
        <X className="size-4" strokeWidth={1.75} aria-hidden />
      </button>
    </div>
  )
}