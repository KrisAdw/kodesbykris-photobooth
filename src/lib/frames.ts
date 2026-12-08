import type { Layout } from './layouts'
import { heartPath, scatter, starPath } from './ornaments'
import { THEMES } from './themes'

export type FrameId = string
export type ArtMap = Record<string, HTMLImageElement>

export type Frame = {
  id: FrameId
  name: string
  category: 'theme' | 'basic'
  /** CSS background for the picker swatch (basic frames) */
  swatch: string
  /** Paints the whole strip behind the photos. `k` = ornamentScale(layout). */
  background: (ctx: CanvasRenderingContext2D, layout: Layout, k: number) => void
  /** Border drawn behind each photo. */
  mat: { color: string; pad: number; style: 'plain' | 'scallop' | 'none'; shadow?: string }
  /** Corner radius of the photos; defaults to the layout's. */
  photoRadius?: number
  /** Ornaments drawn on top, after the photos. */
  overlay?: (ctx: CanvasRenderingContext2D, layout: Layout, k: number, art: ArtMap) => void
  /** Sticker ids the overlay uses; loaded before drawing. */
  art?: string[]
  /** maxW = share of the strip width the caption may use (default 0.88) */
  caption: { family: string; weight: number; color: string; outline?: string; maxW?: number }
  date: { family?: string; color: string; format?: (d: string) => string }
}

const GAEGU = 'Gaegu, cursive'
const FREDOKA = 'Fredoka, sans-serif'

/** Builds one of the simple colour/pattern frames. */
function basic(
  id: string,
  name: string,
  base: string,
  text: string,
  swatch: string,
  pattern?: (ctx: CanvasRenderingContext2D, w: number, h: number) => void,
): Frame {
  return {
    id,
    name,
    category: 'basic',
    swatch,
    background: (ctx, l) => {
      ctx.fillStyle = base
      ctx.fillRect(0, 0, l.width, l.height)
      pattern?.(ctx, l.width, l.height)
    },
    mat: { color: '#FFFFFF', pad: 10, style: 'plain' },
    caption: { family: GAEGU, weight: 700, color: text },
    date: { family: FREDOKA, color: text },
  }
}

const BASIC: Frame[] = [
  basic('pink', 'Pink', '#FFC8DD', '#5A4A6B', '#FFC8DD'),
  basic('lilac', 'Lilac', '#CDB4DB', '#4A3A5B', '#CDB4DB'),
  basic('sky', 'Sky', '#BDE0FE', '#3E4F6B', '#BDE0FE'),
  basic('mint', 'Mint', '#C8F0DC', '#3E5B4E', '#C8F0DC'),
  basic('butter', 'Butter', '#FFF1B8', '#6B5A3A', '#FFF1B8'),
  basic('cream', 'Cream', '#FFF8F0', '#5A4A6B', '#FFF8F0'),
  basic('ink', 'Night', '#3F3550', '#FFE3EE', '#3F3550'),
  basic(
    'gingham',
    'Gingham',
    '#FFF5F8',
    '#5A4A6B',
    'repeating-linear-gradient(0deg,#ffafcc80 0 6px,transparent 6px 12px),repeating-linear-gradient(90deg,#ffafcc80 0 6px,#fff5f8 6px 12px)',
    (ctx, w, h) => {
      const s = 60
      ctx.fillStyle = 'rgba(255,175,204,0.45)'
      for (let x = 0; x < w; x += s * 2) ctx.fillRect(x, 0, s, h)
      for (let y = 0; y < h; y += s * 2) ctx.fillRect(0, y, w, s)
    },
  ),
  basic(
    'hearts',
    'Hearts',
    '#FFE3EE',
    '#5A4A6B',
    'radial-gradient(#ffafcc 30%,transparent 32%) 0 0/14px 14px,#ffe3ee',
    scatter(130, (ctx, x, y, i) => {
      ctx.fillStyle = i % 3 ? '#FFAFCC' : '#FFFFFF'
      heartPath(ctx, x, y - 22, 44)
      ctx.fill()
    }),
  ),
  basic(
    'dots',
    'Polka',
    '#E8DCF3',
    '#4A3A5B',
    'radial-gradient(#fff 30%,transparent 32%) 0 0/12px 12px,#e8dcf3',
    scatter(80, (ctx, x, y) => {
      ctx.fillStyle = '#FFFFFF'
      ctx.beginPath()
      ctx.arc(x, y, 14, 0, Math.PI * 2)
      ctx.fill()
    }),
  ),
  basic(
    'stars',
    'Stars',
    '#4A4066',
    '#FFF1B8',
    'radial-gradient(#fff1b8 25%,transparent 28%) 0 0/12px 12px,#4a4066',
    scatter(120, (ctx, x, y, i) => {
      ctx.fillStyle = i % 2 ? '#FFF1B8' : '#FFC8DD'
      starPath(ctx, x + ((i * 37) % 30) - 15, y, i % 3 ? 16 : 24)
      ctx.fill()
    }),
  ),
  basic(
    'clouds',
    'Clouds',
    '#BDE0FE',
    '#3E4F6B',
    'radial-gradient(#fff 35%,transparent 38%) 0 0/16px 12px,#bde0fe',
    scatter(220, (ctx, x, y) => {
      ctx.fillStyle = 'rgba(255,255,255,0.85)'
      ctx.beginPath()
      ctx.arc(x - 30, y + 8, 26, 0, Math.PI * 2)
      ctx.arc(x, y - 6, 34, 0, Math.PI * 2)
      ctx.arc(x + 32, y + 8, 24, 0, Math.PI * 2)
      ctx.rect(x - 30, y + 8, 62, 26)
      ctx.fill()
    }),
  ),
]

export const FRAMES: Frame[] = [...THEMES, ...BASIC]

/** Unknown ids (e.g. a preference saved by an older version) fall back to Pink. */
export const getFrame = (id: FrameId) => FRAMES.find((f) => f.id === id) ?? BASIC[0]
