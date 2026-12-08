import { useEffect, useState } from 'react'
import { motion } from 'motion/react'
import { Camera, Check, Download, Heart, Pencil, Share2 } from 'lucide-react'
import { useBooth, uid } from '../store/booth'
import { saveToGallery } from '../lib/gallery'
import { canShareFiles, download, fileName, share } from '../lib/share'
import Confetti from '../components/Confetti'

export default function Result() {
  const { result, layoutId, go, reset } = useBooth()
  const [saved, setSaved] = useState(false)

  useEffect(() => {
    if (!result) go('landing')
  }, [result, go])
  if (!result) return <div />

  const name = fileName(result.createdAt)
  const shareable = canShareFiles(result.blob, name)

  const save = async () => {
    await saveToGallery({ id: uid(), createdAt: result.createdAt, layout: layoutId, blob: result.blob })
    setSaved(true)
  }

  return (
    <div className="mx-auto flex w-full max-w-5xl flex-1 flex-col items-center gap-8 px-5 py-6 md:flex-row md:items-center md:justify-center md:gap-14">
      <Confetti />
      <motion.img
        src={result.url}
        alt="Your photo strip"
        initial={{ y: -60, rotate: 6, opacity: 0 }}
        animate={{ y: 0, rotate: -2, opacity: 1 }}
        transition={{ type: 'spring', bounce: 0.45, duration: 0.9 }}
        className="max-h-[62dvh] w-auto max-w-full rounded-2xl shadow-[var(--shadow-soft)] md:max-h-[78dvh]"
      />
      <div className="flex w-full max-w-sm flex-col items-center gap-4 text-center md:items-stretch md:text-left">
        <h2 className="text-4xl font-bold">so cute!! 💕</h2>
        <p className="text-ink-soft">Save it, share it with your besties, or keep it in your gallery.</p>
        <div className="flex w-full flex-col gap-3">
          {shareable && (
            <button className="btn btn-primary" onClick={() => share(result.blob, name)}>
              <Share2 size={20} /> Share
            </button>
          )}
          <button className={`btn ${shareable ? 'btn-secondary' : 'btn-primary'}`} onClick={() => download(result.blob, name)}>
            <Download size={20} /> Download PNG
          </button>
          <button className="btn btn-lilac" onClick={save} disabled={saved}>
            {saved ? <Check size={20} /> : <Heart size={20} />} {saved ? 'Saved to gallery' : 'Save to my gallery'}
          </button>
        </div>
        <div className="flex w-full gap-3">
          <button className="btn btn-secondary flex-1 text-base" onClick={() => go('decorate')}>
            <Pencil size={18} /> Edit more
          </button>
          <button
            className="btn btn-secondary flex-1 text-base"
            onClick={() => {
              reset()
              go('layout')
            }}
          >
            <Camera size={18} /> New photos
          </button>
        </div>
      </div>
    </div>
  )
}
