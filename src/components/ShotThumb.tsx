import { useEffect, useRef } from 'react'
import { renderToCanvas } from '../lib/gl'
import type { FilterId } from '../lib/filters'
import type { PhotoCrop } from '../lib/crop'

type Props = {
  shot: HTMLCanvasElement
  filter: FilterId
  strength: number
  /** Width / height of the slot it fills. Default: the shot's own aspect. */
  aspect?: number
  crop?: PhotoCrop | null
  /** Filter seed; match the export (shot index + 1) so grain looks the same. */
  seed?: number
}

/** Small preview of a captured shot, framed like its slot and rendered with the same filter engine as the export. */
export default function ShotThumb({ shot, filter, strength, aspect, crop, seed = 1 }: Props) {
  const ref = useRef<HTMLCanvasElement>(null)
  useEffect(() => {
    const c = ref.current
    if (!c) return
    const w = 240
    const h = Math.round(w / (aspect ?? shot.width / shot.height))
    const img = renderToCanvas(shot, filter, w, h, { strength: strength / 100, seed, crop })
    c.width = w
    c.height = h
    c.getContext('2d')!.drawImage(img, 0, 0)
  }, [shot, filter, strength, aspect, crop, seed])
  return <canvas ref={ref} className="absolute inset-0 size-full object-cover" />
}
