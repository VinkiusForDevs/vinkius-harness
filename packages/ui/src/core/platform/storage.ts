
const PREFIX = 'vinkius:'

export async function getSetting(key: string): Promise<string | null> {
  try {
    return window.localStorage.getItem(PREFIX + key)
  } catch {
    return null
  }
}

export async function setSetting(key: string, value: string): Promise<void> {
  try {
    window.localStorage.setItem(PREFIX + key, value)
  } catch {
  }
}

export async function removeSetting(key: string): Promise<void> {
  try {
    window.localStorage.removeItem(PREFIX + key)
  } catch {
  }
}
