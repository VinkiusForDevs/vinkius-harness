import { AnimatePresence, motion, useReducedMotion, type HTMLMotionProps } from 'motion/react'
import { DURATION_FAST, EASE_STANDARD, LAYOUT } from '@/lib/motion'

type CollapseProps = Omit<HTMLMotionProps<'div'>, 'initial' | 'animate' | 'exit'> & {
  open: boolean
  animateFirst?: boolean
}

export function Collapse({ open, animateFirst = false, children, style, ...props }: CollapseProps) {
  const reduceMotion = useReducedMotion()
  if (reduceMotion) return open ? <motion.div style={style} {...props}>{children}</motion.div> : null
  return (
    <AnimatePresence initial={animateFirst}>
      {open ? (
        <motion.div
          key="collapse"
          initial={{ height: 0, opacity: 0 }}
          animate={{ height: 'auto', opacity: 1, transition: { height: LAYOUT, opacity: { ...LAYOUT, delay: 0.04 } } }}
          exit={{ height: 0, opacity: 0, transition: { height: LAYOUT, opacity: { duration: DURATION_FAST, ease: EASE_STANDARD } } }}
          style={{ overflow: 'hidden', ...style }}
          {...props}
        >
          {children}
        </motion.div>
      ) : null}
    </AnimatePresence>
  )
}
