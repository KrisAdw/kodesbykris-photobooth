import { useEffect, useMemo, useState } from 'react'
import { motion } from 'motion/react'
import { Camera, Trash2 } from 'lucide-react'
import { useBooth } from '../store/booth'
import { clearGallery, deleteFromGallery, listGallery, type GalleryItem } from '../lib/gallery'
import Lightbox from '../components/Lightbox'
import ConfirmDialog from '../components/ConfirmDialog'

type Pending = { kind: 'one'; item: GalleryItem } | { kind: 'all' } | null

export default function Gallery() {
  const { go, reset } = useBooth()
  const [items, setItems] = useState<GalleryItem[] | null>(null)
  const [openIndex, setOpenIndex] = useState<number | null>(null)
  const [pending, setPending] = useState<Pending>(null)
  const [busy, setBusy] = useState(false)

  const refresh = () =>
    listGallery()
      .then((list) => {
        setItems(list)
        return list
      })
      .catch(() => {
        setItems([])
        return []
      })
  useEffect(() => void refresh(), [])

  const urls = useMemo(() => new Map((items ?? []).map((i) => [i.id, URL.createObjectURL(i.blob)])), [items])
  useEffect(() => () => urls.forEach((u) => URL.revokeObjectURL(u)), [urls])

  const confirmDelete = async () => {
    if (!pending) return
    setBusy(true)
    if (pending.kind === 'all') {
      await clearGallery()
      setOpenIndex(null)
      await refresh()
    } else {
      await deleteFromGallery(pending.item.id)
      const list = await refresh()
      // Stay in the viewer on the neighbouring photo, or close if none are left.
      setOpenIndex((i) => (i === null || !list.length ? null : Math.min(i, list.length - 1)))
    }
    setBusy(false)
    setPending(null)
  }

  return (
    <div className="mx-auto flex w-full max-w-6xl flex-1 flex-col gap-6 px-5 py-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h2 className="text-3xl font-bold sm:text-4xl">My gallery</h2>
          <p className="text-ink-soft">Saved only in this browser, on this device.</p>
        </div>
        {!!items?.length && (
          <button className="btn btn-secondary px-4 py-2 text-sm" onClick={() => setPending({ kind: 'all' })}>
            <Trash2 size={16} /> Clear all
          </button>
        )}
      </div>

      {items && items.length === 0 && (
        <div className="card mx-auto flex max-w-sm flex-col items-center gap-4 p-8 text-center">
          <p className="text-5xl">📸</p>
          <p className="font-display text-xl">No photos yet</p>
          <p className="text-ink-soft">Take a strip and tap “Save to my gallery” to keep it here.</p>
          <button
            className="btn btn-primary"
            onClick={() => {
              reset()
              go('layout')
            }}
          >
            <Camera size={20} /> Start the booth
          </button>
        </div>
      )}

      <div className="columns-2 gap-4 sm:columns-3 lg:columns-4">
        {items?.map((it, i) => (
          <motion.button
            key={it.id}
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: Math.min(i * 0.04, 0.4) }}
            onClick={() => setOpenIndex(i)}
            className="mb-4 block w-full break-inside-avoid overflow-hidden rounded-2xl bg-white p-1.5 shadow-[var(--shadow-soft)] transition hover:-translate-y-1"
            aria-label={`Open photo ${i + 1}`}
          >
            <motion.img
              layoutId={`photo-${it.id}`}
              src={urls.get(it.id)}
              alt={`Photo strip from ${new Date(it.createdAt).toLocaleString()}`}
              className="w-full rounded-xl"
              loading="lazy"
            />
          </motion.button>
        ))}
      </div>

      <Lightbox
        items={items ?? []}
        urls={urls}
        index={openIndex}
        onIndex={setOpenIndex}
        onDelete={(item) => setPending({ kind: 'one', item })}
        paused={!!pending}
      />

      <ConfirmDialog
        open={pending !== null}
        title={pending?.kind === 'all' ? 'Clear your gallery?' : 'Delete this strip?'}
        message={
          pending?.kind === 'all'
            ? `All ${items?.length ?? 0} photo strips will be removed from this device. This can’t be undone.`
            : 'It will be removed from this device. This can’t be undone.'
        }
        confirmLabel={pending?.kind === 'all' ? 'Delete all' : 'Delete'}
        busy={busy}
        onConfirm={confirmDelete}
        onCancel={() => !busy && setPending(null)}
      />
    </div>
  )
}
