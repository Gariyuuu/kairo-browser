import { Clapperboard, Code2, Coffee, Gamepad2, Sparkles, Target, TrendingUp, Wand2 } from 'lucide-react'
import type { ModeIconKey } from '@shared/types/modes'
import type { LucideIcon } from 'lucide-react'

export const MODE_ICONS: Record<ModeIconKey, LucideIcon> = {
  build: Code2,
  focus: Target,
  markets: TrendingUp,
  anime: Sparkles,
  drama: Clapperboard,
  gaming: Gamepad2,
  chill: Coffee,
  custom: Wand2
}

export const MODE_ICON_KEYS: ModeIconKey[] = [
  'build',
  'focus',
  'markets',
  'anime',
  'drama',
  'gaming',
  'chill',
  'custom'
]
