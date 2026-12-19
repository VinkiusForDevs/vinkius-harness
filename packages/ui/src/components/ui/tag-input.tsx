import { useState, type KeyboardEvent } from 'react'
import { LoaderCircle, Sparkles, X } from 'lucide-react'
import { AnimatePresence, motion, useReducedMotion } from 'motion/react'
import { cn } from '@/lib/utils'
import { LAYOUT, PRESETS, transition } from '@/lib/motion'

export interface TagInputProps {
  value: string[]
  onChange: (tags: string[]) => void
  suggestions?: string[]
  aiSuggestions?: string[]
  aiLoading?: boolean
  aiLabel?: string
  placeholder?: string
  disabled?: boolean
  id?: string
  max?: number
  maxTagLength?: number
  className?: string
}

export function TagInput({
  value,
  onChange,
  suggestions = [],
  aiSuggestions = [],
  aiLoading = false,
  aiLabel,
  placeholder,
  disabled = false,
  id,
  max = 12,
  maxTagLength = 32,
  className,
}: TagInputProps) {
  const [draft, setDraft] = useState('')
  const reduceMotion = useReducedMotion()
  const remaining = Math.max(0, max - value.length)

  const normalize = (raw: string): string => raw.trim().slice(0, maxTagLength)

  const commit = (raw: string): void => {
    const tag = normalize(raw)
    if (!tag || remaining === 0) return
    const exists = value.some((existing) => existing.toLowerCase() === tag.toLowerCase())
    if (!exists) onChange([...value, tag])
    setDraft('')
  }

  const remove = (tag: string): void => {
    onChange(value.filter((existing) => existing !== tag))
  }

  const handleKeyDown = (event: KeyboardEvent<HTMLInputElement>): void => {
    if (event.key === 'Enter' || event.key === ',' || event.key === ';') {
      event.preventDefault()
      commit(draft)
      return
    }
    if (event.key === 'Backspace' && draft === '' && value.length > 0) {
      event.preventDefault()
      onChange(value.slice(0, -1))
    }
  }

  const handleBlur = (): void => {
    if (draft.trim()) commit(draft)
  }

  const notPicked = (candidate: string): boolean =>
    !value.some((existing) => existing.toLowerCase() === candidate.toLowerCase())
  const openAiSuggestions = aiSuggestions.filter((s) => remaining > 0 && notPicked(s))
  const openSuggestions = suggestions.filter((s) => remaining > 0 && notPicked(s))

  return (
    <div className={cn('flex flex-col gap-2', className)}>
      <div
        className={cn(
          'flex min-h-8 w-full flex-wrap items-center gap-1.5 rounded-lg border border-input bg-input/30 px-2 py-1.5',
          'focus-within:border-ring focus-within:ring-3 focus-within:ring-ring/20 disabled:cursor-not-allowed disabled:opacity-50',
          'transition-[border-color,box-shadow] duration-fast ease-standard hover:border-foreground/20',
        )}
      >
        <AnimatePresence initial={false}>
          {value.map((tag) => (
            <motion.span
              key={tag}
              layout={!reduceMotion}
              initial={reduceMotion ? false : PRESETS.pop.initial}
              animate={PRESETS.pop.animate}
              exit={reduceMotion ? undefined : PRESETS.pop.exit}
              transition={transition(reduceMotion, LAYOUT)}
              className="inline-flex max-w-full items-center gap-1 rounded-sm bg-muted px-1.5 py-0.5 text-2xs font-medium text-foreground"
            >
              <span className="truncate">{tag}</span>
              <button
                type="button"
                onClick={() => remove(tag)}
                disabled={disabled}
                className="shrink-0 rounded-xs text-muted-foreground transition-colors duration-fast ease-standard hover:text-foreground focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring disabled:cursor-not-allowed"
                aria-label={`Remove ${tag}`}
              >
                <X className="size-3" strokeWidth={2} aria-hidden />
              </button>
            </motion.span>
          ))}
        </AnimatePresence>
        <input
          id={id}
          value={draft}
          onChange={(event) => setDraft(event.currentTarget.value)}
          onKeyDown={handleKeyDown}
          onBlur={handleBlur}
          placeholder={value.length === 0 ? placeholder : undefined}
          disabled={disabled || remaining === 0}
          maxLength={maxTagLength}
          className="h-5 min-w-16 flex-1 bg-transparent text-sm text-foreground outline-none placeholder:text-muted-foreground/70 disabled:cursor-not-allowed"
        />
      </div>
      {(openAiSuggestions.length > 0 || aiLoading) && aiLabel ? (
        <div className="flex flex-col gap-1.5">
          <p className="inline-flex items-center gap-1.5 text-2xs leading-4 text-muted-foreground">
            <Sparkles className="size-3 shrink-0 text-vinkius-ink" strokeWidth={1.8} aria-hidden />
            <span className="min-w-0 flex-1 truncate">{aiLabel}</span>
            {aiLoading ? (
              <LoaderCircle className="size-3 shrink-0 animate-spin text-muted-foreground/70" strokeWidth={2} aria-hidden />
            ) : null}
          </p>
          {openAiSuggestions.length > 0 ? (
            <div className="flex flex-wrap items-center gap-1.5">
              {openAiSuggestions.map((suggestion) => (
                <button
                  key={suggestion}
                  type="button"
                  onClick={() => commit(suggestion)}
                  disabled={disabled}
                  className="inline-flex items-center rounded-sm border border-vinkius-ink/40 bg-vinkius/10 px-1.5 py-0.5 text-2xs font-medium text-foreground transition-colors duration-fast ease-standard hover:border-vinkius-ink hover:bg-vinkius/20 focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring disabled:cursor-not-allowed"
                >
                  {suggestion}
                </button>
              ))}
            </div>
          ) : null}
        </div>
      ) : null}
      {openSuggestions.length > 0 ? (
        <div className="flex flex-wrap items-center gap-1.5">
          {openSuggestions.map((suggestion) => (
            <button
              key={suggestion}
              type="button"
              onClick={() => commit(suggestion)}
              disabled={disabled}
              className="inline-flex items-center rounded-sm border border-dashed border-border px-1.5 py-0.5 text-2xs font-medium text-muted-foreground transition-colors duration-fast ease-standard hover:border-ring hover:text-foreground focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring disabled:cursor-not-allowed"
            >
              {suggestion}
            </button>
          ))}
        </div>
      ) : null}
    </div>
  )
}
