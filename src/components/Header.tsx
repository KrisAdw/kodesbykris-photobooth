import { Images, Volume2, VolumeX } from 'lucide-react'
import { useBooth } from '../store/booth'
import Logo from './Logo'

export default function Header() {
  const { go, sound, set, step } = useBooth()
  return (
    <header className="relative z-20 flex items-center justify-between px-4 pt-[max(env(safe-area-inset-top),0.75rem)] pb-2 sm:px-8">
      <button onClick={() => go('landing')} className="flex items-center gap-2" aria-label="Home">
        <Logo className="size-9" />
        <span className="font-display text-xl font-bold tracking-tight">mochi booth</span>
      </button>
      <div className="flex items-center gap-2">
        <button
          className="btn-icon size-10"
          onClick={() => set({ sound: !sound })}
          aria-label={sound ? 'Mute sounds' : 'Turn sounds on'}
          title={sound ? 'Mute sounds' : 'Turn sounds on'}
        >
          {sound ? <Volume2 size={18} /> : <VolumeX size={18} />}
        </button>
        {step !== 'gallery' && (
          <button className="btn-icon size-10" onClick={() => go('gallery')} aria-label="My gallery" title="My gallery">
            <Images size={18} />
          </button>
        )}
      </div>
    </header>
  )
}
