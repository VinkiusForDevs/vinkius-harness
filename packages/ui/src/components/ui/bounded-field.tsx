import type { ReactNode } from 'react'
import { CharacterCounter } from './character-counter'
import { Input } from './input'

export function BoundedField({
  id,
  label,
  value,
  max,
  onChange,
  maxLength,
  required,
  placeholder,
  disabled,
}: {
  id: string
  label: ReactNode
  value: string
  max: number
  onChange: (value: string) => void
  maxLength?: number
  required?: boolean
  placeholder?: string
  disabled?: boolean
}) {
  return (
    <div className="flex flex-col gap-1.5">
      <div className="flex items-end justify-between gap-3">
        <label htmlFor={id} className="text-sm font-medium text-foreground">
          {label}
          {required ? <span className="text-destructive"> *</span> : null}
        </label>
        <CharacterCounter value={value.length} max={max} />
      </div>
      <Input
        id={id}
        value={value}
        onChange={(event) => onChange(event.currentTarget.value)}
        maxLength={maxLength ?? max}
        placeholder={placeholder}
        disabled={disabled}
      />
    </div>
  )
}
