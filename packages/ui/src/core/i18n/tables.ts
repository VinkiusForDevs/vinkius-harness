import en from './locales/en.json'
import { useI18nStore } from './i18n-store'
import { SUPPORTED_LOCALES, type Locale, type TranslationKey, type Translations } from './types'

const baseTranslations: Translations = en

const loaders: Record<Locale, () => Promise<unknown>> = {
  en: () => Promise.resolve(en),
  pt: () => import('./locales/pt.json').then((m) => m.default),
  fr: () => import('./locales/fr.json').then((m) => m.default),
  es: () => import('./locales/es.json').then((m) => m.default),
  ja: () => import('./locales/ja.json').then((m) => m.default),
  de: () => import('./locales/de.json').then((m) => m.default),
}

const loaded: Partial<Record<Locale, Translations>> = { en }
const inFlight: Partial<Record<Locale, Promise<void>>> = {}

export function loadLocale(locale: Locale): Promise<void> {
  if (loaded[locale]) return Promise.resolve()
  let pending = inFlight[locale]
  if (!pending) {
    pending = loaders[locale]().then((table) => {
      loaded[locale] = table as Translations
      delete inFlight[locale]
      if (useI18nStore.getState().locale === locale) {
        useI18nStore.getState().bumpTable()
      }
    })
    inFlight[locale] = pending
    pending.catch(() => {
      delete inFlight[locale]
    })
  }
  return pending
}

function localeTable(locale: Locale): Translations {
  return loaded[locale] ?? baseTranslations
}

export function lookup(
  locale: Locale,
  key: TranslationKey,
  params?: Record<string, string | number>,
): string {
  const table = localeTable(locale)
  let value = table[key] ?? baseTranslations[key] ?? key
  if (params) {
    for (const [name, replacement] of Object.entries(params)) {
      value = value.replaceAll(`{${name}}`, String(replacement))
    }
  }
  return value
}

export function preloadRemainingLocales(): void {
  if (typeof window === 'undefined') return
  const start = () => {
    for (const locale of SUPPORTED_LOCALES) {
      void loadLocale(locale)
    }
  }
  if (typeof window.requestIdleCallback === 'function') {
    window.requestIdleCallback(start)
  } else {
    window.setTimeout(start, 1500)
  }
}
