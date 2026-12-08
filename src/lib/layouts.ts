export type Rect = { x: number; y: number; w: number; h: number }
/** A photo window; `shot` says which captured photo goes in it (several slots may share one). */
export type Slot = Rect & { shot: number }

export type LayoutId =
  'strip4' | 'strip3' | 'double' | 'wide' | 'grid' | 'grid6' | 'spotlight' | 'collage' | 'polaroid' | 'instaxwide'

export type LayoutGroup = 'strips' | 'grids' | 'single'

export type Layout = {
  id: LayoutId
  name: string
  hint: string
  group: LayoutGroup
  /** number of photos to take */
  shots: number
  width: number
  height: number
  slots: Slot[]
  /** areas for the caption + date (a double strip has one per strip) */
  footers: Rect[]
  /** x positions of dashed "cut here" lines */
  cutLines?: number[]
  /** corner radius of each photo, in output pixels */
  radius: number
  /** ornament scale for frames; defaults to width / 1200 */
  k?: number
}

/** Size factor that frame ornaments, mats and text are multiplied by. */
export const ornamentScale = (l: Layout) => l.k ?? l.width / 1200

export const GROUPS: { id: LayoutGroup; name: string }[] = [
  { id: 'strips', name: 'Strips' },
  { id: 'grids', name: 'Grids & collages' },
  { id: 'single', name: 'Single shot' },
]

/** Width / height of the photo window used for shot `i` (the camera frames to this). */
export function shotAspect(l: Layout, i: number) {
  const s = l.slots.find((x) => x.shot === i) ?? l.slots[0]
  return s.w / s.h
}

/** Vertical strip of `shots` 4:3 photos, starting at `x0`. */
function columnSlots(x0: number, width: number, shots: number, margin: number, gap: number) {
  const w = width - margin * 2
  const h = Math.round((w * 3) / 4)
  const slots: Slot[] = Array.from({ length: shots }, (_, i) => ({ x: x0 + margin, y: margin + i * (h + gap), w, h, shot: i }))
  return { slots, bottom: margin + shots * h + (shots - 1) * gap }
}

function column(id: LayoutId, name: string, shots: number): Layout {
  const width = 1200
  const { slots, bottom } = columnSlots(0, width, shots, 70, 40)
  const footerH = 330
  return {
    id,
    name,
    hint: `${shots} shots`,
    group: 'strips',
    shots,
    width,
    height: bottom + footerH,
    slots,
    footers: [{ x: 0, y: bottom, w: width, h: footerH }],
    radius: 28,
  }
}

/** Two identical strips side by side, like a Korean photobooth print. */
function double(): Layout {
  const half = 900
  const footerH = 300
  const a = columnSlots(0, half, 4, 50, 30)
  const b = columnSlots(half, half, 4, 50, 30)
  return {
    id: 'double',
    name: 'Double Strip',
    hint: '4 shots · printed twice',
    group: 'strips',
    shots: 4,
    width: half * 2,
    height: a.bottom + footerH,
    slots: [...a.slots, ...b.slots],
    footers: [
      { x: 0, y: a.bottom, w: half, h: footerH },
      { x: half, y: a.bottom, w: half, h: footerH },
    ],
    cutLines: [half],
    radius: 22,
    k: 0.8,
  }
}

/** Four portrait photos in a row. */
function wide(): Layout {
  const width = 3000
  const margin = 70
  const gap = 36
  const w = (width - margin * 2 - gap * 3) / 4
  const h = Math.round((w * 5) / 4)
  const footerH = 340
  return {
    id: 'wide',
    name: 'Wide Strip',
    hint: '4 shots · landscape',
    group: 'strips',
    shots: 4,
    width,
    height: margin + h + footerH,
    slots: Array.from({ length: 4 }, (_, i) => ({ x: margin + i * (w + gap), y: margin, w, h, shot: i })),
    footers: [{ x: 0, y: margin + h, w: width, h: footerH }],
    radius: 24,
    k: 1.1,
  }
}

