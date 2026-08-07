import { Clock, Download, Star } from 'lucide-react'
import type { ComponentType } from 'react'
import type { HomeWidgetId } from '@shared/types/storage'
import { RecentWidget } from './RecentWidget'
import { FavoritesWidget } from './FavoritesWidget'
import { DownloadsWidget } from './DownloadsWidget'

export interface WidgetDefinition {
  id: HomeWidgetId
  label: string
  icon: ComponentType<{ size?: number }>
  Component: ComponentType
}

export const WIDGET_REGISTRY: Record<HomeWidgetId, WidgetDefinition> = {
  recent: { id: 'recent', label: 'Recent', icon: Clock, Component: RecentWidget },
  favorites: { id: 'favorites', label: 'Favorites', icon: Star, Component: FavoritesWidget },
  downloads: { id: 'downloads', label: 'Downloads', icon: Download, Component: DownloadsWidget }
}
