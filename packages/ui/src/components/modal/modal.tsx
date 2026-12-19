import type { ReactNode } from 'react'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { staggerStyle } from '@/lib/motion'

interface ModalProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  size?: string
  contentClassName?: string
  title: string
  description?: ReactNode
  children?: ReactNode
  footer?: ReactNode
}

export function Modal({
  open,
  onOpenChange,
  size = 'sm:max-w-md',
  contentClassName,
  title,
  description,
  children,
  footer,
}: ModalProps) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className={`${size} ${contentClassName ?? ''}`}>
        <DialogHeader>
          <DialogTitle>{title}</DialogTitle>
          {description && <DialogDescription>{description}</DialogDescription>}
        </DialogHeader>
        {children && (
          <div className="mt-4 motion-safe:animate-in motion-safe:fade-in-0 motion-safe:slide-in-from-bottom-1 duration-base ease-emphasized" style={staggerStyle(60)}>
            {children}
          </div>
        )}
        {footer && <DialogFooter>{footer}</DialogFooter>}
      </DialogContent>
    </Dialog>
  )
}
