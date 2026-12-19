import { beforeEach, describe, expect, it, vi } from 'vitest'
import { useAuthStore } from '../features/auth/auth-store'
import {
  approveDeviceCode,
  pollDeviceCode,
  requestDeviceCode,
  resetMockDeviceTable,
} from '../features/auth/device-flow.mock'

/**
 * The device flow mock + the auth store: issuance, the poll outcomes,
 * session adoption, persistence, local mode.
 */
describe('device flow mock', () => {
  beforeEach(() => {
    resetMockDeviceTable()
  })

  it('issues codes in the XXXX-XXXX format, without I/O/0/1', async () => {
    const issued = await requestDeviceCode()
    expect(issued.device_code).toMatch(/^device-mock-/)
    expect(issued.user_code).toMatch(/^[A-HJ-NP-Z2-9]{4}-[A-HJ-NP-Z2-9]{4}$/)
    expect(issued.expires_in).toBe(900)
    expect(issued.interval).toBe(5)
    expect(issued.expires_at).toBeGreaterThan(Date.now())
    expect(issued.verification_uri_complete).toContain(issued.user_code)
  })

  it('draws deterministic consecutive codes', async () => {
    const first = await requestDeviceCode()
    const second = await requestDeviceCode()
    expect(first.user_code).not.toBe(second.user_code)
    resetMockDeviceTable()
    const again = await requestDeviceCode()
    expect(again.user_code).toBe(first.user_code)
  })

  it('rejects unknown codes with invalid_grant', async () => {
    await expect(pollDeviceCode('device-mock-0')).rejects.toMatchObject({ code: 'invalid_grant' })
  })

  it('answers authorization_pending before approval', async () => {
    const issued = await requestDeviceCode()
    await expect(pollDeviceCode(issued.device_code)).rejects.toMatchObject({ code: 'authorization_pending' })
  })

  it('answers slow_down on immediate re-polls', async () => {
    vi.useFakeTimers()
    try {
      const issued = await requestDeviceCode()
      await expect(pollDeviceCode(issued.device_code)).rejects.toMatchObject({ code: 'authorization_pending' })
      await expect(pollDeviceCode(issued.device_code)).rejects.toMatchObject({ code: 'slow_down' })
    } finally {
      vi.useRealTimers()
    }
  })

  it('answers the token pair after approval', async () => {
    vi.useFakeTimers()
    try {
      const issued = await requestDeviceCode()
      await expect(pollDeviceCode(issued.device_code)).rejects.toMatchObject({ code: 'authorization_pending' })
      approveDeviceCode(issued.user_code)
      vi.setSystemTime(Date.now() + 4100)
      const tokens = await pollDeviceCode(issued.device_code)
      expect(tokens.access_token).toContain('mock-access-')
      expect(tokens.refresh_token).toContain('mock-refresh-')
    } finally {
      vi.useRealTimers()
    }
  })

  it('answers expired_token past the expiry window', async () => {
    vi.useFakeTimers()
    try {
      const issued = await requestDeviceCode()
      vi.setSystemTime(issued.expires_at + 1000)
      await expect(pollDeviceCode(issued.device_code)).rejects.toMatchObject({ code: 'expired_token' })
    } finally {
      vi.useRealTimers()
    }
  })

  it('approves any code — a known one, or the latest issuance', async () => {
    await expect(pollDeviceCode('device-mock-0')).rejects.toMatchObject({ code: 'invalid_grant' })
    await requestDeviceCode()
    const second = await requestDeviceCode()
    // An unknown code still answers to the most recently issued entry.
    approveDeviceCode('ANY-CODE-99')
    await expect(pollDeviceCode(second.device_code)).resolves.toMatchObject({ access_token: expect.any(String) })
  })

  it('rejects approving the same code twice', async () => {
    const issued = await requestDeviceCode()
    approveDeviceCode(issued.user_code)
    expect(() => approveDeviceCode(issued.user_code)).toThrowError(/already_approved/)
  })
})

describe('auth store', () => {
  beforeEach(async () => {
    resetMockDeviceTable()
    localStorage.clear()
    useAuthStore.setState({
      status: 'unknown',
      user: null,
      token: null,
      refreshToken: null,
      device: {
        deviceCode: null,
        userCode: null,
        verificationUri: null,
        expiresAt: 0,
        interval: 0,
        phase: 'idle',
      },
    })
  })

  it('walks the device flow to an authenticated session and persists it', async () => {
    vi.useFakeTimers()
    try {
      await useAuthStore.getState().startDeviceFlow()
      const state = useAuthStore.getState()
      expect(state.device.phase).toBe('pending')
      expect(state.device.userCode).toMatch(/^[A-HJ-NP-Z2-9]{4}-[A-HJ-NP-Z2-9]{4}$/)

      approveDeviceCode(state.device.userCode ?? '')
      vi.setSystemTime(Date.now() + 4100)
      await useAuthStore.getState().pollNow()

      const adopted = useAuthStore.getState()
      expect(adopted.status).toBe('authenticated')
      expect(adopted.token).toContain('mock-access-')
      expect(adopted.user?.email).toBe('demo.operator@vinkius.local')
      expect(localStorage.getItem('vinkius:access_token')).toContain('mock-access-')
      expect(localStorage.getItem('vinkius:user_data')).toContain('demo.operator@vinkius.local')
    } finally {
      vi.useRealTimers()
    }
  })

  it('stops at expired when the code window passes', async () => {
    vi.useFakeTimers()
    try {
      await useAuthStore.getState().startDeviceFlow()
      vi.setSystemTime(useAuthStore.getState().device.expiresAt + 1000)
      await useAuthStore.getState().pollNow()
      expect(useAuthStore.getState().device.phase).toBe('expired')
      expect(useAuthStore.getState().status).toBe('unauthenticated')
    } finally {
      vi.useRealTimers()
    }
  })

  it('hydrates the persisted session', async () => {
    vi.useFakeTimers()
    try {
      await useAuthStore.getState().startDeviceFlow()
      approveDeviceCode(useAuthStore.getState().device.userCode ?? '')
      vi.setSystemTime(Date.now() + 4100)
      await useAuthStore.getState().pollNow()
      expect(useAuthStore.getState().status).toBe('authenticated')

      useAuthStore.setState({ status: 'unknown', user: null, token: null })
      await useAuthStore.getState().hydrate()
      expect(useAuthStore.getState().status).toBe('authenticated')
      expect(useAuthStore.getState().token).toContain('mock-access-')
    } finally {
      vi.useRealTimers()
    }
  })

  it('signOut clears the session', async () => {
    vi.useFakeTimers()
    try {
      await useAuthStore.getState().startDeviceFlow()
      approveDeviceCode(useAuthStore.getState().device.userCode ?? '')
      vi.setSystemTime(Date.now() + 4100)
      await useAuthStore.getState().pollNow()
      expect(useAuthStore.getState().status).toBe('authenticated')

      await useAuthStore.getState().signOut()
      const state = useAuthStore.getState()
      expect(state.status).toBe('unauthenticated')
      expect(state.user).toBeNull()
      expect(state.token).toBeNull()
      expect(localStorage.getItem('vinkius:access_token')).toBeNull()
    } finally {
      vi.useRealTimers()
    }
  })
})