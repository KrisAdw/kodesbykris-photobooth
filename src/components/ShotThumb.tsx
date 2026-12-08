import { useEffect, useRef } from 'react'
import { renderToCanvas } from '../lib/gl'
import type { FilterId } from '../lib/filters'

/** Small preview of a captured shot, rendered with the same filter engine as the export. */
export default function ShotThumb({ shot, filter, strength }: { shot: HTMLCanvasElement; filter: FilterId; strength: number }) {
  const ref = useRef<HTMLCanvasElement>(null)
  useEffect(() => {
    const c = ref.current
    if (!c) return
    const w = 240
    const h = Math.round(w * (shot.height / shot.width))
    const img = renderToCanvas(shot, filter, w, h, { strength: strength / 100, seed: 1 })
    c.width = w
    c.height = h
    c.getContext('2d')!.drawImage(img, 0, 0)
  }, [shot, filter, strength])
  return <canvas ref={ref} className="absolute inset-0 size-full object-cover" />
}
