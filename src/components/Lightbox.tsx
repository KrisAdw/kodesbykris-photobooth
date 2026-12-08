import { useEffect, useState } from 'react'
import { AnimatePresence, motion, type PanInfo } from 'motion/react'
import { ChevronLeft, ChevronRight, Download, Share2, Trash2, X } from 'lucide-react'
import type { GalleryItem } from '../lib/gallery'
import { download, fileName, share } from '../lib/share'
import Modal from './Modal'

type Props = {
  items: GalleryItem[]
  urls: Map<string, string>
  index: number | null
  onIndex: (i: number | null) => void
  onDelete: (item: GalleryItem) => void
  /** Pause keyboard navigation (e.g. while a confirm dialog is open on top). */
  paused?: boolean
}

const formatWhen = (t: number) =>
  new Date(t).toLocaleString(undefined, { day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' })

/** Full-screen photo viewer: zooms from the thumbnail, swipe or arrow keys to browse. */
export default function Lightbox({ items, urls, index, onIndex, onDelete, paused }: Props) {
  const open = index !== null && !!items[index]
  const item = open ? items[index] : null
  const [dir, setDir] = useState(0)

  const go = (step: number) => {
    if (index === null || items.length < 2) return
    setDir(step)
    onIndex((index + step + items.length) % items.length)
  }

  useEffect(() => {
    if (!open || paused) return
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'ArrowRight') go(1)
      if (e.key === 'ArrowLeft') go(-1)
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  })

  const onDragEnd = (_: unknown, info: PanInfo) => {
    if (info.offset.x < -60 || info.velocity.x < -400) go(1)
    else if (info.offset.x > 60 || info.velocity.x > 400) go(-1)
  }

  return (
    <Modal open={open} onClose={() => onIndex(null)} backdropClassName="bg-[#1d1626]/92" label="Photo viewer" className="gap-4">
      {item && (
        <>
          {/* top bar */}
          <div className="absolute inset-x-0 top-0 flex items-center justify-between p-4 text-white">
            <span className="rounded-full bg-white/15 px-3 py-1 font-display text-sm">
              {index! + 1} / {items.length}
            </span>
            <button
              className="grid size-11 place-items-center rounded-full bg-white/15 transition hover:bg-white/25"
              onClick={() => onIndex(null)}
              aria-label="Close"
            >
              <X />
            </button>
          </div>

          {/* photo */}
          <div className="relative flex min-h-0 w-full flex-1 items-center justify-center pt-12">
            <AnimatePresence initial={false} custom={dir} mode="popLayout">
              <motion.img
                key={item.id}
                layoutId={`photo-${item.id}`}
                src={urls.get(item.id)}
                alt={`Photo strip from ${formatWhen(item.createdAt)}`}
                custom={dir}
                variants={{
                  enter: (d: number) => ({ x: d * 120, opacity: 0 }),
                  center: { x: 0, opacity: 1 },
                  exit: (d: number) => ({ x: d * -120, opacity: 0 }),
                }}
                initial={dir ? 'enter' : false}
                animate="center"
                exit={dir ? 'exit' : undefined}
                transition={{ type: 'spring', bounce: 0.2, duration: 0.45 }}
                drag={items.length > 1 ? 'x' : false}
                dragConstraints={{ left: 0, right: 0 }}
                dragElastic={0.6}
                onDragEnd={onDragEnd}
                draggable={false}
                className="max-h-full max-w-full cursor-grab touch-pan-y rounded-2xl object-contain shadow-[0_20px_60px_-10px_rgba(0,0,0,0.6)] select-none active:cursor-grabbing"
              />
            </AnimatePresence>

            {items.length > 1 && (
              <>
                <button
                  className="absolute left-0 hidden size-12 place-items-center rounded-full bg-white/15 text-white transition hover:bg-white/25 sm:grid"
                  onClick={() => go(-1)}
                  aria-label="Previous photo"
                >
                  <ChevronLeft size={28} />
                </button>
                <button
                  className="absolute right-0 hidden size-12 place-items-center rounded-full bg-white/15 text-white transition hover:bg-white/25 sm:grid"
                  onClick={() => go(1)}
                  aria-label="Next photo"
                >
                  <ChevronRight size={28} />
                </button>
              </>
            )}
          </div>

          {/* bottom bar */}
          <div className="flex flex-col items-center gap-3 pb-[env(safe-area-inset-bottom)]">
            <p className="text-sm text-white/70">{formatWhen(item.createdAt)}</p>
            <div className="flex gap-3">
              <button className="btn btn-primary" onClick={() => share(item.blob, fileName(item.createdAt))}>
                <Share2 size={20} /> Share
              </button>
              <button
                className="btn btn-secondary"
                onClick={() => download(item.blob, fileName(item.createdAt))}
                aria-label="Download"
              >
                <Download size={20} />
              </button>
              <button className="btn btn-secondary" onClick={() => onDelete(item)} aria-label="Delete">
                <Trash2 size={20} />
              </button>
            </div>
          </div>
        </>
      )}
    </Modal>
  )
}
