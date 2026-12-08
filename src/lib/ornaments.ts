/**
 * Small canvas drawing helpers shared by the frames and themes.
 * Everything here draws in the caller's coordinate space; no state is kept.
 */

type Ctx = CanvasRenderingContext2D

/** Deterministic random numbers, so a theme looks the same every time it renders. */
export function rng(seed: number) {
  let a = seed >>> 0
  return () => {
    a = (a + 0x6d2b79f5) >>> 0
    let t = a
    t = Math.imul(t ^ (t >>> 15), t | 1)
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61)
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

export function heartPath(ctx: Ctx, x: number, y: number, s: number) {
  ctx.beginPath()
  ctx.moveTo(x, y + s * 0.3)
  ctx.bezierCurveTo(x, y, x - s * 0.5, y, x - s * 0.5, y + s * 0.3)
  ctx.bezierCurveTo(x - s * 0.5, y + s * 0.6, x, y + s * 0.75, x, y + s)
  ctx.bezierCurveTo(x, y + s * 0.75, x + s * 0.5, y + s * 0.6, x + s * 0.5, y + s * 0.3)
  ctx.bezierCurveTo(x + s * 0.5, y, x, y, x, y + s * 0.3)
}

export function starPath(ctx: Ctx, x: number, y: number, r: number, inner = 0.45) {
  ctx.beginPath()
  for (let i = 0; i < 10; i++) {
    const rad = i % 2 ? r * inner : r
    const a = (Math.PI / 5) * i - Math.PI / 2
    ctx.lineTo(x + Math.cos(a) * rad, y + Math.sin(a) * rad)
  }
  ctx.closePath()
}

/** Four-pointed twinkle. */
export function sparkle4(ctx: Ctx, x: number, y: number, r: number, color: string) {
  ctx.beginPath()
  ctx.moveTo(x, y - r)
  ctx.quadraticCurveTo(x + r * 0.12, y - r * 0.12, x + r, y)
  ctx.quadraticCurveTo(x + r * 0.12, y + r * 0.12, x, y + r)
  ctx.quadraticCurveTo(x - r * 0.12, y + r * 0.12, x - r, y)
  ctx.quadraticCurveTo(x - r * 0.12, y - r * 0.12, x, y - r)
  ctx.fillStyle = color
  ctx.fill()
}

/** Repeats `draw` on a staggered grid covering w×h. */
export function scatter(cell: number, draw: (ctx: Ctx, x: number, y: number, i: number) => void) {
  return (ctx: Ctx, w: number, h: number) => {
    let i = 0
    for (let row = 0, y = cell / 2; y < h + cell; row++, y += cell)
      for (let x = row % 2 ? cell : cell / 2; x < w + cell; x += cell) draw(ctx, x, y, i++)
  }
}

/** Calls `draw` `count` times at random spots (seeded). */
export function sprinkle(
  w: number,
  h: number,
  count: number,
  seed: number,
  draw: (x: number, y: number, r: () => number, i: number) => void,
) {
  const r = rng(seed)
  for (let i = 0; i < count; i++) draw(r() * w, r() * h, r, i)
}

/** A sakura petal: a teardrop with a notch at the tip. */
export function petal(ctx: Ctx, x: number, y: number, s: number, rot: number, color: string) {
  ctx.save()
  ctx.translate(x, y)
  ctx.rotate(rot)
  ctx.beginPath()
  ctx.moveTo(0, s * 0.5)
  ctx.bezierCurveTo(-s * 0.55, s * 0.1, -s * 0.4, -s * 0.45, -s * 0.12, -s * 0.5)
  ctx.lineTo(0, -s * 0.36)
  ctx.lineTo(s * 0.12, -s * 0.5)
  ctx.bezierCurveTo(s * 0.4, -s * 0.45, s * 0.55, s * 0.1, 0, s * 0.5)
  ctx.fillStyle = color
  ctx.fill()
  ctx.restore()
}

/** Five-petal sakura flower. */
export function flower(
  ctx: Ctx,
  x: number,
  y: number,
  r: number,
  rot: number,
  color: string,
  center = '#FFE08A',
  outline = '#C96A92',
) {
  ctx.save()
  ctx.translate(x, y)
  ctx.rotate(rot)
  for (let i = 0; i < 5; i++) {
    ctx.save()
    ctx.rotate((Math.PI * 2 * i) / 5)
    ctx.translate(0, -r * 0.55)
    petal(ctx, 0, 0, r * 0.95, Math.PI, color)
    ctx.restore()
  }
  ctx.beginPath()
  ctx.arc(0, 0, r * 0.2, 0, Math.PI * 2)
  ctx.fillStyle = center
  ctx.fill()
  ctx.strokeStyle = outline
  ctx.lineWidth = Math.max(1, r * 0.04)
  for (let i = 0; i < 5; i++) {
    const a = (Math.PI * 2 * i) / 5 + Math.PI / 5
    ctx.beginPath()
    ctx.moveTo(Math.cos(a) * r * 0.2, Math.sin(a) * r * 0.2)
    ctx.lineTo(Math.cos(a) * r * 0.42, Math.sin(a) * r * 0.42)
    ctx.stroke()
  }
  ctx.restore()
}

/** A strip of washi tape: translucent, with soft stripes and torn ends. */
export function washiTape(ctx: Ctx, x: number, y: number, w: number, h: number, rot: number, color: string, stripe: string) {
  ctx.save()
  ctx.translate(x, y)
  ctx.rotate(rot)
  ctx.beginPath()
  const teeth = 6
  ctx.moveTo(-w / 2, -h / 2)
  ctx.lineTo(w / 2, -h / 2)
  for (let i = 1; i <= teeth; i++) ctx.lineTo(w / 2 + (i % 2 ? -h * 0.06 : 0), -h / 2 + (h * i) / teeth)
  ctx.lineTo(-w / 2, h / 2)
  for (let i = 1; i <= teeth; i++) ctx.lineTo(-w / 2 + (i % 2 ? h * 0.06 : 0), h / 2 - (h * i) / teeth)
  ctx.closePath()
  ctx.globalAlpha = 0.82
  ctx.fillStyle = color
  ctx.fill()
  ctx.clip()
  ctx.globalAlpha = 0.5
  ctx.fillStyle = stripe
  for (let sx = -w / 2 - h; sx < w / 2 + h; sx += h * 0.5) {
    ctx.beginPath()
    ctx.moveTo(sx, -h / 2)
    ctx.lineTo(sx + h * 0.2, -h / 2)
    ctx.lineTo(sx + h * 0.2 + h * 0.4, h / 2)
    ctx.lineTo(sx + h * 0.4, h / 2)
    ctx.fill()
  }
  ctx.restore()
}

/** Rounded rectangle with a bumpy (doily / lace) edge. */
export function scallopRect(ctx: Ctx, x: number, y: number, w: number, h: number, bump: number) {
  ctx.beginPath()
  ctx.rect(x, y, w, h)
  const along = (x0: number, y0: number, len: number, horizontal: boolean) => {
    const n = Math.max(2, Math.round(len / (bump * 1.6)))
    const step = len / n
    for (let i = 0; i <= n; i++) {
      const cx = horizontal ? x0 + i * step : x0
      const cy = horizontal ? y0 : y0 + i * step
      ctx.moveTo(cx + bump, cy)
      ctx.arc(cx, cy, bump, 0, Math.PI * 2)
    }
  }
  along(x, y, w, true)
  along(x, y + h, w, true)
  along(x, y, h, false)
  along(x + w, y, h, false)
}

/** Film sprocket holes down both edges. */
export function sprockets(ctx: Ctx, width: number, height: number, inset: number, color: string) {
  const hw = 30
  const hh = 22
  const gap = 50
  ctx.fillStyle = color
  for (let y = 24; y < height - hh; y += gap) {
    for (const x of [inset - hw / 2, width - inset - hw / 2]) {
      ctx.beginPath()
      ctx.roundRect(x, y, hw, hh, 5)
      ctx.fill()
    }
  }
}

/** A row of triangle flags hanging on a sagging string. */
export function bunting(ctx: Ctx, x1: number, x2: number, y: number, sag: number, size: number, colors: string[]) {
  const n = Math.max(3, Math.round((x2 - x1) / (size * 1.25)))
  const at = (t: number) => ({ x: x1 + (x2 - x1) * t, y: y + Math.sin(Math.PI * t) * sag })
  ctx.strokeStyle = '#8A7A9B'
  ctx.lineWidth = 3
  ctx.beginPath()
  for (let i = 0; i <= 40; i++) {
    const p = at(i / 40)
    if (i) ctx.lineTo(p.x, p.y)
    else ctx.moveTo(p.x, p.y)
  }
  ctx.stroke()
  for (let i = 0; i < n; i++) {
    const a = at((i + 0.1) / n)
    const b = at((i + 0.9) / n)
    const m = at((i + 0.5) / n)
    ctx.beginPath()
    ctx.moveTo(a.x, a.y)
    ctx.lineTo(b.x, b.y)
    ctx.lineTo(m.x, m.y + size)
    ctx.closePath()
    ctx.fillStyle = colors[i % colors.length]
    ctx.fill()
  }
}

/** Soap bubble: thin ring with a highlight. */
export function bubble(ctx: Ctx, x: number, y: number, r: number, color = 'rgba(255,255,255,0.85)') {
  ctx.strokeStyle = color
  ctx.lineWidth = Math.max(2, r * 0.12)
  ctx.beginPath()
  ctx.arc(x, y, r, 0, Math.PI * 2)
  ctx.stroke()
  ctx.beginPath()
  ctx.arc(x, y, r * 0.6, Math.PI * 1.1, Math.PI * 1.45)
  ctx.stroke()
}

/** Filled wave band from `y` down to `bottom`. */
export function waves(ctx: Ctx, width: number, y: number, bottom: number, amp: number, len: number, color: string, phase = 0) {
  ctx.beginPath()
  ctx.moveTo(0, bottom)
  ctx.lineTo(0, y)
  for (let x = 0; x <= width + len; x += len / 2) {
    const up = (x / (len / 2) + phase) % 2 === 0
    ctx.quadraticCurveTo(x + len / 4, y + (up ? -amp : amp), x + len / 2, y)
  }
  ctx.lineTo(width, bottom)
  ctx.closePath()
  ctx.fillStyle = color
  ctx.fill()
}

/** Balloon with a curly string. */
export function balloon(ctx: Ctx, x: number, y: number, r: number, color: string) {
  ctx.strokeStyle = '#8A7A9B'
  ctx.lineWidth = 3
  ctx.beginPath()
  ctx.moveTo(x, y + r * 1.2)
  ctx.bezierCurveTo(x + r * 0.4, y + r * 1.7, x - r * 0.4, y + r * 2.1, x + r * 0.1, y + r * 2.6)
  ctx.stroke()
  ctx.beginPath()
  ctx.ellipse(x, y, r, r * 1.2, 0, 0, Math.PI * 2)
  ctx.fillStyle = color
  ctx.fill()
  ctx.beginPath()
  ctx.moveTo(x - r * 0.15, y + r * 1.32)
  ctx.lineTo(x + r * 0.15, y + r * 1.32)
  ctx.lineTo(x, y + r * 1.15)
  ctx.closePath()
  ctx.fill()
  ctx.beginPath()
  ctx.ellipse(x - r * 0.35, y - r * 0.45, r * 0.15, r * 0.28, -0.5, 0, Math.PI * 2)
  ctx.fillStyle = 'rgba(255,255,255,0.7)'
  ctx.fill()
}

/** Draws a preloaded image centred on (x, y), rotated. */
export function drawArt(ctx: Ctx, img: HTMLImageElement | undefined, x: number, y: number, size: number, rot = 0) {
  if (!img) return
  ctx.save()
  ctx.translate(x, y)
  ctx.rotate(rot)
  ctx.drawImage(img, -size / 2, -size / 2, size, size)
  ctx.restore()
}
