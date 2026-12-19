import { useMemo } from 'react'

export function useContentGate(loading: boolean, hasContent: boolean): {
  showPlaceholder: boolean
  showBody: boolean
} {
  return useMemo(
    () => ({
      showPlaceholder: loading && !hasContent,
      showBody: !loading || hasContent,
    }),
    [loading, hasContent],
  )
}
