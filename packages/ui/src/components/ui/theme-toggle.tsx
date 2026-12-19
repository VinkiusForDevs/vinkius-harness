import { useId } from 'react'
import { Monitor, Moon, Sun } from 'lucide-react'
import { motion, useReducedMotion } from 'motion/react'
import { cn } from '@/lib/utils'
import { SPRING_PILL, transition } from '@/lib/motion'
import { useThemeStore, useTranslation, type ThemeMode, type TranslationKey } from '@/core'

export function ThemeToggle() {
  const { mode, setMode } = useThemeStore()
  const { t } = useTranslation()
  const reduceMotion = useReducedMotion()
  const pillId = `theme-toggle-pill-${useId()}`
  const themes: { value: ThemeMode; icon: typeof Sun; labelKey: TranslationKey }[] = [
    { value: 'light', icon: Sun, labelKey: 'theme.light' },
    { value: 'dark', icon: Moon, labelKey: 'theme.dark' },
    { value: 'system', icon: Monitor, labelKey: 'theme.system' },
  ]
  return (
    <div className="flex items-center gap-1 rounded-lg bg-muted p-1">
      {themes.map(({ value, icon: Icon, labelKey }) => {
        const label = t(labelKey)
        const active = mode === value
        return (
          <button
            key={value}
            onClick={() => setMode(value)}
            className={cn(
              'relative rounded-md p-1.5 transition-colors duration-fast ease-standard focus-ring',
              active ? 'text-foreground' : 'text-muted-foreground hover:text-foreground'
            )}
            aria-label={t('theme.label', { name: label })}
          >
            {active ? (
              <motion.span
                layoutId={pillId}
                initial={false}
                transition={transition(reduceMotion, SPRING_PILL)}
                className="absolute inset-0 rounded-md bg-background shadow-xs"
                aria-hidden="true"
              />
            ) : null}
            <Icon className="relative size-4" />
          </button>
        )
      })}
    </div>
  )
}
