
export interface AppConfig {
  appName: string
  version: string
  apiBaseUrl: string
  sseUrl?: string
  environment: 'local' | 'dev' | 'staging' | 'prod'
  storageEncryptionKey: string
  featureFlags: Record<string, boolean>
}

const env = import.meta.env

const defaults: AppConfig = {
  appName: 'Vinkius',
  version: env.VITE_APP_VERSION ?? '0.0.0',
  apiBaseUrl: env.VITE_API_URL ?? '',
  sseUrl: env.VITE_SSE_URL || undefined,
  environment: (env.VITE_ENVIRONMENT as AppConfig['environment']) ?? 'local',
  storageEncryptionKey:
    env.VITE_ENCRYPTION_KEY ??
    env.VITE_STORAGE_ENCRYPTION_KEY ??
    'vinkius-secure-key-cloud-ide',
  featureFlags: {},
}

function readRuntimeOverrides(): Partial<AppConfig> {
  if (typeof window === 'undefined') return {}
  return window.__APP_CONFIG__ ?? {}
}

function isBlank(value: unknown): boolean {
  return value === undefined || value === null || value === ''
}

function mergeConfig(base: AppConfig, overrides: Partial<AppConfig>): AppConfig {
  const merged: AppConfig = { ...base }
  for (const [key, value] of Object.entries(overrides) as [keyof AppConfig, unknown][]) {
    if (key === 'featureFlags') continue
    if (isBlank(value)) continue
    ;(merged as unknown as Record<string, unknown>)[key] = value
  }
  merged.featureFlags = {
    ...base.featureFlags,
    ...(overrides.featureFlags ?? {}),
  }
  return merged
}

export const config: AppConfig = mergeConfig(defaults, readRuntimeOverrides())

declare global {
  interface Window {
    __APP_CONFIG__?: Partial<AppConfig>
  }
}
