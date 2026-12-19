import { useEffect, useRef } from 'react'

export function useInterval(callback: () => void, delayMs: number, active = true): void {
  const saved = useRef(callback)
  saved.current = callback
  useEffect(() => {
    if (!active) return
    const id = window.setInterval(() => saved.current(), delayMs)
    return () => window.clearInterval(id)
  }, [delayMs, active])
}
