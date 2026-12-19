import { useEffect, useRef } from 'react'

export function useSingleFlightEffect(
  key: string,
  task: () => Promise<unknown> | unknown,
  deps: React.DependencyList,
): void {
  const inFlightRef = useRef<{ key: string; promise: Promise<unknown> } | null>(null)

  useEffect(() => {
    if (inFlightRef.current?.key === key) return

    let promise: Promise<unknown>
    try {
      promise = Promise.resolve(task())
    } catch {
      promise = Promise.resolve()
    }
    inFlightRef.current = { key, promise }
    void promise
      .finally(() => {
        if (inFlightRef.current?.key === key) inFlightRef.current = null
      })
      .catch(() => {})
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, deps)
}
