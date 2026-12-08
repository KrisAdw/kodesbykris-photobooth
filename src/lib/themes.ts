import type { Frame } from './frames'
import type { Layout, Rect } from './layouts'
import {
  balloon,
  bubble,
  bunting,
  drawArt,
  flower,
  heartPath,
  petal,
  scatter,
  sparkle4,
  sprinkle,
  sprockets,
  starPath,
  washiTape,
  waves,
} from './ornaments'

/**
 * Themed frame templates. Everything is drawn procedurally (plus a few of the
 * sticker SVGs), positioned from the layout's slots so every theme fits every layout.
 */

const GAEGU = 'Gaegu, cursive'
const FREDOKA = 'Fredoka, sans-serif'
const MONO = 'ui-monospace, "Courier New", monospace'

type Ctx = CanvasRenderingContext2D

const fill = (ctx: Ctx, l: Layout, color: string | CanvasGradient) => {
  ctx.fillStyle = color
  ctx.fillRect(0, 0, l.width, l.height)
}

const vertical = (ctx: Ctx, l: Layout, stops: string[]) => {
  const g = ctx.createLinearGradient(0, 0, 0, l.height)
  stops.forEach((c, i) => g.addColorStop(i / (stops.length - 1), c))
  return g
}

const corners = (s: Rect) => ({
  tl: [s.x, s.y] as const,
  tr: [s.x + s.w, s.y] as const,
  bl: [s.x, s.y + s.h] as const,
  br: [s.x + s.w, s.y + s.h] as const,
})

/* ---------------- Sakura ---------------- */

const sakura: Frame = {
  id: 'sakura',
  name: 'Sakura',
  category: 'theme',
  swatch: '#FFE6EE',
  background: (ctx, l, k) => {
    fill(ctx, l, '#FFE6EE')
    const colors = ['#FFC0D6', '#FFFFFF', '#FFB0CA', '#FFD6E4']
    sprinkle(l.width, l.height, Math.round((l.width * l.height) / 55000), 11, (x, y, r, i) => {
      ctx.globalAlpha = 0.75
      petal(ctx, x, y, (22 + r() * 22) * k, r() * Math.PI * 2, colors[i % colors.length])
    })
    ctx.globalAlpha = 1
  },
  mat: { color: '#FFFFFF', pad: 12, style: 'plain' },
  overlay: (ctx, l, k) => {
    l.slots.forEach((s, i) => {
      const c = corners(s)
      const [x, y] = i % 2 ? c.tr : c.tl
      const dir = i % 2 ? -1 : 1
      flower(ctx, x + dir * 8 * k, y + 8 * k, 78 * k, i * 0.7, '#FFB7CE')
      flower(ctx, x + dir * 96 * k, y - 14 * k, 46 * k, i * 1.3 + 0.4, '#FFD3E0')
      flower(ctx, x - dir * 30 * k, y + 92 * k, 36 * k, i * 0.9, '#FFC4D6')
      const [bx, by] = i % 2 ? c.bl : c.br
      flower(ctx, bx - dir * 10 * k, by - 6 * k, 52 * k, i + 2, '#FFC4D6')
    })
    for (const f of l.footers) {
      flower(ctx, f.x + 70 * k, f.y + f.h * 0.55, 46 * k, 0.3, '#FFB7CE')
      flower(ctx, f.x + f.w - 70 * k, f.y + f.h * 0.45, 40 * k, 1.1, '#FFD3E0')
    }
  },
  caption: { family: GAEGU, weight: 700, color: '#8E4A6B', maxW: 0.75 },
  date: { family: FREDOKA, color: '#B0688A' },
}

/* ---------------- Sweet Bakery ---------------- */

const bakery: Frame = {
  id: 'bakery',
  name: 'Sweet Bakery',
  category: 'theme',
  swatch: '#FFF6EA',
  background: (ctx, l, k) => {
    fill(ctx, l, '#FFF6EA')
    const s = 46 * k
    ctx.fillStyle = 'rgba(255,175,204,0.22)'
    for (let x = 0; x < l.width; x += s * 2) ctx.fillRect(x, 0, s, l.height)
    for (let y = 0; y < l.height; y += s * 2) ctx.fillRect(0, y, l.width, s)
  },
  mat: { color: '#FFFFFF', pad: 24, style: 'scallop', shadow: 'rgba(181,71,107,0.18)' },
  art: ['strawberry', 'cherry', 'heart-pink'],
  overlay: (ctx, l, k, art) => {
    l.slots.forEach((s, i) => {
      const c = corners(s)
      if (i % 2) drawArt(ctx, art.cherry, c.tl[0] + 6 * k, c.tl[1] + 6 * k, 140 * k, -0.35)
      else drawArt(ctx, art.strawberry, c.tr[0] - 6 * k, c.tr[1] + 4 * k, 140 * k, 0.3)
    })
    for (const f of l.footers) {
      drawArt(ctx, art['heart-pink'], f.x + 80 * k, f.y + f.h * 0.5, 70 * k, -0.3)
      drawArt(ctx, art['heart-pink'], f.x + f.w - 80 * k, f.y + f.h * 0.5, 70 * k, 0.3)
    }
  },
  caption: { family: GAEGU, weight: 700, color: '#B5476B', maxW: 0.78 },
  date: { family: FREDOKA, color: '#C77D98' },
}

