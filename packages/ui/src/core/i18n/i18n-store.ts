import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import { DEFAULT_LOCALE, SUPPORTED_LOCALES, type Locale } from './types'

export interface I18nState {
  locale: Locale
  tableVersion: number
  setLocale: (locale: Locale) => void
  bumpTable: () => void
}

function detectLocale(): Locale {
  for (const tag of navigator.languages ?? []) {
    const base = tag.toLowerCase().split('-')[0]
    const match = SUPPORTED_LOCALES.find((locale) => locale === base)
    if (match) return match
  }
  return DEFAULT_LOCALE
}

export const useI18nStore = create<I18nState>()(
  persist(
    (set) => ({
      locale: detectLocale(),
      tableVersion: 0,
      setLocale: (locale) => set({ locale }),
      bumpTable: () => set((state) => ({ tableVersion: state.tableVersion + 1 })),
    }),
    {
      name: 'i18n-store',
      partialize: (state) => ({ locale: state.locale }),
    },
  ),
)
