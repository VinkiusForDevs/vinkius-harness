import { config } from '@vinkius/ui/core'
import { AuthApiError, type DeviceCodeResponse, type TokenPair } from './contracts'
import * as mock from './device-flow.mock'

/**
 * The device-flow transport seam. The shell answers from the mock while the
 * environment is local or the API base URL is unset; the live client speaks
 * the same verbs (the RFC 8628 endpoints the server exposes).
 */

function isLive(): boolean {
  return config.environment !== 'local' && config.apiBaseUrl !== ''
}

async function parseError(response: Response): Promise<AuthApiError> {
  try {
    const body = (await response.json()) as { error?: string }
    if (body.error) return new AuthApiError(body.error)
  } catch {
    // The body is not JSON; fall through to the status-based code.
  }
  return new AuthApiError(`http_${response.status}`)
}

async function liveRequestDeviceCode(clientName: string): Promise<DeviceCodeResponse> {
  const response = await fetch(`${config.apiBaseUrl}/auth/device`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
    body: JSON.stringify({ client_name: clientName }),
  }).catch(() => null)
  if (!response) throw new AuthApiError('network_error')
  if (!response.ok) throw await parseError(response)
  const data = (await response.json()) as Omit<DeviceCodeResponse, 'expires_at'>
  return { ...data, expires_at: Date.now() + data.expires_in * 1000 }
}

async function livePollDeviceCode(device_code: string): Promise<TokenPair> {
  const response = await fetch(`${config.apiBaseUrl}/auth/device/poll`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
    body: JSON.stringify({ device_code }),
  }).catch(() => null)
  if (!response) throw new AuthApiError('network_error')
  if (!response.ok) throw await parseError(response)
  return (await response.json()) as TokenPair
}

async function liveFetchUser(token: string): Promise<{ id: string; name: string; email: string }> {
  const response = await fetch(`${config.apiBaseUrl}/auth/user`, {
    headers: { Authorization: `Bearer ${token}`, Accept: 'application/json' },
  }).catch(() => null)
  if (!response) throw new AuthApiError('network_error')
  if (!response.ok) throw await parseError(response)
  return (await response.json()) as { id: string; name: string; email: string }
}

/** `POST /auth/device`: the issuance step. */
export function requestDeviceCode(clientName = 'Vinkius Harness'): Promise<DeviceCodeResponse> {
  return isLive() ? liveRequestDeviceCode(clientName) : mock.requestDeviceCode(clientName)
}

/** `POST /auth/device/poll`: pending, expired, slow_down or the tokens. */
export function pollDeviceCode(device_code: string): Promise<TokenPair> {
  return isLive() ? livePollDeviceCode(device_code) : mock.pollDeviceCode(device_code)
}

/** `GET /auth/user`: the account behind the token. */
export function fetchUser(token: string): Promise<{ id: string; name: string; email: string }> {
  return isLive() ? liveFetchUser(token) : Promise.resolve(mock.mockUser())
}

/**
 * The local-environment affordance: marks the issued code approved without a
 * browser. A live environment rejects it (the approval is the account holder's
 * own act, in the browser).
 */
export function simulateApproval(user_code: string): void {
  if (isLive()) throw new AuthApiError('invalid_grant')
  mock.approveDeviceCode(user_code)
}

export { AuthApiError } from './contracts'
export type { DeviceCodeResponse, TokenPair } from './contracts'