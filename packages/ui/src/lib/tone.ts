export type Tone = 'success' | 'warning' | 'danger' | 'info' | 'accent' | 'neutral'

interface ToneRecipe {
  text: string
  pill: string
  chip: string
  notice: string
  dot: string
  border: string
  ring: string
}

export const TONE: Record<Tone, ToneRecipe> = {
  success: {
    text: 'text-success',
    pill: 'border border-success/25 bg-success/10 text-success',
    chip: 'bg-success/10 text-success',
    notice: 'border border-success/25 bg-success/5',
    dot: 'bg-success',
    border: 'border-success/30',
    ring: 'ring-1 ring-inset ring-success/35',
  },
  warning: {
    text: 'text-warning',
    pill: 'border border-warning/25 bg-warning/10 text-warning',
    chip: 'bg-warning/10 text-warning',
    notice: 'border border-warning/25 bg-warning/5',
    dot: 'bg-warning',
    border: 'border-warning/30',
    ring: 'ring-1 ring-inset ring-warning/35',
  },
  danger: {
    text: 'text-destructive',
    pill: 'border border-destructive/25 bg-destructive/10 text-destructive',
    chip: 'bg-destructive/10 text-destructive',
    notice: 'border border-destructive/25 bg-destructive/5',
    dot: 'bg-destructive',
    border: 'border-destructive/30',
    ring: 'ring-1 ring-inset ring-destructive/35',
  },
  info: {
    text: 'text-info',
    pill: 'border border-info/25 bg-info/10 text-info',
    chip: 'bg-info/10 text-info',
    notice: 'border border-info/25 bg-info/5',
    dot: 'bg-info',
    border: 'border-info/30',
    ring: 'ring-1 ring-inset ring-info/35',
  },
  accent: {
    text: 'text-primary',
    pill: 'border border-primary/25 bg-primary/10 text-primary',
    chip: 'bg-primary/10 text-primary',
    notice: 'border border-primary/25 bg-primary/5',
    dot: 'bg-primary',
    border: 'border-primary/30',
    ring: 'ring-1 ring-inset ring-primary/35',
  },
  neutral: {
    text: 'text-muted-foreground',
    pill: 'border border-border/70 bg-muted/60 text-muted-foreground',
    chip: 'bg-muted text-muted-foreground',
    notice: 'border border-border/70 bg-muted/30',
    dot: 'bg-muted-foreground/50',
    border: 'border-border',
    ring: 'ring-1 ring-inset ring-border',
  },
}
