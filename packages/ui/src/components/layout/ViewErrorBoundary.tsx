import { Component, type ErrorInfo, type ReactNode } from 'react'
import { useState } from 'react'
import { CircleAlert, RotateCcw } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { usePathname } from '@/navigation'

/**
 * The view in the main container fails alone: a render error shows a
 * fallback in its place while the header, the sidebars and the rest of the
 * app keep working (never a blank screen). Navigating to another address,
 * or Try again, renders the view afresh.
 */

interface CrashBoundaryProps {
  onError: () => void
  children: ReactNode
}

class CrashBoundary extends Component<CrashBoundaryProps> {
  override componentDidCatch(_error: Error, _info: ErrorInfo) {
    this.props.onError()
  }

  override render() {
    return this.props.children
  }
}

export function ViewErrorBoundary({
  title,
  body,
  retry,
  children,
}: {
  title: string
  body: string
  retry: string
  children: ReactNode
}) {
  const pathname = usePathname()
  const [failed, setFailed] = useState(false)
  const [attempt, setAttempt] = useState(0)
  if (failed) {
    return (
      <div role="alert" className="flex h-full flex-col items-center justify-center gap-3 px-6 text-center">
        <span className="flex size-12 items-center justify-center rounded-xl bg-muted text-muted-foreground">
          <CircleAlert className="size-6" strokeWidth={1.6} aria-hidden="true" />
        </span>
        <h2 className="text-base font-semibold tracking-tight text-foreground">{title}</h2>
        <p className="max-w-sm text-sm leading-5 text-muted-foreground">{body}</p>
        <Button
          type="button"
          size="sm"
          variant="outline"
          onClick={() => {
            setFailed(false)
            setAttempt((count) => count + 1)
          }}
        >
          <RotateCcw className="size-3.5" aria-hidden="true" />
          {retry}
        </Button>
      </div>
    )
  }
  return (
    <CrashBoundary key={`${pathname}#${attempt}`} onError={() => setFailed(true)}>
      {children}
    </CrashBoundary>
  )
}