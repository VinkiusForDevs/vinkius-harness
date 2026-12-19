import { AuthApiError, type DeviceCodeResponse, type TokenPair } from './contracts'

/**
 * The device-flow mock: deterministic issuance and polling, the shapes the
 * live transport answers with. When the backend lands, this module and its
 * table go away; the seam in `device-flow.ts` picks the live client.
 *
 * Codes follow the issuer's alphabet (no I/O/0/1) and the XXXX-XXXX format.
 */

interface MockDeviceEntry {
  device_code: string
  user_code: string
  client_name: string
  issued_at: number
  expires_at: number
  interval: number
  last_polled_at: number | null
  approved: boolean
}

const ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'
const EXPIRES_IN = 900
const INTERVAL = 5
/** The live transport rejects a poll sooner than this (seconds → milliseconds). */
const SLOW_DOWN_AFTER_MS = 4000

const entries = new Map<string, MockDeviceEntry>()
let issueCount = 0

/**
 * Deterministic user code: a sequential counter drives both halves so tests
 * see stable codes; the dedupe loop keeps colliding draws out of the table.
 */
function drawUserCode(): string {
  for (let attempt = 0; attempt < 32; attempt++) {
    const seed = issueCount * 7 + attempt * 31
    const chars = Array.from(
      { length: 8 },
      (_, index) => ALPHABET[(seed + index * 13) % ALPHABET.length],
    )
    const candidate = chars.slice(0, 4).join('') + '-' + chars.slice(4, 8).join('')
    if (![...entries.values()].some((entry) => entry.user_code === candidate)) return candidate
  }
  issueCount += 1
  return `ZZZZ-${issueCount.toString(36).toUpperCase().padStart(4, '0')}`
}

/** `POST /auth/device`: the issuance step of the device flow. */
export function requestDeviceCode(clientName = 'Vinkius Harness'): Promise<DeviceCodeResponse> {
  issueCount += 1
  const device_code = `device-mock-${issueCount}`
  const now = Date.now()
  const entry: MockDeviceEntry = {
    device_code,
    user_code: drawUserCode(),
    client_name: clientName,
    issued_at: now,
    expires_at: now + EXPIRES_IN * 1000,
    interval: INTERVAL,
    last_polled_at: null,
    approved: false,
  }
  entries.set(device_code, entry)
  return Promise.resolve({
    device_code,
    user_code: entry.user_code,
    verification_url: 'https://vinkius.com/device',
    verification_uri_complete: `https://vinkius.com/device/flow?code=${entry.user_code}&client=${encodeURIComponent(clientName)}`,
    expires_in: EXPIRES_IN,
    interval: INTERVAL,
    expires_at: entry.expires_at,
  })
}

/**
 * `POST /auth/device/poll`: answers pending, expired, slow_down or the token
 * pair once the code is approved.
 */
export function pollDeviceCode(device_code: string): Promise<TokenPair> {
  const entry = entries.get(device_code)
  if (!entry) return Promise.reject(new AuthApiError('invalid_grant'))
  const now = Date.now()
  if (now > entry.expires_at) return Promise.reject(new AuthApiError('expired_token'))
  if (entry.last_polled_at !== null && now - entry.last_polled_at < SLOW_DOWN_AFTER_MS) {
    return Promise.reject(new AuthApiError('slow_down'))
  }
  entry.last_polled_at = now
  if (!entry.approved) return Promise.reject(new AuthApiError('authorization_pending'))
  return Promise.resolve({
    access_token: `mock-access-${entry.user_code}`,
    refresh_token: `mock-refresh-${entry.user_code}`,
  })
}

/**
 * The dev affordance the local environment uses in place of the browser: the
 * mock answers to ANY code (the demo never dead-ends) — a known code approves
 * its entry; an unknown one approves the most recently issued one.
 */
export function approveDeviceCode(user_code: string): void {
  const normalized = user_code.trim().toUpperCase()
  const entry =
    [...entries.values()].find((candidate) => candidate.user_code === normalized) ?? latestEntry()
  if (!entry) throw new AuthApiError('invalid_grant')
  if (entry.approved) throw new AuthApiError('already_approved')
  entry.approved = true
}

function latestEntry(): MockDeviceEntry | null {
  let latest: MockDeviceEntry | null = null
  for (const entry of entries.values()) {
    if (!latest || entry.issued_at >= latest.issued_at) latest = entry
  }
  return latest
}

/** The signed-in account the mock answers with once a poll succeeds. */
export function mockUser(): { id: string; name: string; email: string } {
  return { id: 'user-mock-device', name: 'Demo Operator', email: 'demo.operator@vinkius.local' }
}

/** Drops the table (tests start from a known state). */
export function resetMockDeviceTable(): void {
  entries.clear()
  issueCount = 0
}