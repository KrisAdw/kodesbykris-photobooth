/**
 * How a shot is framed inside its slot. Shots keep the full camera frame, so a photo can be moved and zoomed after
 * it was taken. `cx`/`cy` are the centre of the visible part, in source coordinates (0..1).
 */
export type PhotoCrop = { zoom: number; cx: number; cy: number; flip: boolean }

export const DEFAULT_CROP: PhotoCrop = { zoom: 1, cx: 0.5, cy: 0.5, flip: false }
export const MAX_ZOOM = 4

const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v))

/** Size (in source 0..1 units) of the visible part: the cover crop for `outAspect`, shrunk by the zoom. */
function visibleSize(srcAspect: number, outAspect: number, zoom: number) {
  const [w, h] = srcAspect > outAspect ? [outAspect / srcAspect, 1] : [1, srcAspect / outAspect]
  const z = clamp(zoom, 1, MAX_ZOOM)
  return [w / z, h / z]
}

/**
 * The source sub-rect `[x, y, w, h]` (0..1) shown in an output of `outAspect`.
 * The only place the crop is computed: the WebGL renderer, the no-WebGL fallback and the editor all use it.
 * Without a crop it is the centred cover crop.
 */
export function cropRect(srcAspect: number, outAspect: number, c?: PhotoCrop | null): [number, number, number, number] {
  const { zoom, cx, cy } = c ?? DEFAULT_CROP
  const [w, h] = visibleSize(srcAspect, outAspect, zoom)
  return [clamp(cx - w / 2, 0, 1 - w), clamp(cy - h / 2, 0, 1 - h), w, h]
}

/** Keeps the zoom in range and the visible part inside the photo. */
export function clampCrop(c: PhotoCrop, srcAspect: number, outAspect: number): PhotoCrop {
  const zoom = clamp(c.zoom, 1, MAX_ZOOM)
  const [w, h] = visibleSize(srcAspect, outAspect, zoom)
  return { ...c, zoom, cx: clamp(c.cx, w / 2, 1 - w / 2), cy: clamp(c.cy, h / 2, 1 - h / 2) }
}

export const isDefaultCrop = (c?: PhotoCrop | null) => !c || (c.zoom === 1 && c.cx === 0.5 && c.cy === 0.5 && !c.flip)

/** Stable string for caches. */
export const cropKey = (c?: PhotoCrop | null) =>
  isDefaultCrop(c) ? '-' : `${c!.zoom.toFixed(4)},${c!.cx.toFixed(4)},${c!.cy.toFixed(4)},${c!.flip ? 1 : 0}`
