import { getFilter } from '../filters'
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

/** Plain cover-crop, used when WebGL is unavailable. */
function drawPlain(target: HTMLCanvasElement, source: Source, mirror?: boolean) {
  const ctx = target.getContext('2d')!
  const { w, h } = sourceSize(source)
  const scale = Math.max(target.width / w, target.height / h)
  const sw = target.width / scale
  const sh = target.height / scale
  ctx.save()
  if (mirror) {
    ctx.translate(target.width, 0)
    ctx.scale(-1, 1)
  }
  ctx.drawImage(source, (w - sw) / 2, (h - sh) / 2, sw, sh, 0, 0, target.width, target.height)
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
  } else drawPlain(out, source, opts.mirror)
  return out
}
