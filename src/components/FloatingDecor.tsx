import { STICKERS, stickerUrl } from '../lib/stickers'

const PICKS = [
  { id: 'sparkle', x: '6%', y: '18%', s: 34, d: 0 },
  { id: 'heart-pink', x: '88%', y: '12%', s: 40, d: 1.2 },
  { id: 'star-pink', x: '92%', y: '58%', s: 30, d: 2.4 },
  { id: 'cloud', x: '4%', y: '70%', s: 48, d: 0.6 },
  { id: 'sparkles', x: '80%', y: '86%', s: 38, d: 3 },
  { id: 'bow', x: '14%', y: '92%', s: 32, d: 1.8 },
]

/** Background stickers floating gently behind everything. */
export default function FloatingDecor() {
  return (
    <div className="pointer-events-none fixed inset-0 z-0 overflow-hidden opacity-60" aria-hidden>
      {PICKS.map((p) => {
        const st = STICKERS.find((s) => s.id === p.id)!
        return (
          <img
            key={p.id}
            src={stickerUrl(st)}
            alt=""
            className="animate-float absolute"
            style={{ left: p.x, top: p.y, width: p.s, height: p.s, animationDelay: `${p.d}s` }}
          />
        )
      })}
    </div>
  )
}
