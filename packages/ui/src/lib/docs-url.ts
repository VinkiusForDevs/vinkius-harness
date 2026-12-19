import type { Locale } from '@/core'

const DOCS_URL = 'https://vinkius.com/learn'

export function docsUrl(locale: Locale, path = ''): string {
  const suffix = path.replace(/^\/+/, '')
  return suffix ? `${DOCS_URL}/${locale}/${suffix}` : `${DOCS_URL}/${locale}`
}
