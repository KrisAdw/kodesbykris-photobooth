import { motion } from 'motion/react'
import { Camera, Images, ShieldCheck } from 'lucide-react'
import { useBooth } from '../store/booth'
import { unlockAudio } from '../lib/sound'
import { STICKERS, stickerUrl } from '../lib/stickers'

const sticker = (id: string) => stickerUrl(STICKERS.find((s) => s.id === id)!)

/** A little illustrated strip for the hero, made of pastel blocks and stickers. */
function HeroStrip() {
  const tones = ['#FFE3EE', '#E8DCF3', '#DCEFFF', '#FFF6D6']
  const faces = ['heart-face', 'cat', 'bunny', 'bear']
  return (
    <motion.div
      initial={{ rotate: -10, y: 30, opacity: 0 }}
      animate={{ rotate: -6, y: 0, opacity: 1 }}
      transition={{ type: 'spring', bounce: 0.5, delay: 0.1 }}
      className="relative order-last w-36 rounded-3xl bg-pink p-3 pb-10 shadow-[var(--shadow-soft)] sm:w-48 md:order-first"
    >
      <div className="flex flex-col gap-2">
        {tones.map((t, i) => (
          <div
            key={t}
            className="grid aspect-[4/3] place-items-center rounded-2xl border-4 border-white"
            style={{ background: t }}
          >
            <img src={sticker(faces[i])} alt="" className="w-1/2" />
          </div>
        ))}
      </div>
      <p className="absolute inset-x-0 bottom-2 text-center font-hand text-xl font-bold">mochi booth ♡</p>
      <img src={sticker('sparkle')} alt="" className="animate-float absolute -top-6 -right-6 w-12" />
      <img src={sticker('bow')} alt="" className="absolute -bottom-4 -left-6 w-14 rotate-[-20deg]" />
    </motion.div>
  )
}

export default function Landing() {
  const { go, reset } = useBooth()
  const start = () => {
    unlockAudio()
    reset()
    go('layout')
  }
  return (
    <div className="mx-auto flex w-full max-w-5xl flex-1 flex-col items-center justify-center gap-12 px-6 py-6 md:flex-row md:gap-16">
      <HeroStrip />
      <div className="flex max-w-md flex-col items-center gap-5 text-center md:items-start md:text-left">
        <span className="rounded-full bg-white/80 px-4 py-1 font-display text-sm shadow-[var(--shadow-soft)]">
          ✨ say cheese! ✨
        </span>
        <h1 className="text-5xl leading-[1.05] font-bold sm:text-6xl">
          your pocket <span className="text-[#E26D9B]">photobooth</span>
        </h1>
        <p className="text-lg text-ink-soft">
          Snap a cute photo strip, add filters, frames and stickers, then save it or share it with your besties.
        </p>
        <div className="flex flex-wrap justify-center gap-3 md:justify-start">
          <button className="btn btn-primary px-8 py-4 text-xl" onClick={start}>
            <Camera /> Start the booth
          </button>
          <button className="btn btn-secondary" onClick={() => go('gallery')}>
            <Images size={20} /> My gallery
          </button>
        </div>
        <p className="text-sm text-ink-soft">
          <ShieldCheck size={16} className="mr-1 inline align-[-3px]" />
          Your photos stay on your device. Nothing is uploaded.
        </p>
      </div>
    </div>
  )
}
