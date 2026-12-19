/**
 * Auth contracts — the wire shapes of the device flow (the device side of
 * RFC 8628). The store, the mock transport and the login surface all resolve
 * against this module; the live client answers with the same shapes.
 */

/** The answer of the issuance step: a device code, the human code, and the polls. */
export interface DeviceCodeResponse {
  /** The code the shell polls against (opaque, never shown). */
  device_code: string
  /** The human-readable code shown in-app (XXXX-XXXX). */
  user_code: string
  /** The page where the code is approved. */
  verification_url: string
  /** The approval page with the code pre-filled. */
  verification_uri_complete: string
  /** Lifetime of the code, in seconds. */
  expires_in: number
  /** The minimum gap between two polls, in seconds. */
  interval: number
  /** The absolute expiry of the code, in epoch milliseconds. */
  expires_at: number
}

/** The signed-in account shown in the titlebar. */
export interface AuthUser {
  id: string
  name: string
  email: string
}

/** The token pair a successful poll answers with. */
export interface TokenPair {
  access_token: string
  refresh_token?: string
}

/**
 * Machine codes the device flow answers with. `authorization_pending` is the
 * waiting state (not an error in the wire contract, but the store treats it
 * as one of the poll outcomes).
 */
export type DeviceFlowErrorCode =
  | 'authorization_pending'
  | 'slow_down'
  | 'expired_token'
  | 'invalid_grant'
  | 'already_approved'
  | 'network_error'

export class AuthApiError extends Error {
  readonly code: DeviceFlowErrorCode | string

  constructor(code: string) {
    super(`device-flow: ${code}`)
    this.code = code
  }
}