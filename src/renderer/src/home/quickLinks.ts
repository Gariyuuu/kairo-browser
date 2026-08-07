export interface QuickLink {
  label: string
  url: string
}

/**
 * Fixed, always-available launcher shortcuts — real destinations only. This
 * is deliberately not project-aware yet: Project Orbit (Phase 4) is what
 * makes this list personalized to ~/Projects. Until then, this stays a
 * small set of genuinely useful, generic links rather than fabricated data.
 */
export const QUICK_LINKS: QuickLink[] = [
  { label: 'GitHub', url: 'https://github.com' },
  { label: 'Vercel', url: 'https://vercel.com/dashboard' },
  { label: 'Claude', url: 'https://claude.ai' },
  { label: 'YouTube', url: 'https://youtube.com' }
]
