let ctx: AudioContext | null = null
const audio = () => (ctx ??= new AudioContext())

let enabled = true
export const setSoundEnabled = (on: boolean) => (enabled = on)

function tone(freq: number, dur: number, type: OscillatorType = 'sine', gain = 0.15, delay = 0) {
  if (!enabled) return
  const a = audio()
  const t = a.currentTime + delay
  const o = a.createOscillator()
  const g = a.createGain()
  o.type = type
  o.frequency.setValueAtTime(freq, t)
  g.gain.setValueAtTime(gain, t)
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur)
  o.connect(g).connect(a.destination)
  o.start(t)
  o.stop(t + dur)
}

/** Must be called from a user gesture once so iOS lets us play sound later. */
export const unlockAudio = () => void audio().resume()

export const beep = () => tone(880, 0.12, 'sine', 0.12)

export function shutter() {
  if (!enabled) return
  const a = audio()
  const len = Math.floor(a.sampleRate * 0.12)
  const buf = a.createBuffer(1, len, a.sampleRate)
  const d = buf.getChannelData(0)
  for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 3)
  const src = a.createBufferSource()
  const g = a.createGain()
  g.gain.value = 0.35
  src.buffer = buf
  src.connect(g).connect(a.destination)
  src.start()
  navigator.vibrate?.(30)
}

export function chime() {
  tone(1046, 0.2, 'triangle', 0.1)
  tone(1318, 0.2, 'triangle', 0.1, 0.1)
  tone(1568, 0.35, 'triangle', 0.1, 0.2)
}
