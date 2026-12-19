import * as React from 'react'
import { cva, type VariantProps } from 'class-variance-authority'
import type { Hue } from '@/lib/hue'
import { cn } from '@/lib/utils'

/**
 * The square pastel chip that carries a feature or section icon. Its colour is
 * a Vinking hue: set `hue`, or let a `hue-cycle` parent hand one out. With no
 * hue it is the neutral linen chip, never a cold grey.
 */
const iconChipVariants = cva(
  'inline-flex shrink-0 items-center justify-center rounded-lg bg-hue-soft text-hue-ink transition-colors duration-fast ease-standard [&_svg]:pointer-events-none [&_svg]:shrink-0',
  {
    variants: {
      size: {
        sm: 'size-8 [&_svg:not([class*="size-"])]:size-4',
        md: 'size-10 [&_svg:not([class*="size-"])]:size-5',
      },
    },
    defaultVariants: { size: 'md' },
  },
)

function IconChip({
  className,
  size,
  hue,
  ...props
}: React.ComponentProps<'span'> & VariantProps<typeof iconChipVariants> & { hue?: Hue }) {
  return (
    <span
      data-slot="icon-chip"
      data-hue={hue}
      aria-hidden="true"
      className={cn(iconChipVariants({ size }), className)}
      {...props}
    />
  )
}

export { IconChip }
