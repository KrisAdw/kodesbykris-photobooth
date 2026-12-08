import { motion } from 'motion/react'
import { LAYOUTS, type Layout } from '../lib/layouts'
import { useBooth } from '../store/booth'

function MiniLayout({ layout }: { layout: Layout }) {
  return (
    <div
      className="relative mx-auto rounded-xl bg-pink"
      style={{ aspectRatio: `${layout.width} / ${layout.height}`, height: 170 }}
    >
      {layout.slots.map((s, i) => (
        <div
          key={i}
          className="absolute rounded-md border-2 border-white bg-white/70"
          style={{
            left: `${(s.x / layout.width) * 100}%`,
            top: `${(s.y / layout.height) * 100}%`,
            width: `${(s.w / layout.width) * 100}%`,
            height: `${(s.h / layout.height) * 100}%`,
          }}
        />
      ))}
      <div
        className="absolute inset-x-0 mx-auto h-1.5 w-1/2 rounded-full bg-ink/25"
        style={{ top: `${((layout.footer.y + layout.footer.h * 0.45) / layout.height) * 100}%` }}
      />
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
      <div className="grid w-full grid-cols-2 gap-4 md:grid-cols-4">
        {LAYOUTS.map((l, i) => (
          <motion.button
            key={l.id}
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: i * 0.06, type: 'spring', bounce: 0.4 }}
            whileHover={{ y: -4 }}
            whileTap={{ scale: 0.96 }}
            onClick={() => {
              set({ layoutId: l.id })
              go('booth')
            }}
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
    </div>
  )
}
