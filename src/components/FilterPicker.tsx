import { useEffect, useMemo, useState } from 'react'
import { CATEGORIES, FILTERS, getFilter, type FilterCategory, type FilterId } from '../lib/filters'
import { renderToCanvas, type Source } from '../lib/gl'
import { useDragScroll } from '../lib/dragScroll'

type Props = {
  value: FilterId
  strength: number
  onChange: (id: FilterId) => void
  onStrength: (v: number) => void
  /** Image the thumbnails are rendered from (live camera frame or a taken photo). */
  sample: Source | null
  /** Bump to re-render thumbnails when `sample` was redrawn in place. */
  sampleKey?: number
  disabled?: boolean
}

const THUMB = 152

/** Stand-in picture for the thumbnails when there is no camera or photo yet. */
let fallback: HTMLCanvasElement | null = null
function fallbackSample() {
  if (fallback) return fallback
  const c = document.createElement('canvas')
  c.width = c.height = 240
  const ctx = c.getContext('2d')!
  const g = ctx.createLinearGradient(0, 0, 240, 240)
  g.addColorStop(0, '#9fd3f5')
  g.addColorStop(0.5, '#f7c6dc')
  g.addColorStop(1, '#ffe7a8')
  ctx.fillStyle = g
  ctx.fillRect(0, 0, 240, 240)
  ctx.fillStyle = '#4a3326' // hair
  ctx.beginPath()
  ctx.ellipse(120, 118, 74, 82, 0, Math.PI, 0)
  ctx.fill()
  ctx.fillRect(46, 118, 148, 90)
  ctx.fillStyle = '#f2c4a5' // face
  ctx.beginPath()
  ctx.ellipse(120, 128, 56, 66, 0, 0, Math.PI * 2)
  ctx.fill()
  ctx.fillStyle = '#e88fa0' // shirt
  ctx.beginPath()
  ctx.ellipse(120, 250, 100, 60, 0, Math.PI, 0)
  ctx.fill()
  ctx.fillStyle = '#3a2a2a' // eyes
  for (const x of [98, 142]) {
    ctx.beginPath()
    ctx.arc(x, 124, 6, 0, Math.PI * 2)
    ctx.fill()
  }
  ctx.fillStyle = 'rgba(255,120,150,0.45)' // blush
  for (const x of [88, 152]) {
    ctx.beginPath()
    ctx.ellipse(x, 146, 12, 7, 0, 0, Math.PI * 2)
    ctx.fill()
  }
  ctx.strokeStyle = '#b5476b'
  ctx.lineWidth = 4
  ctx.lineCap = 'round'
  ctx.beginPath()
  ctx.arc(120, 150, 14, 0.2, Math.PI - 0.2)
  ctx.stroke()
  fallback = c
  return c
}

export default function FilterPicker({ value, strength, onChange, onStrength, sample, sampleKey = 0, disabled }: Props) {
  const [category, setCategory] = useState<FilterCategory>(() => getFilter(value).category)
  const [thumbs, setThumbs] = useState<Record<string, string>>({})
  const catsRef = useDragScroll<HTMLDivElement>()
  const listRef = useDragScroll<HTMLDivElement>()
  const list = useMemo(() => FILTERS.filter((f) => f.category === category), [category])

  // Render this category's thumbnails from the current sample.
  useEffect(() => {
    const src = sample ?? fallbackSample()
    let live = true
    const id = requestAnimationFrame(() => {
      if (!live) return
      const next: Record<string, string> = {}
      for (const f of list) next[f.id] = renderToCanvas(src, f.id, THUMB, THUMB, { seed: 1 }).toDataURL('image/jpeg', 0.82)
      setThumbs((t) => ({ ...t, ...next }))
    })
    return () => {
      live = false
      cancelAnimationFrame(id)
    }
  }, [list, sample, sampleKey])

  return (
    <div className="flex flex-col gap-3">
      <div
        ref={catsRef}
        className="no-scrollbar -mx-1 flex gap-1.5 overflow-x-auto px-1 py-0.5"
        role="tablist"
        aria-label="Filter categories"
      >
        {CATEGORIES.map((c) => (
          <button
            key={c.id}
            role="tab"
            aria-selected={category === c.id}
            data-active={category === c.id}
            onClick={() => setCategory(c.id)}
            className="chip px-3 py-1.5 text-xs"
          >
            {c.name}
          </button>
        ))}
      </div>

      <div
        ref={listRef}
        className="no-scrollbar -mx-1 flex gap-2.5 overflow-x-auto px-1 pt-1 pb-1 lg:grid lg:grid-cols-4 lg:overflow-visible"
        role="radiogroup"
        aria-label="Filters"
      >
        {list.map((f) => {
          const active = value === f.id
          return (
            <button
              key={f.id}
              role="radio"
              aria-checked={active}
              disabled={disabled}
              onClick={() => onChange(f.id)}
              className="flex w-[72px] shrink-0 flex-col items-center gap-1 transition active:scale-95 disabled:opacity-60 lg:w-auto"
            >
              <span
                className={`block aspect-square w-full overflow-hidden rounded-2xl border-[3px] bg-lilac/30 ${active ? 'border-ink' : 'border-white'} shadow-[var(--shadow-pop)]`}
              >
                {thumbs[f.id] && <img src={thumbs[f.id]} alt="" className="size-full object-cover" draggable={false} />}
              </span>
              <span className={`w-full truncate text-center text-[11px] leading-tight ${active ? 'font-bold' : ''}`}>
                {f.name}
              </span>
            </button>
          )
        })}
      </div>

      {value !== 'original' && (
        <label className="flex items-center gap-3 text-sm">
          <span className="font-display">Strength</span>
          <input
            type="range"
            min={0}
            max={100}
            step={5}
            value={strength}
            disabled={disabled}
            onChange={(e) => onStrength(Number(e.target.value))}
            className="flex-1 accent-[#FFAFCC]"
            aria-label="Filter strength"
          />
          <span className="w-9 text-right tabular-nums text-ink-soft">{strength}%</span>
        </label>
      )}
    </div>
  )
}
