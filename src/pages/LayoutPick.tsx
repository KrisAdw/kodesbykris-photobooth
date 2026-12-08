import { motion } from 'motion/react'
import { GROUPS, LAYOUTS, type Layout } from '../lib/layouts'
import { useBooth } from '../store/booth'

const pct = (v: number, of: number) => `${(v / of) * 100}%`

function MiniLayout({ layout }: { layout: Layout }) {
  const { width: W, height: H } = layout
  return (
    <div className="flex h-[170px] items-center justify-center">
      <div className="relative rounded-xl bg-pink" style={{ aspectRatio: `${W} / ${H}`, width: `min(100%, ${(170 * W) / H}px)` }}>
        {layout.slots.map((s, i) => (
          <div
            key={i}
            className="absolute flex items-center justify-center rounded-md border-2 border-white bg-white/70 font-display text-xs text-ink-soft/70"
            style={{ left: pct(s.x, W), top: pct(s.y, H), width: pct(s.w, W), height: pct(s.h, H) }}
          >
            {s.shot + 1}
          </div>
        ))}
        {layout.footers.map((f, i) => (
          <div
            key={i}
            className="absolute h-1.5 rounded-full bg-ink/25"
            style={{ left: pct(f.x + f.w * 0.25, W), width: pct(f.w * 0.5, W), top: pct(f.y + f.h * 0.45, H) }}
          />
        ))}
        {layout.cutLines?.map((x) => (
          <div key={x} className="absolute inset-y-1 border-l-2 border-dashed border-ink/30" style={{ left: pct(x, W) }} />
        ))}
      </div>
    </div>
  )
}

export default function LayoutPick() {
  const { layoutId, set, go } = useBooth()
  return (
    <div className="mx-auto flex w-full max-w-4xl flex-1 flex-col items-center gap-8 px-5 py-8">
      <div className="text-center">
        <h2 className="text-3xl font-bold sm:text-4xl">Pick your layout</h2>
        <p className="mt-1 text-ink-soft">How many poses are we doing?</p>
      </div>
      {GROUPS.map((g) => (
        <section key={g.id} className="flex w-full flex-col gap-3">
          <h3 className="font-display text-lg font-medium text-ink-soft">{g.name}</h3>
          <div className="grid w-full grid-cols-2 gap-4 md:grid-cols-4">
            {LAYOUTS.filter((l) => l.group === g.id).map((l) => (
              <motion.button
                key={l.id}
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: LAYOUTS.indexOf(l) * 0.04, type: 'spring', bounce: 0.4 }}
                whileHover={{ y: -4 }}
                whileTap={{ scale: 0.96 }}
                onClick={() => {
                  set({ layoutId: l.id })
                  go('booth')
                }}
                aria-pressed={layoutId === l.id}
                className={`card flex flex-col gap-3 p-4 text-center ${layoutId === l.id ? 'ring-4 ring-blush' : ''}`}
              >
                <MiniLayout layout={l} />
                <div>
                  <p className="font-display text-lg font-medium">{l.name}</p>
                  <p className="text-sm text-ink-soft">{l.hint}</p>
                </div>
              </motion.button>
            ))}
          </div>
        </section>
      ))}
    </div>
  )
}
