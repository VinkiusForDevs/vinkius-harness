import { AnimatePresence, motion, useReducedMotion, type HTMLMotionProps } from 'motion/react'
import type { Key } from 'react'
import { PRESETS, type MotionPreset } from '@/lib/motion'

type FadeSwapProps = Omit<HTMLMotionProps<'div'>, 'initial' | 'animate' | 'exit'> & {
  swapKey: Key
  preset?: MotionPreset
  animateFirst?: boolean
}

export function FadeSwap({ swapKey, preset = 'swap', animateFirst = false, children, ...props }: FadeSwapProps) {
  const reduceMotion = useReducedMotion()
  if (reduceMotion) {
    return (
      <motion.div key={swapKey} {...props}>
        {children}
      </motion.div>
    )
  }
  const recipe = PRESETS[preset]
  return (
    <AnimatePresence mode="wait" initial={animateFirst}>
      <motion.div key={swapKey} initial={recipe.initial} animate={recipe.animate} exit={recipe.exit} {...props}>
        {children}
      </motion.div>
    </AnimatePresence>
  )
}
