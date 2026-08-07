export interface ModePinnedLink {
  label: string
  url: string
}

/** Key into the icon map on the renderer side (components/chrome/modeIcons.ts). */
export type ModeIconKey =
  | 'build'
  | 'focus'
  | 'markets'
  | 'anime'
  | 'drama'
  | 'gaming'
  | 'chill'
  | 'custom'

export interface ModeInfo {
  id: string
  name: string
  icon: ModeIconKey
  accent: string
  /** null until the mode is activated for the first time — its workspace is
   * created lazily so picking 7 built-in modes doesn't spawn 7 workspaces
   * nobody asked for. */
  workspaceId: string | null
  pinnedLinks: ModePinnedLink[]
  distractionBlockingEnabled: boolean
  blockedDomains: string[]
  builtIn: boolean
  position: number
}

export type ModeUpdatePatch = Partial<
  Pick<
    ModeInfo,
    | 'name'
    | 'icon'
    | 'accent'
    | 'workspaceId'
    | 'pinnedLinks'
    | 'distractionBlockingEnabled'
    | 'blockedDomains'
  >
>

export interface BuiltInModePreset {
  name: string
  icon: ModeIconKey
  accent: string
  pinnedLinks: ModePinnedLink[]
}

/**
 * Section 14 of the product spec. Pinned links stay generic/real (no
 * fabricated project integrations) — Build points at real dev services,
 * Gaming/Anime/Drama point at the user's own project categories via
 * Project Orbit rather than inventing links to unbuilt "AniBrief" style
 * integrations.
 */
export const BUILT_IN_MODE_PRESETS: BuiltInModePreset[] = [
  {
    name: 'Build',
    icon: 'build',
    accent: '#7C9CFF',
    pinnedLinks: [
      { label: 'GitHub', url: 'https://github.com' },
      { label: 'Vercel', url: 'https://vercel.com/dashboard' },
      { label: 'Project Orbit', url: 'kairo://projects' }
    ]
  },
  {
    name: 'Focus',
    icon: 'focus',
    accent: '#5FD4C4',
    pinnedLinks: []
  },
  {
    name: 'Markets',
    icon: 'markets',
    accent: '#6BE0A6',
    pinnedLinks: [{ label: 'Project Orbit', url: 'kairo://projects' }]
  },
  {
    name: 'Anime',
    icon: 'anime',
    accent: '#8B7CFF',
    pinnedLinks: [{ label: 'Project Orbit', url: 'kairo://projects' }]
  },
  {
    name: 'Drama',
    icon: 'drama',
    accent: '#FF7C9C',
    pinnedLinks: [{ label: 'Project Orbit', url: 'kairo://projects' }]
  },
  {
    name: 'Gaming',
    icon: 'gaming',
    accent: '#FFB86B',
    pinnedLinks: [{ label: 'Project Orbit', url: 'kairo://projects' }]
  },
  {
    name: 'Chill',
    icon: 'chill',
    accent: '#94A3B8',
    pinnedLinks: [{ label: 'YouTube', url: 'https://youtube.com' }]
  }
]
