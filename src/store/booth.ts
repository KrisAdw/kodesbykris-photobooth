import { create } from 'zustand'
import { resolveFilterId, type FilterId } from '../lib/filters'
import type { FrameId } from '../lib/frames'
import type { LayoutId } from '../lib/layouts'
import type { Facing } from '../lib/camera'
import type { PhotoCrop } from '../lib/crop'
import { setSoundEnabled } from '../lib/sound'

export type Step = 'landing' | 'layout' | 'booth' | 'decorate' | 'result' | 'gallery'

export type DecorItem =
  | { kind: 'sticker'; id: string; stickerId: string; x: number; y: number; size: number; rotation: number; scale: number }
  | { kind: 'text'; id: string; text: string; color: string; x: number; y: number; size: number; rotation: number; scale: number }

export type Stroke = { id: string; color: string; width: number; points: number[] }

type BoothState = {
  step: Step
  layoutId: LayoutId
  filterId: FilterId
  /** 0..100 */
  filterStrength: number
  frameId: FrameId
  caption: string
  showDate: boolean
  timer: 3 | 5 | 10
  mirror: boolean
  facing: Facing
  sound: boolean
  shots: (HTMLCanvasElement | null)[]
  /** How each shot is framed in its slots (Decorate → Photos). Not saved between visits. */
  crops: (PhotoCrop | null)[]
  items: DecorItem[]
  strokes: Stroke[]
  result: { blob: Blob; url: string; createdAt: number } | null

  go: (step: Step) => void
  set: (patch: Partial<Omit<BoothState, 'go' | 'set' | 'reset' | 'setResult'>>) => void
  setResult: (blob: Blob | null) => void
  /** Start a fresh session, keeping the user's preferences. */
  reset: () => void
}

const prefs = (() => {
  try {
    return JSON.parse(localStorage.getItem('mochi-prefs') ?? '{}') as Partial<BoothState>
  } catch {
    return {}
  }
})()

export const useBooth = create<BoothState>((set, get) => ({
  step: 'landing',
  layoutId: prefs.layoutId ?? 'strip4',
  filterId: resolveFilterId(prefs.filterId ?? 'softglow'),
  filterStrength: prefs.filterStrength ?? 100,
  frameId: prefs.frameId ?? 'pink',
  caption: prefs.caption ?? 'mochi booth ♡',
  showDate: prefs.showDate ?? true,
  timer: prefs.timer ?? 3,
  mirror: prefs.mirror ?? true,
  facing: 'user',
  sound: prefs.sound ?? true,
  shots: [],
  crops: [],
  items: [],
  strokes: [],
  result: null,

  go: (step) => {
    set({ step })
    window.scrollTo({ top: 0 })
  },
  set: (patch) => set(patch),
  setResult: (blob) => {
    const old = get().result
    if (old) URL.revokeObjectURL(old.url)
    set({ result: blob ? { blob, url: URL.createObjectURL(blob), createdAt: Date.now() } : null })
  },
  reset: () => {
    get().setResult(null)
    set({ shots: [], crops: [], items: [], strokes: [] })
  },
}))

setSoundEnabled(useBooth.getState().sound)

// Remember preferences between visits.
useBooth.subscribe((s) => {
  setSoundEnabled(s.sound)
  const { layoutId, filterId, filterStrength, frameId, caption, showDate, timer, mirror, sound } = s
  localStorage.setItem(
    'mochi-prefs',
    JSON.stringify({ layoutId, filterId, filterStrength, frameId, caption, showDate, timer, mirror, sound }),
  )
})

export const uid = () => `n${Math.random().toString(36).slice(2, 10)}`
