
import type { Transition } from 'motion/react'


export const EASE_EXPO: [number, number, number, number] = [0.16, 1, 0.3, 1]

export const EASE_STANDARD: [number, number, number, number] = [0.2, 0, 0, 1]

export const EASE_LOOP = 'easeInOut' as const


export const DURATION_VANISH = 0.08
export const DURATION_FAST = 0.14
export const DURATION_ENTER = 0.2
export const DURATION_LAYOUT = 0.32
export const DURATION_COUNT = 0.64
export const DURATION_SWEEP = 1.6


export const MS = {
  vanish: 80,
  fast: 140,
  base: 200,
  layout: 320,
  flair: 640,
} as const


export const SPRING_PILL: Transition = { type: 'spring', bounce: 0.18, duration: 0.5 }

export const SPRING_GLIDE: Transition = { type: 'spring', stiffness: 420, damping: 34 }

export const SPRING_POP: Transition = { type: 'spring', stiffness: 600, damping: 20 }

export const SPRING_TICK: Transition = { type: 'spring', stiffness: 500, damping: 28 }

export const SPRING_ICON: Transition = { type: 'spring', bounce: 0.3, duration: 0.4 }

export const SPRING_RISE: Transition = { type: 'spring', bounce: 0.25, duration: 0.6 }

export const SPRING_SIDEBAR: Transition = { type: 'spring', bounce: 0.1, duration: 0.32 }


export const STAGGER_GRID_MS = 50

export const STAGGER_STEP_MS = 40
const STAGGER_CAP_MS = 300

export function staggerDelay(index: number, stepMs = STAGGER_STEP_MS, cap = STAGGER_CAP_MS): number {
  return Math.min(Math.max(index, 0) * stepMs, cap) / 1000
}


export const ENTER: Transition = { duration: DURATION_ENTER, ease: EASE_EXPO }
export const EXIT: Transition = { duration: DURATION_FAST, ease: EASE_STANDARD }
export const LAYOUT: Transition = { duration: DURATION_LAYOUT, ease: EASE_EXPO }


export const RISE_PX = 6

export const PRESETS = {
  fade: {
    initial: { opacity: 0 },
    animate: { opacity: 1, transition: ENTER },
    exit: { opacity: 0, transition: EXIT },
  },
  rise: {
    initial: { opacity: 0, y: RISE_PX },
    animate: { opacity: 1, y: 0, transition: ENTER },
    exit: { opacity: 0, y: RISE_PX / 2, transition: EXIT },
  },
  pop: {
    initial: { opacity: 0, scale: 0.96 },
    animate: { opacity: 1, scale: 1, transition: ENTER },
    exit: { opacity: 0, scale: 0.98, transition: EXIT },
  },
  swap: {
    initial: { opacity: 0, y: RISE_PX + 2 },
    animate: { opacity: 1, y: 0, transition: ENTER },
    exit: { opacity: 0, y: -(RISE_PX / 2), transition: { duration: DURATION_VANISH, ease: EASE_STANDARD } },
  },
} as const

export type MotionPreset = keyof typeof PRESETS

export function staggerStyle(
  delayMs: number,
  cap = STAGGER_CAP_MS,
): { animationDelay: string; animationFillMode: 'backwards' } {
  return {
    animationDelay: `${Math.min(delayMs, cap)}ms`,
    animationFillMode: 'backwards',
  }
}


export const NO_MOTION: Transition = { duration: 0 }

export function transition(reduceMotion: boolean | null, t: Transition): Transition {
  return reduceMotion ? NO_MOTION : t
}
