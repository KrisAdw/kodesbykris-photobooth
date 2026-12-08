import { getFilter } from '../filters'
import { cropRect, type PhotoCrop } from '../crop'
import { FilterRenderer, sourceSize, webglSupported, type DrawOptions, type Source } from './renderer'

export { FilterRenderer, webglSupported, sourceSize, type Source }

export const shaderFor = (id: string) => getFilter(id).glsl

let shared: FilterRenderer | null = null
function sharedRenderer() {
  if (!webglSupported()) return null
  if (!shared || shared.lost) {
    try {
      shared = new FilterRenderer(document.createElement('canvas'), shaderFor)
    } catch {
      return null
    }
  }
  return shared
}

/** Plain cover-crop (plus the photo's own crop), used when WebGL is unavailable. */
function drawPlain(target: HTMLCanvasElement, source: Source, mirror?: boolean, crop?: PhotoCrop | null) {
  const ctx = target.getContext('2d')!
  const { w, h } = sourceSize(source)
  const [x, y, cw, ch] = cropRect(w / h, target.width / target.height, crop)
  ctx.save()
  if (!!mirror !== !!crop?.flip) {
    ctx.translate(target.width, 0)
    ctx.scale(-1, 1)
  }
  ctx.drawImage(source, x * w, y * h, cw * w, ch * h, 0, 0, target.width, target.height)
  ctx.restore()
}

/** Renders `source` with a filter into a new 2D canvas of the given size. */
export function renderToCanvas(
  source: Source,
  filterId: string,
  width: number,
  height: number,
  opts: Omit<DrawOptions, 'width' | 'height'> = {},
) {
  const out = document.createElement('canvas')
  out.width = Math.max(1, Math.round(width))
  out.height = Math.max(1, Math.round(height))
  const r = sharedRenderer()
  if (r && r.draw(source, filterId, { ...opts, width: out.width, height: out.height })) {
    out.getContext('2d')!.drawImage(r.canvas, 0, 0)
  } else drawPlain(out, source, opts.mirror, opts.crop)
  return out
}
