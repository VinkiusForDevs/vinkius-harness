import { useRef, type ClipboardEvent, type KeyboardEvent } from 'react'
import { cn } from '@/lib/utils'

export function InputOTP({
  value,
  onChange,
  length = 6,
  pattern = /\d/,
  disabled,
  invalid,
  autoFocus,
  className,
}: {
  value: string
  onChange: (value: string) => void
  length?: number
  pattern?: RegExp
  disabled?: boolean
  invalid?: boolean
  autoFocus?: boolean
  className?: string
}) {
  const boxes = useRef<Array<HTMLInputElement | null>>([])
  const focusBox = (index: number) => {
    const clamped = Math.max(0, Math.min(index, length - 1))
    boxes.current[clamped]?.focus()
    boxes.current[clamped]?.select()
  }
  const handleChange = (index: number, raw: string) => {
    const accepted = raw.split('').filter((char) => pattern.test(char)).join('')
    if (!accepted) return
    const next = value.split('')
    accepted.split('').forEach((char, offset) => {
      const target = index + offset
      if (target < length) next[target] = char
    })
    onChange(next.slice(0, length).join(''))
    focusBox(Math.min(index + accepted.length, length - 1))
  }
  const handleKeyDown = (index: number, event: KeyboardEvent<HTMLInputElement>) => {
    if (event.key === 'Backspace') {
      event.preventDefault()
      const next = value.split('')
      if (next[index]) {
        next[index] = ''
        onChange(next.join(''))
      } else {
        const target = index - 1
        if (target >= 0) {
          next[target] = ''
          onChange(next.join(''))
          focusBox(target)
        }
      }
      return
    }
    if (event.key === 'ArrowLeft') {
      event.preventDefault()
      focusBox(index - 1)
      return
    }
    if (event.key === 'ArrowRight') {
      event.preventDefault()
      focusBox(index + 1)
    }
  }
  const handlePaste = (index: number, event: ClipboardEvent<HTMLInputElement>) => {
    event.preventDefault()
    const pasted = event.clipboardData.getData('text')
    const accepted = pasted.split('').filter((char) => pattern.test(char)).join('')
    if (!accepted) return
    const next = value.split('')
    accepted.split('').forEach((char, offset) => {
      const target = index + offset
      if (target < length) next[target] = char
    })
    onChange(next.slice(0, length).join(''))
    focusBox(Math.min(index + accepted.length, length - 1))
  }
  const chars = value.split('')
  return (
    <div
      className={cn('flex items-center justify-between gap-2 sm:gap-3', className)}
      role="group"
      aria-invalid={invalid || undefined}
    >
      {Array.from({ length }).map((_, index) => {
        const char = chars[index] ?? ''
        return (
          <input
            key={index}
            ref={(element) => {
              boxes.current[index] = element
            }}
            type="text"
            inputMode="numeric"
            autoComplete={index === 0 ? 'one-time-code' : 'off'}
            maxLength={length}
            value={char}
            disabled={disabled}
            aria-invalid={invalid || undefined}
            autoFocus={autoFocus && index === 0}
            onChange={(event) => handleChange(index, event.target.value)}
            onKeyDown={(event) => handleKeyDown(index, event)}
            onPaste={(event) => handlePaste(index, event)}
            onFocus={(event) => event.target.select()}
            className={cn(
              'flex h-12 w-full min-w-0 flex-1 rounded-lg border border-input bg-input/30 text-center text-lg font-medium text-foreground tabular-nums outline-none transition-[color,background-color,border-color,box-shadow] duration-fast ease-standard selection:bg-primary/20 placeholder:text-muted-foreground/70 hover:border-foreground/20 focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/20 disabled:cursor-not-allowed disabled:opacity-50',
              'dark:bg-background',
              invalid
                ? 'border-destructive aria-invalid:border-destructive/50 dark:aria-invalid:border-destructive/50'
                : null,
            )}
          />
        )
      })}
    </div>
  )
}
