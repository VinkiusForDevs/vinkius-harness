/**
 * The auth feature surface: the gate (children unlock on an adopted session
 * or local mode), the titlebar chip, the store and the seam contracts.
 */
export { AuthGate } from './components/auth-gate'
export { UserChip } from './components/user-chip'
export { useAuthStore } from './auth-store'
export type { AuthStoreState, AuthStatus, DevicePhase, DeviceState } from './auth-store'
export { AuthApiError } from './contracts'
export type { AuthUser, DeviceCodeResponse, TokenPair } from './contracts'