/** cols × rows grid of portrait photos. */
function grid(id: LayoutId, name: string, cols: number, rows: number, width: number, gap: number): Layout {
  const margin = 70
  const w = (width - margin * 2 - gap * (cols - 1)) / cols
  const h = Math.round((w * 5) / 4)
  const slots: Slot[] = []
  for (let r = 0; r < rows; r++)
    for (let c = 0; c < cols; c++) slots.push({ x: margin + c * (w + gap), y: margin + r * (h + gap), w, h, shot: slots.length })
  const bottom = margin + h * rows + gap * (rows - 1)
  const footerH = 300
  return {
    id,
    name,
    hint: `${cols * rows} shots`,
    group: 'grids',
    shots: cols * rows,
    width,
    height: bottom + footerH,
    slots,
    footers: [{ x: 0, y: bottom, w: width, h: footerH }],
    radius: 26,
  }
}

/** One big landscape photo on top, three small squares below. */
function spotlight(): Layout {
  const width = 1400
  const margin = 70
  const gap = 36
  const bigW = width - margin * 2
  const bigH = Math.round((bigW * 3) / 4)
  const s = (bigW - gap * 2) / 3
  const y2 = margin + bigH + gap
  const footerH = 300
  return {
    id: 'spotlight',
    name: 'Spotlight',
    hint: '1 big + 3 small',
    group: 'grids',
    shots: 4,
    width,
    height: y2 + s + footerH,
    slots: [
      { x: margin, y: margin, w: bigW, h: bigH, shot: 0 },
      ...[0, 1, 2].map((i) => ({ x: margin + i * (s + gap), y: y2, w: s, h: s, shot: i + 1 })),
    ],
    footers: [{ x: 0, y: y2 + s, w: width, h: footerH }],
    radius: 26,
  }
}

/** A tall portrait on the left, two landscapes stacked on the right. */
function collage(): Layout {
  const width = 1500
  const margin = 70
  const gap = 36
  const leftW = Math.round((width - margin * 2 - gap) * 0.55)
  const leftH = Math.round((leftW * 4) / 3)
  const rightW = width - margin * 2 - gap - leftW
  const rightH = (leftH - gap) / 2
  const footerH = 300
  return {
    id: 'collage',
    name: 'Collage',
    hint: '1 tall + 2 small',
    group: 'grids',
    shots: 3,
    width,
    height: margin + leftH + footerH,
    slots: [
      { x: margin, y: margin, w: leftW, h: leftH, shot: 0 },
      { x: margin + leftW + gap, y: margin, w: rightW, h: rightH, shot: 1 },
      { x: margin + leftW + gap, y: margin + rightH + gap, w: rightW, h: rightH, shot: 2 },
    ],
    footers: [{ x: 0, y: margin + leftH, w: width, h: footerH }],
    radius: 26,
  }
}

/** Single photo with a thick bottom border. */
function single(id: LayoutId, name: string, width: number, aspect: number, footerH: number, radius: number): Layout {
  const margin = 90
  const w = width - margin * 2
  const h = Math.round(w / aspect)
  return {
    id,
    name,
    hint: '1 shot',
    group: 'single',
    shots: 1,
    width,
    height: margin + h + footerH,
    slots: [{ x: margin, y: margin, w, h, shot: 0 }],
    footers: [{ x: 0, y: margin + h, w: width, h: footerH }],
    radius,
  }
}

export const LAYOUTS: Layout[] = [
  column('strip4', 'Classic Strip', 4),
  column('strip3', 'Mini Strip', 3),
  double(),
  wide(),
  grid('grid', '2×2 Grid', 2, 2, 1600, 40),
  grid('grid6', '6-Cut', 2, 3, 1600, 36),
  spotlight(),
  collage(),
  single('polaroid', 'Polaroid', 1400, 1, 400, 12),
  single('instaxwide', 'Instax Wide', 1700, 1.6, 380, 12),
]

/** Unknown ids (e.g. from an older saved preference) fall back to the classic strip. */
export const getLayout = (id: string) => LAYOUTS.find((l) => l.id === id) ?? LAYOUTS[0]
