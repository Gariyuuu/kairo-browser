import { useEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { Check, Download, Trash2, Upload, X } from 'lucide-react'
import type { ThemeInfo, ThemeUpdatePatch } from '@shared/types/themes'
import { DEFAULT_THEME_BACKGROUND } from '@shared/types/themes'
import { BUILTIN_BACKGROUNDS } from '@shared/types/builtinBackgrounds'
import { ACCENT_PRESETS } from '@shared/types/storage'
import { useThemesStore } from '@renderer/app/useThemesStore'
import { useDismissableOverlay } from '@renderer/app/useDismissableOverlay'
import './ThemeEditPopover.css'

function toPatch(theme: ThemeInfo): ThemeUpdatePatch {
  return {
    name: theme.name,
    base: theme.base,
    accent: theme.accent,
    secondaryAccent: theme.secondaryAccent,
    background: theme.background,
    surfaceOpacity: theme.surfaceOpacity,
    borderBrightness: theme.borderBrightness,
    radius: theme.radius,
    animationIntensity: theme.animationIntensity,
    fontScale: theme.fontScale
  }
}

const BASE_OPTIONS: ThemeInfo['base'][] = ['dark', 'oled', 'light']

export function ThemeEditPopover({
  theme,
  onClose,
  onCloned
}: {
  theme: ThemeInfo | null
  onClose: () => void
  onCloned: (newId: string) => void
}): React.JSX.Element | null {
  const update = useThemesStore((s) => s.update)
  const remove = useThemesStore((s) => s.remove)
  const create = useThemesStore((s) => s.create)
  const [importError, setImportError] = useState<string | null>(null)
  const [draft, setDraft] = useState<ThemeInfo | null>(theme)
  const fileInputRef = useRef<HTMLInputElement>(null)
  const importInputRef = useRef<HTMLInputElement>(null)
  const panelRef = useRef<HTMLDivElement>(null)

  // Re-syncs only when switching to a *different* theme id (opening the
  // popover, or the post-clone redirect) — not on every field change, so
  // typed/dragged input isn't clobbered by the async round trip below.
  useEffect(() => {
    setDraft(theme)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [theme?.id])

  useDismissableOverlay(!!theme, onClose, panelRef)

  // A full-viewport centered overlay (portaled to document.body, 1.3.5)
  // is subject to the same defect fixed for OnboardingTour/TabUniverse/
  // AISidebar in 1.3.2: a tab's WebContentsView sits on top of this chrome
  // DOM within the content region, so without this the panel renders
  // correctly but invisibly behind the active tab.
  useEffect(() => {
    window.kairo?.tabs.setOverlayVisible(!!theme)
    // Depend on the boolean, not the theme object itself — every field
    // edit produces a new theme reference, and re-running this on each
    // one would over-increment TabManager's overlay depth counter.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [!!theme])

  if (!theme || !draft) return null

  /** Built-in presets are immutable rows — the first edit to one transparently
   * forks a real, independent custom theme (same values) and all further
   * edits in this session target that new row. The draft state applies the
   * patch optimistically so controlled inputs don't visually snap back
   * while the clone round-trips through main. */
  async function commit(patch: ThemeUpdatePatch): Promise<void> {
    if (!theme || !draft) return
    setDraft({ ...draft, ...patch })
    if (theme.builtIn) {
      const clone = await create(`${theme.name} Copy`)
      if (!clone) return
      await update(clone.id, { ...toPatch(theme), ...patch })
      onCloned(clone.id)
    } else {
      await update(theme.id, patch)
    }
  }

  function commitBackground(patch: Partial<ThemeInfo['background']>): void {
    // The background layer only shows through translucent chrome — at the
    // default surfaceOpacity (1, fully opaque) a newly-set background would
    // have zero visible effect until the user separately discovers and
    // drags the opacity slider below. Nudging it down the moment a
    // background is actually turned on (never for later blur/brightness
    // tweaks, and never once the user has touched opacity themselves) makes
    // it visible immediately, matching how Opera/Arc-style wallpapers work
    // out of the box.
    const turningOn = draft!.background.type === 'none' && !!patch.type && patch.type !== 'none'
    const opacityNudge: ThemeUpdatePatch =
      turningOn && draft!.surfaceOpacity === 1 ? { surfaceOpacity: 0.82 } : {}
    void commit({ background: { ...draft!.background, ...patch }, ...opacityNudge })
  }

  function handleImageFile(file: File): void {
    const reader = new FileReader()
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        commitBackground({ type: 'image', imageDataUrl: reader.result })
      }
    }
    reader.readAsDataURL(file)
  }

  function exportJson(): void {
    if (!draft) return
    const json = JSON.stringify(toPatch(draft), null, 2)
    const blob = new Blob([json], { type: 'application/json' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `${draft.name.replace(/[^a-z0-9-]+/gi, '-').toLowerCase()}.kairotheme.json`
    a.click()
    URL.revokeObjectURL(url)
  }

  function importJson(file: File): void {
    const reader = new FileReader()
    reader.onload = () => {
      try {
        const parsed = JSON.parse(String(reader.result))
        const patch: ThemeUpdatePatch = {
          name: typeof parsed.name === 'string' ? parsed.name : undefined,
          base: BASE_OPTIONS.includes(parsed.base) ? parsed.base : undefined,
          accent: typeof parsed.accent === 'string' ? parsed.accent : undefined,
          secondaryAccent:
            typeof parsed.secondaryAccent === 'string' ? parsed.secondaryAccent : undefined,
          background:
            parsed.background && typeof parsed.background === 'object'
              ? { ...DEFAULT_THEME_BACKGROUND, ...parsed.background }
              : undefined,
          surfaceOpacity: typeof parsed.surfaceOpacity === 'number' ? parsed.surfaceOpacity : undefined,
          borderBrightness:
            typeof parsed.borderBrightness === 'number' ? parsed.borderBrightness : undefined,
          radius: typeof parsed.radius === 'number' ? parsed.radius : undefined,
          animationIntensity:
            typeof parsed.animationIntensity === 'number' ? parsed.animationIntensity : undefined,
          fontScale: typeof parsed.fontScale === 'number' ? parsed.fontScale : undefined
        }
        setImportError(null)
        void commit(patch)
      } catch {
        setImportError('Invalid theme file')
      }
    }
    reader.readAsText(file)
  }

  const bg = draft.background

  // Portal to document.body — this is mounted inside ThemeWheel, which
  // lives inside .kairo-sidebar. That sidebar has backdrop-filter applied
  // (for the Prism background-visibility feature), and per spec any
  // ancestor with filter/backdrop-filter becomes the containing block for
  // position: fixed descendants, confining this backdrop to the sidebar's
  // own ~220px box instead of the real viewport if left inline.
  return createPortal(
    <div className="kairo-theme-edit-backdrop" onClick={onClose}>
      <div className="kairo-theme-edit" ref={panelRef} onClick={(e) => e.stopPropagation()}>
        <div className="kairo-theme-edit__header">
          <input
            className="kairo-theme-edit__name"
            value={draft.name}
            onChange={(e) => setDraft({ ...draft, name: e.target.value })}
            onBlur={() => draft.name.trim() && void commit({ name: draft.name.trim() })}
            onKeyDown={(e) => {
              if (e.key === 'Enter' && draft.name.trim()) void commit({ name: draft.name.trim() })
            }}
          />
          <button className="kairo-theme-edit__close" onClick={onClose} aria-label="Close">
            <X size={14} />
          </button>
        </div>
        {theme.builtIn && (
          <p className="kairo-theme-edit__hint">
            Built-in preset — editing creates your own copy
          </p>
        )}

        <p className="kairo-theme-edit__label">Base</p>
        <div className="kairo-theme-edit__row">
          {BASE_OPTIONS.map((base) => (
            <button
              key={base}
              className={`kairo-theme-edit__chip${draft.base === base ? ' kairo-theme-edit__chip--active' : ''}`}
              onClick={() => void commit({ base })}
            >
              {base}
            </button>
          ))}
        </div>

        <p className="kairo-theme-edit__label">Accent</p>
        <div className="kairo-theme-edit__accents">
          {ACCENT_PRESETS.map((color) => (
            <button
              key={color}
              className="kairo-theme-edit__swatch"
              style={{ background: color }}
              onClick={() => void commit({ accent: color })}
              aria-label={`Accent ${color}`}
            >
              {draft.accent === color && <Check size={11} strokeWidth={3} />}
            </button>
          ))}
          <input
            type="color"
            className="kairo-theme-edit__color-input"
            value={draft.accent}
            onChange={(e) => void commit({ accent: e.target.value })}
          />
        </div>

        <p className="kairo-theme-edit__label">Secondary accent</p>
        <div className="kairo-theme-edit__accents">
          <input
            type="color"
            className="kairo-theme-edit__color-input"
            value={draft.secondaryAccent}
            onChange={(e) => void commit({ secondaryAccent: e.target.value })}
          />
        </div>

        <p className="kairo-theme-edit__label">Surface opacity</p>
        <input
          type="range"
          min={0.4}
          max={1}
          step={0.05}
          value={draft.surfaceOpacity}
          onChange={(e) => void commit({ surfaceOpacity: Number(e.target.value) })}
        />

        <p className="kairo-theme-edit__label">Border brightness</p>
        <input
          type="range"
          min={0.5}
          max={2}
          step={0.1}
          value={draft.borderBrightness}
          onChange={(e) => void commit({ borderBrightness: Number(e.target.value) })}
        />

        <p className="kairo-theme-edit__label">Corner radius</p>
        <input
          type="range"
          min={4}
          max={20}
          step={1}
          value={draft.radius}
          onChange={(e) => void commit({ radius: Number(e.target.value) })}
        />

        <p className="kairo-theme-edit__label">Animation intensity</p>
        <input
          type="range"
          min={0}
          max={2}
          step={0.1}
          value={draft.animationIntensity}
          onChange={(e) => void commit({ animationIntensity: Number(e.target.value) })}
        />

        <p className="kairo-theme-edit__label">Font scale</p>
        <input
          type="range"
          min={0.85}
          max={1.2}
          step={0.01}
          value={draft.fontScale}
          onChange={(e) => void commit({ fontScale: Number(e.target.value) })}
        />

        <p className="kairo-theme-edit__label">Background</p>
        <div className="kairo-theme-edit__row">
          {(['none', 'gradient', 'image'] as const).map((type) => (
            <button
              key={type}
              className={`kairo-theme-edit__chip${bg.type === type ? ' kairo-theme-edit__chip--active' : ''}`}
              onClick={() => commitBackground({ type })}
            >
              {type}
            </button>
          ))}
        </div>

        {bg.type === 'image' && (
          <>
            <p className="kairo-theme-edit__label kairo-theme-edit__label--sub">Built-in</p>
            <div className="kairo-theme-edit__presets">
              {BUILTIN_BACKGROUNDS.map((preset) => (
                <button
                  key={preset.id}
                  className={`kairo-theme-edit__preset${bg.imageDataUrl === preset.dataUrl ? ' kairo-theme-edit__preset--active' : ''}`}
                  style={{ backgroundImage: `url(${preset.dataUrl})` }}
                  title={preset.label}
                  aria-label={`Use ${preset.label} background`}
                  onClick={() => commitBackground({ type: 'image', imageDataUrl: preset.dataUrl })}
                />
              ))}
            </div>
            <button className="kairo-theme-edit__upload" onClick={() => fileInputRef.current?.click()}>
              <Upload size={12} /> {bg.imageDataUrl ? 'Change image' : 'Choose your own'}
            </button>
            <input
              ref={fileInputRef}
              type="file"
              accept="image/*"
              hidden
              onChange={(e) => {
                const file = e.target.files?.[0]
                if (file) handleImageFile(file)
                e.target.value = ''
              }}
            />
          </>
        )}

        {bg.type !== 'none' && (
          <>
            <p className="kairo-theme-edit__label kairo-theme-edit__label--sub">Blur</p>
            <input
              type="range"
              min={0}
              max={40}
              step={1}
              value={bg.blur}
              onChange={(e) => commitBackground({ blur: Number(e.target.value) })}
            />
            <p className="kairo-theme-edit__label kairo-theme-edit__label--sub">Brightness</p>
            <input
              type="range"
              min={0.5}
              max={1.5}
              step={0.05}
              value={bg.brightness}
              onChange={(e) => commitBackground({ brightness: Number(e.target.value) })}
            />
            <p className="kairo-theme-edit__label kairo-theme-edit__label--sub">Contrast</p>
            <input
              type="range"
              min={0.5}
              max={1.5}
              step={0.05}
              value={bg.contrast}
              onChange={(e) => commitBackground({ contrast: Number(e.target.value) })}
            />
            <p className="kairo-theme-edit__label kairo-theme-edit__label--sub">Saturation</p>
            <input
              type="range"
              min={0}
              max={2}
              step={0.05}
              value={bg.saturation}
              onChange={(e) => commitBackground({ saturation: Number(e.target.value) })}
            />
            <p className="kairo-theme-edit__label kairo-theme-edit__label--sub">Overlay darken</p>
            <input
              type="range"
              min={0}
              max={0.9}
              step={0.05}
              value={bg.overlayOpacity}
              onChange={(e) => commitBackground({ overlayOpacity: Number(e.target.value) })}
            />
          </>
        )}

        <p className="kairo-theme-edit__label">Import / Export</p>
        <div className="kairo-theme-edit__row">
          <button className="kairo-theme-edit__io" onClick={exportJson}>
            <Download size={12} /> Export
          </button>
          <button className="kairo-theme-edit__io" onClick={() => importInputRef.current?.click()}>
            <Upload size={12} /> Import
          </button>
          <input
            ref={importInputRef}
            type="file"
            accept="application/json"
            hidden
            onChange={(e) => {
              const file = e.target.files?.[0]
              if (file) importJson(file)
              e.target.value = ''
            }}
          />
        </div>
        {importError && <p className="kairo-theme-edit__error">{importError}</p>}

        {!theme.builtIn && (
          <button
            className="kairo-theme-edit__delete"
            onClick={() => {
              remove(theme.id)
              onClose()
            }}
          >
            <Trash2 size={12} /> Delete Theme
          </button>
        )}
      </div>
    </div>,
    document.body
  )
}
