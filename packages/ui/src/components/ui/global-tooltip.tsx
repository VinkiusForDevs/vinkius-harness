import { useCallback, useEffect, useId, useRef, useState } from 'react'
import { createPortal } from 'react-dom'

import { cn } from '@/lib/utils'

const VIEWPORT_PADDING = 8
const DEFAULT_DELAY_MS = 150
const DEFAULT_SIDE_OFFSET = 6

const TOOLTIP_LAYOUT_CLASS =
  'block w-max max-w-xs whitespace-pre-line rounded-lg border border-border bg-popover px-2.5 py-1.5 text-xs leading-4 text-popover-foreground shadow-float [overflow-wrap:anywhere]'

const TOOLTIP_CONTENT_CLASS = `${TOOLTIP_LAYOUT_CLASS} z-50 motion-safe:animate-in motion-safe:fade-in-0 motion-safe:zoom-in-95 duration-fast ease-emphasized`

interface ActiveSession {
  el: Element
  text: string
  opened: boolean
}

interface OpenState {
  key: number
  text: string
  x: number
  y: number
}

interface GlobalTooltipProps {
  delay?: number
  sideOffset?: number
  className?: string
}

function GlobalTooltip({
  delay = DEFAULT_DELAY_MS,
  sideOffset = DEFAULT_SIDE_OFFSET,
  className,
}: GlobalTooltipProps) {
  const [open, setOpen] = useState<OpenState | null>(null)
  const measurerRef = useRef<HTMLDivElement | null>(null)
  const sessionRef = useRef<ActiveSession | null>(null)
  const timerRef = useRef<number | null>(null)
  const titlesRef = useRef(new Map<Element, string>())
  const openCountRef = useRef(0)
  const tooltipId = useId()

  const closeSession = useCallback(() => {
    if (timerRef.current !== null) {
      window.clearTimeout(timerRef.current)
      timerRef.current = null
    }
    const session = sessionRef.current
    if (!session) return
    sessionRef.current = null
    if (session.opened) {
      session.el.removeAttribute('aria-describedby')
    }
    setOpen(null)
  }, [])

  useEffect(() => {
    const titles = titlesRef.current
    const harvestElement = (el: Element) => {
      const title = el.getAttribute('title')
      if (title === null) return
      if (title.trim().length > 0) {
        titles.set(el, title)
        el.setAttribute('data-title', title)
      } else {
        titles.delete(el)
        el.removeAttribute('data-title')
      }
      el.removeAttribute('title')
    }

    const harvestTree = (root: Element) => {
      if (root.hasAttribute('title')) harvestElement(root)
      root.querySelectorAll('[title]').forEach(harvestElement)
    }

    const observer = new MutationObserver((mutations) => {
      for (const mutation of mutations) {
        if (mutation.type === 'attributes') {
          harvestElement(mutation.target as Element)
        } else {
          for (const node of mutation.addedNodes) {
            if (node instanceof Element) harvestTree(node)
          }
        }
      }
    })

    observer.observe(document.documentElement, {
      subtree: true,
      childList: true,
      attributes: true,
      attributeFilter: ['title'],
    })
    harvestTree(document.documentElement)

    return () => {
      observer.disconnect()
      for (const [el, title] of titles) {
        if (el.isConnected) {
          el.setAttribute('title', title)
          el.removeAttribute('data-title')
        }
      }
      titles.clear()
    }
  }, [])

  useEffect(() => () => {
    measurerRef.current?.remove()
    measurerRef.current = null
  }, [])

  useEffect(() => {
    const findAnchor = (target: EventTarget | null): ActiveSession | null => {
      if (!(target instanceof Element)) return null
      let node: Element | null = target
      while (node && node !== document.body && node !== document.documentElement) {
        if (node.getAttribute('data-global-tooltip') === 'off') return null
        const stored = titlesRef.current.get(node)
        if (stored !== undefined && stored.trim().length > 0) {
          return { el: node, text: stored, opened: false }
        }
        const live = node.getAttribute('title')
        if (live !== null && live.trim().length > 0) {
          return { el: node, text: live, opened: false }
        }
        if (node instanceof HTMLImageElement) {
          const alt = node.getAttribute('alt')
          if (alt !== null && alt.trim().length > 0) {
            return { el: node, text: alt, opened: false }
          }
        }
        node = node.parentElement
      }
      return null
    }

    const measureText = (text: string) => {
      let el = measurerRef.current
      if (!el || !el.isConnected) {
        el = document.createElement('div')
        el.setAttribute('data-slot', 'global-tooltip-measure')
        el.style.cssText =
          'position:fixed;left:-9999px;top:-9999px;visibility:hidden;pointer-events:none;'
        el.className = TOOLTIP_LAYOUT_CLASS
        document.body.appendChild(el)
        measurerRef.current = el
      }
      if (el.textContent !== text) el.textContent = text
      return { width: el.offsetWidth, height: el.offsetHeight }
    }

    const openFor = (anchor: ActiveSession) => {
      sessionRef.current = anchor
      timerRef.current = window.setTimeout(() => {
        timerRef.current = null
        if (sessionRef.current !== anchor) return
        const rect = anchor.el.getBoundingClientRect()
        const size = measureText(anchor.text)
        let x = rect.left + rect.width / 2 - size.width / 2
        x = Math.max(
          VIEWPORT_PADDING,
          Math.min(x, window.innerWidth - size.width - VIEWPORT_PADDING),
        )
        let y = rect.top - size.height - sideOffset
        if (y < VIEWPORT_PADDING) {
          y = Math.min(
            rect.bottom + sideOffset,
            window.innerHeight - size.height - VIEWPORT_PADDING,
          )
        }
        anchor.opened = true
        anchor.el.setAttribute('aria-describedby', tooltipId)
        openCountRef.current += 1
        setOpen({
          key: openCountRef.current,
          text: anchor.text,
          x: Math.round(x),
          y: Math.round(y),
        })
      }, delay)
    }

    const handlePointerOver = (event: PointerEvent) => {
      const next = findAnchor(event.target)
      const current = sessionRef.current
      if (next && current && next.el === current.el) return
      closeSession()
      if (next) openFor(next)
    }

    const handlePointerOut = (event: PointerEvent) => {
      if (event.relatedTarget === null) closeSession()
    }

    const handleClose = () => closeSession()

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') closeSession()
    }

    document.addEventListener('pointerover', handlePointerOver, true)
    document.addEventListener('pointerout', handlePointerOut, true)
    document.addEventListener('pointerdown', handleClose, true)
    document.addEventListener('keydown', handleKeyDown, true)
    window.addEventListener('scroll', handleClose, { capture: true, passive: true })
    window.addEventListener('resize', handleClose)
    window.addEventListener('blur', handleClose)

    return () => {
      document.removeEventListener('pointerover', handlePointerOver, true)
      document.removeEventListener('pointerout', handlePointerOut, true)
      document.removeEventListener('pointerdown', handleClose, true)
      document.removeEventListener('keydown', handleKeyDown, true)
      window.removeEventListener('scroll', handleClose, { capture: true })
      window.removeEventListener('resize', handleClose)
      window.removeEventListener('blur', handleClose)
      closeSession()
    }
  }, [delay, sideOffset, tooltipId, closeSession])

  if (!open || typeof document === 'undefined') return null

  return createPortal(
    <div
      key={open.key}
      id={tooltipId}
      role="tooltip"
      data-slot="global-tooltip"
      style={{ position: 'fixed', left: open.x, top: open.y, pointerEvents: 'none' }}
      className={cn(TOOLTIP_CONTENT_CLASS, className)}
    >
      {open.text}
    </div>,
    document.body,
  )
}

export { GlobalTooltip }
