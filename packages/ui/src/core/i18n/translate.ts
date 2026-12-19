import { useI18nStore } from './i18n-store'
import { lookup } from './tables'
import { DEFAULT_LOCALE, type Locale, type TranslationKey } from './types'

export function translate(
  key: TranslationKey,
  params?: Record<string, string | number>,
): string {
  const { locale } = useI18nStore.getState()
  return lookup(locale, key, params)
}

export function resolveForLocale(
  locale: Locale,
  key: TranslationKey,
  params?: Record<string, string | number>,
): string {
  return lookup(locale, key, params)
}

const INTL_LOCALE: Record<Locale, string> = {
  en: 'en-US',
  pt: 'pt-BR',
  fr: 'fr-FR',
  es: 'es-ES',
  ja: 'ja-JP',
  de: 'de-DE',
}

export function intlLocale(): string {
  return INTL_LOCALE[useI18nStore.getState().locale] ?? INTL_LOCALE[DEFAULT_LOCALE]
}
