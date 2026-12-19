import { useEffect, useState, type RefObject } from 'react'
import { ArrowUp } from 'lucide-react'
import { useTranslation } from '@/core'
import { cn } from '@/lib/utils'

export function ScrollToTopButton({
  scrollRef,
  threshold = 400,
  className,
}: {
  scrollRef: RefObject<HTMLDivElement | null>
  threshold?: number
  className?: string
}) {
  const { t } = useTranslation()
  const [visible, setVisible] = useState(false)
  useEffect(() => {
    const node = scrollRef.current
    if (!node) return
    const onScroll = () => setVisible(node.scrollTop > threshold)
    onScroll()
    node.addEventListener('scroll', onScroll, { passive: true })
    return () => node.removeEventListener('scroll', onScroll)
  }, [scrollRef, threshold])
  return (
    <button
      type="button"
      aria-label={t('search.backToTop')}
      title={t('search.backToTop')}
      onClick={() => scrollRef.current?.scrollTo({ top: 0, behavior: 'smooth' })}
      className={cn(
        'absolute right-6 bottom-6 z-20 flex size-10 items-center justify-center rounded-full border border-border bg-background/95 text-foreground shadow-float backdrop-blur focus-ring sm:right-8',
        'transition-[opacity,transform,background-color] duration-base ease-emphasized hover:bg-accent motion-reduce:transition-none pointer-coarse:active:scale-[0.97]',
        visible ? 'pointer-events-auto translate-y-0 opacity-100' : 'pointer-events-none translate-y-2 opacity-0',
        className,
      )}
    >
      <ArrowUp className="size-4" />
    </button>
  )
}
