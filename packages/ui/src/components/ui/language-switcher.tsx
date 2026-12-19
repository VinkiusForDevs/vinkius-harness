import { useState } from 'react'
import { Check, Globe } from 'lucide-react'
import { cn } from '@/lib/utils'
import { useTranslation, SUPPORTED_LOCALES, type Locale } from '@/core'
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover'
import { headerControlButtonClassName } from '@/components/ui/button-variants'

const LOCALE_TAGS: Record<Locale, string> = {
  en: 'en',
  pt: 'pt-BR',
  fr: 'fr',
  es: 'es',
  ja: 'ja',
  de: 'de',
}

export function LanguageSwitcher() {
  const { t, locale, setLocale } = useTranslation()
  const [open, setOpen] = useState(false)
  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger
        aria-label={t('language.label')}
        className={headerControlButtonClassName}
      >
        <Globe className="size-4" strokeWidth={1.75} />
      </PopoverTrigger>
      <PopoverContent
        align="end"
        sideOffset={8}
        className="w-auto min-w-44 gap-0 p-1"
      >
        <div role="listbox" aria-label={t('language.label')} className="flex flex-col">
          {SUPPORTED_LOCALES.map((code) => (
            <button
              key={code}
              type="button"
              role="option"
              aria-selected={code === locale}
              onClick={() => {
                setLocale(code)
                setOpen(false)
              }}
              className={cn(
                'flex min-h-8 cursor-pointer items-center justify-between gap-3 rounded-md px-2 py-1.5 text-sm outline-none transition-colors duration-fast ease-standard hover:bg-accent hover:text-foreground focus-visible:bg-accent focus-visible:text-foreground',
                code === locale ? 'font-medium text-foreground' : 'text-muted-foreground',
              )}
            >
              <span>
                {t(`language.${code}`)}
                <span className="ml-1.5 text-xs text-muted-foreground/60">{LOCALE_TAGS[code]}</span>
              </span>
              {code === locale ? (
                <Check className="size-4 shrink-0 rounded-full bg-vinkius p-0.5 text-vinkius-foreground" />
              ) : null}
            </button>
          ))}
        </div>
      </PopoverContent>
    </Popover>
  )
}
