import { useEffect, useRef, useState } from 'react'
import { cn } from '@/lib/utils'

export interface MarqueeTextProps {
  text: string
  className?: string
}

export function MarqueeText({ text, className }: MarqueeTextProps) {
  const containerRef = useRef<HTMLSpanElement>(null)
  const idleRef = useRef<HTMLSpanElement>(null)
  const trackRef = useRef<HTMLSpanElement>(null)
  const [overflow, setOverflow] = useState(0)

  useEffect(() => {
    const container = containerRef.current
    const textEl = idleRef.current
    if (!container || !textEl) return

    const measure = () => {
      const diff = textEl.scrollWidth - container.clientWidth
      setOverflow(diff > 1 ? diff : 0)
    }

    measure()
    const observer = new ResizeObserver(measure)
    observer.observe(container)
    observer.observe(textEl)
    return () => observer.disconnect()
  }, [text])

  const overflowing = overflow > 0

  useEffect(() => {
    const container = containerRef.current
    const track = trackRef.current
    const textEl = idleRef.current
    if (!container || !track || !textEl || !overflowing) return

    const group = container.closest<HTMLElement>('[class~="group/session"], [class~="group/space"]')
    if (!group) return

    let animation: Animation | null = null
    const gap = 16
    const distance = textEl.scrollWidth + gap
    const duration = Math.max(2600, (distance / 34) * 1000)

    const start = () => {
      animation?.cancel()
      animation = track.animate(
        [
          { transform: 'translateX(0)' },
          { transform: `translateX(-${distance}px)` },
        ],
        {
          duration,
          easing: 'linear',
          iterations: Infinity,
        },
      )
    }
    const stop = () => {
      animation?.cancel()
      animation = null
    }

    group.addEventListener('pointerenter', start)
    group.addEventListener('pointerleave', stop)
    group.addEventListener('focusin', start)
    group.addEventListener('focusout', stop)
    return () => {
      group.removeEventListener('pointerenter', start)
      group.removeEventListener('pointerleave', stop)
      group.removeEventListener('focusin', start)
      group.removeEventListener('focusout', stop)
      stop()
    }
  }, [overflow, overflowing])

  return (
    <span
      ref={containerRef}
      className={cn('relative block min-w-0 overflow-hidden leading-5', className)}
    >
      { }
      <span
        ref={idleRef}
        className={cn(
          'block truncate whitespace-normal sm:whitespace-nowrap',
          overflowing && 'group-hover/session:invisible group-hover/project:invisible',
        )}
      >
        {text}
      </span>

      { }
      {overflowing ? (
        <span
          aria-hidden="true"
          className="absolute inset-0 hidden items-center group-hover/session:flex group-hover/project:flex"
        >
          <span ref={trackRef} className="flex w-max gap-4 will-change-transform">
            <span className="block w-max whitespace-normal sm:whitespace-nowrap">{text}</span>
            <span className="block w-max whitespace-normal sm:whitespace-nowrap">{text}</span>
          </span>
        </span>
      ) : null}
    </span>
  )
}
