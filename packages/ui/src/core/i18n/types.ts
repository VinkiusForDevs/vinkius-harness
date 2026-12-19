import type en from './locales/en.json'

export const SUPPORTED_LOCALES = ['en', 'pt', 'fr', 'es', 'ja', 'de'] as const

export type Locale = (typeof SUPPORTED_LOCALES)[number]

export const DEFAULT_LOCALE: Locale = 'en'

export type TranslationKey = keyof typeof en

export type Translations = Record<TranslationKey, string>
