import { randomUUID } from 'node:crypto'
import {
  BUILT_IN_THEME_PRESETS,
  DEFAULT_THEME_BACKGROUND,
  type ThemeInfo,
  type ThemeUpdatePatch
} from '@shared/types/themes'
import { getDb } from './db'

interface ThemeRow {
  id: string
  name: string
  base: string
  accent: string
  secondary_accent: string
  background_json: string
  surface_opacity: number
  border_brightness: number
  radius: number
  animation_intensity: number
  font_scale: number
  built_in: number
  position: number
}

function toThemeInfo(row: ThemeRow): ThemeInfo {
  return {
    id: row.id,
    name: row.name,
    builtIn: !!row.built_in,
    base: row.base as ThemeInfo['base'],
    accent: row.accent,
    secondaryAccent: row.secondary_accent,
    background: JSON.parse(row.background_json),
    surfaceOpacity: row.surface_opacity,
    borderBrightness: row.border_brightness,
    radius: row.radius,
    animationIntensity: row.animation_intensity,
    fontScale: row.font_scale,
    position: row.position
  }
}

export function seedBuiltInThemesIfEmpty(): void {
  const db = getDb()
  const count = (db.prepare('SELECT COUNT(*) as n FROM themes').get() as { n: number }).n
  if (count > 0) return

  const insert = db.prepare(
    `INSERT INTO themes (id, name, base, accent, secondary_accent, background_json, surface_opacity, border_brightness, radius, animation_intensity, font_scale, built_in, position, created_at)
     VALUES (@id, @name, @base, @accent, @secondaryAccent, @backgroundJson, 1, 1, @radius, @animationIntensity, 1, 1, @position, @createdAt)`
  )
  const tx = db.transaction(() => {
    BUILT_IN_THEME_PRESETS.forEach((preset, i) => {
      insert.run({
        id: randomUUID(),
        name: preset.name,
        base: preset.base,
        accent: preset.accent,
        secondaryAccent: preset.secondaryAccent,
        backgroundJson: JSON.stringify(DEFAULT_THEME_BACKGROUND),
        radius: preset.radius,
        animationIntensity: preset.animationIntensity,
        position: i,
        createdAt: Date.now()
      })
    })
  })
  tx()
}

export function getAllThemes(): ThemeInfo[] {
  const rows = getDb().prepare('SELECT * FROM themes ORDER BY position ASC').all() as ThemeRow[]
  return rows.map(toThemeInfo)
}

export function getTheme(id: string): ThemeInfo | null {
  const row = getDb().prepare('SELECT * FROM themes WHERE id = ?').get(id) as
    | ThemeRow
    | undefined
  return row ? toThemeInfo(row) : null
}

export function getThemeByName(name: string): ThemeInfo | null {
  const row = getDb().prepare('SELECT * FROM themes WHERE name = ?').get(name) as
    | ThemeRow
    | undefined
  return row ? toThemeInfo(row) : null
}

export function createTheme(name: string): ThemeInfo {
  const db = getDb()
  const position = (db.prepare('SELECT COUNT(*) as n FROM themes').get() as { n: number }).n
  const id = randomUUID()
  db.prepare(
    `INSERT INTO themes (id, name, base, accent, secondary_accent, background_json, surface_opacity, border_brightness, radius, animation_intensity, font_scale, built_in, position, created_at)
     VALUES (@id, @name, 'dark', '#7C9CFF', '#4C5578', @backgroundJson, 1, 1, 10, 1, 1, 0, @position, @createdAt)`
  ).run({ id, name, backgroundJson: JSON.stringify(DEFAULT_THEME_BACKGROUND), position, createdAt: Date.now() })
  return getTheme(id)!
}

export function updateTheme(id: string, patch: ThemeUpdatePatch): ThemeInfo | null {
  const current = getTheme(id)
  if (!current) return null
  const next: ThemeInfo = { ...current, ...patch }
  getDb()
    .prepare(
      `UPDATE themes SET
         name = @name,
         base = @base,
         accent = @accent,
         secondary_accent = @secondaryAccent,
         background_json = @backgroundJson,
         surface_opacity = @surfaceOpacity,
         border_brightness = @borderBrightness,
         radius = @radius,
         animation_intensity = @animationIntensity,
         font_scale = @fontScale
       WHERE id = @id`
    )
    .run({
      id,
      name: next.name,
      base: next.base,
      accent: next.accent,
      secondaryAccent: next.secondaryAccent,
      backgroundJson: JSON.stringify(next.background),
      surfaceOpacity: next.surfaceOpacity,
      borderBrightness: next.borderBrightness,
      radius: next.radius,
      animationIntensity: next.animationIntensity,
      fontScale: next.fontScale
    })
  return getTheme(id)
}

export function deleteTheme(id: string): void {
  getDb().prepare('DELETE FROM themes WHERE id = ?').run(id)
}
