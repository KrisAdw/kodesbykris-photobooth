import type { FilterId } from './filters'
import { cropKey, type PhotoCrop } from './crop'
import { renderToCanvas } from './gl'
import { getFrame, type ArtMap, type Frame, type FrameId } from './frames'
import { ornamentScale, type Layout, type Rect } from './layouts'
import { scallopRect } from './ornaments'
import { STICKERS, loadStickerImage } from './stickers'

export type ComposeOptions = {
  layout: Layout
  shots: HTMLCanvasElement[]
  filter: FilterId
  /** 0..100, default 100 */
  filterStrength?: number
  frame: FrameId
  caption: string
  showDate: boolean
  /** How each shot is framed, by shot index (move / zoom / flip). Missing = centred. */
  crops?: (PhotoCrop | null | undefined)[]
  /** Render smaller than full size (used for picker thumbnails). Default 1. */
  scale?: number
}

let fontsReady: Promise<unknown> | null = null
export function loadFonts() {
  fontsReady ??= Promise.all([
    document.fonts.load('700 100px Gaegu'),
    document.fonts.load('500 50px Fredoka'),
    document.fonts.load('700 50px Fredoka'),
  ]).catch(() => undefined)
  return fontsReady
}

/** Draws `src` into `dst` cropped to fill it (like object-fit: cover). */
export function drawCover(ctx: CanvasRenderingContext2D, src: CanvasImageSource & { width: number; height: number }, r: Rect) {
  const scale = Math.max(r.w / src.width, r.h / src.height)
  const sw = r.w / scale
  const sh = r.h / scale
  ctx.drawImage(src, (src.width - sw) / 2, (src.height - sh) / 2, sw, sh, r.x, r.y, r.w, r.h)
}

function roundRect(ctx: CanvasRenderingContext2D, r: Rect, radius: number) {
  ctx.beginPath()
  ctx.roundRect(r.x, r.y, r.w, r.h, radius)
}

/** One filtered photo, cropped to the slot's size. Cached per filter and strength. */
const photoCache = new WeakMap<HTMLCanvasElement, Map<string, HTMLCanvasElement>>()
function filteredPhoto(
  shot: HTMLCanvasElement,
  slot: Rect,
  filter: FilterId,
  strength: number,
  seed: number,
  crop?: PhotoCrop | null,
) {
  const key = `${filter}:${strength}:${slot.w}x${slot.h}:${seed}:${cropKey(crop)}`
  let byKey = photoCache.get(shot)
  if (!byKey) photoCache.set(shot, (byKey = new Map()))
  const hit = byKey.get(key)
  if (hit) return hit
  const c = renderToCanvas(shot, filter, slot.w, slot.h, { strength: strength / 100, seed, crop })
  byKey.set(key, c)
  return c
}

export function formatDate(d = new Date()) {
  return d.toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' }).toLowerCase()
}

async function loadArt(frame: Frame): Promise<ArtMap> {
  const art: ArtMap = {}
  await Promise.all(
    (frame.art ?? []).map(async (id) => {
      const st = STICKERS.find((x) => x.id === id)
      if (st) art[id] = await loadStickerImage(st).catch(() => undefined as never)
    }),
  )
  return art
}

function drawMat(ctx: CanvasRenderingContext2D, frame: Frame, slot: Rect, radius: number, k: number) {
  const { mat } = frame
  if (mat.style === 'none') return
  const pad = mat.pad * k
  ctx.save()
  if (mat.shadow) {
    ctx.shadowColor = mat.shadow
    ctx.shadowBlur = 22 * k
    ctx.shadowOffsetY = 6 * k
  }
  ctx.fillStyle = mat.color
  if (mat.style === 'scallop') {
    const bump = pad * 0.55
    scallopRect(ctx, slot.x - pad + bump, slot.y - pad + bump, slot.w + (pad - bump) * 2, slot.h + (pad - bump) * 2, bump)
    ctx.fill()
    ctx.shadowColor = 'transparent'
    // dotted "lace" ring
    ctx.strokeStyle = '#FFD6E5'
    ctx.lineWidth = 4 * k
    ctx.setLineDash([2 * k, 10 * k])
    ctx.lineCap = 'round'
    roundRect(ctx, { x: slot.x - pad * 0.45, y: slot.y - pad * 0.45, w: slot.w + pad * 0.9, h: slot.h + pad * 0.9 }, radius + 4)
    ctx.stroke()
  } else {
    roundRect(ctx, { x: slot.x - pad, y: slot.y - pad, w: slot.w + pad * 2, h: slot.h + pad * 2 }, radius + pad * 0.8)
    ctx.fill()
  }
  ctx.restore()
}

/** Soft pastel stand-in for a photo, used in frame thumbnails. */
function drawPlaceholder(ctx: CanvasRenderingContext2D, slot: Rect, i: number) {
  const tones = [
    ['#FFE3EE', '#FFC8DD'],
    ['#E8DCF3', '#CDB4DB'],
    ['#DCEFFF', '#BDE0FE'],
    ['#FFF6D6', '#FFE6A8'],
  ][i % 4]
  const g = ctx.createLinearGradient(slot.x, slot.y, slot.x, slot.y + slot.h)
  g.addColorStop(0, tones[0])
  g.addColorStop(1, tones[1])
  ctx.fillStyle = g
  ctx.fillRect(slot.x, slot.y, slot.w, slot.h)
  // a little head-and-shoulders silhouette
  const cx = slot.x + slot.w / 2
  const r = Math.min(slot.w, slot.h) * 0.16
  ctx.fillStyle = 'rgba(255,255,255,0.75)'
  ctx.beginPath()
  ctx.arc(cx, slot.y + slot.h * 0.48, r, 0, Math.PI * 2)
  ctx.fill()
  ctx.beginPath()
  ctx.ellipse(cx, slot.y + slot.h, r * 2, r * 1.3, 0, Math.PI, 0)
  ctx.fill()
}

