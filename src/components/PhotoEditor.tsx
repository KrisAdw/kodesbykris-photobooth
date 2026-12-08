import { useEffect, useRef, useState } from 'react'
import { motion } from 'motion/react'
import { FlipHorizontal2, RotateCcw, X } from 'lucide-react'
import Modal from './Modal'
import { renderToCanvas } from '../lib/gl'
import type { FilterId } from '../lib/filters'
import { DEFAULT_CROP, MAX_ZOOM, clampCrop, cropRect, type PhotoCrop } from '../lib/crop'

type Props = {
  open: boolean
  /** Shot index (0-based). */
  index: number
  shot: HTMLCanvasElement | null
  /** Width / height of the slot the shot fills. */
  aspect: number
  filter: FilterId
  strength: number
  crop: PhotoCrop | null
  onSave: (crop: PhotoCrop) => void
  onClose: () => void
}

/** Long side of the preview canvas, in pixels. */
const PREVIEW = 900

/**
 * Move, zoom and flip one photo inside its slot. Edits are a draft: Done saves, closing discards.
 * The preview goes through the same filter engine as the export, so it matches the strip.
 * Mount it with a fresh `key` each time it opens, so the draft starts from the saved crop.
 */
export default function PhotoEditor({ open, index, shot, aspect, filter, strength, crop, onSave, onClose }: Props) {
  const [draft, setDraft] = useState<PhotoCrop>(() => crop ?? DEFAULT_CROP)
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const srcAspect = shot ? shot.width / shot.height : 1

  // Draw the preview whenever the framing changes.
  useEffect(() => {
    const c = canvasRef.current
    if (!c || !shot) return
    const w = aspect >= 1 ? PREVIEW : Math.round(PREVIEW * aspect)
    const h = aspect >= 1 ? Math.round(PREVIEW / aspect) : PREVIEW
    const img = renderToCanvas(shot, filter, w, h, { strength: strength / 100, seed: index + 1, crop: draft })
    c.width = w
    c.height = h
    c.getContext('2d')!.drawImage(img, 0, 0)
  }, [shot, filter, strength, aspect, index, draft])

  // Drag to move, pinch or wheel to zoom.
  useEffect(() => {
    const el = canvasRef.current
    if (!el || !shot) return
    const fix = (c: PhotoCrop) => clampCrop(c, srcAspect, aspect)

    /** Moves the photo by a drag of (dx, dy) screen pixels. */
    const pan = (c: PhotoCrop, dx: number, dy: number): PhotoCrop => {
      const r = el.getBoundingClientRect()
      const [, , w, h] = cropRect(srcAspect, aspect, c)
      const sx = c.flip ? -1 : 1
      return fix({ ...c, cx: c.cx - (sx * dx * w) / r.width, cy: c.cy - (dy * h) / r.height })
    }
    /** Zooms by `factor`, keeping the point under (px, py) (client pixels) still. */
    const zoomAt = (c: PhotoCrop, factor: number, px: number, py: number): PhotoCrop => {
      const r = el.getBoundingClientRect()
      let fx = (px - r.left) / r.width
      const fy = (py - r.top) / r.height
      if (c.flip) fx = 1 - fx
      const [x, y, w, h] = cropRect(srcAspect, aspect, c)
      const u = x + fx * w
      const v = y + fy * h
      const next = fix({ ...c, zoom: c.zoom * factor })
      const [, , w2, h2] = cropRect(srcAspect, aspect, next)
      return fix({ ...next, cx: u - fx * w2 + w2 / 2, cy: v - fy * h2 + h2 / 2 })
    }

    const pts = new Map<number, { x: number; y: number }>()
    const mid = () => {
      const [a, b] = [...pts.values()]
      return { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2, d: Math.hypot(a.x - b.x, a.y - b.y) }
    }
    const down = (e: PointerEvent) => {
      el.setPointerCapture(e.pointerId)
      pts.set(e.pointerId, { x: e.clientX, y: e.clientY })
    }
    const move = (e: PointerEvent) => {
      const prev = pts.get(e.pointerId)
      if (!prev) return
      if (pts.size === 1) {
        pts.set(e.pointerId, { x: e.clientX, y: e.clientY })
        setDraft((c) => pan(c, e.clientX - prev.x, e.clientY - prev.y))
        return
      }
      const before = mid()
      pts.set(e.pointerId, { x: e.clientX, y: e.clientY })
      const after = mid()
      setDraft((c) => {
        const zoomed = before.d > 0 ? zoomAt(c, after.d / before.d, after.x, after.y) : c
        return pan(zoomed, after.x - before.x, after.y - before.y)
      })
    }
    const up = (e: PointerEvent) => void pts.delete(e.pointerId)
    const wheel = (e: WheelEvent) => {
      e.preventDefault()
      const factor = Math.exp(-(e.deltaMode === 1 ? e.deltaY * 16 : e.deltaY) * 0.0015)
      setDraft((c) => zoomAt(c, factor, e.clientX, e.clientY))
    }

    el.addEventListener('pointerdown', down)
    el.addEventListener('pointermove', move)
    el.addEventListener('pointerup', up)
    el.addEventListener('pointercancel', up)
    el.addEventListener('wheel', wheel, { passive: false })
    return () => {
      el.removeEventListener('pointerdown', down)
      el.removeEventListener('pointermove', move)
      el.removeEventListener('pointerup', up)
      el.removeEventListener('pointercancel', up)
      el.removeEventListener('wheel', wheel)
    }
  }, [shot, srcAspect, aspect])

  const setZoom = (zoom: number) => setDraft((c) => clampCrop({ ...c, zoom }, srcAspect, aspect))

  return (
    <Modal open={open} onClose={onClose} label={`Adjust photo ${index + 1}`}>
      <motion.div
        initial={{ scale: 0.9, y: 20 }}
        animate={{ scale: 1, y: 0 }}
        exit={{ scale: 0.92, y: 10 }}
        transition={{ type: 'spring', bounce: 0.35, duration: 0.4 }}
        className="flex max-h-full w-full max-w-lg flex-col items-center gap-4 overflow-y-auto rounded-[2rem] bg-cream p-5 shadow-[var(--shadow-soft)] sm:p-6"
        data-modal-content
      >
        <div className="flex w-full items-center justify-between gap-3">
          <h3 className="text-xl font-bold">Adjust photo {index + 1}</h3>
          <button className="btn-icon size-10" onClick={onClose} aria-label="Close without saving">
            <X size={20} />
          </button>
        </div>

        <div
          className="overflow-hidden rounded-2xl border-4 border-white bg-lilac/30 shadow-[var(--shadow-pop)]"
          style={{ aspectRatio: aspect, width: `min(100%, calc(52dvh * ${aspect}))` }}
        >
          <canvas
            ref={canvasRef}
            className="block size-full cursor-grab touch-none select-none active:cursor-grabbing"
            aria-label="Photo preview: drag to move, pinch or scroll to zoom"
          />
        </div>
        <p className="-mt-2 text-center text-sm text-ink-soft">Drag to move · pinch or scroll to zoom</p>

        <label className="flex w-full items-center gap-3 text-sm">
          <span className="font-display">Zoom</span>
          <input
            type="range"
            min={1}
            max={MAX_ZOOM}
            step={0.01}
            value={draft.zoom}
            onChange={(e) => setZoom(Number(e.target.value))}
            className="flex-1 accent-[#FFAFCC]"
            aria-label="Zoom"
          />
          <span className="w-10 text-right tabular-nums text-ink-soft">{draft.zoom.toFixed(1)}×</span>
        </label>

        <div className="flex w-full flex-wrap justify-center gap-2">
          <button
            className="chip flex items-center gap-1.5"
            data-active={draft.flip}
            aria-pressed={draft.flip}
            onClick={() => setDraft((c) => ({ ...c, flip: !c.flip }))}
          >
            <FlipHorizontal2 size={16} /> Flip
          </button>
          <button className="chip flex items-center gap-1.5" onClick={() => setDraft(DEFAULT_CROP)}>
            <RotateCcw size={16} /> Reset
          </button>
        </div>

        <div className="flex w-full gap-3">
          <button className="btn btn-secondary flex-1 text-base" onClick={onClose}>
            Cancel
          </button>
          <button className="btn btn-primary flex-1 text-base" onClick={() => onSave(draft)}>
            Done
          </button>
        </div>
      </motion.div>
    </Modal>
  )
}