/* ---------------- Y2K Dream ---------------- */

const y2k: Frame = {
  id: 'y2k',
  name: 'Y2K Dream',
  category: 'theme',
  swatch: 'linear-gradient(135deg,#E7D4FF,#C9E4FF,#FFD1EC)',
  background: (ctx, l, k) => {
    const g = ctx.createLinearGradient(0, 0, l.width, l.height)
    g.addColorStop(0, '#E7D4FF')
    g.addColorStop(0.35, '#C9E4FF')
    g.addColorStop(0.7, '#FFD1EC')
    g.addColorStop(1, '#E7D4FF')
    fill(ctx, l, g)
    // chrome sheen: soft diagonal light bands
    ctx.save()
    ctx.globalAlpha = 0.28
    ctx.strokeStyle = '#FFFFFF'
    for (let i = -2; i < l.height / 500 + 2; i++) {
      ctx.lineWidth = (60 + (i % 3) * 30) * k
      ctx.beginPath()
      ctx.moveTo(-100, i * 520 * k)
      ctx.lineTo(l.width + 100, i * 520 * k + l.width * 0.6)
      ctx.stroke()
    }
    ctx.restore()
    sprinkle(l.width, l.height, Math.round((l.width * l.height) / 70000), 7, (x, y, r) =>
      sparkle4(ctx, x, y, (8 + r() * 14) * k, 'rgba(255,255,255,0.9)'),
    )
  },
  mat: { color: '#FFFFFF', pad: 14, style: 'plain', shadow: 'rgba(139,92,246,0.35)' },
  art: ['butterfly', 'sparkles'],
  overlay: (ctx, l, k, art) => {
    l.slots.forEach((s, i) => {
      const c = corners(s)
      const [bx, by] = i % 2 ? c.tl : c.tr
      drawArt(ctx, art.butterfly, bx + (i % 2 ? 10 : -10) * k, by + 6 * k, 140 * k, i % 2 ? -0.4 : 0.4)
      const [sx, sy] = i % 2 ? c.br : c.bl
      drawArt(ctx, art.sparkles, sx, sy - 10 * k, 110 * k)
    })
    for (const f of l.footers) {
      sparkle4(ctx, f.x + 90 * k, f.y + f.h * 0.4, 34 * k, '#FFFFFF')
      sparkle4(ctx, f.x + f.w - 90 * k, f.y + f.h * 0.6, 28 * k, '#FFFFFF')
    }
  },
  caption: { family: FREDOKA, weight: 700, color: '#FFFFFF', outline: '#9B6BE0', maxW: 0.8 },
  date: { family: FREDOKA, color: '#7A4FC0' },
}

/* ---------------- Film Negative ---------------- */

const film: Frame = {
  id: 'film',
  name: 'Film Negative',
  category: 'theme',
  swatch: '#2B2530',
  background: (ctx, l) => fill(ctx, l, '#2B2530'),
  mat: { color: '#000000', pad: 0, style: 'none' },
  photoRadius: 6,
  overlay: (ctx, l) => {
    const inset = Math.min(l.slots[0].x, 90) / 2
    const edges = [0, ...(l.cutLines ?? []), l.width]
    for (let j = 0; j < edges.length - 1; j++) {
      ctx.save()
      ctx.translate(edges[j], 0)
      sprockets(ctx, edges[j + 1] - edges[j], l.height, inset, 'rgba(243,233,220,0.92)')
      ctx.restore()
    }
    ctx.fillStyle = '#FFB347'
    ctx.font = `700 24px ${MONO}`
    ctx.textBaseline = 'middle'
    l.slots.forEach((s) => {
      const y = s.y + s.h + 20
      ctx.textAlign = 'left'
      ctx.fillText(`▸ ${s.shot + 1}A`, s.x + 6, y)
      ctx.textAlign = 'right'
      ctx.fillText(`${(s.shot + 1) * 2 + 10}`, s.x + s.w - 6, y)
    })
    ctx.textAlign = 'left'
  },
  caption: { family: MONO, weight: 700, color: '#FFB347', maxW: 0.8 },
  date: { family: MONO, color: '#FFB347', format: (d) => `▸ ${d.toUpperCase()}` },
}

