import { useEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { Check, Plus, Trash2, X } from 'lucide-react'
import type { ModeInfo, ModePinnedLink } from '@shared/types/modes'
import { ACCENT_PRESETS } from '@shared/types/storage'
import { useModesStore } from '@renderer/app/useModesStore'
import { useDismissableOverlay } from '@renderer/app/useDismissableOverlay'
import { MODE_ICONS, MODE_ICON_KEYS } from './modeIcons'
import './ModeEditPopover.css'

export function ModeEditPopover({
  mode,
  onClose
}: {
  mode: ModeInfo | null
  onClose: () => void
}): React.JSX.Element | null {
  const update = useModesStore((s) => s.update)
  const remove = useModesStore((s) => s.remove)
  const [name, setName] = useState(mode?.name ?? '')
  const [linkLabel, setLinkLabel] = useState('')
  const [linkUrl, setLinkUrl] = useState('')
  const [domainDraft, setDomainDraft] = useState('')
  const panelRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    setName(mode?.name ?? '')
  }, [mode?.id, mode?.name])

  useDismissableOverlay(!!mode, onClose, panelRef)

  // A full-viewport centered overlay (portaled to document.body, 1.3.5)
  // is subject to the same defect fixed for OnboardingTour/TabUniverse/
  // AISidebar in 1.3.2: a tab's WebContentsView sits on top of this chrome
  // DOM within the content region, so without this the panel renders
  // correctly but invisibly behind the active tab.
  useEffect(() => {
    window.kairo?.tabs.setOverlayVisible(!!mode)
    // Depend on the boolean, not the mode object itself — every field
    // edit produces a new mode reference, and re-running this on each one
    // would over-increment TabManager's overlay depth counter.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [!!mode])

  if (!mode) return null

  function commitName(): void {
    if (mode && name.trim() && name.trim() !== mode.name) {
      update(mode.id, { name: name.trim() })
    }
  }

  function addPinnedLink(): void {
    if (!mode || !linkLabel.trim() || !linkUrl.trim()) return
    const next: ModePinnedLink[] = [
      ...mode.pinnedLinks,
      { label: linkLabel.trim(), url: linkUrl.trim() }
    ]
    update(mode.id, { pinnedLinks: next })
    setLinkLabel('')
    setLinkUrl('')
  }

  function removePinnedLink(url: string): void {
    if (!mode) return
    update(mode.id, { pinnedLinks: mode.pinnedLinks.filter((l) => l.url !== url) })
  }

  function addBlockedDomain(): void {
    if (!mode || !domainDraft.trim()) return
    const domain = domainDraft.trim().replace(/^https?:\/\//, '').split('/')[0]!
    if (mode.blockedDomains.includes(domain)) return
    update(mode.id, { blockedDomains: [...mode.blockedDomains, domain] })
    setDomainDraft('')
  }

  function removeBlockedDomain(domain: string): void {
    if (!mode) return
    update(mode.id, { blockedDomains: mode.blockedDomains.filter((d) => d !== domain) })
  }

  // Portal to document.body — mounted inside ModeSwitcher, which lives
  // inside .kairo-sidebar. That sidebar has backdrop-filter applied (for
  // the Prism background-visibility feature), and per spec any ancestor
  // with filter/backdrop-filter becomes the containing block for
  // position: fixed descendants, confining this backdrop to the sidebar's
  // own ~220px box instead of the real viewport if left inline — the same
  // bug found and fixed in ThemeWheel/ThemeEditPopover.
  return createPortal(
    <div className="kairo-mode-edit-backdrop" onClick={onClose}>
      <div className="kairo-mode-edit" ref={panelRef} onClick={(e) => e.stopPropagation()}>
        <div className="kairo-mode-edit__header">
          <input
            className="kairo-mode-edit__name"
            value={name}
            onChange={(e) => setName(e.target.value)}
            onBlur={commitName}
            onKeyDown={(e) => e.key === 'Enter' && commitName()}
          />
          <button className="kairo-mode-edit__close" onClick={onClose} aria-label="Close">
            <X size={14} />
          </button>
        </div>

        <p className="kairo-mode-edit__label">Icon</p>
        <div className="kairo-mode-edit__icons">
          {MODE_ICON_KEYS.map((key) => {
            const Icon = MODE_ICONS[key]
            return (
              <button
                key={key}
                className={`kairo-mode-edit__icon-btn${mode.icon === key ? ' kairo-mode-edit__icon-btn--active' : ''}`}
                onClick={() => update(mode.id, { icon: key })}
                aria-label={`Use ${key} icon`}
              >
                <Icon size={14} />
              </button>
            )
          })}
        </div>

        <p className="kairo-mode-edit__label">Accent</p>
        <div className="kairo-mode-edit__accents">
          {ACCENT_PRESETS.map((color) => (
            <button
              key={color}
              className="kairo-mode-edit__accent"
              style={{ background: color }}
              onClick={() => update(mode.id, { accent: color })}
              aria-label={`Accent ${color}`}
            >
              {mode.accent === color && <Check size={11} strokeWidth={3} />}
            </button>
          ))}
        </div>

        <p className="kairo-mode-edit__label">Pinned links</p>
        <div className="kairo-mode-edit__links">
          {mode.pinnedLinks.map((link) => (
            <div className="kairo-mode-edit__link-row" key={link.url}>
              <span>{link.label}</span>
              <button onClick={() => removePinnedLink(link.url)} aria-label={`Remove ${link.label}`}>
                <Trash2 size={11} />
              </button>
            </div>
          ))}
          <div className="kairo-mode-edit__link-add">
            <input
              placeholder="Label"
              value={linkLabel}
              onChange={(e) => setLinkLabel(e.target.value)}
            />
            <input
              placeholder="https://..."
              value={linkUrl}
              onChange={(e) => setLinkUrl(e.target.value)}
            />
            <button onClick={addPinnedLink} aria-label="Add link">
              <Plus size={12} />
            </button>
          </div>
        </div>

        <p className="kairo-mode-edit__label">Distraction blocking</p>
        <label className="kairo-mode-edit__toggle">
          <input
            type="checkbox"
            checked={mode.distractionBlockingEnabled}
            onChange={(e) => update(mode.id, { distractionBlockingEnabled: e.target.checked })}
          />
          Block selected sites while this mode is active
        </label>
        {mode.distractionBlockingEnabled && (
          <div className="kairo-mode-edit__links">
            {mode.blockedDomains.map((domain) => (
              <div className="kairo-mode-edit__link-row" key={domain}>
                <span>{domain}</span>
                <button onClick={() => removeBlockedDomain(domain)} aria-label={`Remove ${domain}`}>
                  <Trash2 size={11} />
                </button>
              </div>
            ))}
            <div className="kairo-mode-edit__link-add">
              <input
                placeholder="example.com"
                value={domainDraft}
                onChange={(e) => setDomainDraft(e.target.value)}
                onKeyDown={(e) => e.key === 'Enter' && addBlockedDomain()}
              />
              <button onClick={addBlockedDomain} aria-label="Add domain">
                <Plus size={12} />
              </button>
            </div>
          </div>
        )}

        <button
          className="kairo-mode-edit__delete"
          onClick={() => {
            remove(mode.id)
            onClose()
          }}
        >
          <Trash2 size={12} /> Delete Mode
        </button>
      </div>
    </div>,
    document.body
  )
}
