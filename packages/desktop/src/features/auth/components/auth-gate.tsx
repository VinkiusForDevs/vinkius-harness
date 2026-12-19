import { useEffect, useState } from 'react'
import type { ReactNode } from 'react'
import { Check, Copy, ExternalLink, KeyRound, Loader2, LogIn, RotateCcw, ShieldCheck } from 'lucide-react'
import { BrandExplainer, BrandPane, Button, LanguageSwitcher, ThemeToggle } from '@vinkius/ui'
import { config } from '@vinkius/ui/core'
import { useTranslation } from '@vinkius/ui'
import { useAuthStore } from '../auth-store'
import { simulateApproval } from '../device-flow'
import { WindowControls } from '../../../app/window-controls'

/**
 * The auth gate: children render only on an adopted session; otherwise the
 * device-flow login screen takes the window (there is no anonymous path).
 * Hydration runs once here (the store starts at 'unknown' until the persisted
 * session reads).
 */
export function AuthGate({ children }: { children: ReactNode }) {
  const status = useAuthStore((state) => state.status)
  const [ready, setReady] = useState(false)

  useEffect(() => {
    let alive = true
    void useAuthStore
      .getState()
      .hydrate()
      .finally(() => {
        if (alive) setReady(true)
      })
    return () => {
      alive = false
    }
  }, [])

  if (!ready || status === 'unknown') {
    return <div className="h-dvh w-full bg-background" data-slot="auth-boot" aria-busy="true" />
  }
  if (status === 'authenticated') return <>{children}</>
  return <LoginScreen />
}

/**
 * The device-flow screen: brand pane on the left, the code card on the right.
 * In the local environment the approval affordance stands in for the browser
 * (live environments open the verification URL instead).
 */
function LoginScreen() {
  const { t } = useTranslation()
  const device = useAuthStore((state) => state.device)
  const startDeviceFlow = useAuthStore((state) => state.startDeviceFlow)
  const pollNow = useAuthStore((state) => state.pollNow)
  const [busy, setBusy] = useState(false)
  const [copied, setCopied] = useState(false)
  const isLocal = config.environment === 'local'

  const start = async () => {
    setBusy(true)
    try {
      await startDeviceFlow()
    } finally {
      setBusy(false)
    }
  }

  const copyCode = async () => {
    if (!device.userCode) return
    await navigator.clipboard.writeText(device.userCode).catch(() => {})
    setCopied(true)
    setTimeout(() => setCopied(false), 2000)
  }

  const approve = async () => {
    if (!device.userCode) return
    simulateApproval(device.userCode)
    await pollNow()
  }

  return (
    <div className="flex h-dvh w-full flex-col bg-background" data-slot="auth-screen">
      <header className="app-region-drag flex h-12 shrink-0 items-center justify-between gap-2 px-3">
        <div className="flex items-center gap-2">
          <img src={`${import.meta.env.BASE_URL}vinkius-mini.png`} alt="" className="size-6" />
          <span className="text-sm font-semibold tracking-tight">Vinkius</span>
        </div>
        <div className="app-region-no-drag flex items-center gap-1">
          <LanguageSwitcher />
          <ThemeToggle />
          <WindowControls />
        </div>
      </header>
      <div className="flex min-h-0 flex-1 flex-col gap-4 p-4 sm:flex-row sm:p-6">
        <BrandPane className="hidden w-[38%] max-w-md shrink-0 sm:flex">
          <BrandExplainer
            icon={KeyRound}
            kicker={t('auth.profile')}
            headline={t('auth.connect')}
            body={t('auth.disconnectedDescription')}
          />
          <code className="rounded-md bg-current/10 px-2.5 py-1 font-mono text-xs" data-slot="cli-hint">
            {t('device.cliCommand')}
          </code>
        </BrandPane>
        <main className="flex min-w-0 flex-1 items-center justify-center">
          <div className="w-full max-w-md" data-slot="device-card">
            {device.phase === 'pending' && device.userCode ? (
              <>
                <span className="text-2xs font-semibold uppercase tracking-wide text-muted-foreground">
                  {t('device.verificationCode')}
                </span>
                <div className="mt-2 flex items-center gap-2">
                  <code
                    className="flex-1 rounded-lg border bg-muted px-4 py-3 text-center font-mono text-2xl tracking-[0.3em]"
                    data-slot="device-code"
                  >
                    {device.userCode}
                  </code>
                  <Button variant="outline" size="icon" onClick={() => void copyCode()} aria-label={t('device.copyCode')} data-slot="device-copy">
                    {copied ? <Check aria-hidden="true" /> : <Copy aria-hidden="true" />}
                  </Button>
                </div>
                <p className="mt-3 flex items-center gap-2 text-sm text-muted-foreground">
                  <Loader2 className="size-4 animate-spin" aria-hidden="true" />
                  {t('auth.connecting')}
                </p>
                <div className="mt-5 flex flex-col gap-2">
                  {isLocal ? (
                    <Button variant="outline" onClick={() => void approve()} data-slot="device-approve-dev">
                      <ShieldCheck aria-hidden="true" />
                      {t('device.simulateApproval')}
                    </Button>
                  ) : (
                    <Button
                      variant="outline"
                      onClick={() => window.open(device.verificationUri ?? '', '_blank', 'noopener')}
                      data-slot="device-open-browser"
                    >
                      <ExternalLink aria-hidden="true" />
                      {t('device.openInBrowser')}
                    </Button>
                  )}
                </div>
              </>
            ) : device.phase === 'expired' ? (
              <>
                <h2 className="text-lg font-semibold tracking-tight">{t('device.expired.title')}</h2>
                <p className="mt-1 text-sm leading-5 text-muted-foreground">
                  {t('device.expired.body', { client: 'Vinkius Harness' })}
                </p>
                <Button className="mt-5" onClick={() => void start()} disabled={busy} data-slot="device-retry">
                  <RotateCcw aria-hidden="true" />
                  {t('device.retry')}
                </Button>
              </>
            ) : (
              <>
                <h2 className="text-lg font-semibold tracking-tight">{t('auth.connect')}</h2>
                <p className="mt-1 text-sm leading-5 text-muted-foreground">{t('auth.disconnectedDescription')}</p>
                <div className="mt-5 flex flex-col gap-2">
                  <Button onClick={() => void start()} disabled={busy} data-slot="device-start">
                    <LogIn aria-hidden="true" />
                    {t('device.start')}
                  </Button>
                </div>
              </>
            )}
          </div>
        </main>
      </div>
    </div>
  )
}