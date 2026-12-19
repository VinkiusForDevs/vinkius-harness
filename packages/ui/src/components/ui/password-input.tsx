import { useState, type ComponentProps } from 'react'
import { Eye, EyeOff } from 'lucide-react'
import { cn } from '@/lib/utils'
import { Input } from './input'

export function PasswordInput({
  className,
  wrapperClassName,
  toggleAriaLabel,
  ...props
}: ComponentProps<'input'> & { toggleAriaLabel?: string; wrapperClassName?: string }) {
  const [show, setShow] = useState(false)
  return (
    <div className={cn('relative flex w-full', wrapperClassName)}>
      <Input
        type={show ? 'text' : 'password'}
        className={cn('pr-10 flex-1', className)}
        {...props}
      />
      <button
        type="button"
        className="absolute right-0 top-0 flex h-full w-10 items-center justify-center rounded-r-lg text-muted-foreground outline-none transition-colors duration-fast ease-standard hover:text-foreground focus-visible:text-foreground focus-visible:ring-1 focus-visible:ring-inset focus-visible:ring-ring"
        onClick={() => setShow((value) => !value)}
        aria-label={toggleAriaLabel}
        tabIndex={-1}
      >
        {show ? <EyeOff className="size-4" /> : <Eye className="size-4" />}
      </button>
    </div>
  )
}
