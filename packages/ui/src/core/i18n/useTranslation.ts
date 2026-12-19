import { useCallback } from 'react'
import { useI18nStore } from './i18n-store'
import { loadLocale, lookup } from './tables'
import type { Locale, TranslationKey } from './types'

export type TranslateFn = (
  key: TranslationKey,
  params?: Record<string, string | number>
) => string

export function useTranslation() {
  const locale = useI18nStore((state) => state.locale)
  const tableVersion = useI18nStore((state) => state.tableVersion)
  const setLocale = useI18nStore((state) => state.setLocale)
  const t: TranslateFn = useCallback((key, params) => lookup(locale, key, params), [locale, tableVersion])

  const switchLocale = useCallback(
    (next: Locale) => {
      void loadLocale(next)
      setLocale(next)
    },
    [setLocale],
  )

  return { t, locale, setLocale: switchLocale }
}
