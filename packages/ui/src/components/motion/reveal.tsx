import { motion, useReducedMotion, type HTMLMotionProps } from 'motion/react'
import { PRESETS, staggerDelay, type MotionPreset } from '@/lib/motion'

type RevealProps = Omit<HTMLMotionProps<'div'>, 'initial' | 'animate' | 'exit'> & {
  preset?: MotionPreset
  index?: number
  delay?: number
}

export function Reveal({ preset = 'rise', index, delay = 0, transition, ...props }: RevealProps) {
  const reduceMotion = useReducedMotion()
  const recipe = PRESETS[preset]
  if (reduceMotion) return <motion.div {...props} />
  const wait = (index != null ? staggerDelay(index) : 0) + delay
  return (
    <motion.div
      initial={false}
      animate={{ ...recipe.animate, transition: { ...recipe.animate.transition, delay: wait, ...transition } }}
      exit={recipe.exit}
      {...props}
    />
  )
}
