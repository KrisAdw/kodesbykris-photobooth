export type Rect = { x: number; y: number; w: number; h: number }

export type LayoutId = 'strip4' | 'strip3' | 'grid' | 'polaroid'

export type Layout = {
  id: LayoutId
  name: string
  hint: string
  shots: number
  /** width / height of each photo slot */
  aspect: number
  width: number
  height: number
  slots: Rect[]
  /** area under the photos for caption + date */
  footer: Rect
  /** corner radius of each photo, in output pixels */
  radius: number
}

function column(id: LayoutId, name: string, hint: string, shots: number): Layout {
  const width = 1200
  const margin = 70
  const gap = 40
  const w = width - margin * 2
  const h = Math.round((w * 3) / 4)
  const slots = Array.from({ length: shots }, (_, i) => ({ x: margin, y: margin + i * (h + gap), w, h }))
  const photosBottom = margin + shots * h + (shots - 1) * gap
  const footerH = 330
  return {
    id,
    name,
    hint,
    shots,
    aspect: 4 / 3,
    width,
    height: photosBottom + footerH,
    slots,
    footer: { x: 0, y: photosBottom, w: width, h: footerH },
    radius: 28,
  }
}

function grid(): Layout {
  const width = 1600
  const margin = 70
  const gap = 40
  const w = (width - margin * 2 - gap) / 2
  const h = Math.round((w * 5) / 4)
  const slots: Rect[] = []
  for (let r = 0; r < 2; r++)
    for (let c = 0; c < 2; c++) slots.push({ x: margin + c * (w + gap), y: margin + r * (h + gap), w, h })
  const photosBottom = margin + h * 2 + gap
  const footerH = 300
  return {
    id: 'grid',
    name: '2×2 Grid',
    hint: '4 shots',
    shots: 4,
    aspect: 4 / 5,
    width,
    height: photosBottom + footerH,
    slots,
    footer: { x: 0, y: photosBottom, w: width, h: footerH },
    radius: 28,
  }
}

function polaroid(): Layout {
  const width = 1400
  const margin = 90
  const w = width - margin * 2
  const footerH = 400
  return {
    id: 'polaroid',
    name: 'Polaroid',
    hint: '1 shot',
    shots: 1,
    aspect: 1,
    width,
    height: margin + w + footerH,
    slots: [{ x: margin, y: margin, w, h: w }],
    footer: { x: 0, y: margin + w, w: width, h: footerH },
    radius: 12,
  }
}

export const LAYOUTS: Layout[] = [
  column('strip4', 'Classic Strip', '4 shots', 4),
  column('strip3', 'Mini Strip', '3 shots', 3),
  grid(),
  polaroid(),
]

export const getLayout = (id: LayoutId) => LAYOUTS.find((l) => l.id === id)!
