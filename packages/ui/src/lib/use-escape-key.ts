import { useEffect, useRef } from 'react'

export function useEscapeKey(
  handler: (event: globalThis.KeyboardEvent) => void,
  active: boolean,
  capture = false,
): void {
  const saved = useRef(handler)
  saved.current = handler

  useEffect(() => {
    if (!active) return
    const onKeyDown = (event: globalThis.KeyboardEvent) => {
      if (event.key === 'Escape') saved.current(event)
    }
    window.addEventListener('keydown', onKeyDown, capture)
    return () => window.removeEventListener('keydown', onKeyDown, capture)
  }, [active, capture])
}
