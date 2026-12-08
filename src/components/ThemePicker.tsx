import { useEffect, useState } from 'react'
import { FRAMES, type FrameId } from '../lib/frames'
import type { Layout } from '../lib/layouts'
import { renderFramePreview } from '../lib/compose'
import { useDragScroll } from '../lib/dragScroll'

const THEMES = FRAMES.filter((f) => f.category === 'theme')

/** Themed frame templates, shown as real mini renders of the current layout. */
export default function ThemePicker({
  layout,
  value,
  onChange,
}: {
  layout: Layout
  value: FrameId
  onChange: (id: FrameId) => void
}) {
  const [previews, setPreviews] = useState<Record<string, string>>({})
  const dragRef = useDragScroll<HTMLDivElement>()

  useEffect(() => {
    let live = true
    // Render one at a time so the strip editor stays responsive.
    ;(async () => {
      for (const t of THEMES) {
        const url = await renderFramePreview(t.id, layout)
        if (!live) return
        setPreviews((p) => ({ ...p, [`${t.id}:${layout.id}`]: url }))
      }
    })()
    return () => {
      live = false
    }
  }, [layout])

  return (
    <div
      ref={dragRef}
      className="no-scrollbar -mx-1 flex gap-3 overflow-x-auto px-1 pt-1 pb-2 lg:flex-wrap"
      role="radiogroup"
      aria-label="Themed frames"
    >
      {THEMES.map((t) => {
        const url = previews[`${t.id}:${layout.id}`]
        const active = value === t.id
        return (
          <button
            key={t.id}
            role="radio"
            aria-checked={active}
            onClick={() => onChange(t.id)}
            className="flex shrink-0 flex-col items-center gap-1.5 transition active:scale-95"
          >
            <span
              className={`block h-[118px] w-[92px] overflow-hidden rounded-xl border-4 bg-white ${active ? 'border-ink' : 'border-white'} shadow-[var(--shadow-pop)]`}
            >
              {url ? (
                <img src={url} alt="" className="size-full object-cover object-top" draggable={false} />
              ) : (
                <span className="size-full animate-pulse" style={{ background: t.swatch }} />
              )}
            </span>
            <span className="w-[92px] text-center text-xs leading-tight">{t.name}</span>
          </button>
        )
      })}
    </div>
  )
}