/* ---------------- Scrapbook ---------------- */

const TAPES: [string, string][] = [
  ['#FFC8DD', '#FFFFFF'],
  ['#C8F0DC', '#FFFFFF'],
  ['#CDB4DB', '#FFFFFF'],
  ['#FFF1B8', '#FFAFCC'],
]

const scrapbook: Frame = {
  id: 'scrapbook',
  name: 'Scrapbook',
  category: 'theme',
  swatch: '#E9D8BC',
  background: (ctx, l, k) => {
    fill(ctx, l, '#E9D8BC')
    scatter(46 * k, (c, x, y) => {
      c.fillStyle = '#DCC6A2'
      c.beginPath()
      c.arc(x, y, 4 * k, 0, Math.PI * 2)
      c.fill()
    })(ctx, l.width, l.height)
  },
  mat: { color: '#FFFFFF', pad: 18, style: 'plain', shadow: 'rgba(90,64,51,0.28)' },
  photoRadius: 4,
  overlay: (ctx, l, k) => {
    l.slots.forEach((s, i) => {
      const c = corners(s)
      const [a, b] = i % 2 ? [c.tr, c.bl] : [c.tl, c.br]
      const t1 = TAPES[i % TAPES.length]
      const t2 = TAPES[(i + 2) % TAPES.length]
      const sa = i % 2 ? 0.7 : -0.7
      washiTape(ctx, a[0], a[1], 190 * k, 52 * k, sa, t1[0], t1[1])
      washiTape(ctx, b[0], b[1], 190 * k, 52 * k, sa, t2[0], t2[1])
    })
    for (const f of l.footers) {
      ctx.strokeStyle = '#B5476B'
      ctx.lineWidth = 5 * k
      ctx.lineJoin = 'round'
      for (const [x, y, s] of [
        [f.x + 80 * k, f.y + f.h * 0.35, 54 * k],
        [f.x + f.w - 90 * k, f.y + f.h * 0.45, 44 * k],
      ]) {
        heartPath(ctx, x, y, s)
        ctx.stroke()
      }
    }
  },
  caption: { family: GAEGU, weight: 700, color: '#5A4033', maxW: 0.78 },
  date: { family: GAEGU, color: '#7A5C48' },
}

/* ---------------- Ocean Day ---------------- */

const ocean: Frame = {
  id: 'ocean',
  name: 'Ocean Day',
  category: 'theme',
  swatch: 'linear-gradient(#D8F3FF,#6FB7E8)',
  background: (ctx, l, k) => {
    fill(ctx, l, vertical(ctx, l, ['#D8F3FF', '#9BD4F5', '#6FB7E8']))
    sprinkle(l.width, l.height, Math.round((l.width * l.height) / 120000), 3, (x, y, r) => bubble(ctx, x, y, (8 + r() * 20) * k))
  },
  mat: { color: '#FFFFFF', pad: 12, style: 'plain', shadow: 'rgba(31,78,121,0.25)' },
  art: ['star-yellow', 'star-pink'],
  overlay: (ctx, l, k, art) => {
    l.slots.forEach((s, i) => {
      const c = corners(s)
      const [x, y] = i % 2 ? c.bl : c.br
      drawArt(ctx, i % 2 ? art['star-pink'] : art['star-yellow'], x, y - 8 * k, 120 * k, i % 2 ? -0.3 : 0.25)
      const [bx, by] = i % 2 ? c.tr : c.tl
      bubble(ctx, bx, by, 22 * k)
      bubble(ctx, bx + (i % 2 ? -34 : 34) * k, by + 30 * k, 13 * k)
    })
    waves(ctx, l.width, l.height - 70 * k, l.height, 16 * k, 140 * k, 'rgba(255,255,255,0.45)')
    waves(ctx, l.width, l.height - 40 * k, l.height, 14 * k, 110 * k, 'rgba(255,255,255,0.7)', 1)
  },
  caption: { family: FREDOKA, weight: 700, color: '#1F4E79' },
  date: { family: FREDOKA, color: '#1F4E79' },
}

/* ---------------- Starry Night ---------------- */

