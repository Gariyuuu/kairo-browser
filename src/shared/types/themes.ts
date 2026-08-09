export interface ThemeBackground {
  type: 'none' | 'gradient' | 'image'
  /** Only for type 'image' — a data: URL, stored directly in SQLite. This is
   * a personal single-user app; no size limits are enforced beyond what
   * SQLite/IPC can carry, but the picker (renderer) should still be
   * reasonable about it. */
  imageDataUrl: string | null
  blur: number // 0-40 px
  brightness: number // 0.5-1.5
  contrast: number // 0.5-1.5
  saturation: number // 0-2
  overlayOpacity: number // 0-0.9, dark overlay for text readability
}

export const DEFAULT_THEME_BACKGROUND: ThemeBackground = {
  type: 'none',
  imageDataUrl: null,
  blur: 0,
  brightness: 1,
  contrast: 1,
  saturation: 1,
  overlayOpacity: 0
}

export interface ThemeInfo {
  id: string
  name: string
  builtIn: boolean
  base: 'dark' | 'oled' | 'light'
  accent: string
  secondaryAccent: string
  background: ThemeBackground
  surfaceOpacity: number // 0.4 - 1
  borderBrightness: number // 0.5 - 2
  radius: number // 4 - 20, base ("md") radius — sm/lg scale proportionally
  animationIntensity: number // 0 - 2 (0 = near-instant, 1 = normal, 2 = slow/dramatic)
  fontScale: number // 0.85 - 1.2
  position: number
}

export type ThemeUpdatePatch = Partial<
  Pick<
    ThemeInfo,
    | 'name'
    | 'base'
    | 'accent'
    | 'secondaryAccent'
    | 'background'
    | 'surfaceOpacity'
    | 'borderBrightness'
    | 'radius'
    | 'animationIntensity'
    | 'fontScale'
  >
>

export interface BuiltInThemePreset {
  name: string
  base: ThemeInfo['base']
  accent: string
  secondaryAccent: string
  radius?: number
  animationIntensity?: number
}

const DEFAULTS = { radius: 10, animationIntensity: 1 }

/** Section 17 of the product spec, named exactly. Backgrounds for built-ins
 * are gradients derived from accent/secondaryAccent at apply time (see
 * useThemeEngine.ts) rather than bundled image assets — no placeholder
 * images exist in this repo and none are fabricated here. */
const RAW_BUILT_IN_THEME_PRESETS: BuiltInThemePreset[] = [
  { name: 'Void', base: 'dark', accent: '#7C9CFF', secondaryAccent: '#4C5578' },
  { name: 'Midnight', base: 'dark', accent: '#5B7FFF', secondaryAccent: '#2D3561' },
  {
    name: 'Cyber',
    base: 'dark',
    accent: '#00F0FF',
    secondaryAccent: '#FF00E5',
    animationIntensity: 1.3
  },
  { name: 'Tokyo Night', base: 'dark', accent: '#7C7CFF', secondaryAccent: '#FF6B9D' },
  { name: 'Sakura', base: 'light', accent: '#FF8FB3', secondaryAccent: '#FFD1DC' },
  { name: 'Aurora', base: 'dark', accent: '#6BE0A6', secondaryAccent: '#7C9CFF' },
  { name: 'OLED', base: 'oled', accent: '#7C9CFF', secondaryAccent: '#4C5578' },
  { name: 'Frost', base: 'light', accent: '#5FD4C4', secondaryAccent: '#A8E6E0' },
  { name: 'Sunset', base: 'dark', accent: '#FFB86B', secondaryAccent: '#FF7C9C' },
  { name: 'Matrix', base: 'oled', accent: '#00FF66', secondaryAccent: '#00CC52', radius: 6 },
  { name: 'Cosmic', base: 'dark', accent: '#8B7CFF', secondaryAccent: '#FF7CE5' },
  { name: 'Mono', base: 'dark', accent: '#9CA3AF', secondaryAccent: '#6B7280', radius: 6 },
  {
    name: 'Neon City',
    base: 'dark',
    accent: '#FF3CAC',
    secondaryAccent: '#2B86FF',
    animationIntensity: 1.3
  },
  { name: 'Midnight Purple', base: 'dark', accent: '#A78BFA', secondaryAccent: '#6D28D9' }
]

export const BUILT_IN_THEME_PRESETS: BuiltInThemePreset[] = RAW_BUILT_IN_THEME_PRESETS.map(
  (p) => ({ ...DEFAULTS, ...p })
)

export interface TimeThemeSlot {
  hour: number
  label: string
  /** Matches a BUILT_IN_THEME_PRESETS name, or null for "plain light base,
   * no preset" (the spec's "12:00 — Light" slot doesn't map to any of the
   * 14 named presets — it just means the plain light theme). */
  themeName: string | null
}

/** Section 19 of the product spec, exactly as specified. Optional — off by
 * default (KairoSettings.timeBasedThemeEnabled). */
export const TIME_THEME_SCHEDULE: TimeThemeSlot[] = [
  { hour: 6, label: 'Dawn', themeName: 'Frost' },
  { hour: 12, label: 'Light', themeName: null },
  { hour: 18, label: 'Sunset', themeName: 'Sunset' },
  { hour: 21, label: 'Neon Night', themeName: 'Neon City' },
  { hour: 0, label: 'OLED', themeName: 'OLED' }
]
