import { useEffect, useRef, useState } from 'react'
import { AnimatePresence, motion } from 'motion/react'
import { ArrowLeft, Camera, FlipHorizontal2, ImagePlus, RotateCcw, Sparkles, Square, SwitchCamera } from 'lucide-react'
import { useBooth } from '../store/booth'
import { getLayout, shotAspect } from '../lib/layouts'
import { getFilter } from '../lib/filters'
import { FilterRenderer, shaderFor, webglSupported } from '../lib/gl'
import { CameraError, captureFrame, fileToCanvas, openCamera, stopStream } from '../lib/camera'
import { beep, shutter, unlockAudio } from '../lib/sound'
import FilterPicker from '../components/FilterPicker'
import ShotThumb from '../components/ShotThumb'

type Phase = 'idle' | 'running' | 'review'
const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms))

export default function Booth() {
  const { layoutId, filterId, filterStrength, timer, mirror, facing, shots, set, go } = useBooth()
  const layout = getLayout(layoutId)
  const glOk = webglSupported()

  const videoRef = useRef<HTMLVideoElement>(null)
  const previewRef = useRef<HTMLCanvasElement>(null)
  const rendererRef = useRef<FilterRenderer | null>(null)
  const live = useRef({ filterId, strength: filterStrength, mirror, aspect: shotAspect(layout, 0) })
  const [sample, setSample] = useState<{ canvas: HTMLCanvasElement; key: number } | null>(null)
  const fileRef = useRef<HTMLInputElement>(null)
  const abort = useRef(false)
  const [stream, setStream] = useState<MediaStream | null>(null)
  const [error, setError] = useState<CameraError | null>(null)
  const [ready, setReady] = useState(false)
  const [phase, setPhase] = useState<Phase>(() => (shots.length === layout.shots && shots.every(Boolean) ? 'review' : 'idle'))
  const [count, setCount] = useState<number | null>(null)
  const [message, setMessage] = useState<string | null>(null)
  const [flash, setFlash] = useState(false)
  const [active, setActive] = useState<number | null>(null)

  const slots = Array.from({ length: layout.shots }, (_, i) => shots[i] ?? null)
  // The camera frames to the shot being taken (or the next empty one): in mixed layouts
  // like Spotlight the big photo is landscape and the small ones are square.
  const firstEmpty = slots.findIndex((s) => !s)
  const focus = phase === 'running' && active !== null && !slots[active] ? active : firstEmpty >= 0 ? firstEmpty : (active ?? 0)
  const aspect = shotAspect(layout, focus)
  const allTaken = slots.every(Boolean)

  // Open the camera; reopen when switching front/back. Always release it on leave.
  useEffect(() => {
    let cancelled = false
    let current: MediaStream | null = null
    openCamera(facing)
      .then((s) => {
        if (cancelled) return stopStream(s)
        current = s
        setStream(s)
        setError(null)
      })
      .catch((e: CameraError) => !cancelled && setError(e))
    return () => {
      cancelled = true
      stopStream(current)
    }
  }, [facing])

  useEffect(() => {
    const v = videoRef.current
    if (!v || !stream) return
    v.srcObject = stream
    v.play().catch(() => undefined)
  }, [stream])

  useEffect(() => () => void (abort.current = true), [])

  // Settings the render loop reads every frame, without restarting it.
  useEffect(() => {
    live.current = { filterId, strength: filterStrength, mirror, aspect }
  }, [filterId, filterStrength, mirror, aspect])

  // Live preview: draw each camera frame through the filter shader (same engine as the export).
  useEffect(() => {
    const canvas = previewRef.current
    if (!stream || !glOk || !canvas) return
    if (!rendererRef.current || rendererRef.current.canvas !== canvas || rendererRef.current.lost) {
      try {
        rendererRef.current = new FilterRenderer(canvas, shaderFor)
      } catch {
        return
      }
    }
    const r = rendererRef.current
    let raf = 0
    const tick = (t: number) => {
      const v = videoRef.current
      if (v && v.readyState >= 2 && v.videoWidth) {
        const { filterId: id, strength, mirror: m, aspect } = live.current
        const long = 720
        const w = aspect >= 1 ? long : Math.round(long * aspect)
        const h = aspect >= 1 ? Math.round(long / aspect) : long
        const f = getFilter(id)
        r.draw(v, f.id, { width: w, height: h, strength: strength / 100, mirror: m, time: f.animated ? t / 1000 : 0, seed: 1 })
      }
      raf = requestAnimationFrame(tick)
    }
    raf = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(raf)
  }, [stream, glOk])

  // A small square snapshot of the camera for the filter thumbnails, refreshed now and then.
  useEffect(() => {
    if (!stream) return
    const snap = () => {
      const v = videoRef.current
      if (!v || !v.videoWidth) return
      const size = 200
      const c = document.createElement('canvas')
      c.width = c.height = size
      const ctx = c.getContext('2d')!
      const s = Math.min(v.videoWidth, v.videoHeight)
      if (live.current.mirror) {
        ctx.translate(size, 0)
        ctx.scale(-1, 1)
      }
      ctx.drawImage(v, (v.videoWidth - s) / 2, (v.videoHeight - s) / 2, s, s, 0, 0, size, size)
      setSample((old) => ({ canvas: c, key: (old?.key ?? 0) + 1 }))
    }
    const first = setTimeout(snap, 600)
    const every = setInterval(snap, 2000)
    return () => {
      clearTimeout(first)
      clearInterval(every)
    }
  }, [stream])

  /** Replaces the shots; a shot that changed loses its framing from Decorate. */
  const setShots = (next: (HTMLCanvasElement | null)[]) => {
    const { shots, crops } = useBooth.getState()
    set({ shots: next, crops: next.map((s, i) => (s && s === shots[i] ? (crops[i] ?? null) : null)) })
  }

  const putShot = (index: number, c: HTMLCanvasElement) => {
    const next = Array.from({ length: layout.shots }, (_, i) => useBooth.getState().shots[i] ?? null)
    next[index] = c
    setShots(next)
  }

  const takeShot = async (index: number) => {
    setActive(index)
    for (let n = timer; n > 0; n--) {
      if (abort.current) return false
      setCount(n)
      beep()
      await sleep(1000)
    }
    setCount(null)
    const v = videoRef.current
    if (abort.current || !v || !v.videoWidth) return false
    putShot(index, captureFrame(v, mirror))
    shutter()
    setFlash(true)
    setTimeout(() => setFlash(false), 180)
    return true
  }

  const finish = () => {
    setActive(null)
    setCount(null)
    setMessage(null)
    const done = useBooth.getState().shots
    setPhase(done.length === layout.shots && done.every(Boolean) ? 'review' : 'idle')
  }

  const runAll = async () => {
    unlockAudio()
    abort.current = false
    setShots(Array(layout.shots).fill(null))
    setPhase('running')
    for (let i = 0; i < layout.shots; i++) {
      if (!(await takeShot(i))) break
      if (i < layout.shots - 1) {
        setMessage(['cute!', 'next pose!', 'so pretty!', 'one more!'][i % 4])
        await sleep(1300)
        setMessage(null)
      }
    }
    finish()
  }

  const retake = async (i: number) => {
    if (phase === 'running' || !stream) return
    unlockAudio()
    abort.current = false
    setPhase('running')
    await takeShot(i)
    finish()
  }

  const stop = () => {
    abort.current = true
  }

  const onFiles = async (files: FileList | null) => {
    if (!files?.length) return
    const next = [...slots]
    const empties = next.map((s, i) => (s ? -1 : i)).filter((i) => i >= 0)
    const targets = (empties.length ? empties : next.map((_, i) => i)).slice(0, files.length)
    const canvases = await Promise.all(targets.map((_, k) => fileToCanvas(files[k])))
    canvases.forEach((c, k) => (next[targets[k]] = c))
    setShots(next)
    if (next.every(Boolean)) setPhase('review')
    if (fileRef.current) fileRef.current.value = ''
  }

  const running = phase === 'running'

  return (
    <div className="mx-auto grid w-full max-w-6xl flex-1 grid-cols-1 content-start gap-5 px-4 pb-8 lg:grid-cols-[minmax(0,1fr)_360px] lg:items-start lg:pt-4">
      {/* camera */}
      <section className="flex min-w-0 flex-col items-center gap-3">
        <div
          className="relative overflow-hidden rounded-[2rem] border-8 border-white bg-lilac/40 shadow-[var(--shadow-soft)]"
          style={{ aspectRatio: aspect, width: `min(100%, calc(62dvh * ${aspect}))` }}
        >
          {!error && (
            <video
              ref={videoRef}
              playsInline
              muted
              autoPlay
              onLoadedData={() => setReady(true)}
              className={`absolute inset-0 size-full object-cover ${glOk ? 'pointer-events-none opacity-0' : ''}`}
              style={{ transform: !glOk && mirror ? 'scaleX(-1)' : undefined }}
            />
          )}
          {!error && glOk && <canvas ref={previewRef} className="absolute inset-0 size-full" aria-label="Camera preview" />}

          {!ready && !error && (
            <div className="absolute inset-0 grid place-items-center font-display text-ink-soft">
              <motion.div animate={{ scale: [1, 1.1, 1] }} transition={{ repeat: Infinity, duration: 1.4 }}>
                <Camera size={40} />
              </motion.div>
            </div>
          )}

          {error && (
            <div className="absolute inset-0 flex flex-col items-center justify-center gap-3 p-6 text-center">
              <Camera size={40} className="text-ink-soft" />
              <p className="font-display text-lg">{error.message}</p>
              <p className="text-sm text-ink-soft">
                {error.kind === 'denied'
                  ? 'Allow camera access in your browser settings and reload, or upload photos instead.'
                  : error.kind === 'insecure'
                    ? 'Open this page over https (or localhost) to use the camera. You can still upload photos.'
                    : 'You can still make a strip by uploading photos.'}
              </p>
              <button className="btn btn-primary" onClick={() => fileRef.current?.click()}>
                <ImagePlus size={20} /> Upload photos
              </button>
            </div>
          )}

          {/* shot counter */}
          {running && active !== null && (
            <span className="absolute top-3 left-3 rounded-full bg-white/85 px-3 py-1 font-display text-sm">
              {active + 1} / {layout.shots}
            </span>
          )}

          <AnimatePresence>
            {count !== null && (
              <motion.div
                key={count}
                className="pointer-events-none absolute inset-0 grid place-items-center"
                initial={{ scale: 0.3, opacity: 0 }}
                animate={{ scale: 1, opacity: 1 }}
                exit={{ scale: 1.6, opacity: 0 }}
                transition={{ type: 'spring', bounce: 0.55, duration: 0.5 }}
                aria-live="assertive"
              >
                <span
                  className="font-display text-[9rem] leading-none font-bold text-white sm:text-[11rem]"
                  style={{ WebkitTextStroke: '6px #5A4A6B', paintOrder: 'stroke fill', textShadow: '0 8px 0 #FFAFCC' }}
                >
                  {count}
                </span>
              </motion.div>
            )}
            {message && (
              <motion.div
                key={message}
                className="pointer-events-none absolute inset-0 grid place-items-center"
                initial={{ scale: 0.5, opacity: 0, rotate: -8 }}
                animate={{ scale: 1, opacity: 1, rotate: -4 }}
                exit={{ opacity: 0 }}
              >
                <span className="rounded-full bg-white/90 px-6 py-2 font-hand text-4xl font-bold">{message}</span>
              </motion.div>
            )}
          </AnimatePresence>

          <AnimatePresence>
            {flash && (
              <motion.div
                className="pointer-events-none absolute inset-0 bg-white"
                initial={{ opacity: 1 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0, transition: { duration: 0.35 } }}
              />
            )}
          </AnimatePresence>
        </div>

        {/* main controls */}
        <div className="flex items-center gap-5">
          <button
            className="btn-icon"
            onClick={() => fileRef.current?.click()}
            disabled={running}
            aria-label="Upload photos"
            title="Upload photos"
          >
            <ImagePlus size={20} />
          </button>

          {running ? (
            <button
              onClick={stop}
              className="grid size-20 place-items-center rounded-full border-[6px] border-white bg-ink text-white shadow-[var(--shadow-soft)]"
              aria-label="Stop"
            >
              <Square size={26} fill="currentColor" />
            </button>
          ) : (
            <motion.button
              whileTap={{ scale: 0.9 }}
              onClick={runAll}
              disabled={!ready || !!error}
              className="grid size-20 place-items-center rounded-full border-[6px] border-white bg-blush shadow-[var(--shadow-soft)] disabled:opacity-50"
              aria-label={phase === 'review' ? 'Retake all photos' : 'Start taking photos'}
              title={phase === 'review' ? 'Retake all' : 'Start'}
            >
              {phase === 'review' ? <RotateCcw size={28} /> : <Camera size={30} />}
            </motion.button>
          )}

          <button
            className="btn-icon"
            disabled={running || !!error}
            onClick={() => {
              setReady(false)
              set({ facing: facing === 'user' ? 'environment' : 'user', mirror: facing !== 'user' })
            }}
            aria-label="Switch camera"
            title="Switch camera"
          >
            <SwitchCamera size={20} />
          </button>
        </div>
        <input ref={fileRef} type="file" accept="image/*" multiple hidden onChange={(e) => onFiles(e.target.files)} />
      </section>

      {/* side panel */}
      <aside className="card flex flex-col gap-5 p-5">
        <div>
          <div className="mb-2 flex items-center justify-between">
            <h3 className="font-display text-lg font-medium">Your shots</h3>
            <button className="text-sm text-ink-soft underline" onClick={() => go('layout')} disabled={running}>
              <ArrowLeft size={14} className="inline" /> change layout
            </button>
          </div>
          <div
            className={`grid items-start gap-2 ${layout.shots === 1 ? 'grid-cols-2' : layout.shots % 3 === 0 ? 'grid-cols-3' : 'grid-cols-4'}`}
          >
            {slots.map((shot, i) => (
              <button
                key={i}
                disabled={running || !shot || !stream}
                onClick={() => retake(i)}
                className={`group relative overflow-hidden rounded-xl border-4 bg-lilac/30 ${active === i && running ? 'border-blush' : 'border-white'}`}
                style={{ aspectRatio: shotAspect(layout, i) }}
                aria-label={shot ? `Retake photo ${i + 1}` : `Photo ${i + 1}`}
                title={shot ? 'Tap to retake' : undefined}
              >
                {shot ? (
                  <>
                    <ShotThumb
                      shot={shot}
                      filter={filterId}
                      strength={filterStrength}
                      aspect={shotAspect(layout, i)}
                      seed={i + 1}
                    />
                    {stream && !running && (
                      <span className="absolute inset-0 grid place-items-center bg-ink/30 text-white opacity-0 transition group-hover:opacity-100">
                        <RotateCcw size={18} />
                      </span>
                    )}
                  </>
                ) : (
                  <span className="font-display text-ink-soft">{i + 1}</span>
                )}
              </button>
            ))}
          </div>
          {phase === 'review' && stream && <p className="mt-2 text-xs text-ink-soft">Tap a photo to retake just that one.</p>}
        </div>

        <div>
          <h3 className="mb-2 font-display text-lg font-medium">Filter</h3>
          <FilterPicker
            value={filterId}
            strength={filterStrength}
            onChange={(id) => set({ filterId: id, filterStrength: 100 })}
            onStrength={(v) => set({ filterStrength: v })}
            sample={sample?.canvas ?? null}
            sampleKey={sample?.key}
          />
        </div>

        <div className="flex flex-wrap items-center gap-4">
          <div>
            <h3 className="mb-2 font-display text-sm font-medium">Timer</h3>
            <div className="flex gap-1.5">
              {([3, 5, 10] as const).map((t) => (
                <button key={t} className="chip" data-active={timer === t} onClick={() => set({ timer: t })} disabled={running}>
                  {t}s
                </button>
              ))}
            </div>
          </div>
          <div>
            <h3 className="mb-2 font-display text-sm font-medium">Mirror</h3>
            <button
              className="chip flex items-center gap-1.5"
              data-active={mirror}
              onClick={() => set({ mirror: !mirror })}
              disabled={running}
            >
              <FlipHorizontal2 size={16} /> {mirror ? 'On' : 'Off'}
            </button>
          </div>
        </div>

        <button className="btn btn-primary w-full" disabled={!allTaken || running} onClick={() => go('decorate')}>
          <Sparkles size={20} /> Decorate
        </button>
      </aside>
    </div>
  )
}
