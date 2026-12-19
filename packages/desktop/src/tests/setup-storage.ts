/**
 * jsdom in vitest workers exposes `window.localStorage` as undefined, while
 * the storage module writes real settings through it. This shim provides the
 * exact Web Storage contract in memory so tests exercise the real code path
 * (the WebView2 runtime always has a real localStorage).
 */
if (typeof window !== 'undefined' && !window.localStorage) {
  const store = new Map<string, string>()
  const storage: Storage = {
    get length() {
      return store.size
    },
    clear: () => store.clear(),
    getItem: (key) => (store.has(String(key)) ? store.get(String(key))! : null),
    key: (index) => Array.from(store.keys())[index] ?? null,
    removeItem: (key) => {
      store.delete(String(key))
    },
    setItem: (key, value) => {
      store.set(String(key), String(value))
    },
  }
  Object.defineProperty(window, 'localStorage', { value: storage, configurable: true })
}