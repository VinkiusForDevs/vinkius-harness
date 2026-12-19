import { create } from 'zustand'
import { getSetting, removeSetting, setSetting } from '@vinkius/ui/core/platform/storage'
import { AuthApiError, type AuthUser, type DeviceCodeResponse, type TokenPair } from './contracts'
import { fetchUser, pollDeviceCode, requestDeviceCode } from './device-flow'

/**
 * The auth store: device-flow lifecycle and session persistence. Storage keys
 * mirror the web client 1:1 (`access_token`, `refresh_token`, `user_data`,
 * with the shared `vinkius:` prefix from the storage module).
 */

const TOKEN_KEY = 'access_token'
const REFRESH_KEY = 'refresh_token'
const USER_KEY = 'user_data'

/** The slow-down allowance the device flow answers with (seconds). */
const SLOW_DOWN_STEP_SECONDS = 5

export type AuthStatus = 'unknown' | 'authenticated' | 'unauthenticated'
export type DevicePhase = 'idle' | 'pending' | 'expired'

export interface DeviceState {
  deviceCode: string | null
  userCode: string | null
  verificationUri: string | null
  expiresAt: number
  interval: number
  phase: DevicePhase
}

export interface AuthStoreState {
  status: AuthStatus
  user: AuthUser | null
  token: string | null
  refreshToken: string | null
  device: DeviceState
  /** Reads the persisted session; call once at boot. */
  hydrate: () => Promise<void>
  /** Issuers the device code and starts the poll loop. */
  startDeviceFlow: () => Promise<void>
  /** Runs a single poll cycle (the dev approve affordance uses it). */
  pollNow: () => Promise<void>
  signOut: () => void
}

const IDLE_DEVICE: DeviceState = {
  deviceCode: null,
  userCode: null,
  verificationUri: null,
  expiresAt: 0,
  interval: 0,
  phase: 'idle',
}

/** The poll loop lives here, outside the store shape (timers are not state). */
let pollTimer: ReturnType<typeof setTimeout> | null = null

function stopPolling(): void {
  if (pollTimer !== null) {
    clearTimeout(pollTimer)
    pollTimer = null
  }
}

async function persistSession(tokens: TokenPair, user: AuthUser | null): Promise<void> {
  await setSetting(TOKEN_KEY, tokens.access_token)
  if (tokens.refresh_token) await setSetting(REFRESH_KEY, tokens.refresh_token)
  if (user) await setSetting(USER_KEY, JSON.stringify(user))
}

async function clearPersistedSession(): Promise<void> {
  await Promise.all([removeSetting(TOKEN_KEY), removeSetting(REFRESH_KEY), removeSetting(USER_KEY)])
}

function readUser(raw: string | null): AuthUser | null {
  if (!raw) return null
  try {
    const parsed = JSON.parse(raw) as AuthUser
    return typeof parsed?.email === 'string' ? parsed : null
  } catch {
    return null
  }
}

export const useAuthStore = create<AuthStoreState>((set, get) => {
  const schedulePoll = (delayMs: number): void => {
    stopPolling()
    pollTimer = setTimeout(() => {
      void get().pollNow()
    }, delayMs)
  }

  const adoptTokens = async (tokens: TokenPair): Promise<void> => {
    set({ token: tokens.access_token, refreshToken: tokens.refresh_token ?? null })
    let user: AuthUser | null = null
    try {
      user = await fetchUser(tokens.access_token)
    } catch {
      user = null
    }
    set({ status: 'authenticated', user, device: { ...get().device, phase: 'idle' } })
    await persistSession(tokens, user)
  }

  const tick = async (): Promise<void> => {
    const state = get()
    const code = state.device.deviceCode
    if (!code || state.status === 'authenticated') return
    if (Date.now() > state.device.expiresAt) {
      stopPolling()
      set({ device: { ...state.device, phase: 'expired' } })
      return
    }
    try {
      const tokens = await pollDeviceCode(code)
      stopPolling()
      await adoptTokens(tokens)
    } catch (error) {
      if (error instanceof AuthApiError && error.code === 'authorization_pending') {
        schedulePoll(state.device.interval * 1000)
        return
      }
      if (error instanceof AuthApiError && error.code === 'slow_down') {
        schedulePoll((state.device.interval + SLOW_DOWN_STEP_SECONDS) * 1000)
        return
      }
      stopPolling()
      set({ status: 'unauthenticated', device: { ...IDLE_DEVICE } })
    }
  }

  return {
    status: 'unknown',
    user: null,
    token: null,
    refreshToken: null,
    device: IDLE_DEVICE,

    hydrate: async () => {
      const [token, refresh, userData] = await Promise.all([
        getSetting(TOKEN_KEY),
        getSetting(REFRESH_KEY),
        getSetting(USER_KEY),
      ])
      if (token) {
        set({ status: 'authenticated', token, refreshToken: refresh, user: readUser(userData) })
      } else {
        set({ status: 'unauthenticated' })
      }
    },

    startDeviceFlow: async () => {
      stopPolling()
      const issued: DeviceCodeResponse = await requestDeviceCode()
      set({
        status: 'unauthenticated',
        device: {
          deviceCode: issued.device_code,
          userCode: issued.user_code,
          verificationUri: issued.verification_url,
          expiresAt: issued.expires_at,
          interval: issued.interval,
          phase: 'pending',
        },
      })
      schedulePoll(issued.interval * 1000)
    },

    pollNow: () => tick(),

    signOut: async () => {
      stopPolling()
      set({
        status: 'unauthenticated',
        user: null,
        token: null,
        refreshToken: null,
        device: { ...IDLE_DEVICE },
      })
      await clearPersistedSession()
    },
  }
})