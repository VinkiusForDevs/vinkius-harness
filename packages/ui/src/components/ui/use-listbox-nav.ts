import { useCallback, useEffect, useRef, useState, type KeyboardEvent } from 'react'

export interface ListboxNavOptions {
  open: boolean
  count: number
  activeIndex: number
  onSelect: (index: number) => void
}

export type ListboxNav = ReturnType<typeof useListboxNav>

export function useListboxNav({ open, count, activeIndex, onSelect }: ListboxNavOptions) {
  const [highlightedIndex, setHighlightedIndex] = useState(-1)
  const optionRefs = useRef<Array<HTMLElement | null>>([])
  const listRef = useRef<HTMLElement | null>(null)
  const keyboardActiveRef = useRef(false)

  const registerOption = useCallback(
    (index: number) => (element: HTMLElement | null) => {
      optionRefs.current[index] = element
    },
    [],
  )

  const registerList = useCallback((element: HTMLElement | null) => {
    listRef.current = element
  }, [])

  useEffect(() => {
    if (!open || count === 0) return
    keyboardActiveRef.current = false
    setHighlightedIndex(-1)
    const raf = requestAnimationFrame(() => {
      listRef.current?.focus()
    })
    return () => cancelAnimationFrame(raf)
  }, [open, count])

  useEffect(() => {
    if (!keyboardActiveRef.current || !open || count === 0 || highlightedIndex < 0) return
    const element = optionRefs.current[highlightedIndex]
    element?.focus()
    element?.scrollIntoView({ block: 'nearest' })
  }, [highlightedIndex, open, count])

  const startIndex = activeIndex >= 0 ? activeIndex : 0

  const handleKeyDown = (event: KeyboardEvent) => {
    if (count === 0) return
    switch (event.key) {
      case 'ArrowDown':
        event.preventDefault()
        keyboardActiveRef.current = true
        setHighlightedIndex((index) => (index < 0 ? startIndex : (index + 1) % count))
        break
      case 'ArrowUp':
        event.preventDefault()
        keyboardActiveRef.current = true
        setHighlightedIndex((index) => (index < 0 ? startIndex : (index - 1 + count) % count))
        break
      case 'Home':
        event.preventDefault()
        keyboardActiveRef.current = true
        setHighlightedIndex(0)
        break
      case 'End':
        event.preventDefault()
        keyboardActiveRef.current = true
        setHighlightedIndex(count - 1)
        break
      case 'Enter':
      case ' ':
        event.preventDefault()
        if (highlightedIndex < 0) break
        onSelect(highlightedIndex)
        break
      default:
        break
    }
  }

  return { highlightedIndex, registerOption, registerList, handleKeyDown }
}