export async function composeStrip(o: ComposeOptions): Promise<HTMLCanvasElement> {
  await loadFonts()
  const { layout } = o
  const frame = getFrame(o.frame)
  const art = await loadArt(frame)
  const scale = o.scale ?? 1
  const k = ornamentScale(layout)
  const canvas = document.createElement('canvas')
  canvas.width = Math.round(layout.width * scale)
  canvas.height = Math.round(layout.height * scale)
  const ctx = canvas.getContext('2d')!
  ctx.scale(scale, scale)

  ctx.save()
  frame.background(ctx, layout, k)
  ctx.restore()

  const radius = frame.photoRadius ?? layout.radius
  layout.slots.forEach((slot) => {
    drawMat(ctx, frame, slot, radius, k)
    const shot = o.shots[slot.shot]
    ctx.save()
    roundRect(ctx, slot, radius)
    ctx.clip()
    if (shot)
      ctx.drawImage(
        filteredPhoto(shot, slot, o.filter, o.filterStrength ?? 100, slot.shot + 1, o.crops?.[slot.shot]),
        slot.x,
        slot.y,
      )
    else drawPlaceholder(ctx, slot, slot.shot)
    ctx.restore()
  })

  if (frame.overlay) {
    ctx.save()
    frame.overlay(ctx, layout, k, art)
    ctx.restore()
  }

  if (layout.cutLines) drawCutLines(ctx, layout, frame.caption.color, k)

  for (const f of layout.footers) drawFooter(ctx, f, frame, o.caption, o.showDate)
  return canvas
}

function drawCutLines(ctx: CanvasRenderingContext2D, layout: Layout, color: string, k: number) {
  ctx.save()
  ctx.strokeStyle = color
  ctx.globalAlpha = 0.35
  ctx.lineWidth = 3 * k
  ctx.setLineDash([18 * k, 14 * k])
  for (const x of layout.cutLines!) {
    ctx.beginPath()
    ctx.moveTo(x, 20 * k)
    ctx.lineTo(x, layout.height - 20 * k)
    ctx.stroke()
  }
  ctx.restore()
}

function drawFooter(ctx: CanvasRenderingContext2D, f: Rect, frame: Frame, caption: string, showDate: boolean) {
  const cx = f.x + f.w / 2
  const hasDate = showDate
  const captionSize = Math.round(f.h * 0.32)
  const dateSize = Math.round(f.h * 0.15)
  const captionY = f.y + f.h * (hasDate ? 0.45 : 0.55)

  ctx.textAlign = 'center'
  ctx.textBaseline = 'middle'
  if (caption.trim()) {
    const c = frame.caption
    ctx.fillStyle = c.color
    if (c.outline) {
      ctx.strokeStyle = c.outline
      ctx.lineWidth = captionSize * 0.14
      ctx.lineJoin = 'round'
    }
    fitText(ctx, caption.trim(), cx, captionY, f.w * (c.maxW ?? 0.88), captionSize, c.family, c.weight, !!c.outline)
  }
  if (hasDate) {
    const d = frame.date
    const text = d.format ? d.format(formatDate()) : `♡ ${formatDate()} ♡`
    ctx.fillStyle = d.color
    ctx.globalAlpha = 0.8
    ctx.font = `500 ${dateSize}px ${d.family ?? 'Fredoka, sans-serif'}`
    ctx.fillText(text, cx, f.y + f.h * 0.75)
    ctx.globalAlpha = 1
  }
}

const previewCache = new Map<string, Promise<string>>()

/** Small rendered preview of a frame on a layout (220px wide), with placeholder photos. Cached. */
export function renderFramePreview(frameId: FrameId, layout: Layout, caption = 'mochi booth ♡'): Promise<string> {
  const key = `${frameId}:${layout.id}:${caption}`
  let p = previewCache.get(key)
  if (!p) {
    // Width-based so the picker can show a sharp close-up of the strip's top.
    const scale = 220 / layout.width
    p = composeStrip({ layout, shots: [], filter: 'original', frame: frameId, caption, showDate: false, scale }).then((c) =>
      c.toDataURL('image/png'),
    )
    previewCache.set(key, p)
  }
  return p
}

function fitText(
  ctx: CanvasRenderingContext2D,
  text: string,
  x: number,
  y: number,
  maxW: number,
  size: number,
  family: string,
  weight: number,
  outline: boolean,
) {
  let s = size
  while (s > 20) {
    ctx.font = `${weight} ${s}px ${family}`
    if (ctx.measureText(text).width <= maxW) break
    s -= 4
  }
  if (outline) ctx.strokeText(text, x, y)
  ctx.fillText(text, x, y)
}

export function canvasToBlob(canvas: HTMLCanvasElement, type = 'image/png', quality?: number) {
  return new Promise<Blob>((resolve, reject) =>
    canvas.toBlob((b) => (b ? resolve(b) : reject(new Error('Could not export image'))), type, quality),
  )
}
