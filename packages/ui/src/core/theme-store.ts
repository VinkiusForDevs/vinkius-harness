import { create } from 'zustand'
import { persist } from 'zustand/middleware'

export type ThemeMode = 'light' | 'dark' | 'system'
export type ResolvedTheme = 'light' | 'dark'

export type PaletteId =
  | 'vinkius'
  | 'anacoda'
  | 'dracula'
  | 'catppuccin'
  | 'gruvbox'
  | 'github'
  | 'everforest'
  | 'nord'

export type AccentId = 'theme' | 'blue' | 'purple' | 'pink' | 'coral' | 'orange' | 'green'

export const INTERFACE_TEXT_MIN = 12
export const INTERFACE_TEXT_MAX = 16
export const DEFAULT_INTERFACE_TEXT_SIZE = 13

export const CHAT_TEXT_MIN = 12
export const CHAT_TEXT_MAX = 18
export const DEFAULT_CHAT_TEXT_SIZE = 14

export const DEFAULT_PALETTE: PaletteId = 'github'

const PALETTE_IDS: PaletteId[] = [
  'vinkius',
  'anacoda',
  'dracula',
  'catppuccin',
  'gruvbox',
  'github',
  'everforest',
  'nord',
]

const ACCENT_IDS: AccentId[] = [
  'theme',
  'blue',
  'purple',
  'pink',
  'coral',
  'orange',
  'green',
]

export interface AppearanceState {
  mode: ThemeMode
  palette: PaletteId
  accent: AccentId
  sidebarVibrancy: boolean
  interfaceTextSize: number
  chatTextSize: number
  theme: ResolvedTheme
  setMode: (mode: ThemeMode) => void
  setPalette: (palette: PaletteId) => void
  setAccent: (accent: AccentId) => void
  setSidebarVibrancy: (on: boolean) => void
  setInterfaceTextSize: (px: number) => void
  setChatTextSize: (px: number) => void
  setTheme: (theme: ResolvedTheme) => void
}

export function resolveMode(mode: ThemeMode): ResolvedTheme {
  if (mode !== 'system') return mode
  if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') return 'light'
  return window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light'
}

const clampPx = (value: unknown, min: number, max: number, fallback: number): number => {
  const n = typeof value === 'number' && Number.isFinite(value) ? Math.round(value) : fallback
  return Math.min(max, Math.max(min, n))
}

export type SanitizedAppearance = {
  mode: ThemeMode
  theme: ResolvedTheme
  palette: PaletteId
  accent: AccentId
  sidebarVibrancy: boolean
  interfaceTextSize: number
  chatTextSize: number
}

export function sanitizeAppearance(
  input: Partial<AppearanceState> & { theme?: ResolvedTheme }
): SanitizedAppearance {
  const mode: ThemeMode =
    input.mode === 'dark' || input.mode === 'system'
      ? input.mode
      : input.theme === 'dark'
        ? 'dark'
        : 'light'
  return {
    mode,
    theme: mode === 'system' ? resolveMode('system') : mode,
    palette: PALETTE_IDS.includes(input.palette as PaletteId)
      ? (input.palette as PaletteId)
      : DEFAULT_PALETTE,
    accent: ACCENT_IDS.includes(input.accent as AccentId)
      ? (input.accent as AccentId)
      : 'theme',
    sidebarVibrancy: typeof input.sidebarVibrancy === 'boolean' ? input.sidebarVibrancy : false,
    interfaceTextSize: clampPx(
      input.interfaceTextSize,
      INTERFACE_TEXT_MIN,
      INTERFACE_TEXT_MAX,
      DEFAULT_INTERFACE_TEXT_SIZE
    ),
    chatTextSize: clampPx(
      input.chatTextSize,
      CHAT_TEXT_MIN,
      CHAT_TEXT_MAX,
      DEFAULT_CHAT_TEXT_SIZE
    ),
  }
}

export const useThemeStore = create<AppearanceState>()(
  persist(
    (set) => ({
      mode: 'light',
      palette: DEFAULT_PALETTE,
      accent: 'theme',
      sidebarVibrancy: false,
      interfaceTextSize: DEFAULT_INTERFACE_TEXT_SIZE,
      chatTextSize: DEFAULT_CHAT_TEXT_SIZE,
      theme: 'light',
      setMode: (mode) => set({ mode, theme: mode === 'system' ? resolveMode('system') : mode }),
      setPalette: (palette) => set({ palette }),
      setAccent: (accent) => set({ accent }),
      setSidebarVibrancy: (sidebarVibrancy) => set({ sidebarVibrancy }),
      setInterfaceTextSize: (interfaceTextSize) => set({ interfaceTextSize }),
      setChatTextSize: (chatTextSize) => set({ chatTextSize }),
      setTheme: (theme) => set({ mode: theme, theme }),
    }),
    {
      name: 'theme-store',
      merge: (persisted, current) => {
        const p = (persisted ?? {}) as Partial<AppearanceState> & { theme?: ResolvedTheme }
        return { ...current, ...sanitizeAppearance(p) }
      },
      partialize: (s) => ({
        mode: s.mode,
        palette: s.palette,
        accent: s.accent,
        sidebarVibrancy: s.sidebarVibrancy,
        interfaceTextSize: s.interfaceTextSize,
        chatTextSize: s.chatTextSize,
      }),
    }
  )
)

export type AppearancePaint = Pick<
  AppearanceState,
  'mode' | 'palette' | 'accent' | 'sidebarVibrancy' | 'interfaceTextSize' | 'chatTextSize'
>

export function applyAppearance(state: AppearancePaint) {
  const root = window.document.documentElement
  const resolved = state.mode === 'system' ? resolveMode('system') : state.mode
  root.classList.remove('light', 'dark')
  root.classList.add(resolved)
  root.dataset.palette = state.palette
  root.dataset.accent = state.accent
  root.dataset.vibrancy = state.sidebarVibrancy ? 'on' : 'off'
  root.style.colorScheme = resolved
  root.style.setProperty(
    '--app-interface-scale',
    String(state.interfaceTextSize / DEFAULT_INTERFACE_TEXT_SIZE)
  )
  root.style.setProperty('--app-chat-font-size', `${state.chatTextSize}px`)
}
