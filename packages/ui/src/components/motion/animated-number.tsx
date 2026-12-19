import { animate, useReducedMotion } from 'motion/react'
import { useEffect, useMemo, useRef, useState } from 'react'
import { DURATION_COUNT, EASE_EXPO } from '@/lib/motion'

interface AnimatedNumberProps {
  value: number
  format?: Intl.NumberFormatOptions
  locale?: string
  fromZero?: boolean
  className?: string
}

export function AnimatedNumber({ value, format, locale, fromZero = true, className }: AnimatedNumberProps) {
  const reduceMotion = useReducedMotion()
  const ref = useRef<HTMLSpanElement>(null)
  const current = useRef(fromZero ? 0 : value)
  const [initial] = useState(() => (fromZero ? 0 : value))
  const formatKey = JSON.stringify(format ?? null)
  const formatter = useMemo(() => {
    const lang = locale ?? (typeof document !== 'undefined' ? document.documentElement.lang || undefined : undefined)
    return new Intl.NumberFormat(lang, JSON.parse(formatKey) ?? undefined)
  }, [locale, formatKey])

  useEffect(() => {
    const node = ref.current
    if (!node) return
    if (reduceMotion || !Number.isFinite(value)) {
      current.current = value
      node.textContent = formatter.format(value)
      return
    }
    const controls = animate(current.current, value, {
      duration: DURATION_COUNT,
      ease: EASE_EXPO,
      onUpdate: (latest) => {
        current.current = latest
        node.textContent = formatter.format(latest)
      },
    })
    return () => controls.stop()
  }, [value, formatter, reduceMotion])

  return (
    <span ref={ref} className={className} style={{ fontVariantNumeric: 'tabular-nums' }}>
      {formatter.format(reduceMotion ? value : initial)}
    </span>
  )
}
