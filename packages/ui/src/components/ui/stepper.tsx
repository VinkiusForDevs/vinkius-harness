import * as React from "react"
import { Check } from "lucide-react"
import { motion, useReducedMotion } from "motion/react"

import { cn } from "@/lib/utils"
import { LAYOUT, SPRING_TICK, SPRING_GLIDE, transition } from "@/lib/motion"

/**
 * THE STEPPER: one pattern for every wizard. Each step is an equal column,
 * its number on the rail and its name under it (two lines at most), so any
 * number of steps fits the width and nothing ever scrolls sideways. On a
 * phone the names under the rail give way to the current step's name, said
 * once below it; every name stays for screen readers.
 */
function Stepper({
  steps,
  value,
  onStepSelect,
  isStepSelectable,
  className,
  ...props
}: React.ComponentProps<"div"> & {
  steps: string[]
  value: number
  onStepSelect?: (step: number) => void
  /** Which steps besides the current one can be opened; absent = only the completed ones. */
  isStepSelectable?: (step: number) => boolean
}) {
  const ringId = `stepper-active-${React.useId()}`
  return (
    <div data-slot="stepper" className={cn("w-full min-w-0", className)} {...props}>
      <ol
        className="grid w-full"
        style={{ gridTemplateColumns: `repeat(${steps.length}, minmax(0, 1fr))` }}
      >
        {steps.map((label, index) => {
          const completed = index < value
          const current = index === value
          const selectable = Boolean(onStepSelect) && !current && (isStepSelectable ? isStepSelectable(index) : completed)
          const content = (
            <>
              <StepMarker index={index} completed={completed} current={current} ringId={ringId} interactive={selectable} />
              <span
                className={cn(
                  "mt-2 line-clamp-2 max-w-full px-1 text-center text-xs leading-4 [overflow-wrap:anywhere] max-sm:sr-only",
                  current || completed ? "font-medium text-foreground" : "text-muted-foreground",
                )}
              >
                {label}
              </span>
            </>
          )
          return (
            <li
              key={label}
              aria-current={current ? "step" : undefined}
              className="relative flex min-w-0 flex-col items-center"
            >
              {index < steps.length - 1 ? <StepperConnector filled={index < value} /> : null}
              {selectable ? (
                <button
                  type="button"
                  onClick={() => onStepSelect?.(index)}
                  className="group flex min-w-0 max-w-full flex-col items-center rounded-md outline-none focus-ring"
                >
                  {content}
                </button>
              ) : (
                <span className="flex min-w-0 max-w-full flex-col items-center">{content}</span>
              )}
            </li>
          )
        })}
      </ol>
      {steps[value] !== undefined ? (
        <p aria-hidden={true} className="mt-2 truncate text-center text-xs font-medium text-foreground sm:hidden">
          {steps[value]}
        </p>
      ) : null}
    </div>
  )
}

/** The line from a step's marker to the next one's, across the gap between the two columns. */
function StepperConnector({ filled }: { filled: boolean }) {
  const reduceMotion = useReducedMotion()
  return (
    <span
      aria-hidden={true}
      className="absolute top-3.5 left-[calc(50%+1.25rem)] right-[calc(-50%+1.25rem)] h-px bg-border"
    >
      <motion.span
        initial={false}
        animate={{ scaleX: filled ? 1 : 0 }}
        transition={transition(reduceMotion, LAYOUT)}
        className={cn(
          "absolute inset-0 origin-left bg-primary",
          !filled && "origin-right",
        )}
      />
    </span>
  )
}

function StepMarker({
  index,
  completed,
  current,
  ringId,
  interactive,
}: {
  index: number
  completed: boolean
  current: boolean
  ringId: string
  interactive?: boolean
}) {
  const reduceMotion = useReducedMotion()
  return (
    <span
      className={cn(
        "relative flex size-7 shrink-0 items-center justify-center rounded-full border bg-background text-xs font-medium tabular-nums transition-colors duration-layout ease-standard motion-reduce:transition-none",
        completed && "border-primary bg-primary text-primary-foreground",
        current && "border-primary text-primary",
        !completed && !current && "border-border text-muted-foreground",
        interactive && "group-hover:bg-primary/10",
      )}
    >
      { }
      {current ? (
        <motion.span
          layoutId={ringId}
          initial={false}
          transition={transition(reduceMotion, SPRING_GLIDE)}
          className="absolute -inset-1 rounded-full border border-primary/60"
          aria-hidden={true}
        />
      ) : null}
      {completed ? (
        <motion.span
          initial={{ scale: 0.4, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          transition={transition(reduceMotion, SPRING_TICK)}
          className="flex"
        >
          <Check className="size-3.5" strokeWidth={2.4} />
        </motion.span>
      ) : (
        <span className="relative">{index + 1}</span>
      )}
    </span>
  )
}

export { Stepper }
