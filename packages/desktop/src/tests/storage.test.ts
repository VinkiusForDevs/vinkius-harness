import { beforeEach, describe, expect, it } from 'vitest'
import { getSetting, removeSetting, setSetting } from '@vinkius/ui/core/platform/storage'

describe('settings storage', () => {
  beforeEach(() => {
    window.localStorage.clear()
  })

  it('round-trips values', async () => {
    await setSetting('theme-test', 'dark')
    expect(await getSetting('theme-test')).toBe('dark')
  })

  it('returns null for missing keys', async () => {
    expect(await getSetting('does-not-exist')).toBeNull()
  })

  it('removes values', async () => {
    await setSetting('temp', 'x')
    await removeSetting('temp')
    expect(await getSetting('temp')).toBeNull()
  })
})