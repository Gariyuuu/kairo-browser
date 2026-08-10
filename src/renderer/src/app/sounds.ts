/**
 * Short UI feedback tones — tab open/close, mode switch, AI reply —
 * synthesized in real time via the Web Audio API rather than bundled
 * audio files (there are none to fabricate/source honestly for this).
 * Muted by the `soundsEnabled` setting, cached locally after one async
 * read on module load and kept in sync via `settings.onChanged` so every
 * call site doesn't need its own subscription or an async check before
 * playing.
 */

let enabled = true
let ctx: AudioContext | null = null

if (typeof window !== 'undefined' && window.kairo) {
  window.kairo.settings.get().then((s) => {
    enabled = s.soundsEnabled
  })
  window.kairo.settings.onChanged((s) => {
    enabled = s.soundsEnabled
  })
}

function getContext(): AudioContext | null {
  if (!enabled) return null
  // Created lazily on first real play, not at module load — browsers
  // suspend an AudioContext created before any user gesture, and every
  // call site here is already inside a click/keyboard-driven handler.
  if (!ctx) ctx = new AudioContext()
  if (ctx.state === 'suspended') void ctx.resume()
  return ctx
}

interface Note {
  freq: number
  /** Offset from the cue's start, in seconds. */
  at: number
  duration: number
  type?: OscillatorType
  gain?: number
}

function playNotes(notes: Note[]): void {
  const context = getContext()
  if (!context) return
  for (const { freq, at, duration, type = 'sine', gain = 0.05 } of notes) {
    const start = context.currentTime + at
    const osc = context.createOscillator()
    const gainNode = context.createGain()
    osc.type = type
    osc.frequency.value = freq
    gainNode.gain.setValueAtTime(0, start)
    gainNode.gain.linearRampToValueAtTime(gain, start + 0.008)
    gainNode.gain.exponentialRampToValueAtTime(0.0001, start + duration)
    osc.connect(gainNode)
    gainNode.connect(context.destination)
    osc.start(start)
    osc.stop(start + duration)
  }
}

/** A quick rising two-note blip. */
export function playTabOpen(): void {
  playNotes([
    { freq: 660, at: 0, duration: 0.09 },
    { freq: 880, at: 0.05, duration: 0.1 }
  ])
}

/** The same blip in reverse — falling, not rising. */
export function playTabClose(): void {
  playNotes([
    { freq: 660, at: 0, duration: 0.08 },
    { freq: 440, at: 0.04, duration: 0.1 }
  ])
}

/** A soft major-third chime for a completed AI reply. */
export function playNotification(): void {
  playNotes([
    { freq: 523.25, at: 0, duration: 0.16, type: 'triangle', gain: 0.045 },
    { freq: 659.25, at: 0.08, duration: 0.22, type: 'triangle', gain: 0.045 }
  ])
}

/** A distinct three-note swell for switching modes/workspaces. */
export function playModeSwitch(): void {
  playNotes([
    { freq: 440, at: 0, duration: 0.09, type: 'triangle', gain: 0.04 },
    { freq: 554.37, at: 0.05, duration: 0.09, type: 'triangle', gain: 0.04 },
    { freq: 659.25, at: 0.1, duration: 0.14, type: 'triangle', gain: 0.045 }
  ])
}