const starry: Frame = {
  id: 'starry',
  name: 'Starry Night',
  category: 'theme',
  swatch: 'linear-gradient(#2C2858,#4A3F7E)',
  background: (ctx, l, k) => {
    fill(ctx, l, vertical(ctx, l, ['#2C2858', '#4A3F7E', '#2C2858']))
    sprinkle(l.width, l.height, Math.round((l.width * l.height) / 22000), 5, (x, y, r) => {
      ctx.globalAlpha = 0.4 + r() * 0.6
      ctx.fillStyle = '#FFFFFF'
      ctx.beginPath()
      ctx.arc(x, y, (0.8 + r() * 2.2) * k, 0, Math.PI * 2)
      ctx.fill()
    })
    ctx.globalAlpha = 1
    sprinkle(l.width, l.height, Math.round((l.width * l.height) / 260000), 9, (x, y, r) => {
      ctx.fillStyle = r() > 0.5 ? '#FFF1B8' : '#FFC8DD'
      starPath(ctx, x, y, (8 + r() * 8) * k)
      ctx.fill()
    })
  },
  mat: { color: '#FFF8F0', pad: 10, style: 'plain', shadow: 'rgba(0,0,0,0.35)' },
  art: ['moon', 'cloud', 'star-yellow'],
  overlay: (ctx, l, k, art) => {
    const first = corners(l.slots[0])
    drawArt(ctx, art.moon, first.tr[0] - 20 * k, first.tr[1] + 10 * k, 160 * k, 0.2)
    const last = corners(l.slots[l.slots.length - 1])
    drawArt(ctx, art.cloud, last.bl[0] + 40 * k, last.bl[1] - 10 * k, 170 * k)
    l.slots.forEach((s, i) => {
      if (i === 0 && l.slots.length > 1) return
      const c = corners(s)
      const [x, y] = i % 2 ? c.tr : c.tl
      drawArt(ctx, art['star-yellow'], x, y + 6 * k, 100 * k, i % 2 ? 0.3 : -0.3)
    })
    for (const f of l.footers) {
      sparkle4(ctx, f.x + 80 * k, f.y + f.h * 0.5, 26 * k, '#FFF1B8')
      sparkle4(ctx, f.x + f.w - 80 * k, f.y + f.h * 0.4, 32 * k, '#FFF1B8')
    }
  },
  caption: { family: GAEGU, weight: 700, color: '#FFF1B8', maxW: 0.8 },
  date: { family: FREDOKA, color: '#FFE3EE' },
}

/* ---------------- Birthday Party ---------------- */

const CONFETTI = ['#FFAFCC', '#CDB4DB', '#A2D2FF', '#FFE08A', '#9EE6C2']

const birthday: Frame = {
  id: 'birthday',
  name: 'Birthday Party',
  category: 'theme',
  swatch: '#FFFDF8',
  background: (ctx, l, k) => {
    fill(ctx, l, '#FFFDF8')
    sprinkle(l.width, l.height, Math.round((l.width * l.height) / 30000), 21, (x, y, r, i) => {
      ctx.fillStyle = CONFETTI[i % CONFETTI.length]
      ctx.save()
      ctx.translate(x, y)
      ctx.rotate(r() * Math.PI)
      if (i % 3) ctx.fillRect(-9 * k, -4 * k, 18 * k, 8 * k)
      else {
        ctx.beginPath()
        ctx.arc(0, 0, 6 * k, 0, Math.PI * 2)
        ctx.fill()
      }
      ctx.restore()
    })
  },
  mat: { color: '#FFFFFF', pad: 12, style: 'plain', shadow: 'rgba(90,74,107,0.2)' },
  art: ['heart-pink'],
  overlay: (ctx, l, k, art) => {
    const top = l.slots[0].y
    bunting(ctx, 16, l.width - 16, Math.max(8, top * 0.12), top * 0.22, top * 0.78, CONFETTI)
    l.slots.forEach((s, i) => {
      if (i % 2 === 0) return
      const c = corners(s)
      drawArt(ctx, art['heart-pink'], c.br[0] - 4 * k, c.br[1] - 4 * k, 90 * k, 0.3)
    })
    for (const f of l.footers) {
      balloon(ctx, f.x + 78 * k, f.y + f.h * 0.3, 40 * k, '#FFAFCC')
      balloon(ctx, f.x + f.w - 78 * k, f.y + f.h * 0.36, 36 * k, '#CDB4DB')
    }
  },
  caption: { family: FREDOKA, weight: 700, color: '#E26D9B', maxW: 0.72 },
  date: { family: FREDOKA, color: '#8A7A9B' },
}

export const THEMES: Frame[] = [sakura, bakery, y2k, film, scrapbook, ocean, starry, birthday]
